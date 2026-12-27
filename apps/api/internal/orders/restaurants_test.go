package orders_test

import (
	"context"
	"testing"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/testutil"
)

func TestListRestaurantsIsPublic(t *testing.T) {
	e := testutil.New(t)
	id := e.Seed(0, 1, 0).Restaurants[0].ID
	// "!" sorts first, keeping the row inside the 200 cap on a well-used database.
	name := "! " + id
	if _, err := e.Pool.Exec(context.Background(), `UPDATE restaurants SET name = $2 WHERE id = $1`, id, name); err != nil {
		t.Fatal(err)
	}

	status, out := e.Call("GET", "/api/restaurants", "", "")
	e.Expect(200, "", status, out)
	list, _ := out["restaurants"].([]any)
	for _, item := range list {
		if r, _ := item.(map[string]any); r["id"] == id {
			if r["name"] != name || r["lat"] == nil || r["lng"] == nil {
				t.Fatalf("restaurant = %v", r)
			}
			return
		}
	}
	t.Fatalf("restaurant %s missing from %v", id, out)
}
