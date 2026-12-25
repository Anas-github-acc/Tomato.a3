package dispatch

import (
	"cmp"
	"context"
	"errors"
	"math"
	"slices"
	"strconv"
	"time"

	"github.com/google/uuid"
	"github.com/redis/go-redis/v9"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/geo"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/riders"
)

// maxRings bounds one search to 1261 cells. It covers 3 km at resolution 9
// (about 13 rings); finer resolutions or larger radii are silently truncated.
const maxRings = 20

type Candidate struct {
	RiderID   string
	Position  geo.LatLng
	DistanceM float64
}

// rings returns how many k-ring steps cover radiusM around cell.
func rings(cell string, radiusM float64) int {
	center, err := geo.CellLatLng(cell)
	if err != nil {
		return 0
	}
	for _, n := range geo.KRing(cell, 1) {
		if n == cell {
			continue
		}
		ll, err := geo.CellLatLng(n)
		if err != nil {
			break
		}
		// A k-disk's inscribed radius grows by sqrt(3)/2 of the center spacing per ring.
		step := geo.DistanceMeters(center, ll) * math.Sqrt(3) / 2
		return min(maxRings, int(math.Ceil(radiusM/step))+1)
	}
	return maxRings
}

// FindCandidates returns online riders with spare capacity within radiusM of
// pickup, nearest first. Outstanding offers count against capacity so that
// parallel orders spread out; the accept path is what actually enforces it.
func (d *Dispatcher) FindCandidates(ctx context.Context, pickup geo.LatLng, radiusM float64, exclude []string) ([]Candidate, error) {
	center := geo.Cell(pickup, d.cfg.H3Resolution)
	cells := geo.KRing(center, rings(center, radiusM))

	pipe := d.rdb.Pipeline()
	members := make([]*redis.StringSliceCmd, len(cells))
	for i, c := range cells {
		members[i] = pipe.SMembers(ctx, riders.CellKey(c))
	}
	if _, err := pipe.Exec(ctx); err != nil {
		return nil, err
	}

	seen := map[string]bool{}
	for _, id := range exclude {
		seen[id] = true
	}
	var ids []uuid.UUID
	for _, m := range members {
		for _, s := range m.Val() {
			if seen[s] {
				continue
			}
			seen[s] = true
			if id, err := uuid.Parse(s); err == nil {
				ids = append(ids, id)
			}
		}
	}
	if len(ids) == 0 {
		return nil, nil
	}

	rows, err := d.pool.Query(ctx, `SELECT id, capacity FROM riders WHERE id = ANY($1)`, ids)
	if err != nil {
		return nil, err
	}
	capacity := map[string]int{}
	var id uuid.UUID
	var cp int
	for rows.Next() {
		if err := rows.Scan(&id, &cp); err != nil {
			rows.Close()
			return nil, err
		}
		capacity[id.String()] = cp
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	type lookup struct {
		loc    *redis.SliceCmd
		seenAt *redis.FloatCmd
		load   *redis.StringCmd
		offers *redis.IntCmd
	}
	pipe = d.rdb.Pipeline()
	lookups := make(map[string]lookup, len(capacity))
	for rider := range capacity {
		lookups[rider] = lookup{
			loc:    pipe.HMGet(ctx, riders.LocKey(rider), "lat", "lng"),
			seenAt: pipe.ZScore(ctx, riders.HeartbeatKey, rider),
			load:   pipe.Get(ctx, loadKey(rider)),
			offers: pipe.HLen(ctx, riders.OffersKey(rider)),
		}
	}
	if _, err := pipe.Exec(ctx); err != nil && !errors.Is(err, redis.Nil) {
		return nil, err
	}

	cutoff := float64(time.Now().Add(-time.Duration(d.cfg.RiderOfflineAfterSec) * time.Second).Unix())
	var out []Candidate
	for rider, l := range lookups {
		if ts, err := l.seenAt.Result(); err != nil || ts < cutoff {
			continue
		}
		load, _ := l.load.Int()
		if load+int(l.offers.Val()) >= capacity[rider] {
			continue
		}
		pos, ok := parsePosition(l.loc.Val())
		if !ok {
			continue
		}
		if dist := geo.DistanceMeters(pos, pickup); dist <= radiusM {
			out = append(out, Candidate{RiderID: rider, Position: pos, DistanceM: dist})
		}
	}
	slices.SortFunc(out, func(a, b Candidate) int {
		return cmp.Or(cmp.Compare(a.DistanceM, b.DistanceM), cmp.Compare(a.RiderID, b.RiderID))
	})
	return out, nil
}

func parsePosition(v []any) (geo.LatLng, bool) {
	if len(v) != 2 {
		return geo.LatLng{}, false
	}
	lat, ok1 := v[0].(string)
	lng, ok2 := v[1].(string)
	if !ok1 || !ok2 {
		return geo.LatLng{}, false
	}
	a, err1 := strconv.ParseFloat(lat, 64)
	b, err2 := strconv.ParseFloat(lng, 64)
	return geo.LatLng{Lat: a, Lng: b}, err1 == nil && err2 == nil
}
