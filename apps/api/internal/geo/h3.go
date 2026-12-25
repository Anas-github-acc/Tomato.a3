// Package geo wraps H3 indexing and distance math.
package geo

import (
	"fmt"
	"math"

	"github.com/uber/h3-go/v4"
)

const earthRadiusMeters = 6371008.8

type LatLng struct {
	Lat, Lng float64
}

// Cell returns the H3 index of p as a hex string, or "" for invalid input.
func Cell(p LatLng, res int) string {
	c, err := h3.LatLngToCell(h3.NewLatLng(p.Lat, p.Lng), res)
	if err != nil {
		return ""
	}
	return c.String()
}

func parse(cell string) (h3.Cell, error) {
	c := h3.Cell(h3.IndexFromString(cell))
	if !c.IsValid() {
		return 0, fmt.Errorf("geo: invalid h3 cell %q", cell)
	}
	return c, nil
}

// CellLatLng returns the center of cell.
func CellLatLng(cell string) (LatLng, error) {
	c, err := parse(cell)
	if err != nil {
		return LatLng{}, err
	}
	ll, err := h3.CellToLatLng(c)
	if err != nil {
		return LatLng{}, err
	}
	return LatLng{Lat: ll.Lat, Lng: ll.Lng}, nil
}

// KRing returns cell and its neighbors within k steps, or nil for an invalid cell.
func KRing(cell string, k int) []string {
	c, err := parse(cell)
	if err != nil {
		return nil
	}
	disk, err := h3.GridDisk(c, k)
	if err != nil {
		return nil
	}
	out := make([]string, len(disk))
	for i, d := range disk {
		out[i] = d.String()
	}
	return out
}

// DistanceMeters is the haversine distance.
func DistanceMeters(a, b LatLng) float64 {
	const rad = math.Pi / 180
	dLat := (b.Lat - a.Lat) * rad
	dLng := (b.Lng - a.Lng) * rad
	h := math.Pow(math.Sin(dLat/2), 2) +
		math.Cos(a.Lat*rad)*math.Cos(b.Lat*rad)*math.Pow(math.Sin(dLng/2), 2)
	return 2 * earthRadiusMeters * math.Asin(math.Min(1, math.Sqrt(h)))
}
