package main

import (
	"context"
	"fmt"
	"strings"
	"sync"
	"time"
)

type tracked struct {
	token                                    string
	status                                   string
	createdAt, readyAt, assignedAt, delivery time.Time
}

type metrics struct {
	mu       sync.Mutex
	orders   map[string]*tracked
	assigned map[string]string // order id -> first rider seen holding it
	doubled  map[string]bool
	overfull map[string]bool
	failures int
	samples  []string
}

func newMetrics() *metrics {
	return &metrics{orders: map[string]*tracked{}, assigned: map[string]string{},
		doubled: map[string]bool{}, overfull: map[string]bool{}}
}

func (m *metrics) created(id, token string, at time.Time) {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.orders[id] = &tracked{token: token, status: "PLACED", createdAt: at}
}

func (m *metrics) ready(id string) {
	m.mu.Lock()
	defer m.mu.Unlock()
	if o := m.orders[id]; o != nil {
		o.readyAt = time.Now()
	}
}

// assign must be called with mu held.
func (m *metrics) assign(orderID, riderID string) {
	first, seen := m.assigned[orderID]
	if !seen {
		m.assigned[orderID] = riderID
	} else if first != riderID {
		m.doubled[orderID] = true
	}
}

func (m *metrics) accepted(orderID, riderID string, over bool) {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.assign(orderID, riderID)
	if over {
		m.overfull[riderID] = true
	}
	// Orders left over from earlier runs are not in the map and are not timed.
	if o := m.orders[orderID]; o != nil && o.assignedAt.IsZero() {
		o.assignedAt = time.Now()
	}
}

func (m *metrics) delivered(id string) {
	m.mu.Lock()
	defer m.mu.Unlock()
	if o := m.orders[id]; o != nil {
		o.delivery = time.Now()
	}
}

func (m *metrics) failure(msg string) {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.failures++
	if len(m.samples) < 5 {
		m.samples = append(m.samples, msg)
	}
}

// poll refreshes unfinished orders and checks that no assignment ever changes.
func (m *metrics) poll(ctx context.Context, a *api) {
	m.mu.Lock()
	pending := map[string]string{}
	for id, o := range m.orders {
		if o.status != "DELIVERED" && o.status != "CANCELLED" {
			pending[id] = o.token
		}
	}
	m.mu.Unlock()

	var wg sync.WaitGroup
	slots := make(chan struct{}, 20)
	for id, token := range pending {
		slots <- struct{}{}
		wg.Add(1)
		go func() {
			defer func() { <-slots; wg.Done() }()
			got, err := a.order(ctx, id, token)
			if err != nil {
				return
			}
			m.mu.Lock()
			defer m.mu.Unlock()
			m.orders[id].status = got.Status
			if got.AssignedRiderID != nil {
				m.assign(id, *got.AssignedRiderID)
			}
		}()
	}
	wg.Wait()
}

// counts must be called with mu held.
func (m *metrics) counts() map[string]int {
	c := map[string]int{}
	for _, o := range m.orders {
		c[o.status]++
	}
	return c
}

func (m *metrics) progress() string {
	m.mu.Lock()
	defer m.mu.Unlock()
	c := m.counts()
	parts := []string{fmt.Sprintf("orders=%d", len(m.orders))}
	for _, s := range []string{"PLACED", "ACCEPTED", "READY", "PICKED_UP", "DELIVERED", "CANCELLED"} {
		if c[s] > 0 {
			parts = append(parts, fmt.Sprintf("%s=%d", s, c[s]))
		}
	}
	return strings.Join(append(parts, fmt.Sprintf("errors=%d", m.failures)), " ")
}

func (m *metrics) settled() bool {
	m.mu.Lock()
	defer m.mu.Unlock()
	c := m.counts()
	return c["DELIVERED"]+c["CANCELLED"] == len(m.orders)
}

func (m *metrics) summary() bool {
	m.mu.Lock()
	defer m.mu.Unlock()

	var assign, deliver []time.Duration
	for _, o := range m.orders {
		if !o.assignedAt.IsZero() && !o.readyAt.IsZero() {
			assign = append(assign, o.assignedAt.Sub(o.readyAt))
		}
		if !o.delivery.IsZero() {
			deliver = append(deliver, o.delivery.Sub(o.createdAt))
		}
	}
	average := func(list []time.Duration, format func(time.Duration) string) string {
		if len(list) == 0 {
			return "n/a"
		}
		var sum time.Duration
		for _, d := range list {
			sum += d
		}
		return format(sum / time.Duration(len(list)))
	}
	mark := func(n int) string {
		if n == 0 {
			return "✅"
		}
		return "❌"
	}

	c := m.counts()
	total, done := len(m.orders), c["DELIVERED"]
	percent := 0
	if total > 0 {
		percent = done * 100 / total
	}
	fmt.Println("\nSimulation complete.")
	fmt.Printf(" Orders created:       %d\n", total)
	fmt.Printf(" Delivered:            %d  (%d%%)\n", done, percent)
	fmt.Printf(" Still in flight:      %d\n", total-done-c["CANCELLED"])
	fmt.Printf(" Avg assign latency:   %s\n", average(assign, func(d time.Duration) string { return fmt.Sprintf("%.1fs", d.Seconds()) }))
	fmt.Printf(" Avg delivery time:    %s\n", average(deliver, func(d time.Duration) string { return fmt.Sprintf("%.0fs", d.Seconds()) }))
	fmt.Printf(" Double assignments:   %d   %s\n", len(m.doubled), mark(len(m.doubled)))
	fmt.Printf(" Over-capacity riders: %d   %s\n", len(m.overfull), mark(len(m.overfull)))
	fmt.Printf(" Request errors:       %d\n", m.failures)
	for _, s := range m.samples {
		fmt.Println("   -", s)
	}
	return total > 0 && len(m.doubled) == 0 && len(m.overfull) == 0
}
