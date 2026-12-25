package support

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
)

type toolDef struct {
	Type     string      `json:"type"`
	Function functionDef `json:"function"`
}

type functionDef struct {
	Name        string         `json:"name"`
	Description string         `json:"description"`
	Parameters  map[string]any `json:"parameters"`
}

type chatMessage struct {
	Role string `json:"role"`
	// A pointer so an assistant turn that only calls tools is sent as "content": null.
	Content    *string    `json:"content"`
	ToolCalls  []toolCall `json:"tool_calls,omitempty"`
	ToolCallID string     `json:"tool_call_id,omitempty"`
}

type toolCall struct {
	ID       string       `json:"id"`
	Type     string       `json:"type"`
	Function functionCall `json:"function"`
}

type functionCall struct {
	Name      string `json:"name"`
	Arguments string `json:"arguments"` // a JSON document encoded as a string
}

type chatRequest struct {
	Model      string        `json:"model"`
	MaxTokens  int           `json:"max_tokens"`
	Messages   []chatMessage `json:"messages"`
	Tools      []toolDef     `json:"tools"`
	ToolChoice string        `json:"tool_choice"`
}

type chatResponse struct {
	Choices []chatChoice `json:"choices"`
}

type chatChoice struct {
	Message      chatMessage `json:"message"`
	FinishReason string      `json:"finish_reason"`
}

// AIClient calls an OpenAI-compatible Chat Completions API.
type AIClient struct {
	baseURL, apiKey string
	http            *http.Client
}

func (c *AIClient) send(ctx context.Context, req chatRequest) (chatChoice, error) {
	body, err := json.Marshal(req)
	if err != nil {
		return chatChoice{}, err
	}
	r, err := http.NewRequestWithContext(ctx, http.MethodPost,
		strings.TrimRight(c.baseURL, "/")+"/chat/completions", bytes.NewReader(body))
	if err != nil {
		return chatChoice{}, err
	}
	r.Header.Set("Authorization", "Bearer "+c.apiKey)
	r.Header.Set("Content-Type", "application/json")

	res, err := c.http.Do(r)
	if err != nil {
		return chatChoice{}, err
	}
	defer res.Body.Close()
	if res.StatusCode != http.StatusOK {
		detail, _ := io.ReadAll(io.LimitReader(res.Body, 2048))
		return chatChoice{}, fmt.Errorf("ai: status %d: %s", res.StatusCode, detail)
	}
	var out chatResponse
	if err := json.NewDecoder(io.LimitReader(res.Body, 4<<20)).Decode(&out); err != nil {
		return chatChoice{}, err
	}
	if len(out.Choices) == 0 {
		return chatChoice{}, fmt.Errorf("ai: response has no choices")
	}
	return out.Choices[0], nil
}
