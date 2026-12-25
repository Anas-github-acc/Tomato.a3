package httpx

import (
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"
)

// Error is an application error that maps directly onto the error envelope.
type Error struct {
	Status  int
	Code    string
	Message string
	Details map[string]any
}

func (e *Error) Error() string { return e.Code + ": " + e.Message }

func newError(status int, code, msg string) *Error {
	return &Error{Status: status, Code: code, Message: msg}
}

func BadRequest(code, msg string) *Error {
	return newError(http.StatusBadRequest, code, msg)
}

func Unauthorized(code, msg string) *Error {
	return newError(http.StatusUnauthorized, code, msg)
}

func Forbidden(code, msg string) *Error {
	return newError(http.StatusForbidden, code, msg)
}

func NotFound(code, msg string) *Error {
	return newError(http.StatusNotFound, code, msg)
}

func Conflict(code, msg string) *Error {
	return newError(http.StatusConflict, code, msg)
}

func Unprocessable(code, msg string) *Error {
	return newError(http.StatusUnprocessableEntity, code, msg)
}

func Internal() *Error {
	return newError(http.StatusInternalServerError, "INTERNAL", "internal server error")
}

type errorBody struct {
	Code    string         `json:"code"`
	Message string         `json:"message"`
	Details map[string]any `json:"details"`
}

func WriteJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	if err := json.NewEncoder(w).Encode(v); err != nil {
		slog.Warn("write response", "error", err)
	}
}

func WriteError(w http.ResponseWriter, status int, code, msg string, details map[string]any) {
	if details == nil {
		details = map[string]any{}
	}
	WriteJSON(w, status, map[string]errorBody{"error": {Code: code, Message: msg, Details: details}})
}

// Fail writes err as an envelope. Anything that is not an *Error is logged and
// hidden behind a generic 500 so internals never leak to clients.
func Fail(w http.ResponseWriter, r *http.Request, err error) {
	var e *Error
	if !errors.As(err, &e) {
		slog.ErrorContext(r.Context(), "request failed", "method", r.Method, "path", r.URL.Path, "error", err)
		e = Internal()
	}
	WriteError(w, e.Status, e.Code, e.Message, e.Details)
}
