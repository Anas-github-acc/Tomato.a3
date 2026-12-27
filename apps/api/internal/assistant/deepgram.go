package assistant

import (
	"bytes"
	"context"
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"net/url"
	"strings"
	"time"
)

const (
	deepgramListen  = "https://api.deepgram.com/v1/listen"
	deepgramSpeakV1 = "https://api.deepgram.com/v1/speak"
	deepgramSpeakV2 = "https://api.deepgram.com/v2/speak"
	// Cap proxied audio so a client can't stream unbounded bytes through us.
	maxAudioBytes = 12 << 20 // 12 MiB
	maxTTSChars   = 1000
)

// Configured reports whether speech features are enabled (a key is present).
func (s *Service) Configured() bool { return s.dgAPIKey != "" && s.dgAPIKey != "CHANGE_ME" }

// Transcribe sends raw audio bytes to Deepgram and returns the transcript.
// contentType is the browser's recording MIME (e.g. audio/webm).
func (s *Service) Transcribe(ctx context.Context, audio []byte, contentType string) (string, error) {
	if !s.Configured() {
		return "", errUnavailable
	}
	ctx, cancel := context.WithTimeout(ctx, 30*time.Second)
	defer cancel()

	q := url.Values{}
	model := s.dgSTTModel
	if model == "" {
		model = "nova-2"
	}
	q.Set("model", model)
	q.Set("smart_format", "true")
	q.Set("punctuate", "true")

	if contentType == "" {
		contentType = "audio/webm"
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, deepgramListen+"?"+q.Encode(), bytes.NewReader(audio))
	if err != nil {
		return "", errDeepgram
	}
	req.Header.Set("Authorization", "Token "+s.dgAPIKey)
	req.Header.Set("Content-Type", contentType)

	res, err := s.http.Do(req)
	if err != nil {
		slog.ErrorContext(ctx, "deepgram stt", "error", err)
		return "", errDeepgram
	}
	defer res.Body.Close()
	if res.StatusCode != http.StatusOK {
		detail, _ := io.ReadAll(io.LimitReader(res.Body, 2048))
		slog.ErrorContext(ctx, "deepgram stt", "status", res.StatusCode, "detail", string(detail))
		return "", errDeepgram
	}

	var out struct {
		Results struct {
			Channels []struct {
				Alternatives []struct {
					Transcript string `json:"transcript"`
				} `json:"alternatives"`
			} `json:"channels"`
		} `json:"results"`
	}
	if err := json.NewDecoder(io.LimitReader(res.Body, 4<<20)).Decode(&out); err != nil {
		return "", errDeepgram
	}
	if len(out.Results.Channels) == 0 || len(out.Results.Channels[0].Alternatives) == 0 {
		return "", nil
	}
	return strings.TrimSpace(out.Results.Channels[0].Alternatives[0].Transcript), nil
}

// Speak turns text into spoken MP3 audio via Deepgram. Flux models use /v2/speak
// with speed and expressivity; Aura models use /v1/speak with encoding=mp3.
func (s *Service) Speak(ctx context.Context, text string) ([]byte, string, error) {
	if !s.Configured() {
		return nil, "", errUnavailable
	}
	if len(text) > maxTTSChars {
		text = text[:maxTTSChars]
	}
	ctx, cancel := context.WithTimeout(ctx, 30*time.Second)
	defer cancel()

	q := url.Values{}
	model := s.dgTTSModel
	if model == "" {
		model = "flux-yue-en"
	}
	q.Set("model", model)

	endpoint := deepgramSpeakV1
	if strings.HasPrefix(model, "flux-") {
		endpoint = deepgramSpeakV2
		speed := s.dgTTSSpeed
		if speed == "" {
			speed = "1"
		}
		expressivity := s.dgTTSExpressivity
		if expressivity == "" {
			expressivity = "0"
		}
		q.Set("speed", speed)
		q.Set("expressivity", expressivity)
	} else {
		q.Set("encoding", "mp3")
	}

	body, _ := json.Marshal(map[string]string{"text": text})
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint+"?"+q.Encode(), bytes.NewReader(body))
	if err != nil {
		return nil, "", errDeepgram
	}
	req.Header.Set("Authorization", "Token "+s.dgAPIKey)
	req.Header.Set("Content-Type", "application/json")

	res, err := s.http.Do(req)
	if err != nil {
		slog.ErrorContext(ctx, "deepgram tts", "error", err)
		return nil, "", errDeepgram
	}
	defer res.Body.Close()
	if res.StatusCode != http.StatusOK {
		detail, _ := io.ReadAll(io.LimitReader(res.Body, 2048))
		slog.ErrorContext(ctx, "deepgram tts", "status", res.StatusCode, "detail", string(detail))
		return nil, "", errDeepgram
	}

	audio, err := io.ReadAll(io.LimitReader(res.Body, maxAudioBytes))
	if err != nil {
		return nil, "", errDeepgram
	}
	ct := res.Header.Get("Content-Type")
	if ct == "" {
		ct = "audio/mpeg"
	}
	return audio, ct, nil
}
