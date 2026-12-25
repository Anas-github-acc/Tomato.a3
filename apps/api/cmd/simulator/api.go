package main

import (
	"bytes"
	"context"
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strconv"
	"strings"
	"time"
)

type actor struct {
	ID    string `json:"id"`
	Token string `json:"token"`
}

type actors struct {
	Riders      []actor `json:"riders"`
	Restaurants []actor `json:"restaurants"`
	Customers   []actor `json:"customers"`
}

type order struct {
	ID              string  `json:"id"`
	Status          string  `json:"status"`
	AssignedRiderID *string `json:"assigned_rider_id"`
	PickupLat       float64 `json:"pickup_lat"`
	PickupLng       float64 `json:"pickup_lng"`
	DropLat         float64 `json:"drop_lat"`
	DropLng         float64 `json:"drop_lng"`
}

type api struct {
	base string
	http *http.Client
	m    *metrics
}

func newAPI(base string, m *metrics) *api {
	t := http.DefaultTransport.(*http.Transport).Clone()
	t.MaxIdleConns, t.MaxIdleConnsPerHost = 512, 512
	return &api{base: strings.TrimRight(base, "/"), http: &http.Client{Transport: t, Timeout: 30 * time.Second}, m: m}
}

// call returns status 0 when no response arrived. A 2xx body is decoded into out.
func (a *api) call(ctx context.Context, method, path, token string, body []byte, out any, headers ...string) (int, error) {
	req, err := http.NewRequestWithContext(ctx, method, a.base+path, bytes.NewReader(body))
	if err != nil {
		return 0, err
	}
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	if body != nil {
		req.Header.Set("Content-Type", "application/json")
	}
	for i := 0; i+1 < len(headers); i += 2 {
		req.Header.Set(headers[i], headers[i+1])
	}
	res, err := a.http.Do(req)
	if err != nil {
		if ctx.Err() == nil {
			a.m.failure(method + " " + err.Error())
		}
		return 0, err
	}
	defer res.Body.Close()
	raw, err := io.ReadAll(res.Body)
	if err != nil {
		return 0, err
	}
	if res.StatusCode >= 300 {
		err = fmt.Errorf("%s %s: %d %s", method, path, res.StatusCode, bytes.TrimSpace(raw))
		if res.StatusCode >= 500 {
			a.m.failure(err.Error())
		}
		return res.StatusCode, err
	}
	if out != nil {
		err = json.Unmarshal(raw, out)
	}
	return res.StatusCode, err
}

func (a *api) post(ctx context.Context, path, token string, in, out any, headers ...string) (int, error) {
	body, err := json.Marshal(in)
	if err != nil {
		return 0, err
	}
	return a.call(ctx, http.MethodPost, path, token, body, out, headers...)
}

func (a *api) seed(ctx context.Context, o options) (actors, error) {
	var out actors
	_, err := a.post(ctx, "/api/eval/actors", "", map[string]any{
		"riders": o.riders, "restaurants": o.restaurants, "customers": o.customers,
		"near": o.center, "rider_capacity": o.capacity,
	}, &out)
	return out, err
}

func (a *api) order(ctx context.Context, id, token string) (order, error) {
	var out order
	_, err := a.call(ctx, http.MethodGet, "/api/orders/"+id, token, nil, &out)
	return out, err
}

func (a *api) status(ctx context.Context, id, token, status string) (int, error) {
	return a.post(ctx, "/api/orders/"+id+"/status", token, map[string]string{"status": status}, nil)
}

func (a *api) pay(ctx context.Context, orderID string, amount float64, secret string) error {
	body, err := json.Marshal(map[string]any{
		"id": "evt_" + randomID(), "type": "payment.succeeded",
		"data": map[string]any{"order_id": orderID, "amount": amount},
	})
	if err != nil {
		return err
	}
	ts := strconv.FormatInt(time.Now().Unix(), 10)
	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write([]byte(ts + "."))
	mac.Write(body)
	_, err = a.call(ctx, http.MethodPost, "/api/payments/webhook", "", body, nil,
		"X-Signature", "t="+ts+",v1="+hex.EncodeToString(mac.Sum(nil)))
	return err
}

func randomID() string {
	b := make([]byte, 16)
	_, _ = rand.Read(b)
	return hex.EncodeToString(b)
}
