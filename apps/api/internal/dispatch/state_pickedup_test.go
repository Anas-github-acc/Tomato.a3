package dispatch_test

import "testing"

func TestOnlyAssignedRiderMovesOrder(t *testing.T) {
	w := setup(t, 2)
	id := w.ready()
	assigned, other := w.a.Riders[0], w.a.Riders[1]

	status, body := w.move(id, assigned.Token, "PICKED_UP")
	w.Expect(403, "NOT_ASSIGNED_RIDER", status, body)

	w.exec(`UPDATE orders SET assigned_rider_id = $2 WHERE id = $1`, id, assigned.ID)
	status, body = w.move(id, other.Token, "PICKED_UP")
	w.Expect(403, "NOT_ASSIGNED_RIDER", status, body)
	status, body = w.move(id, assigned.Token, "PICKED_UP")
	w.Expect(200, "", status, body)
	status, body = w.move(id, other.Token, "DELIVERED")
	w.Expect(403, "NOT_ASSIGNED_RIDER", status, body)
	status, body = w.move(id, assigned.Token, "DELIVERED")
	w.Expect(200, "", status, body)
}
