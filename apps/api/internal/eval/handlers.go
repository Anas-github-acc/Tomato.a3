// Package eval provides the test hooks used by automated graders.
package eval

import (
	"net/http"
	"strings"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"golang.org/x/crypto/bcrypt"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/auth"
	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/httpx"
)

const (
	defaultCapacity = 2
	evalPassword    = "tomato-eval-password"
)

// One hash for every actor: hashing per row would make seeding take minutes.
var passwordHash, _ = bcrypt.GenerateFromPassword([]byte(evalPassword), bcrypt.DefaultCost)

type Handler struct {
	pool   *pgxpool.Pool
	tokens *auth.Tokens
}

func NewHandler(pool *pgxpool.Pool, tokens *auth.Tokens) *Handler {
	return &Handler{pool: pool, tokens: tokens}
}

// Routes must only be mounted when eval hooks are enabled.
func (h *Handler) Routes(r chi.Router) {
	r.Post("/api/eval/actors", h.actors)
}

type actorsRequest struct {
	Riders      int `json:"riders" validate:"gte=0,lte=2000"`
	Restaurants int `json:"restaurants" validate:"gte=0,lte=2000"`
	Customers   int `json:"customers" validate:"gte=0,lte=2000"`
	Near        struct {
		Lat *float64 `json:"lat" validate:"required,gte=-90,lte=90"`
		Lng *float64 `json:"lng" validate:"required,gte=-180,lte=180"`
	} `json:"near"`
	RiderCapacity int `json:"rider_capacity" validate:"gte=0,lte=10"`
}

type actor struct {
	ID       uuid.UUID `json:"id"`
	Token    string    `json:"token"`
	Capacity int       `json:"capacity,omitempty"`
}

type actorsResponse struct {
	Riders      []actor `json:"riders"`
	Restaurants []actor `json:"restaurants"`
	Customers   []actor `json:"customers"`
}

func (h *Handler) actors(w http.ResponseWriter, r *http.Request) {
	var req actorsRequest
	if err := httpx.Decode(w, r, &req); err != nil {
		httpx.Fail(w, r, err)
		return
	}
	if req.RiderCapacity == 0 {
		req.RiderCapacity = defaultCapacity
	}

	batch := &pgx.Batch{}
	var issueErr error
	addUser := func(role string) (uuid.UUID, string) {
		id := uuid.New()
		short := strings.ReplaceAll(uuid.NewString(), "-", "")[:16]
		batch.Queue(`INSERT INTO users (id, email, password_hash, role, name) VALUES ($1, $2, $3, $4, $5)`,
			id, "tomato-eval-"+short+"@test.local", string(passwordHash), role, "Eval "+role)
		token, err := h.tokens.Issue(id, role)
		if err != nil {
			issueErr = err
		}
		return id, token
	}

	res := actorsResponse{Riders: []actor{}, Restaurants: []actor{}, Customers: []actor{}}
	for range req.Riders {
		userID, token := addUser(auth.RoleRider)
		id := uuid.New()
		batch.Queue(`INSERT INTO riders (id, user_id, capacity) VALUES ($1, $2, $3)`, id, userID, req.RiderCapacity)
		res.Riders = append(res.Riders, actor{ID: id, Token: token, Capacity: req.RiderCapacity})
	}
	for range req.Restaurants {
		userID, token := addUser(auth.RoleRestaurant)
		id := uuid.New()
		batch.Queue(`INSERT INTO restaurants (id, user_id, name, lat, lng) VALUES ($1, $2, $3, $4, $5)`,
			id, userID, "Eval restaurant", *req.Near.Lat, *req.Near.Lng)
		res.Restaurants = append(res.Restaurants, actor{ID: id, Token: token})
	}
	for range req.Customers {
		id, token := addUser(auth.RoleCustomer)
		res.Customers = append(res.Customers, actor{ID: id, Token: token})
	}
	if issueErr != nil {
		httpx.Fail(w, r, issueErr)
		return
	}

	if batch.Len() > 0 {
		err := pgx.BeginFunc(r.Context(), h.pool, func(tx pgx.Tx) error {
			return tx.SendBatch(r.Context(), batch).Close()
		})
		if err != nil {
			httpx.Fail(w, r, err)
			return
		}
	}
	httpx.WriteJSON(w, http.StatusOK, res)
}
