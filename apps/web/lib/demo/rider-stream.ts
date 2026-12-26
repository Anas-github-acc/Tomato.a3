import type { LngLat } from "@/lib/types/order";
import type {
  ActiveDelivery,
  DispatchOffer,
  RiderStats,
} from "@/lib/types/rider";
import { lineLength, pointAtDistance, routeViaStreets } from "@/lib/route";

const RIDER_HOME: LngLat = [-122.4217, 37.7620];

const CANDIDATES: Omit<DispatchOffer, "id" | "expiresAtMs">[] = [
  {
    orderId: "A7F3-21",
    restaurant: {
      name: "Taquería Vallarta",
      address: "3033 24th St",
      coord: [-122.4192, 37.7606],
    },
    dropoff: { address: "4127 Castro St · Apt 3", coord: [-122.4252, 37.7651] },
    pickupDistanceM: 420,
    totalDistanceM: 1850,
    payoutCents: 840,
    bonusCents: 150,
    itemCount: 4,
  },
  {
    orderId: "B9C2-07",
    restaurant: {
      name: "Rintaro",
      address: "82 14th St",
      coord: [-122.4199, 37.7684],
    },
    dropoff: { address: "1620 Folsom St", coord: [-122.4151, 37.7701] },
    pickupDistanceM: 680,
    totalDistanceM: 2100,
    payoutCents: 920,
    bonusCents: 0,
    itemCount: 2,
  },
  {
    orderId: "C4D8-44",
    restaurant: {
      name: "Al's Place",
      address: "1499 Valencia St",
      coord: [-122.4215, 37.7498],
    },
    dropoff: { address: "88 Guerrero St", coord: [-122.4249, 37.7704] },
    pickupDistanceM: 1240,
    totalDistanceM: 3100,
    payoutCents: 1180,
    bonusCents: 200,
    itemCount: 3,
  },
  {
    orderId: "D1E5-02",
    restaurant: {
      name: "Nopalito",
      address: "306 Broderick St",
      coord: [-122.4382, 37.7742],
    },
    dropoff: { address: "1435 Fell St", coord: [-122.4428, 37.7726] },
    pickupDistanceM: 900,
    totalDistanceM: 1500,
    payoutCents: 760,
    bonusCents: 0,
    itemCount: 2,
  },
];

export function getInitialRiderStats(): RiderStats {
  return {
    shiftEarningsCents: 4280,
    shiftDeliveries: 4,
    shiftSeconds: 2 * 3600 + 14 * 60,
    acceptanceRate: 0.91,
  };
}

export function riderHome(): LngLat {
  return RIDER_HOME;
}

let seq = 1;

function makeOffer(): DispatchOffer {
  const base = CANDIDATES[Math.floor(Math.random() * CANDIDATES.length)];
  return {
    ...base,
    id: `off_${Date.now().toString(36)}_${seq++}`,
    expiresAtMs: Date.now() + 22_000,
  };
}

/** Subscribe to synthetic offer stream. onOffer fires with a new offer every ~12-18s while online. */
export function subscribeOfferStream(
  onOffer: (offer: DispatchOffer) => void,
): () => void {
  let cancelled = false;
  let timeout: number | null = null;

  const schedule = () => {
    if (cancelled) return;
    const delay = 2000 + Math.random() * 6000; // first one fast, then random
    timeout = window.setTimeout(() => {
      if (cancelled) return;
      onOffer(makeOffer());
      schedule();
    }, delay);
  };

  schedule();

  return () => {
    cancelled = true;
    if (timeout !== null) window.clearTimeout(timeout);
  };
}

const PHASES: ActiveDelivery["phase"][] = [
  "to_restaurant",
  "at_restaurant",
  "to_customer",
  "arriving",
];

/** Runs an accepted offer to completion, emitting phase + eta updates. onDone fires when delivered. */
export function runDelivery(
  offer: DispatchOffer,
  onTick: (d: ActiveDelivery) => void,
  onDone: (d: ActiveDelivery) => void,
): () => void {
  const start = performance.now();
  const totalSeconds = 45;
  let cancelled = false;
  let last: ActiveDelivery | null = null;

  // Straight legs until the street routes resolve.
  let pickup: LngLat[] = [RIDER_HOME, offer.restaurant.coord];
  let dropoff: LngLat[] = [offer.restaurant.coord, offer.dropoff.coord];
  let route = [...pickup, ...dropoff];
  void Promise.all([routeViaStreets(pickup), routeViaStreets(dropoff)]).then(
    ([a, b]) => {
      pickup = a;
      dropoff = b;
      route = [...a, ...b];
    },
  );

  const tick = () => {
    if (cancelled) return;
    const elapsed = (performance.now() - start) / 1000;
    const t = Math.min(1, elapsed / totalSeconds);
    const phaseIndex = Math.min(
      PHASES.length - 1,
      Math.floor(t * PHASES.length),
    );
    const phase = PHASES[phaseIndex];
    const etaSeconds = Math.max(0, Math.round((1 - t) * (totalSeconds - 5)));
    // First quarter rides to pickup, second waits there, the rest drops off.
    const leg = t < 0.5 ? pickup : dropoff;
    const legT = t < 0.5 ? Math.min(1, t * 4) : (t - 0.5) * 2;
    last = {
      riderCoord: pointAtDistance(leg, legT * lineLength(leg)),
      route,
      orderId: offer.orderId,
      phase,
      restaurant: {
        name: offer.restaurant.name,
        address: offer.restaurant.address,
        coord: offer.restaurant.coord,
      },
      customer: { address: offer.dropoff.address, coord: offer.dropoff.coord },
      payoutCents: offer.payoutCents + offer.bonusCents,
      nextStopEtaSeconds: etaSeconds,
    };
    onTick(last);
    if (t >= 1) {
      if (last) onDone(last);
      return;
    }
    window.setTimeout(tick, 500);
  };
  tick();

  return () => {
    cancelled = true;
  };
}
