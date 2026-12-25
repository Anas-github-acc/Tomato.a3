// Package ratelimit is a Redis-backed fixed-window rate limiter.
package ratelimit

import (
	"encoding/json"
	"log/slog"
	"net"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/redis/go-redis/v9"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/auth"
)

const window = time.Minute

// Counts the request and returns {count, ms left in the window}, atomically.
var script = redis.NewScript(`
local n = redis.call('INCR', KEYS[1])
if n == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end
return {n, redis.call('PTTL', KEYS[1])}
`)

// Middleware allows rpm requests per minute per client on the routeKey bucket.
// It is a no-op when rdb is nil or rpm <= 0, and lets requests through if Redis fails.
// Mount it after auth so that signed-in callers are counted by user ID.
func Middleware(rdb *redis.Client, rpm int, logger *slog.Logger, routeKey string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		if rdb == nil || rpm <= 0 {
			return next
		}
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			key := "ratelimit:" + routeKey + ":" + clientID(r)
			res, err := script.Run(r.Context(), rdb, []string{key}, window.Milliseconds()).Int64Slice()
			if err != nil {
				logger.ErrorContext(r.Context(), "rate limit check failed", "route", routeKey, "error", err)
				next.ServeHTTP(w, r)
				return
			}
			if res[0] <= int64(rpm) {
				next.ServeHTTP(w, r)
				return
			}
			retry := max(1, (res[1]+999)/1000) // whole seconds, rounded up
			w.Header().Set("Content-Type", "application/json")
			w.Header().Set("Retry-After", strconv.FormatInt(retry, 10))
			w.WriteHeader(http.StatusTooManyRequests)
			_ = json.NewEncoder(w).Encode(map[string]any{"error": "RATE_LIMITED", "retry_after": retry})
		})
	}
}

func clientID(r *http.Request) string {
	if a := auth.FromContext(r.Context()); a != nil {
		return a.UserID.String()
	}
	first, _, _ := strings.Cut(r.Header.Get("X-Forwarded-For"), ",")
	if first = strings.TrimSpace(first); first != "" {
		return first
	}
	// Drop the port, or every new connection would get its own bucket.
	if host, _, err := net.SplitHostPort(r.RemoteAddr); err == nil {
		return host
	}
	return r.RemoteAddr
}
