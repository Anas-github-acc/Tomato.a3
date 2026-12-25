// Package support answers order questions with an LLM, grounded in tool calls.
package support

import (
	"context"
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"
	"strings"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/config"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/dispatch"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/httpx"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/orders"
)

const (
	maxTurns = 5

	systemPrompt = "You are the Tomato Live delivery support assistant. The user is a customer asking about their food order. " +
		"You MUST call tools to answer any claim about order status, rider location, or ETA. Never invent or guess — " +
		"if a tool returns null or missing data, say you don't have that information yet. " +
		"Keep answers to 2–3 sentences, friendly but concrete. " +
		"When asked why an order is late, call `classify_delay` and use its code to explain plainly."
)

var (
	errUnavailable = &httpx.Error{Status: http.StatusServiceUnavailable, Code: "AI_UNAVAILABLE", Message: "AI support is not configured on this server"}
	errTimeout     = &httpx.Error{Status: http.StatusServiceUnavailable, Code: "AI_TIMEOUT", Message: "AI support took too long to answer"}
	errUpstream    = &httpx.Error{Status: http.StatusBadGateway, Code: "AI_UPSTREAM", Message: "AI support could not produce an answer"}
)

type Source struct {
	Tool   string          `json:"tool"`
	Input  json.RawMessage `json:"input"`
	Output any             `json:"output"`
}

type Answer struct {
	Answer  string   `json:"answer"`
	Sources []Source `json:"sources"`
}

type Service struct {
	pool       *pgxpool.Pool
	dispatcher *dispatch.Dispatcher
	llm        AIClient
	model      string
	maxTokens  int
	timeout    time.Duration
	staleAfter time.Duration
	now        func() time.Time
}

func NewService(cfg config.Config, pool *pgxpool.Pool, dispatcher *dispatch.Dispatcher) *Service {
	orDefault := func(n, d int) int {
		if n <= 0 {
			return d
		}
		return n
	}
	model, baseURL := cfg.AIModel, cfg.AIBaseURL
	if model == "" {
		model = "grok-2-latest"
	}
	if baseURL == "" {
		baseURL = "https://api.x.ai/v1"
	}
	return &Service{
		pool:       pool,
		dispatcher: dispatcher,
		llm:        AIClient{baseURL: baseURL, apiKey: cfg.AIAPIKey, http: &http.Client{}},
		model:      model,
		maxTokens:  orDefault(cfg.AISupportMaxTokens, 1024),
		timeout:    time.Duration(orDefault(cfg.AISupportTimeoutSec, 15)) * time.Second,
		staleAfter: time.Duration(orDefault(cfg.RiderOfflineAfterSec, 60)) * time.Second,
		now:        time.Now,
	}
}

// Ask runs the tool loop for a question about o, which the caller must be allowed to see.
func (s *Service) Ask(ctx context.Context, o orders.Order, question string) (Answer, error) {
	// CHANGE_ME is the placeholder Terraform writes to SSM when no key is supplied.
	if s.llm.apiKey == "" || s.llm.apiKey == "CHANGE_ME" {
		return Answer{}, errUnavailable
	}
	ctx, cancel := context.WithTimeout(ctx, s.timeout)
	defer cancel()

	out := Answer{Sources: []Source{}}
	system, user := systemPrompt, "Order id: "+o.ID.String()+"\n\n"+question
	messages := []chatMessage{{Role: "system", Content: &system}, {Role: "user", Content: &user}}
	fail := func(cause error) (Answer, error) {
		if errors.Is(ctx.Err(), context.DeadlineExceeded) {
			return Answer{}, errTimeout
		}
		slog.ErrorContext(ctx, "ai support", "order_id", o.ID, "error", cause)
		return Answer{}, errUpstream
	}

	for range maxTurns {
		choice, err := s.llm.send(ctx, chatRequest{
			Model: s.model, MaxTokens: s.maxTokens, Messages: messages, Tools: tools(), ToolChoice: "auto",
		})
		if err != nil {
			return fail(err)
		}
		reply := choice.Message

		if choice.FinishReason != "tool_calls" || len(reply.ToolCalls) == 0 {
			if reply.Content != nil {
				out.Answer = strings.TrimSpace(*reply.Content)
			}
			if out.Answer == "" {
				return fail(errors.New("empty answer, finish_reason " + choice.FinishReason))
			}
			return out, nil
		}

		messages = append(messages, chatMessage{Role: "assistant", Content: reply.Content, ToolCalls: reply.ToolCalls})
		for _, call := range reply.ToolCalls {
			input := json.RawMessage(call.Function.Arguments)
			if !json.Valid(input) {
				// Keep sources encodable; runTool rejects a string as arguments.
				input, _ = json.Marshal(call.Function.Arguments)
			}
			output, err := s.runTool(ctx, o, call.Function.Name, input)
			var rejected *toolError
			switch {
			case errors.As(err, &rejected):
				output = map[string]string{"error": rejected.msg}
			case err != nil:
				return fail(err)
			}
			encoded, err := json.Marshal(output)
			if err != nil {
				return fail(err)
			}
			content := string(encoded)
			messages = append(messages, chatMessage{Role: "tool", ToolCallID: call.ID, Content: &content})
			out.Sources = append(out.Sources, Source{Tool: call.Function.Name, Input: input, Output: output})
		}
	}
	return fail(errors.New("tool loop did not finish"))
}
