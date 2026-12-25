package eval_test

import (
	"context"
	"testing"

	"github.com/google/uuid"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/auth"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/config"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/testutil"
)

func TestActors(t *testing.T) {
	e := testutil.New(t)
	a := e.Seed(4, 2, 3)
	if len(a.Riders) != 4 || len(a.Restaurants) != 2 || len(a.Customers) != 3 {
		t.Fatalf("counts = %d/%d/%d", len(a.Riders), len(a.Restaurants), len(a.Customers))
	}
	tokens := auth.NewTokens(e.Config.JWTSecret, e.Config.JWTIssuer, 0)

	check := func(actor testutil.Actor, role, profileQuery string) {
		t.Helper()
		claims, err := tokens.Verify(actor.Token)
		if err != nil || claims.Role != role {
			t.Fatalf("token for %s: %v %v", role, claims, err)
		}
		if profileQuery == "" {
			if actor.ID != claims.UserID.String() {
				t.Fatalf("customer id = %s, want user id", actor.ID)
			}
			return
		}
		if actor.ID == claims.UserID.String() {
			t.Fatalf("%s id is the user id, want profile id", role)
		}
		var owner uuid.UUID
		if err := e.Pool.QueryRow(context.Background(), profileQuery, actor.ID).Scan(&owner); err != nil || owner != claims.UserID {
			t.Fatalf("%s profile owner = %s, %v", role, owner, err)
		}
	}
	for _, r := range a.Riders {
		check(r, auth.RoleRider, `SELECT user_id FROM riders WHERE id = $1 AND capacity = 3 AND NOT is_online`)
	}
	for _, r := range a.Restaurants {
		check(r, auth.RoleRestaurant, `SELECT user_id FROM restaurants WHERE id = $1 AND lat = 12.9716`)
	}
	for _, c := range a.Customers {
		check(c, auth.RoleCustomer, "")
	}
}

func TestActorsValidation(t *testing.T) {
	e := testutil.New(t)
	status, body := e.Call("POST", "/api/eval/actors", "", `{"riders":-1,"near":{"lat":1,"lng":1}}`)
	e.Expect(400, "VALIDATION_FAILED", status, body)
	status, body = e.Call("POST", "/api/eval/actors", "", `{"riders":1}`)
	e.Expect(400, "VALIDATION_FAILED", status, body)
}

func TestActorsHiddenWhenDisabled(t *testing.T) {
	e := testutil.New(t, func(c *config.Config) { c.EnableEvalHooks = false })
	status, body := e.Call("POST", "/api/eval/actors", "", `{"riders":1,"near":{"lat":1,"lng":1}}`)
	e.Expect(404, "ROUTE_NOT_FOUND", status, body)
}
