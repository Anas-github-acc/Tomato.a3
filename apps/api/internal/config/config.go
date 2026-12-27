package config

import (
	"errors"
	"fmt"
	"strings"

	"github.com/caarlos0/env/v11"
)

type Config struct {
	AppEnv   string `env:"APP_ENV" envDefault:"development"`
	Port     int    `env:"PORT" envDefault:"8080"`
	LogLevel string `env:"LOG_LEVEL" envDefault:"info"`

	JWTSecret   string `env:"JWT_SECRET,required,notEmpty"`
	JWTIssuer   string `env:"JWT_ISSUER" envDefault:"tomato-live"`
	JWTTTLHours int    `env:"JWT_TTL_HOURS" envDefault:"24"`

	DatabaseURL      string `env:"DATABASE_URL,required,notEmpty"`
	DatabaseMaxConns int32  `env:"DATABASE_MAX_CONNS" envDefault:"20"`
	DatabaseMinConns int32  `env:"DATABASE_MIN_CONNS" envDefault:"2"`

	RedisURL      string `env:"REDIS_URL" envDefault:"redis://localhost:6379/0"`
	RedisPoolSize int    `env:"REDIS_POOL_SIZE" envDefault:"50"`

	H3Resolution              int     `env:"H3_RESOLUTION" envDefault:"9"`
	DispatchRadiusMeters      float64 `env:"DISPATCH_RADIUS_METERS" envDefault:"3000"`
	DispatchOfferTimeoutSec   int     `env:"DISPATCH_OFFER_TIMEOUT_SEC" envDefault:"30"`
	DispatchMaxAttempts       int     `env:"DISPATCH_MAX_ATTEMPTS" envDefault:"10"`
	DispatchWorkerConcurrency int     `env:"DISPATCH_WORKER_CONCURRENCY" envDefault:"64"`
	DispatchRetryDelaySec     int     `env:"DISPATCH_RETRY_DELAY_SEC" envDefault:"10"`
	RiderOfflineAfterSec      int     `env:"RIDER_OFFLINE_AFTER_SEC" envDefault:"60"`
	RiderPingSampleWindowSec  int     `env:"RIDER_PING_SAMPLE_WINDOW_SEC" envDefault:"30"`

	DispatchStream        string `env:"DISPATCH_STREAM" envDefault:"dispatch:ready"`
	DispatchConsumerGroup string `env:"DISPATCH_CONSUMER_GROUP" envDefault:"dispatchers"`
	DispatchDLQStream     string `env:"DISPATCH_DLQ_STREAM" envDefault:"dispatch:dlq"`

	PaymentWebhookSecret     string `env:"PAYMENT_WEBHOOK_SECRET" envDefault:"whsec_aiopen_r2_test"`
	PaymentWebhookMaxSkewSec int    `env:"PAYMENT_WEBHOOK_MAX_SKEW_SEC" envDefault:"300"`

	AIAPIKey            string `env:"AI_API_KEY"`
	AIModel             string `env:"AI_MODEL" envDefault:"grok-2-latest"`
	AIBaseURL           string `env:"AI_BASE_URL" envDefault:"https://api.x.ai/v1"`
	AISupportTimeoutSec int    `env:"AI_SUPPORT_TIMEOUT_SEC" envDefault:"15"`
	AISupportMaxTokens  int    `env:"AI_SUPPORT_MAX_TOKENS" envDefault:"1024"`

	// Deepgram powers the public homepage voice assistant's speech-to-text
	// (listen) and text-to-speech (speak). Empty keys disable those endpoints.
	DeepgramAPIKey          string `env:"DEEPGRAM_API_KEY"`
	DeepgramSTTModel        string `env:"DEEPGRAM_STT_MODEL" envDefault:"nova-2"`
	DeepgramTTSModel        string `env:"DEEPGRAM_TTS_MODEL" envDefault:"flux-yue-en"`
	DeepgramTTSSpeed        string `env:"DEEPGRAM_TTS_SPEED" envDefault:"1"`
	DeepgramTTSExpressivity string `env:"DEEPGRAM_TTS_EXPRESSIVITY" envDefault:"0"`

	SSEHeartbeatSec            int `env:"SSE_HEARTBEAT_SEC" envDefault:"15"`
	TrackingPublishIntervalSec int `env:"TRACKING_PUBLISH_INTERVAL_SEC" envDefault:"5"`

	EnableEvalHooks bool `env:"ENABLE_EVAL_HOOKS" envDefault:"false"`
	// Advances new orders straight to READY; for demos with no restaurant UI or payments.
	DemoAutoDispatch bool `env:"DEMO_AUTO_DISPATCH" envDefault:"false"`

	RateLimitPerMinPublic int `env:"RATE_LIMIT_PER_MIN_PUBLIC" envDefault:"60"`
	RateLimitPerMinAuth   int `env:"RATE_LIMIT_PER_MIN_AUTH" envDefault:"600"`

	CORSAllowedOrigins []string `env:"CORS_ALLOWED_ORIGINS" envSeparator:","`

	// Consumed by Terraform; listed so the struct mirrors .env.example.
	AWSRegion     string `env:"AWS_REGION"`
	ECSCluster    string `env:"ECS_CLUSTER"`
	ECRRepository string `env:"ECR_REPOSITORY"`
}

func Load() (Config, error) {
	cfg, err := env.ParseAs[Config]()
	if err != nil {
		return cfg, fmt.Errorf("config: %w", err)
	}
	if len(cfg.JWTSecret) < 32 {
		return cfg, errors.New("config: JWT_SECRET must be at least 32 characters")
	}
	// The sample secret is public, so tokens signed with it can be forged by anyone.
	if cfg.AppEnv == "production" && strings.HasPrefix(cfg.JWTSecret, "change-me") {
		return cfg, errors.New("config: JWT_SECRET must be changed in production")
	}
	if cfg.AppEnv == "development" && len(cfg.CORSAllowedOrigins) == 0 {
		cfg.CORSAllowedOrigins = []string{"http://localhost:3000", "http://127.0.0.1:3000"}
	}
	return cfg, nil
}
