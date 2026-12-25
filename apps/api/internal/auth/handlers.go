package auth

import (
	"context"
	"errors"
	"net/http"
	"strings"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
	"golang.org/x/crypto/bcrypt"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/httpx"
)

type Handler struct {
	pool   *pgxpool.Pool
	tokens *Tokens
}

func NewHandler(pool *pgxpool.Pool, tokens *Tokens) *Handler {
	return &Handler{pool: pool, tokens: tokens}
}

func (h *Handler) Routes(r chi.Router) {
	r.Post("/api/auth/register", h.register)
	r.Post("/api/auth/login", h.login)
}

type registerRequest struct {
	Email    string   `json:"email" validate:"required,email,max=254"`
	Password string   `json:"password" validate:"required,min=8,max=72"`
	Role     string   `json:"role" validate:"required,oneof=customer restaurant rider"`
	Name     string   `json:"name" validate:"required,max=200"`
	Phone    string   `json:"phone" validate:"max=32"`
	Lat      *float64 `json:"lat" validate:"required_if=Role restaurant,omitempty,gte=-90,lte=90"`
	Lng      *float64 `json:"lng" validate:"required_if=Role restaurant,omitempty,gte=-180,lte=180"`
	Capacity *int     `json:"capacity" validate:"omitempty,gte=1,lte=10"`
}

type loginRequest struct {
	Email    string `json:"email" validate:"required"`
	Password string `json:"password" validate:"required"`
}

type userResponse struct {
	ID    uuid.UUID `json:"id"`
	Email string    `json:"email"`
	Role  string    `json:"role"`
	Name  string    `json:"name"`
	// ProfileID is the restaurant or rider id used in resource paths.
	ProfileID *uuid.UUID `json:"profile_id,omitempty"`
}

type session struct {
	Token string       `json:"token"`
	User  userResponse `json:"user"`
}

func (h *Handler) register(w http.ResponseWriter, r *http.Request) {
	var req registerRequest
	if err := httpx.Decode(w, r, &req); err != nil {
		httpx.Fail(w, r, err)
		return
	}
	// bcrypt's limit is in bytes; the validator's max counts runes.
	if len(req.Password) > 72 {
		httpx.Fail(w, r, httpx.BadRequest("VALIDATION_FAILED", "password must be at most 72 bytes"))
		return
	}
	user, err := h.createUser(r.Context(), req)
	if err != nil {
		httpx.Fail(w, r, err)
		return
	}
	h.respond(w, r, http.StatusCreated, user)
}

func (h *Handler) createUser(ctx context.Context, req registerRequest) (userResponse, error) {
	user := userResponse{ID: uuid.New(), Email: strings.ToLower(req.Email), Role: req.Role, Name: req.Name}

	hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		return user, err
	}

	err = pgx.BeginFunc(ctx, h.pool, func(tx pgx.Tx) error {
		if _, err := tx.Exec(ctx,
			`INSERT INTO users (id, email, password_hash, role, name, phone) VALUES ($1, $2, $3, $4, $5, $6)`,
			user.ID, user.Email, string(hash), user.Role, user.Name, req.Phone,
		); err != nil {
			return err
		}
		switch req.Role {
		case RoleRestaurant:
			id := uuid.New()
			user.ProfileID = &id
			_, err := tx.Exec(ctx,
				`INSERT INTO restaurants (id, user_id, name, lat, lng) VALUES ($1, $2, $3, $4, $5)`,
				id, user.ID, req.Name, *req.Lat, *req.Lng)
			return err
		case RoleRider:
			id := uuid.New()
			user.ProfileID = &id
			capacity := 2
			if req.Capacity != nil {
				capacity = *req.Capacity
			}
			_, err := tx.Exec(ctx,
				`INSERT INTO riders (id, user_id, capacity) VALUES ($1, $2, $3)`, id, user.ID, capacity)
			return err
		}
		return nil
	})

	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) && pgErr.ConstraintName == "users_email_key" {
		return user, httpx.Conflict("EMAIL_TAKEN", "email is already registered")
	}
	return user, err
}

// Compared against for unknown emails so response time does not reveal which exist.
var dummyHash, _ = bcrypt.GenerateFromPassword([]byte("dummy-password"), bcrypt.DefaultCost)

func (h *Handler) login(w http.ResponseWriter, r *http.Request) {
	var req loginRequest
	if err := httpx.Decode(w, r, &req); err != nil {
		httpx.Fail(w, r, err)
		return
	}

	var user userResponse
	hash := string(dummyHash)
	err := h.pool.QueryRow(r.Context(), `
		SELECT u.id, u.email, u.role, u.name, u.password_hash, COALESCE(rs.id, rd.id)
		FROM users u
		LEFT JOIN restaurants rs ON rs.user_id = u.id
		LEFT JOIN riders rd ON rd.user_id = u.id
		WHERE u.email = $1`, strings.ToLower(req.Email),
	).Scan(&user.ID, &user.Email, &user.Role, &user.Name, &hash, &user.ProfileID)
	found := err == nil
	if err != nil && !errors.Is(err, pgx.ErrNoRows) {
		httpx.Fail(w, r, err)
		return
	}
	if bcrypt.CompareHashAndPassword([]byte(hash), []byte(req.Password)) != nil || !found {
		httpx.Fail(w, r, httpx.Unauthorized("INVALID_CREDENTIALS", "email or password is incorrect"))
		return
	}
	h.respond(w, r, http.StatusOK, user)
}

func (h *Handler) respond(w http.ResponseWriter, r *http.Request, status int, user userResponse) {
	token, err := h.tokens.Issue(user.ID, user.Role)
	if err != nil {
		httpx.Fail(w, r, err)
		return
	}
	httpx.WriteJSON(w, status, session{Token: token, User: user})
}
