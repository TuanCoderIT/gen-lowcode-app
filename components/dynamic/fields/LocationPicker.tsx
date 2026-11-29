"use client";

import React, { useEffect, useRef, useState } from "react";
import { Crosshair, ExternalLink, Loader2, MapPin } from "lucide-react";
import type L from "leaflet";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import "leaflet/dist/leaflet.css";

export interface LocationValue {
  lat: number;
  lng: number;
  address?: string;
}

interface LocationPickerProps {
  id?: string;
  value?: unknown;
  onChange: (value: LocationValue | string) => void;
  disabled?: boolean;
}

const DEFAULT_COORDS = { lat: 10.7769, lng: 106.7009 }; // TP.HCM mặc định

function parseLocation(value: unknown): LocationValue | null {
  if (
    value &&
    typeof value === "object" &&
    typeof (value as LocationValue).lat === "number" &&
    typeof (value as LocationValue).lng === "number"
  ) {
    return value as LocationValue;
  }
  if (typeof value === "string" && value.trim().startsWith("{")) {
    try {
      const parsed = JSON.parse(value) as Partial<LocationValue>;
      if (typeof parsed.lat === "number" && typeof parsed.lng === "number") {
        return {
          lat: parsed.lat,
          lng: parsed.lng,
          address: parsed.address,
        };
      }
    } catch {
      // ignore invalid JSON
    }
  }
  return null;
}

async function reverseGeocode(lat: number, lng: number): Promise<string | undefined> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=vi`,
      { signal: AbortSignal.timeout(3500) }
    );
    if (!res.ok) return undefined;
    const data = (await res.json()) as { display_name?: string };
    return data.display_name;
  } catch {
    return undefined;
  }
}

export const LocationPicker: React.FC<LocationPickerProps> = ({
  id,
  value,
  onChange,
  disabled = false,
}) => {
  const initialLocation = parseLocation(value);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    initialLocation ? { lat: initialLocation.lat, lng: initialLocation.lng } : null
  );
  const [address, setAddress] = useState<string>(
    initialLocation?.address ?? (typeof value === "string" ? value : "")
  );
  const [locating, setLocating] = useState(false);
  const [showMap, setShowMap] = useState(Boolean(initialLocation));

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.CircleMarker | null>(null);

  useEffect(() => {
    const parsed = parseLocation(value);
    if (parsed) {
      setCoords({ lat: parsed.lat, lng: parsed.lng });
      if (parsed.address !== undefined) setAddress(parsed.address);
    } else if (typeof value === "string") {
      setAddress(value);
    }
  }, [value]);

  useEffect(() => {
    if (!showMap || !mapContainerRef.current) return;
    let cancelled = false;

    const initMap = async () => {
      const leaflet = (await import("leaflet")).default;
      if (cancelled || !mapContainerRef.current) return;

      const center = coords ?? DEFAULT_COORDS;
      if (!mapInstanceRef.current) {
        const map = leaflet
          .map(mapContainerRef.current)
          .setView([center.lat, center.lng], 15);

        leaflet
          .tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            attribution: "&copy; OpenStreetMap",
          })
          .addTo(map);

        const marker = leaflet
          .circleMarker([center.lat, center.lng], {
            radius: 9,
            color: "#2563eb",
            fillColor: "#3b82f6",
            fillOpacity: 0.85,
            weight: 3,
          })
          .addTo(map);

        map.on("click", async (event: L.LeafletMouseEvent) => {
          if (disabled) return;
          const nextLat = Number(event.latlng.lat.toFixed(6));
          const nextLng = Number(event.latlng.lng.toFixed(6));
          marker.setLatLng([nextLat, nextLng]);
          setCoords({ lat: nextLat, lng: nextLng });

          const resolvedAddress = await reverseGeocode(nextLat, nextLng);
          const nextAddress = resolvedAddress ?? address;
          if (resolvedAddress) setAddress(resolvedAddress);
          onChange({
            lat: nextLat,
            lng: nextLng,
            address: nextAddress || undefined,
          });
        });

        mapInstanceRef.current = map;
        markerRef.current = marker;
      } else {
        mapInstanceRef.current.setView([center.lat, center.lng], 15);
        markerRef.current?.setLatLng([center.lat, center.lng]);
      }
    };

    void initMap();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showMap, coords?.lat, coords?.lng]);

  useEffect(() => {
    return () => {
      mapInstanceRef.current?.remove();
      mapInstanceRef.current = null;
      markerRef.current = null;
    };
  }, []);

  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation || disabled) return;
    setLocating(true);
    setShowMap(true);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const nextLat = Number(pos.coords.latitude.toFixed(6));
        const nextLng = Number(pos.coords.longitude.toFixed(6));
        setCoords({ lat: nextLat, lng: nextLng });

        const resolvedAddress = await reverseGeocode(nextLat, nextLng);
        const nextAddress = resolvedAddress ?? address;
        if (resolvedAddress) setAddress(resolvedAddress);
        onChange({
          lat: nextLat,
          lng: nextLng,
          address: nextAddress || undefined,
        });
        setLocating(false);
      },
      () => {
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleAddressChange = (nextAddress: string) => {
    setAddress(nextAddress);
    if (coords) {
      onChange({
        lat: coords.lat,
        lng: coords.lng,
        address: nextAddress || undefined,
      });
    } else {
      onChange(nextAddress);
    }
  };

  return (
    <div id={id} className="space-y-2">
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          value={address}
          onChange={(e) => handleAddressChange(e.target.value)}
          placeholder="Nhập địa chỉ hoặc bấm lấy tọa độ GPS"
          disabled={disabled}
          className="flex-1 text-sm"
        />
        <div className="flex gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleGetCurrentLocation}
            disabled={disabled || locating}
            className="h-9 shrink-0 text-xs"
          >
            {locating ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : (
              <Crosshair className="mr-1.5 h-3.5 w-3.5" />
            )}
            Lấy GPS
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowMap((prev) => !prev)}
            disabled={disabled}
            className="h-9 shrink-0 text-xs"
          >
            <MapPin className="mr-1.5 h-3.5 w-3.5" />
            {showMap ? "Ẩn bản đồ" : "Chọn trên bản đồ"}
          </Button>
        </div>
      </div>

      {showMap && (
        <div className="overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700">
          <div ref={mapContainerRef} className="h-52 w-full bg-slate-100" />
        </div>
      )}

      {coords && (
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span className="font-mono">
            Tọa độ: {coords.lat}, {coords.lng}
          </span>
          <a
            href={`https://www.openstreetmap.org/?mlat=${coords.lat}&mlon=${coords.lng}#map=16/${coords.lat}/${coords.lng}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-blue-600 hover:underline"
          >
            Mở bản đồ <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      )}
    </div>
  );
};

