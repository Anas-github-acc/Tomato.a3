// Package dispatch assigns riders to READY orders from a Redis Stream and serves
// offer acceptance, live tracking and ETAs.
//
// Keys: offer:<id> (JSON, source of truth for accepts), offer:order:<order_id>
// (one live offer per order), rider:offers:<rider_id>, rider:load:<rider_id>,
// accept:<offer_id> (wakes the waiting worker), tracking:order:<order_id> (pub/sub).
package dispatch
