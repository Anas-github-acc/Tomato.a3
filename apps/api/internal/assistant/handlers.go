package assistant

import (
	"errors"
	"io"
	"net/http"

	"github.com/go-chi/chi/v5"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/httpx"
)

type Handler struct {
	svc *Service
}

func NewHandler(svc *Service) *Handler {
	return &Handler{svc: svc}
}

// Routes mounts the public assistant endpoints. Shared middleware (e.g. a
// public rate limiter) is applied to every route.
func (h *Handler) Routes(r chi.Router, mw ...func(http.Handler) http.Handler) {
	r.Group(func(r chi.Router) {
		for _, m := range mw {
			r.Use(m)
		}
		r.Get("/api/assistant/capabilities", h.capabilities)
		r.Post("/api/assistant/ask", h.ask)
		r.Post("/api/assistant/stt", h.stt)
		r.Post("/api/assistant/tts", h.tts)
	})
}

func (h *Handler) capabilities(w http.ResponseWriter, _ *http.Request) {
	httpx.WriteJSON(w, http.StatusOK, map[string]bool{"voice": h.svc.Configured()})
}

type askRequest struct {
	Question string `json:"question" validate:"required,max=1000"`
}

func (h *Handler) ask(w http.ResponseWriter, r *http.Request) {
	var req askRequest
	if err := httpx.Decode(w, r, &req); err != nil {
		httpx.Fail(w, r, err)
		return
	}
	answer, err := h.svc.Ask(r.Context(), req.Question)
	if err != nil {
		httpx.Fail(w, r, err)
		return
	}
	httpx.WriteJSON(w, http.StatusOK, map[string]string{"answer": answer})
}

func (h *Handler) stt(w http.ResponseWriter, r *http.Request) {
	audio, err := io.ReadAll(http.MaxBytesReader(w, r.Body, maxAudioBytes))
	if err != nil {
		httpx.Fail(w, r, httpx.BadRequest("AUDIO_TOO_LARGE", "the audio clip is too large"))
		return
	}
	if len(audio) == 0 {
		httpx.Fail(w, r, httpx.BadRequest("VALIDATION_FAILED", "request body must contain audio"))
		return
	}
	transcript, err := h.svc.Transcribe(r.Context(), audio, r.Header.Get("Content-Type"))
	if err != nil {
		httpx.Fail(w, r, mapDeepgram(err))
		return
	}
	httpx.WriteJSON(w, http.StatusOK, map[string]string{"transcript": transcript})
}

type ttsRequest struct {
	Text string `json:"text" validate:"required,max=1000"`
}

func (h *Handler) tts(w http.ResponseWriter, r *http.Request) {
	var req ttsRequest
	if err := httpx.Decode(w, r, &req); err != nil {
		httpx.Fail(w, r, err)
		return
	}
	audio, contentType, err := h.svc.Speak(r.Context(), req.Text)
	if err != nil {
		httpx.Fail(w, r, mapDeepgram(err))
		return
	}
	w.Header().Set("Content-Type", contentType)
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write(audio)
}

// mapDeepgram turns the opaque proxy error into a client-safe 502; httpx.Errors
// pass through unchanged.
func mapDeepgram(err error) error {
	if errors.Is(err, errDeepgram) {
		return &httpx.Error{Status: http.StatusBadGateway, Code: "AI_UPSTREAM", Message: "the speech service is unavailable"}
	}
	return err
}
