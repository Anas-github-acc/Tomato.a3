// Package app assembles the HTTP handler so the server and tests share one wiring.
package app

import (
	"context"
	"log/slog"
	"net/http"
	"sync"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/docs"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/assistant"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/auth"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/config"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/dispatch"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/eval"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/httpx"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/orders"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/payments"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/ratelimit"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/riders"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/support"
)

func New(cfg config.Config, pool *pgxpool.Pool, rdb *redis.Client) http.Handler {
	tokens := auth.NewTokens(cfg.JWTSecret, cfg.JWTIssuer, time.Duration(cfg.JWTTTLHours)*time.Hour)

	r := httpx.NewRouter()
	r.Use(httpx.CORS(cfg.CORSAllowedOrigins))
	r.Get("/healthz", func(w http.ResponseWriter, _ *http.Request) {
		httpx.WriteJSON(w, http.StatusOK, map[string]string{"status": "ok"})
	})
	docs.Routes(r)
	auth.NewHandler(pool, tokens).Routes(r)
	dispatcher := dispatch.New(cfg, pool, rdb, slog.Default())
	var onTransition func(context.Context, orders.Order)
	if rdb != nil {
		onTransition = dispatcher.OrderChanged
	}
	orderService := orders.NewService(pool, onTransition, cfg.DemoAutoDispatch, slog.Default())
	limit := func(routeKey string, rpm int) func(http.Handler) http.Handler {
		return ratelimit.Middleware(rdb, rpm, slog.Default(), routeKey)
	}
	orders.NewHandler(orderService, tokens).Routes(r, limit("orders", cfg.RateLimitPerMinAuth))
	dispatcher.Routes(r, tokens, orderService)
	support.NewHandler(support.NewService(cfg, pool, dispatcher), orderService, tokens).Routes(r, limit("support", cfg.RateLimitPerMinAuth))
	// Public homepage voice assistant: general Q&A plus Deepgram STT/TTS proxy.
	assistant.NewHandler(assistant.NewService(cfg)).Routes(r, limit("assistant", cfg.RateLimitPerMinPublic))
	riders.NewHandler(pool, rdb, tokens, cfg.H3Resolution, cfg.EnableEvalHooks).Routes(r)
	payments.NewHandler(pool, cfg.PaymentWebhookSecret,
		time.Duration(cfg.PaymentWebhookMaxSkewSec)*time.Second).
		// The higher limit: a provider sends every customer's payment from a few IPs.
		Routes(r, limit("webhook", cfg.RateLimitPerMinAuth))
	if cfg.EnableEvalHooks {
		eval.NewHandler(pool, tokens).Routes(r)
	}
	return r
}

// StartBackground launches the workers that live alongside the HTTP server.
// The returned channel closes once they have stopped after ctx is cancelled.
func StartBackground(ctx context.Context, cfg config.Config, pool *pgxpool.Pool, rdb *redis.Client) <-chan struct{} {
	done := make(chan struct{})
	sweeper := riders.Sweeper{
		Pool:         pool,
		Redis:        rdb,
		OfflineAfter: time.Duration(cfg.RiderOfflineAfterSec) * time.Second,
	}
	dispatcher := dispatch.New(cfg, pool, rdb, slog.Default())
	var wg sync.WaitGroup
	wg.Add(2)
	go func() {
		defer wg.Done()
		sweeper.Start(ctx)
	}()
	go func() {
		defer wg.Done()
		dispatcher.Start(ctx)
	}()
	go func() {
		defer close(done)
		wg.Wait()
	}()
	return done
}
