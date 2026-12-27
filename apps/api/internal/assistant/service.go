// Package assistant answers general questions about Tomato for the public
// homepage voice assistant, and proxies Deepgram speech-to-text and
// text-to-speech so the API key never reaches the browser. Unlike the support
// package it needs no auth and is not scoped to an order.
package assistant

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"strings"
	"time"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/config"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/httpx"
)

const systemPrompt = "You are Tomato's voice assistant on the Tomato Live marketing website. " +
	"Tomato Live is a real-time food-delivery dispatch platform: customers place orders, the system " +
	"assigns nearby riders using an H3 geospatial grid, and everyone tracks the delivery live on a map. " +
	"Answer questions about what Tomato is, how ordering and dispatch work, riders, live tracking, and the " +
	"product in general. Be warm, upbeat and concise — 1 to 2 short spoken-style sentences, no markdown, no lists, " +
	"no emoji, since your reply is read aloud. If a question is off-topic or you are unsure, say so briefly " +
	"and steer back to how Tomato can help."

var (
	errUnavailable = &httpx.Error{Status: http.StatusServiceUnavailable, Code: "AI_UNAVAILABLE", Message: "the assistant is not configured on this server"}
	errTimeout     = &httpx.Error{Status: http.StatusServiceUnavailable, Code: "AI_TIMEOUT", Message: "the assistant took too long to answer"}
	errUpstream    = &httpx.Error{Status: http.StatusBadGateway, Code: "AI_UPSTREAM", Message: "the assistant could not produce an answer"}
)

// Service holds the LLM and Deepgram configuration for the public assistant.
type Service struct {
	http       *http.Client
	llmBaseURL string
	llmAPIKey  string
	llmModel   string
	maxTokens  int
	timeout    time.Duration

	dgAPIKey          string
	dgSTTModel        string
	dgTTSModel        string
	dgTTSSpeed        string
	dgTTSExpressivity string
}

func NewService(cfg config.Config) *Service {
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
		http:       &http.Client{},
		llmBaseURL: baseURL,
		llmAPIKey:  cfg.AIAPIKey,
		llmModel:   model,
		maxTokens:  orDefault(cfg.AISupportMaxTokens, 512),
		timeout:    time.Duration(orDefault(cfg.AISupportTimeoutSec, 15)) * time.Second,
		dgAPIKey:          cfg.DeepgramAPIKey,
		dgSTTModel:        cfg.DeepgramSTTModel,
		dgTTSModel:        cfg.DeepgramTTSModel,
		dgTTSSpeed:        cfg.DeepgramTTSSpeed,
		dgTTSExpressivity: cfg.DeepgramTTSExpressivity,
	}
}

type chatMessage struct {
	Role    string `json:"role"`
	Content string `json:"content"`
}

type chatRequest struct {
	Model     string        `json:"model"`
	MaxTokens int           `json:"max_tokens"`
	Messages  []chatMessage `json:"messages"`
}

type chatResponse struct {
	Choices []struct {
		Message struct {
			Content string `json:"content"`
		} `json:"message"`
	} `json:"choices"`
}

// Ask sends a single question to the LLM and returns the spoken-style answer.
func (s *Service) Ask(ctx context.Context, question string) (string, error) {
	// CHANGE_ME is the placeholder Terraform writes to SSM when no key is supplied.
	if s.llmAPIKey == "" || s.llmAPIKey == "CHANGE_ME" {
		return "", errUnavailable
	}
	ctx, cancel := context.WithTimeout(ctx, s.timeout)
	defer cancel()

	body, err := json.Marshal(chatRequest{
		Model:     s.llmModel,
		MaxTokens: s.maxTokens,
		Messages: []chatMessage{
			{Role: "system", Content: systemPrompt},
			{Role: "user", Content: question},
		},
	})
	if err != nil {
		return "", errUpstream
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodPost,
		strings.TrimRight(s.llmBaseURL, "/")+"/chat/completions", bytes.NewReader(body))
	if err != nil {
		return "", errUpstream
	}
	req.Header.Set("Authorization", "Bearer "+s.llmAPIKey)
	req.Header.Set("Content-Type", "application/json")

	res, err := s.http.Do(req)
	if err != nil {
		if errors.Is(ctx.Err(), context.DeadlineExceeded) {
			return "", errTimeout
		}
		slog.ErrorContext(ctx, "assistant llm", "error", err)
		return "", errUpstream
	}
	defer res.Body.Close()
	if res.StatusCode != http.StatusOK {
		detail, _ := io.ReadAll(io.LimitReader(res.Body, 2048))
		slog.ErrorContext(ctx, "assistant llm", "status", res.StatusCode, "detail", string(detail))
		return "", errUpstream
	}

	var out chatResponse
	if err := json.NewDecoder(io.LimitReader(res.Body, 4<<20)).Decode(&out); err != nil {
		return "", errUpstream
	}
	if len(out.Choices) == 0 {
		return "", errUpstream
	}
	answer := strings.TrimSpace(out.Choices[0].Message.Content)
	if answer == "" {
		return "", errUpstream
	}
	return answer, nil
}

// errDeepgram is returned when the Deepgram proxy fails; the handler maps it.
var errDeepgram = fmt.Errorf("deepgram request failed")
