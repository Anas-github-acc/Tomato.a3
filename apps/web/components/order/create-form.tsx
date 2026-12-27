"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type InputHTMLAttributes,
} from "react";
import { ArrowRight, Loader2, Plus, X } from "lucide-react";
import { ApiError } from "@/lib/api/fetch";
import { getUser, logout } from "@/lib/auth/client";
import { createOrder } from "@/lib/order/create";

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

  const [restaurantId, setRestaurantId] = useState("");
  const [items, setItems] = useState<ItemRow[]>(INITIAL_ITEMS);
  const [pickup, setPickup] = useState({ lat: "12.9719", lng: "77.5937" });
  const [drop, setDrop] = useState({ lat: "12.9755", lng: "77.5998" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forbidden, setForbidden] = useState(false);
  const nextKey = useRef(INITIAL_ITEMS.length);

  useEffect(() => {
    if (role === null) router.push(LOGIN_PATH);
  }, [role, router]);

  // The router keeps this page's state after navigating away.
  useLayoutEffect(() => () => setLoading(false), []);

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
    setError(null);
    setForbidden(false);
    setLoading(true);
    try {
      const order = await createOrder({
        restaurant_id: restaurantId.trim(),
        items: items.map((i) => ({
          name: i.name.trim(),
          qty: Number(i.qty),
          price: Number(i.price),
        })),
        pickup_lat: Number(pickup.lat),
        pickup_lng: Number(pickup.lng),
        drop_lat: Number(drop.lat),
        drop_lng: Number(drop.lng),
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
          Restaurant ID
        </label>
        <input
          id="restaurant_id"
          type="text"
          required
          pattern="\s*[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\s*"
          title="A UUID, like 123e4567-e89b-12d3-a456-426614174000"
          placeholder="00000000-0000-0000-0000-000000000000"
          autoComplete="off"
          spellCheck={false}
          value={restaurantId}
          onChange={(e) => setRestaurantId(e.target.value)}
          className={`${INPUT_CLASS} font-mono`}
        />
        <p className="text-[11px] text-muted-foreground">
          Paste a restaurant&apos;s UUID. In a real build, this is a picker.
        </p>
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

      {(
        [
          ["pickup", "Pickup", pickup, setPickup],
          ["drop", "Drop", drop, setDrop],
        ] as const
      ).map(([id, label, point, setPoint]) => (
        <fieldset key={id}>
          <legend className="mb-2 text-xs font-medium text-foreground">{label}</legend>
          <div className="grid grid-cols-2 gap-3">
            <CoordinateField
              id={`${id}_lat`}
              label="Latitude"
              min={-90}
              max={90}
              value={point.lat}
              onChange={(e) => setPoint({ ...point, lat: e.target.value })}
            />
            <CoordinateField
              id={`${id}_lng`}
              label="Longitude"
              min={-180}
              max={180}
              value={point.lng}
              onChange={(e) => setPoint({ ...point, lng: e.target.value })}
            />
          </div>
        </fieldset>
      ))}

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
        disabled={loading}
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

function CoordinateField({
  id,
  label,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { id: string; label: string }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-[11px] text-muted-foreground">
        {label}
      </label>
      <input id={id} type="number" step="any" required className={INPUT_CLASS} {...props} />
    </div>
  );
}
