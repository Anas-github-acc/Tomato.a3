package riders

import (
	"context"
	"encoding/json"
	"time"

	"github.com/redis/go-redis/v9"
)

const HeartbeatKey = "rider:heartbeat"

func LocKey(riderID string) string    { return "rider:loc:" + riderID }
func CellKey(cell string) string      { return "h3:" + cell }
func OffersKey(riderID string) string { return "rider:offers:" + riderID }

// A script, so concurrent pings for one rider cannot leave it in two cells.
// Returns 1 when the rider had no location, i.e. it is coming online.
var pingScript = redis.NewScript(`
local old = redis.call('HGET', KEYS[2], 'h3')
redis.call('ZADD', KEYS[1], ARGV[2], ARGV[1])
if old and old ~= ARGV[3] then redis.call('SREM', 'h3:' .. old, ARGV[1]) end
redis.call('SADD', KEYS[3], ARGV[1])
redis.call('HSET', KEYS[2], 'h3', ARGV[3], 'lat', ARGV[4], 'lng', ARGV[5],
  'heading', ARGV[6], 'speed', ARGV[7], 'updated_at', ARGV[2])
redis.call('PUBLISH', KEYS[2], ARGV[8])
if old then return 0 end
return 1
`)

// Re-checks the heartbeat so a ping that arrived after the scan wins.
var evictScript = redis.NewScript(`
local seen = redis.call('ZSCORE', KEYS[1], ARGV[1])
if seen and tonumber(seen) > tonumber(ARGV[2]) then return 0 end
local cell = redis.call('HGET', KEYS[2], 'h3')
if cell then redis.call('SREM', 'h3:' .. cell, ARGV[1]) end
redis.call('DEL', KEYS[2])
redis.call('ZREM', KEYS[1], ARGV[1])
return 1
`)

type ping struct {
	Lat     float64 `json:"lat"`
	Lng     float64 `json:"lng"`
	Heading float64 `json:"heading"`
	Speed   float64 `json:"speed_mps"`
	TS      int64   `json:"ts"`
}

func storePing(ctx context.Context, rdb redis.Scripter, riderID, cell string, p ping) (cameOnline bool, err error) {
	msg, err := json.Marshal(p)
	if err != nil {
		return false, err
	}
	n, err := pingScript.Run(ctx, rdb,
		[]string{HeartbeatKey, LocKey(riderID), CellKey(cell)},
		riderID, p.TS, cell, p.Lat, p.Lng, p.Heading, p.Speed, msg).Int()
	return n == 1, err
}

// evict removes the rider from Redis unless it has pinged after cutoff.
func evict(ctx context.Context, rdb redis.Scripter, riderID string, cutoff time.Time) (bool, error) {
	n, err := evictScript.Run(ctx, rdb,
		[]string{HeartbeatKey, LocKey(riderID)}, riderID, cutoff.Unix()).Int()
	return n == 1, err
}
