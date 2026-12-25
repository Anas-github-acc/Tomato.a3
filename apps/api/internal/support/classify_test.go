package support

import (
	"testing"
	"time"

	"github.com/Anas-github-acc/Tomato.a3/apps/api/internal/orders"
)

func TestClassify(t *testing.T) {
	now := time.Now()
	ago := func(d time.Duration) *time.Time { x := now.Add(-d); return &x }
	rider := "r1"
	tests := []struct {
		name string
		in   orderView
		want string
	}{
		{"placed unpaid", orderView{Status: orders.StatusPlaced, PlacedAt: *ago(time.Minute)}, "AWAITING_PAYMENT"},
		{"placed recent", orderView{Status: orders.StatusPlaced, Paid: true, PlacedAt: *ago(time.Minute)}, "PREPARING"},
		{"placed ignored", orderView{Status: orders.StatusPlaced, Paid: true, PlacedAt: *ago(11 * time.Minute)}, "RESTAURANT_SLOW"},
		{"accepted recent", orderView{Status: orders.StatusAccepted, AcceptedAt: ago(5 * time.Minute)}, "PREPARING"},
		{"accepted 15m", orderView{Status: orders.StatusAccepted, AcceptedAt: ago(15 * time.Minute)}, "PREPARING"},
		{"accepted slow", orderView{Status: orders.StatusAccepted, AcceptedAt: ago(21 * time.Minute)}, "RESTAURANT_SLOW"},
		{"ready fresh", orderView{Status: orders.StatusReady, ReadyAt: ago(59 * time.Second)}, "NO_RIDER_YET"},
		{"ready waiting", orderView{Status: orders.StatusReady, ReadyAt: ago(60 * time.Second)}, "DISPATCH_STRUGGLING"},
		{"ready assigned", orderView{Status: orders.StatusReady, ReadyAt: ago(time.Hour), AssignedRiderID: &rider}, "RIDER_EN_ROUTE_TO_PICKUP"},
		{"picked up", orderView{Status: orders.StatusPickedUp}, "RIDER_EN_ROUTE_TO_CUSTOMER"},
		{"delivered", orderView{Status: orders.StatusDelivered}, "DELIVERED"},
		{"cancelled", orderView{Status: orders.StatusCancelled}, "CANCELLED"},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got := Classify(tt.in, now)
			if got.Code != tt.want || got.Human == "" {
				t.Fatalf("got %+v, want code %s", got, tt.want)
			}
		})
	}
}
