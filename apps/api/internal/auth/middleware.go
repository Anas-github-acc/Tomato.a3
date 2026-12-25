package auth

import (
	"context"
	"net/http"
	"slices"
	"strings"

	"github.com/google/uuid"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/httpx"
)

type AuthContext struct {
	UserID uuid.UUID
	Role   string
}

type ctxKey struct{}

// FromContext returns the caller; it is non-nil behind RequireRole.
func FromContext(ctx context.Context) *AuthContext {
	a, _ := ctx.Value(ctxKey{}).(*AuthContext)
	return a
}

// RequireRole admits requests whose bearer token carries one of roles.
// With no roles, any authenticated user is admitted.
func (t *Tokens) RequireRole(roles ...string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			scheme, token, ok := strings.Cut(r.Header.Get("Authorization"), " ")
			if !ok || !strings.EqualFold(scheme, "Bearer") {
				httpx.Fail(w, r, httpx.Unauthorized("UNAUTHORIZED", "missing bearer token"))
				return
			}
			a, err := t.Verify(strings.TrimSpace(token))
			if err != nil {
				httpx.Fail(w, r, httpx.Unauthorized("UNAUTHORIZED", "invalid or expired token"))
				return
			}
			if len(roles) > 0 && !slices.Contains(roles, a.Role) {
				httpx.Fail(w, r, httpx.Forbidden("FORBIDDEN", "your role cannot access this resource"))
				return
			}
			next.ServeHTTP(w, r.WithContext(context.WithValue(r.Context(), ctxKey{}, a)))
		})
	}
}
