"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import Map, { Marker, type MapRef } from "react-map-gl/maplibre";
import { MapPin } from "lucide-react";

const MAP_STYLE = "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json";
const BANGALORE = { latitude: 12.9719, longitude: 77.5937 };
const DEFAULT_CLASS = "h-[320px] w-full rounded-lg overflow-hidden border border-border";

interface Props {
  pickup: { lat: number; lng: number; label: string } | null;
  drop: { lat: number; lng: number } | null;
  onDropChange: (p: { lat: number; lng: number }) => void;
  className?: string;
}

export function MapPicker({ pickup, drop, onDropChange, className = DEFAULT_CLASS }: Props) {
  const mapRef = useRef<MapRef | null>(null);
  const [loaded, setLoaded] = useState(false);
  const hasDrop = drop !== null;

  const frame = useEffectEvent(() => {
    const map = mapRef.current;
    if (!map || !pickup) return;
    if (!drop) {
      map.easeTo({ center: [pickup.lng, pickup.lat] });
      return;
    }
    map.fitBounds(
      [
        [Math.min(pickup.lng, drop.lng), Math.min(pickup.lat, drop.lat)],
        [Math.max(pickup.lng, drop.lng), Math.max(pickup.lat, drop.lat)],
      ],
      { padding: 40, maxZoom: 15 },
    );
  });

  // Moves the camera when the pickup changes or the drop is first set, never on later drop moves.
  useEffect(() => {
    if (loaded) frame();
  }, [loaded, pickup?.lat, pickup?.lng, hasDrop]);

  return (
    <div className={`relative ${className}`}>
      <Map
        ref={mapRef}
        onLoad={() => setLoaded(true)}
        onClick={(e) => {
          const { lat, lng } = e.lngLat.wrap();
          onDropChange({ lat, lng });
        }}
        mapStyle={MAP_STYLE}
        initialViewState={{
          ...(pickup ? { latitude: pickup.lat, longitude: pickup.lng } : BANGALORE),
          zoom: 12,
        }}
        style={{ width: "100%", height: "100%" }}
        cursor="crosshair"
      >
        {pickup && (
          <Marker longitude={pickup.lng} latitude={pickup.lat} anchor="center">
            <div className="relative h-4 w-4 rounded-full bg-ink ring-4 ring-ink/20">
              <div className="absolute bottom-full left-1/2 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded border border-border bg-background/90 px-1.5 py-0.5 font-mono text-[10px] text-foreground">
                {pickup.label}
              </div>
            </div>
          </Marker>
        )}
        {drop && (
          <Marker longitude={drop.lng} latitude={drop.lat} anchor="bottom">
            <MapPin aria-label="Delivery address" className="h-8 w-8 fill-yellow text-ink" />
          </Marker>
        )}
      </Map>
      <p className="pointer-events-none absolute left-2 top-2 rounded border border-border bg-cream/90 px-2 py-1 font-mono text-[11px] text-ink">
        click the map to set delivery address
      </p>
    </div>
  );
}
