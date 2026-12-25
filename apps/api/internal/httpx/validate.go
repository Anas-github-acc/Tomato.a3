package httpx

import (
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"reflect"
	"strings"

	"github.com/go-playground/validator/v10"
)

const maxBodyBytes = 1 << 20

var validate = newValidator()

func newValidator() *validator.Validate {
	v := validator.New(validator.WithRequiredStructEnabled())
	// Report JSON field names, not Go ones.
	v.RegisterTagNameFunc(func(f reflect.StructField) string {
		name, _, _ := strings.Cut(f.Tag.Get("json"), ",")
		if name == "-" {
			return ""
		}
		return name
	})
	return v
}

// Decode reads a JSON body into dst and validates its struct tags.
func Decode(w http.ResponseWriter, r *http.Request, dst any) error {
	dec := json.NewDecoder(http.MaxBytesReader(w, r.Body, maxBodyBytes))
	if err := dec.Decode(dst); err != nil {
		return BadRequest("INVALID_JSON", "request body is not valid JSON for this endpoint")
	}
	if _, err := dec.Token(); err != io.EOF {
		return BadRequest("INVALID_JSON", "request body must contain a single JSON value")
	}

	err := validate.Struct(dst)
	var fields validator.ValidationErrors
	if errors.As(err, &fields) {
		details := map[string]any{}
		for _, f := range fields {
			_, path, _ := strings.Cut(f.Namespace(), ".")
			details[path] = f.Tag()
		}
		e := BadRequest("VALIDATION_FAILED", "request validation failed")
		e.Details = details
		return e
	}
	return err
}
