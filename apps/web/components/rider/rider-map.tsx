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

const DARK_STYLE =
  "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";

interface Props {
  riderCoord: LngLat;
  restaurant?: { name: string; coord: LngLat } | null;
  customer?: { address: string; coord: LngLat } | null;
  heading?: number;
}

export function RiderMap(props: Props) {
  const mapRef = useRef<MapRef | null>(null);

  const legData = useMemo(() => {
    const points: LngLat[] = [];
    if (props.restaurant) points.push(props.restaurant.coord);
    points.push(props.riderCoord);
    if (props.customer) points.push(props.customer.coord);
    if (points.length < 2) return null;
    return {
      type: "FeatureCollection" as const,
      features: [
        {
          type: "Feature" as const,
          properties: {},
          geometry: {
            type: "LineString" as const,
            coordinates: points,
          },
        },
      ],
    };
  }, [props.riderCoord, props.restaurant, props.customer]);

  const fitPoints = useMemo(() => {
    const pts: LngLat[] = [props.riderCoord];
    if (props.restaurant) pts.push(props.restaurant.coord);
    if (props.customer) pts.push(props.customer.coord);
    return pts;
  }, [props.riderCoord, props.restaurant, props.customer]);

  useEffect(() => {
    const m = mapRef.current?.getMap();
    if (!m) return;
    if (fitPoints.length === 1) {
      m.easeTo({
        center: [fitPoints[0][0], fitPoints[0][1]],
        zoom: 15,
        duration: 600,
      });
      return;
    }
    const bounds = boundsFromPoints(fitPoints);
    m.fitBounds(bounds, { padding: 80, duration: 600, maxZoom: 15 });
  }, [fitPoints]);

  return (
    <div className="relative h-full w-full">
      <Map
        ref={mapRef}
        mapStyle={DARK_STYLE}
        initialViewState={{
          longitude: props.riderCoord[0],
          latitude: props.riderCoord[1],
          zoom: 14,
        }}
        style={{ width: "100%", height: "100%" }}
        attributionControl={false}
      >
        {legData && (
          <Source id="leg" type="geojson" data={legData}>
            <Layer
              id="leg-glow"
              type="line"
              paint={LEG_GLOW}
              layout={{ "line-cap": "round", "line-join": "round" }}
            />
            <Layer
              id="leg-line"
              type="line"
              paint={LEG_PAINT}
              layout={{ "line-cap": "round", "line-join": "round" }}
            />
          </Source>
        )}

        {props.restaurant && (
          <Marker
            longitude={props.restaurant.coord[0]}
            latitude={props.restaurant.coord[1]}
            anchor="bottom"
          >
            <TaggedPin color="warm" label={props.restaurant.name} />
          </Marker>
        )}

        {props.customer && (
          <Marker
            longitude={props.customer.coord[0]}
            latitude={props.customer.coord[1]}
            anchor="bottom"
          >
            <TaggedPin color="foreground" label="Drop" />
          </Marker>
        )}

        <Marker
          longitude={props.riderCoord[0]}
          latitude={props.riderCoord[1]}
          anchor="center"
        >
          <RiderPin />
        </Marker>
      </Map>

      <div
        className="pointer-events-none absolute inset-0"
        style={{
          boxShadow: "inset 0 0 160px 24px oklch(0.108 0.005 270 / 0.85)",
        }}
        aria-hidden
      />
    </div>
  );
}

function TaggedPin({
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

function RiderPin() {
  return (
    <div className="relative">
      <span className="absolute left-1/2 top-1/2 h-14 w-14 -translate-x-1/2 -translate-y-1/2 animate-ping rounded-full bg-primary/30" />
      <div className="relative flex h-6 w-6 items-center justify-center rounded-full bg-primary ring-4 ring-primary/30 shadow-[0_0_20px_oklch(0.667_0.2_29/0.6)]">
        <div className="h-2 w-2 rounded-full bg-background" />
      </div>
    </div>
  );
}

// MapLibre's style spec doesn't accept oklch(), so we use hex.
const TOMATO = "#e04526"; // oklch(0.667 0.2 29)

const LEG_PAINT: LineLayerSpecification["paint"] = {
  "line-color": TOMATO,
  "line-opacity": 1,
  "line-width": 4,
};
const LEG_GLOW: LineLayerSpecification["paint"] = {
  "line-color": TOMATO,
  "line-opacity": 0.3,
  "line-width": 10,
  "line-blur": 6,
};

function boundsFromPoints(
  points: LngLat[],
): [[number, number], [number, number]] {
  let minLng = Infinity,
    minLat = Infinity,
    maxLng = -Infinity,
    maxLat = -Infinity;
  for (const [lng, lat] of points) {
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
