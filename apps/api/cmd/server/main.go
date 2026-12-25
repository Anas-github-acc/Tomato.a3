package main

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"net"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/app"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/config"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/db"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/dispatch"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/redisx"
)

func main() {
	if err := run(); err != nil {
		slog.Error("fatal", "error", err)
		os.Exit(1)
	}
}

// run serves HTTP, or with "migrate <up|down|status>" applies migrations and exits.
func run() error {
	cfg, err := config.Load()
	if err != nil {
		return err
	}
	var level slog.Level
	if err := level.UnmarshalText([]byte(cfg.LogLevel)); err != nil {
		return fmt.Errorf("LOG_LEVEL: %w", err)
	}
	slog.SetDefault(slog.New(slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{Level: level})))

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	pool, err := db.Connect(ctx, cfg.DatabaseURL, cfg.DatabaseMaxConns, cfg.DatabaseMinConns)
	if err != nil {
		return err
	}
	defer pool.Close()

	if len(os.Args) > 1 {
		if len(os.Args) != 3 || os.Args[1] != "migrate" {
			return errors.New("usage: server [migrate up|down|status]")
		}
		return db.Migrate(ctx, pool, os.Args[2])
	}

	rdb, err := redisx.New(cfg.RedisURL, cfg.RedisPoolSize)
	if err != nil {
		return err
	}
	defer rdb.Close()
	// Only rider routes need Redis, so an outage at boot must not stop orders and payments.
	if err := rdb.Ping(ctx).Err(); err != nil {
		slog.Warn("redis unreachable", "error", err)
	}

	// No WriteTimeout: it would cut off SSE streams.
	srv := &http.Server{
		Addr:              fmt.Sprintf(":%d", cfg.Port),
		Handler:           app.New(cfg, pool, rdb),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       15 * time.Second,
		IdleTimeout:       120 * time.Second,
		// Lets SSE streams end on shutdown instead of blocking it.
		BaseContext: func(net.Listener) context.Context {
			return dispatch.WithShutdown(context.Background(), ctx.Done())
		},
	}
	bgCtx, stopBackground := context.WithCancel(ctx)
	done := app.StartBackground(bgCtx, cfg, pool, rdb)
	// Runs before the deferred pool and Redis closes.
	defer func() {
		stopBackground()
		<-done
	}()

	errCh := make(chan error, 1)
	go func() { errCh <- srv.ListenAndServe() }()
	slog.Info("listening", "port", cfg.Port, "env", cfg.AppEnv)

	select {
	case err := <-errCh:
		return err
	case <-ctx.Done():
		shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()
		return srv.Shutdown(shutdownCtx)
	}
}
