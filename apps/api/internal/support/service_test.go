package support_test

import (
	"context"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/google/uuid"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/auth"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/config"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/testutil"
)

// mockLLM replays replies in order and records the request bodies.
type mockLLM struct {
	mu      sync.Mutex
	replies []string
	status  int
	delay   time.Duration
	seen    []string
}

func (m *mockLLM) server(t *testing.T) string {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		body, _ := io.ReadAll(r.Body)
		time.Sleep(m.delay)
		m.mu.Lock()
		defer m.mu.Unlock()
		m.seen = append(m.seen, string(body))
		if r.URL.Path != "/chat/completions" || r.Header.Get("Authorization") != "Bearer test-key" {
			w.WriteHeader(http.StatusBadRequest)
			return
		}
		if m.status != 0 {
			w.WriteHeader(m.status)
			return
		}
		if len(m.seen) > len(m.replies) {
			w.WriteHeader(http.StatusInternalServerError)
			return
		}
		_, _ = io.WriteString(w, m.replies[len(m.seen)-1])
	}))
	t.Cleanup(srv.Close)
	return srv.URL
}

func toolUse(id, name, orderID string) string {
	return `{"id":"` + id + `","type":"function","function":{"name":"` + name +
		`","arguments":"{\"order_id\":\"` + orderID + `\"}"}}`
}

func callTools(calls ...string) string {
	return `{"choices":[{"finish_reason":"tool_calls","message":{"role":"assistant","content":null,"tool_calls":[` +
		strings.Join(calls, ",") + `]}}]}`
}

func answer(finish, content string) string {
	return `{"choices":[{"finish_reason":"` + finish + `","message":{"role":"assistant","content":"` + content + `"}}]}`
}

func setup(t *testing.T, m *mockLLM, mutate ...func(*config.Config)) (testutil.Env, testutil.Actors, string) {
	url := m.server(t)
	e := testutil.New(t, append([]func(*config.Config){func(c *config.Config) {
		c.AIAPIKey, c.AIBaseURL = "test-key", url
	}}, mutate...)...)
	actors := e.Seed(1, 1, 2)
	return e, actors, e.Order(actors.Customers[0], actors.Restaurants[0])
}

func ask(e testutil.Env, token, orderID string) (int, map[string]any) {
	return e.Call("POST", "/api/support/ask", token, `{"order_id":"`+orderID+`","question":"Where is my order?"}`)
}

func sourceTools(body map[string]any) []string {
	var names []string
	for _, s := range body["sources"].([]any) {
		names = append(names, s.(map[string]any)["tool"].(string))
	}
	return names
}

func TestAskToolLoop(t *testing.T) {
	m := &mockLLM{}
	e, actors, id := setup(t, m)
	m.replies = []string{
		callTools(toolUse("t1", "get_order", id)),
		callTools(toolUse("t2", "get_rider_eta", id), toolUse("t3", "classify_delay", id)),
		answer("stop", "Your order has been placed."),
	}

	status, body := ask(e, actors.Customers[0].Token, id)
	e.Expect(200, "", status, body)
	if body["answer"] != "Your order has been placed." {
		t.Fatalf("answer = %v", body["answer"])
	}
	if got := strings.Join(sourceTools(body), ","); got != "get_order,get_rider_eta,classify_delay" {
		t.Fatalf("sources = %s", got)
	}
	sources := body["sources"].([]any)
	order := sources[0].(map[string]any)["output"].(map[string]any)
	if order["status"] != "PLACED" || order["paid"] != false || order["total"] != 450.0 {
		t.Fatalf("get_order = %v", order)
	}
	if out := sources[1].(map[string]any)["output"]; out != nil {
		t.Fatalf("eta without a rider = %v", out)
	}
	for _, want := range []string{`"role":"system"`, `"tool_choice":"auto"`, `"content":null,"tool_calls":[{"id":"t1"`, `"tool_call_id":"t1"`} {
		if !strings.Contains(m.seen[1], want) {
			t.Fatalf("second request is missing %s: %s", want, m.seen[1])
		}
	}
}

func TestAskRiderTools(t *testing.T) {
	m := &mockLLM{}
	e, actors, id := setup(t, m)
	rider := actors.Riders[0]
	status, body := e.Call("POST", "/api/riders/"+rider.ID+"/location", rider.Token,
		`{"lat":12.971,"lng":77.591,"speed_mps":5}`)
	e.Expect(204, "", status, body)
	if _, err := e.Pool.Exec(context.Background(),
		`UPDATE orders SET status = 'PICKED_UP', assigned_rider_id = $2 WHERE id = $1`, id, rider.ID); err != nil {
		t.Fatal(err)
	}
	m.replies = []string{
		callTools(toolUse("t1", "get_rider_location", id), toolUse("t2", "get_rider_eta", id)),
		answer("stop", "On the way."),
	}
	status, body = ask(e, actors.Customers[0].Token, id)
	e.Expect(200, "", status, body)
	sources := body["sources"].([]any)
	loc := sources[0].(map[string]any)["output"].(map[string]any)
	eta := sources[1].(map[string]any)["output"].(map[string]any)
	if loc["lat"] != 12.971 || eta["waypoint"] != "customer" || eta["eta_seconds"] == nil {
		t.Fatalf("location = %v, eta = %v", loc, eta)
	}
}

