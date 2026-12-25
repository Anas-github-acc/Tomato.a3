package geo

import (
	"slices"
	"testing"
)

func TestCellRoundTrip(t *testing.T) {
	p := LatLng{12.9716, 77.5946}
	cell := Cell(p, 9)
	center, err := CellLatLng(cell)
	if err != nil {
		t.Fatal(err)
	}
	if d := DistanceMeters(p, center); d > 300 {
		t.Fatalf("center is %.0fm away", d)
	}
	ring := KRing(cell, 1)
	if len(ring) != 7 || !slices.Contains(ring, cell) {
		t.Fatalf("ring = %v", ring)
	}
	if _, err := CellLatLng("nope"); err == nil {
		t.Fatal("want error for invalid cell")
	}
}

func TestDistance(t *testing.T) {
	// One degree of latitude is about 111.2 km.
	d := DistanceMeters(LatLng{0, 0}, LatLng{1, 0})
	if d < 111_000 || d > 111_400 {
		t.Fatalf("d = %f", d)
	}
}
