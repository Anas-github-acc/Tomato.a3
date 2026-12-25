// Package riders owns location ingestion and online/offline tracking.
//
// Redis layout (single node; scripts derive cell keys, so not cluster safe):
//
//	rider:heartbeat      ZSET  rider id scored by last ping (unix seconds)
//	rider:loc:<id>       HASH  lat lng h3 heading speed updated_at
//	h3:<cell>            SET   rider ids currently in the cell
//	rider:offers:<id>    HASH  offer id -> order id
//
// Each ping is also published on the pub/sub channel rider:loc:<id>.
package riders