func TestAskRefusesOtherOrders(t *testing.T) {
	m := &mockLLM{}
	e, actors, id := setup(t, m)
	other := e.Order(actors.Customers[1], actors.Restaurants[0])
	m.replies = []string{
		callTools(toolUse("t1", "get_order", other)),
		answer("stop", "I can only see your order."),
	}
	status, body := ask(e, actors.Customers[0].Token, id)
	e.Expect(200, "", status, body)
	if !strings.Contains(m.seen[1], `{\"error\":\"only the order`) || strings.Contains(m.seen[1], `\"total\"`) {
		t.Fatalf("other order leaked: %s", m.seen[1])
	}
}

func TestAskWithoutTools(t *testing.T) {
	m := &mockLLM{replies: []string{answer("stop", "Hello!")}}
	e, actors, id := setup(t, m)
	status, body := ask(e, actors.Customers[0].Token, id)
	e.Expect(200, "", status, body)
	if body["answer"] != "Hello!" || len(body["sources"].([]any)) != 0 {
		t.Fatalf("body = %v", body)
	}
}

func TestAskOtherFinishReasonKeepsText(t *testing.T) {
	m := &mockLLM{replies: []string{answer("length", "Your order is")}}
	e, actors, id := setup(t, m)
	status, body := ask(e, actors.Customers[0].Token, id)
	e.Expect(200, "", status, body)
	if body["answer"] != "Your order is" {
		t.Fatalf("body = %v", body)
	}
}

func TestAskMalformedArguments(t *testing.T) {
	m := &mockLLM{replies: []string{
		callTools(`{"id":"t1","type":"function","function":{"name":"get_order","arguments":"{oops"}}`),
		answer("stop", "Sorry."),
	}}
	e, actors, id := setup(t, m)
	status, body := ask(e, actors.Customers[0].Token, id)
	e.Expect(200, "", status, body)
	if body["sources"].([]any)[0].(map[string]any)["input"] != "{oops" {
		t.Fatalf("body = %v", body)
	}
}

func TestAskForbidden(t *testing.T) {
	m := &mockLLM{}
	e, actors, id := setup(t, m)
	status, body := ask(e, actors.Customers[1].Token, id)
	e.Expect(403, "FORBIDDEN", status, body)
	status, body = ask(e, actors.Riders[0].Token, id)
	e.Expect(403, "FORBIDDEN", status, body)
	if len(m.seen) != 0 {
		t.Fatal("the model was called for a forbidden request")
	}
}

func TestAskErrors(t *testing.T) {
	tests := []struct {
		name   string
		mock   *mockLLM
		mutate func(*config.Config)
		status int
		code   string
	}{
		{"no key", &mockLLM{}, func(c *config.Config) { c.AIAPIKey = "" }, 503, "AI_UNAVAILABLE"},
		{"placeholder key", &mockLLM{}, func(c *config.Config) { c.AIAPIKey = "CHANGE_ME" }, 503, "AI_UNAVAILABLE"},
		{"upstream", &mockLLM{status: 500}, nil, 502, "AI_UPSTREAM"},
		{"truncated with no text", &mockLLM{replies: []string{answer("length", "")}}, nil, 502, "AI_UPSTREAM"},
		{"no choices", &mockLLM{replies: []string{`{"choices":[]}`}}, nil, 502, "AI_UPSTREAM"},
		{"timeout", &mockLLM{delay: 1500 * time.Millisecond}, func(c *config.Config) { c.AISupportTimeoutSec = 1 }, 503, "AI_TIMEOUT"},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			var mutate []func(*config.Config)
			if tt.mutate != nil {
				mutate = append(mutate, tt.mutate)
			}
			e, actors, id := setup(t, tt.mock, mutate...)
			status, body := ask(e, actors.Customers[0].Token, id)
			e.Expect(tt.status, tt.code, status, body)
		})
	}
}

func TestClassifyEndpoint(t *testing.T) {
	e, actors, id := setup(t, &mockLLM{})
	tokens := auth.NewTokens(e.Config.JWTSecret, e.Config.JWTIssuer, time.Hour)
	admin, err := tokens.Issue(uuid.New(), auth.RoleAdmin)
	if err != nil {
		t.Fatal(err)
	}
	status, body := e.Call("GET", "/api/support/classify/"+id, admin, "")
	e.Expect(200, "", status, body)
	order, _ := json.Marshal(body["order"])
	if body["code"] != "AWAITING_PAYMENT" || !strings.Contains(string(order), id) {
		t.Fatalf("body = %v", body)
	}
	status, body = e.Call("GET", "/api/support/classify/"+id, actors.Customers[0].Token, "")
	e.Expect(403, "FORBIDDEN", status, body)
}
