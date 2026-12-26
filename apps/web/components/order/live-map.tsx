"use client";

import { useEffect, useMemo, useRef } from "react";
import Map, {
  Marker,
  Source,
  Layer,
  type MapRef,
  type LineLayerSpecification,
} from "react-map-gl/maplibre";
import type { LngLat } from "@/lib/types/order";

const DARK_STYLE = "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";

interface Props {
  route: LngLat[];
  riderCoord: LngLat;
  routeProgress: number;
  restaurant: { name: string; coord: LngLat };
  customer: { address: string; coord: LngLat };
}

export function LiveMap(props: Props) {
  const mapRef = useRef<MapRef | null>(null);

  // Full route as GeoJSON.
  const routeData = useMemo(
    () => ({
      type: "FeatureCollection" as const,
      features: [
        {
          type: "Feature" as const,
          properties: {},
          geometry: {
            type: "LineString" as const,
            coordinates: props.route,
          },
        },
      ],
    }),
    [props.route],
  );

  // Traveled portion (solid, from start to rider).
  const traveledData = useMemo(() => {
    const travel = sliceRoute(props.route, 0, props.routeProgress);
    return {
      type: "FeatureCollection" as const,
      features: [
        {
          type: "Feature" as const,
          properties: {},
          geometry: {
            type: "LineString" as const,
            coordinates: travel,
          },
        },
      ],
    };
  }, [props.route, props.routeProgress]);

  // Fit camera to route on first load.
  useEffect(() => {
    const m = mapRef.current?.getMap();
    if (!m) return;
    const bounds = boundsFromRoute(props.route);
    m.fitBounds(bounds, { padding: 80, duration: 0 });
  }, [props.route]);

  // Center of route for initial view (overridden by fitBounds above).
  const center = useMemo(() => {
    const [minLng, minLat, maxLng, maxLat] = boundsFromRoute(props.route).flat();
    return { longitude: (minLng + maxLng) / 2, latitude: (minLat + maxLat) / 2 };
  }, [props.route]);

  return (
    <div className="relative h-full w-full">
      <Map
        ref={mapRef}
        mapStyle={DARK_STYLE}
        initialViewState={{ ...center, zoom: 14 }}
        style={{ width: "100%", height: "100%" }}
        attributionControl={false}
        interactive
        cooperativeGestures={false}
      >
        {/* Remaining route (dashed, dim) */}
        <Source id="route" type="geojson" data={routeData}>
          <Layer
            id="route-line"
            type="line"
            paint={ROUTE_PAINT_DIM}
            layout={{ "line-cap": "round", "line-join": "round" }}
          />
        </Source>

        {/* Traveled route (solid, tomato with glow) */}
        <Source id="traveled" type="geojson" data={traveledData}>
          <Layer
            id="traveled-glow"
            type="line"
            paint={TRAVELED_PAINT_GLOW}
            layout={{ "line-cap": "round", "line-join": "round" }}
          />
          <Layer
            id="traveled-line"
            type="line"
            paint={TRAVELED_PAINT}
            layout={{ "line-cap": "round", "line-join": "round" }}
          />
        </Source>

        {/* Restaurant pin */}
        <Marker
          longitude={props.restaurant.coord[0]}
          latitude={props.restaurant.coord[1]}
          anchor="bottom"
        >
          <PinMarker color="warm" label={props.restaurant.name} />
        </Marker>

        {/* Customer pin */}
        <Marker
          longitude={props.customer.coord[0]}
          latitude={props.customer.coord[1]}
          anchor="bottom"
        >
          <PinMarker color="foreground" label="You" />
        </Marker>

        {/* Rider pin */}
        <Marker
          longitude={props.riderCoord[0]}
          latitude={props.riderCoord[1]}
          anchor="center"
        >
          <RiderMarker />
        </Marker>
      </Map>

      {/* Edge fade overlay so the map blends into the page */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          boxShadow:
            "inset 0 0 120px 20px oklch(0.108 0.005 270 / 0.75)",
        }}
        aria-hidden
      />
    </div>
  );
}

function PinMarker({
  color,
  label,
}: {
  color: "warm" | "foreground";
  label: string;
}) {
  const bg = color === "warm" ? "bg-warm" : "bg-foreground";
  const ring = color === "warm" ? "ring-warm/30" : "ring-foreground/20";
  return (
    <div className="flex flex-col items-center">
      <div
        className={`flex h-7 w-7 items-center justify-center rounded-full ring-4 ${ring} ${bg}`}
      >
        <div className="h-2.5 w-2.5 rounded-full bg-background" />
      </div>
      <div className="mt-1 whitespace-nowrap rounded border border-border bg-background/90 px-1.5 py-0.5 font-mono text-[10px] text-foreground backdrop-blur">
        {label}
      </div>
    </div>
  );
}

function RiderMarker() {
  return (
    <div className="relative">
      <span className="absolute left-1/2 top-1/2 h-14 w-14 -translate-x-1/2 -translate-y-1/2 animate-ping rounded-full bg-primary/30" />
      <div className="relative flex h-6 w-6 items-center justify-center rounded-full bg-primary ring-4 ring-primary/30 shadow-[0_0_20px_oklch(0.667_0.2_29/0.6)]">
        <div className="h-2 w-2 rounded-full bg-background" />
      </div>
    </div>
  );
}

// MapLibre's style spec doesn't accept oklch(), so we use hex equivalents
// of the OKLCH tokens in globals.css.
const TOMATO = "#e04526"; // oklch(0.667 0.2 29)
const WARM_FG = "#f3ede0"; // oklch(0.957 0.008 70)

const ROUTE_PAINT_DIM: LineLayerSpecification["paint"] = {
  "line-color": WARM_FG,
  "line-opacity": 0.18,
  "line-width": 3,
  "line-dasharray": [1.5, 2.5],
};

const TRAVELED_PAINT_GLOW: LineLayerSpecification["paint"] = {
  "line-color": TOMATO,
  "line-opacity": 0.35,
  "line-width": 10,
  "line-blur": 6,
};

const TRAVELED_PAINT: LineLayerSpecification["paint"] = {
  "line-color": TOMATO,
  "line-opacity": 1,
  "line-width": 4,
};

/* -------- route math -------- */

function boundsFromRoute(route: LngLat[]): [[number, number], [number, number]] {
  let minLng = Infinity,
    minLat = Infinity,
    maxLng = -Infinity,
    maxLat = -Infinity;
  for (const [lng, lat] of route) {
    if (lng < minLng) minLng = lng;
    if (lat < minLat) minLat = lat;
    if (lng > maxLng) maxLng = lng;
    if (lat > maxLat) maxLat = lat;
  }
  return [
    [minLng, minLat],
    [maxLng, maxLat],
  ];
}

function sliceRoute(route: LngLat[], from: number, to: number): LngLat[] {
  if (to <= 0) return [route[0]];
  if (to >= 1) return route.slice();
  const total = route.length - 1;
  const endScaled = to * total;
  const endIndex = Math.floor(endScaled);
  const endFrac = endScaled - endIndex;
  const out: LngLat[] = [];
  const startIndex = Math.max(0, Math.floor(from * total));
  for (let i = startIndex; i <= endIndex; i++) out.push(route[i]);
  const a = route[endIndex];
  const b = route[endIndex + 1];
  if (b) {
    out.push([a[0] + (b[0] - a[0]) * endFrac, a[1] + (b[1] - a[1]) * endFrac]);
  }
  return out;
}
