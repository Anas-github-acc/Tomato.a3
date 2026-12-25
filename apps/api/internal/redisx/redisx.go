package redisx

import (
	"fmt"

	"github.com/redis/go-redis/v9"
)

// New builds a client without dialing; a rediss:// URL enables TLS.
func New(url string, poolSize int) (*redis.Client, error) {
	opts, err := redis.ParseURL(url)
	if err != nil {
		return nil, fmt.Errorf("redis: parse url: %w", err)
	}
	opts.PoolSize = poolSize
	return redis.NewClient(opts), nil
}
