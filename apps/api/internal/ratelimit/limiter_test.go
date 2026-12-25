package ratelimit

import (
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strconv"
	"testing"

	"github.com/alicebob/miniredis/v2"
	"github.com/redis/go-redis/v9"
)

func TestMiddlewareBlocksOverLimit(t *testing.T) {
	rdb := redis.NewClient(&redis.Options{Addr: miniredis.RunT(t).Addr()})
	t.Cleanup(func() { _ = rdb.Close() })
	h := Middleware(rdb, 2, slog.Default(), "test")(http.HandlerFunc(func(http.ResponseWriter, *http.Request) {}))

	for i, want := range []int{200, 200, 429} {
		w := httptest.NewRecorder()
		req := httptest.NewRequest("POST", "/", nil)
		req.RemoteAddr = "192.0.2.1:" + strconv.Itoa(1000+i) // ports differ, client does not
		h.ServeHTTP(w, req)
		if w.Code != want {
			t.Fatalf("request %d: status = %d, want %d", i+1, w.Code, want)
		}
		if retry, _ := strconv.Atoi(w.Header().Get("Retry-After")); want == 429 && retry <= 0 {
			t.Fatalf("Retry-After = %q", w.Header().Get("Retry-After"))
		}
	}
}
