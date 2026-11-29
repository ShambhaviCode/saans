"use client";

import { useEffect, useId, useState } from "react";
import type { PlaceResult } from "@/lib/api-types";

export interface ChosenPlace {
  name: string;
  lat: number;
  lon: number;
}

/** Cities that see the worst winter smog, plus the largest metros. Coordinates are city centres. */
const QUICK: ChosenPlace[] = [
  { name: "Delhi", lat: 28.6139, lon: 77.209 },
  { name: "Noida", lat: 28.5355, lon: 77.391 },
  { name: "Gurugram", lat: 28.4595, lon: 77.0266 },
  { name: "Lucknow", lat: 26.8467, lon: 80.9462 },
  { name: "Patna", lat: 25.5941, lon: 85.1376 },
  { name: "Kolkata", lat: 22.5726, lon: 88.3639 },
  { name: "Mumbai", lat: 19.076, lon: 72.8777 },
  { name: "Bengaluru", lat: 12.9716, lon: 77.5946 },
];

export function PlacePicker({ onPick, current }: { onPick: (p: ChosenPlace) => void; current: ChosenPlace | null }) {
  const inputId = useId();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PlaceResult[]>([]);
  const [status, setStatus] = useState<"idle" | "searching" | "error" | "locating">("idle");
  const [message, setMessage] = useState("");

  const q = query.trim();
  const shown = q.length < 2 ? [] : results;

  useEffect(() => {
    if (q.length < 2) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setStatus("searching");
      try {
        const res = await fetch(`/api/places?q=${encodeURIComponent(q)}`, { signal: ctrl.signal });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Search failed");
        setResults(data.places);
        setMessage(data.places.length ? `${data.places.length} places found` : "No places found in India with that name");
        setStatus("idle");
      } catch (err) {
        if (ctrl.signal.aborted) return;
        setStatus("error");
        setMessage(err instanceof Error ? err.message : "Search failed");
      }
    }, 300);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  function locate() {
    if (!("geolocation" in navigator)) {
      setMessage("Your browser cannot share location. Search for your city instead.");
      return;
    }
    setStatus("locating");
    setMessage("Finding your location…");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setStatus("idle");
        setMessage("");
        onPick({ name: "your area", lat: pos.coords.latitude, lon: pos.coords.longitude });
      },
      () => {
        setStatus("error");
        setMessage("Location was not shared. Search for your city instead.");
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 600_000 },
    );
  }

  return (
    <div className="rounded-2xl border border-line bg-card p-5 shadow-sm">
      <h2 className="text-xl font-semibold">Where are you?</h2>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <div className="flex-1">
          <label htmlFor={inputId} className="block text-sm font-medium">
            City or town in India
          </label>
          <input
            id={inputId}
            type="search"
            autoComplete="off"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. Ghaziabad"
            className="mt-1 h-12 w-full rounded-lg border border-line bg-bg px-3 text-base"
            aria-describedby={`${inputId}-status`}
          />
        </div>
        <button
          type="button"
          onClick={locate}
          disabled={status === "locating"}
          className="h-12 self-end rounded-lg border border-accent px-4 font-medium text-accent disabled:opacity-60"
        >
          Use my location
        </button>
      </div>
      <p id={`${inputId}-status`} role="status" className="mt-2 min-h-5 text-sm text-muted">
        {status === "searching" ? "Searching…" : message}
      </p>

      {shown.length > 0 && (
        <ul className="mt-1 divide-y divide-line rounded-lg border border-line" aria-label="Search results">
          {shown.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                className="flex w-full items-baseline justify-between gap-3 px-3 py-3 text-left hover:bg-accent-soft"
                onClick={() => {
                  onPick({ name: r.name, lat: r.lat, lon: r.lon });
                  setQuery("");
                  setResults([]);
                  setMessage("");
                }}
              >
                <span className="font-medium">{r.name}</span>
                <span className="text-sm text-muted">{[r.region, r.country].filter(Boolean).join(", ")}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4">
        <p className="text-sm font-medium" id={`${inputId}-quick`}>
          Or pick a city
        </p>
        <ul className="mt-2 flex flex-wrap gap-2" aria-labelledby={`${inputId}-quick`}>
          {QUICK.map((c) => {
            const active = current?.name === c.name;
            return (
              <li key={c.name}>
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => onPick(c)}
                  className={`min-h-11 rounded-full border px-4 text-sm font-medium ${
                    active ? "border-accent bg-accent text-accent-ink" : "border-line bg-bg hover:border-accent"
                  }`}
                >
                  {c.name}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
