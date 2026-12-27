"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { ArrowRight, Loader2, Plus, X } from "lucide-react";
import { ApiError } from "@/lib/api/fetch";
import { getUser, logout } from "@/lib/auth/client";
import { createOrder } from "@/lib/order/create";
import { fetchRestaurants, type Restaurant } from "@/lib/order/restaurants";

// maplibre is browser-only.
const MapPicker = dynamic(() => import("@/components/order/map-picker").then((m) => m.MapPicker), {
  ssr: false,
  loading: () => <div className="h-[320px] w-full animate-pulse rounded-lg border border-border bg-muted" />,
});

const LOGIN_PATH = "/login?next=/order/new";
const MAX_ITEMS = 10;

const INPUT_CLASS =
  "w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30";

const INITIAL_ITEMS = [
  { key: 0, name: "Margherita Pizza", qty: "1", price: "299" },
  { key: 1, name: "Garlic Bread", qty: "1", price: "149" },
  { key: 2, name: "Coke", qty: "2", price: "60" },
];

type ItemRow = (typeof INITIAL_ITEMS)[number];

const subscribe = (onChange: () => void) => {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
};
const readRole = () => getUser()?.role ?? null;
const readServerRole = () => undefined;

export function CreateOrderForm() {
  const router = useRouter();
  // undefined until the browser session can be read, null when signed out.
  const role = useSyncExternalStore(subscribe, readRole, readServerRole);

  const [restaurants, setRestaurants] = useState<Restaurant[] | null>(null);
  const [restaurantsFailed, setRestaurantsFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [selectedRestaurantId, setSelectedRestaurantId] = useState("");
  const [items, setItems] = useState<ItemRow[]>(INITIAL_ITEMS);
  const [drop, setDrop] = useState<{ lat: number; lng: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forbidden, setForbidden] = useState(false);
  const nextKey = useRef(INITIAL_ITEMS.length);

  useEffect(() => {
    if (role === null) router.push(LOGIN_PATH);
  }, [role, router]);

  useEffect(() => {
    let stale = false;
    fetchRestaurants().then(
      (list) => {
        if (!stale) setRestaurants(list);
      },
      () => {
        if (!stale) setRestaurantsFailed(true);
      },
    );
    return () => {
      stale = true;
    };
  }, [attempt]);

  // The router keeps this page's state after navigating away.
  useLayoutEffect(() => () => setLoading(false), []);

  const selectedRestaurant = restaurants?.find((r) => r.id === selectedRestaurantId);
  const pickup = selectedRestaurant
    ? { lat: selectedRestaurant.lat, lng: selectedRestaurant.lng, label: selectedRestaurant.name }
    : null;

  const retryRestaurants = () => {
    setRestaurantsFailed(false);
    setAttempt((n) => n + 1);
  };

  const total =
    Math.round(items.reduce((acc, i) => acc + Number(i.qty) * Number(i.price), 0) * 100) / 100;

  const updateItem = (key: number, patch: Partial<ItemRow>) =>
    setItems((rows) => rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  const addItem = () => {
    const key = nextKey.current++;
    setItems((rows) => [...rows, { key, name: "", qty: "1", price: "" }]);
  };

  const signOut = () => {
    logout();
    router.push(LOGIN_PATH);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedRestaurant || !drop) return;
    setError(null);
    setForbidden(false);
    setLoading(true);
    try {
      const order = await createOrder({
        restaurant_id: selectedRestaurantId,
        items: items.map((i) => ({
          name: i.name.trim(),
          qty: Number(i.qty),
          price: Number(i.price),
        })),
        pickup_lat: selectedRestaurant.lat,
        pickup_lng: selectedRestaurant.lng,
        drop_lat: drop.lat,
        drop_lng: drop.lng,
        total,
      });
      router.push(`/order/${order.id}`);
    } catch (err) {
      setLoading(false);
      if (!(err instanceof ApiError)) {
        const message = err instanceof Error ? err.message : "please try again";
        setError(`Something went wrong — ${message}`);
      } else if (err.status === 401) {
        signOut();
      } else if (err.status === 403) {
        setForbidden(true);
        setError("This account isn't allowed to place orders.");
      } else if (err.status === 400 || err.status === 422) {
        setError(err.message);
      } else if (err.status === 429) {
        setError("Too many orders just now. Try again in a few seconds.");
      } else {
        setError(`Something went wrong — ${err.message}`);
      }
    }
  };

  if (!role) {
    return <p className="text-sm text-muted-foreground">Checking your session…</p>;
  }

  if (role !== "customer") {
    return (
      <div className="space-y-3 text-sm text-foreground">
        <p>Only customer accounts can place orders.</p>
        <Link href="/" className="font-medium underline underline-offset-4">
          Back to home
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-1.5">
        <label htmlFor="restaurant_id" className="text-xs font-medium text-foreground">
          Restaurant
        </label>
        <select
          id="restaurant_id"
          required
          disabled={!restaurants?.length}
          value={selectedRestaurantId}
          onChange={(e) => setSelectedRestaurantId(e.target.value)}
          className={`${INPUT_CLASS} disabled:cursor-not-allowed disabled:opacity-60`}
        >
          <option value="" disabled>
            {restaurants === null && !restaurantsFailed ? "Loading restaurants…" : "Choose a restaurant"}
          </option>
          {restaurants?.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
        {restaurantsFailed && (
          <p role="alert" className="text-[11px] text-red-700">
            Couldn&apos;t load restaurants.{" "}
            <button type="button" onClick={retryRestaurants} className="font-medium underline underline-offset-4">
              Retry
            </button>
          </p>
        )}
        {restaurants?.length === 0 && (
          <p className="text-[11px] text-muted-foreground">
            No restaurants are listed yet. Ask an admin to seed some, or run the simulator once.
          </p>
        )}
      </div>

      <fieldset className="space-y-2">
        <legend className="mb-2 text-xs font-medium text-foreground">Items</legend>
        <div aria-hidden className="grid grid-cols-[1fr_4rem_5.5rem_2rem] gap-2 text-[11px] text-muted-foreground">
          <span>Name</span>
          <span>Qty</span>
          <span>Price (₹)</span>
        </div>
        {items.map((item, index) => (
          <div key={item.key} className="grid grid-cols-[1fr_4rem_5.5rem_2rem] items-center gap-2">
            <input
              aria-label={`Item ${index + 1} name`}
              type="text"
              required
              value={item.name}
              onChange={(e) => updateItem(item.key, { name: e.target.value })}
              className={INPUT_CLASS}
            />
            <input
              aria-label={`Item ${index + 1} quantity`}
              type="number"
              required
              min={1}
              step={1}
              value={item.qty}
              onChange={(e) => updateItem(item.key, { qty: e.target.value })}
              className={INPUT_CLASS}
            />
            <input
              aria-label={`Item ${index + 1} price in rupees`}
              type="number"
              required
              min={0}
              step="0.01"
              value={item.price}
              onChange={(e) => updateItem(item.key, { price: e.target.value })}
              className={INPUT_CLASS}
            />
            <button
              type="button"
              aria-label={`Remove item ${index + 1}`}
              disabled={items.length === 1}
              onClick={() => setItems((rows) => rows.filter((r) => r.key !== item.key))}
              className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={addItem}
          disabled={items.length >= MAX_ITEMS}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus className="h-3.5 w-3.5" />
          Add item
        </button>
      </fieldset>

      {pickup && (
        <p className="rounded-md border border-border bg-muted px-3 py-2 font-mono text-[11px] text-foreground">
          Pickup · {pickup.label} · {pickup.lat.toFixed(4)}, {pickup.lng.toFixed(4)}
        </p>
      )}

      <fieldset className="space-y-2">
        <legend className="mb-2 text-xs font-medium text-foreground">Delivery address</legend>
        <MapPicker pickup={pickup} drop={drop} onDropChange={setDrop} />
        <p aria-live="polite" className="font-mono text-[11px] text-muted-foreground">
          {drop ? `${drop.lat.toFixed(4)}, ${drop.lng.toFixed(4)}` : "Click on the map to pick a spot"}
        </p>
      </fieldset>

      <div className="flex items-baseline justify-between border-t border-border pt-4">
        <span className="text-mono-eyebrow text-muted-foreground">Total</span>
        <output className="font-display text-3xl text-ink">₹{total.toLocaleString("en-IN")}</output>
      </div>

      {error && (
        <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          <p>{error}</p>
          {forbidden && (
            <button type="button" onClick={signOut} className="mt-1 font-medium underline underline-offset-4">
              Sign out and use a customer account
            </button>
          )}
        </div>
      )}

      <button
        type="submit"
        disabled={loading || !selectedRestaurant || !drop}
        className="group inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-medium text-primary-foreground shadow-sm transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-80"
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Placing order…
          </>
        ) : (
          <>
            Place order
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
          </>
        )}
      </button>
    </form>
  );
}
