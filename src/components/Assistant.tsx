"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DEFAULT_PROFILE, profileSchema, type Profile } from "@/domain/profile";
import type { AirResponse, AssistantResponse } from "@/lib/api-types";
import { AirCard } from "./AirCard";
import { PlacePicker, type ChosenPlace } from "./PlacePicker";
import { PlanView } from "./PlanView";
import { ProfileForm } from "./ProfileForm";

const STORE_KEY = "saans:v1";

function load(): { place: ChosenPlace | null; profile: Profile } {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) ?? "null");
    const profile = profileSchema.safeParse(raw?.profile);
    const place = raw?.place && typeof raw.place.lat === "number" ? (raw.place as ChosenPlace) : null;
    return { place, profile: profile.success ? profile.data : DEFAULT_PROFILE };
  } catch {
    return { place: null, profile: DEFAULT_PROFILE };
  }
}

function save(place: ChosenPlace | null, profile: Profile) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({ place, profile }));
  } catch {
    // Private windows can refuse storage; the app works without it.
  }
}

const SAMPLE_QUESTIONS = [
  "Can my kids play outside after school today?",
  "Is it safe to go for a morning walk tomorrow?",
  "Which room should I put the purifier in?",
];

export function Assistant() {
  const [place, setPlace] = useState<ChosenPlace | null>(null);
  const [profile, setProfileState] = useState<Profile>(DEFAULT_PROFILE);
  const [loaded, setLoaded] = useState(false);
  const [air, setAir] = useState<AirResponse | null>(null);
  const [airError, setAirError] = useState("");
  const [result, setResult] = useState<AssistantResponse | null>(null);
  const [planState, setPlanState] = useState<"idle" | "loading" | "error">("idle");
  const [planError, setPlanError] = useState("");
  const [language, setLanguage] = useState<"en" | "hi">("en");
  const [question, setQuestion] = useState("");
  const planHeading = useRef<HTMLHeadingElement>(null);

  // Restore the last place and household after hydration, never during render.
  useEffect(() => {
    const saved = load();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading browser storage once on mount
    setPlace(saved.place);
    setProfileState(saved.profile);
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) save(place, profile);
  }, [loaded, place, profile]);

  // Move keyboard and screen-reader focus to the new plan once it has rendered.
  useEffect(() => {
    if (result) planHeading.current?.focus();
  }, [result]);

  const setProfile = useCallback((update: (p: Profile) => Profile) => {
    setProfileState((p) => update(p));
  }, []);

  useEffect(() => {
    if (!place) return;
    const ctrl = new AbortController();
    (async () => {
      setAir(null);
      setAirError("");
      setResult(null);
      try {
        const res = await fetch(`/api/air?lat=${place.lat}&lon=${place.lon}`, { signal: ctrl.signal });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Air quality data is unavailable.");
        setAir(data);
      } catch (err) {
        if (!ctrl.signal.aborted) setAirError(err instanceof Error ? err.message : "Air quality data is unavailable.");
      }
    })();
    return () => ctrl.abort();
  }, [place]);

  async function makePlan(withQuestion?: string) {
    if (!place) return;
    setPlanState("loading");
    setPlanError("");
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lat: place.lat,
          lon: place.lon,
          placeName: place.name,
          profile,
          language,
          question: withQuestion?.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not make a plan.");
      setResult(data);
      setPlanState("idle");
    } catch (err) {
      setPlanState("error");
      setPlanError(err instanceof Error ? err.message : "Could not make a plan.");
    }
  }

  return (
    <div className="space-y-6">
      <PlacePicker current={place} onPick={setPlace} />

      <div aria-live="polite">
        {place && !air && !airError && (
          <p className="rounded-2xl border border-line bg-card p-5 text-muted">Fetching live air quality for {place.name}…</p>
        )}
        {airError && <p className="rounded-2xl bg-warn-soft p-5 text-warn-ink">{airError}</p>}
        {air && place && <AirCard air={air.air} placeName={place.name} attribution={air.attribution} />}
      </div>

      {air && place && (
        <section aria-labelledby="household-heading" className="rounded-2xl border border-line bg-card p-5 shadow-sm">
          <h2 id="household-heading" className="text-xl font-semibold">
            Your household
          </h2>
          <p className="mt-1 text-sm text-muted">Saved only in this browser. Nothing here identifies you.</p>
          <div className="mt-5">
            <ProfileForm profile={profile} setProfile={setProfile} />
          </div>

          <div className="mt-6 flex flex-col gap-4 border-t border-line pt-5 sm:flex-row sm:items-end sm:justify-between">
            <fieldset>
              <legend className="text-sm font-medium">Language for Gemini&apos;s brief</legend>
              <div className="mt-2 inline-flex rounded-lg border border-line p-1">
                {(
                  [
                    ["en", "English"],
                    ["hi", "हिन्दी"],
                  ] as const
                ).map(([code, label]) => (
                  <label
                    key={code}
                    className={`cursor-pointer rounded-md px-4 py-2 text-sm font-medium ${language === code ? "bg-accent text-accent-ink" : ""}`}
                  >
                    <input
                      type="radio"
                      name="language"
                      value={code}
                      checked={language === code}
                      onChange={() => setLanguage(code)}
                      className="sr-only"
                    />
                    <span lang={code}>{label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <button
              type="button"
              onClick={() => makePlan()}
              disabled={planState === "loading"}
              className="h-12 rounded-lg bg-accent px-6 text-base font-semibold text-accent-ink disabled:opacity-60"
            >
              {planState === "loading" ? "Making your plan…" : result ? "Update our plan" : "Make our plan for today"}
            </button>
          </div>
        </section>
      )}

      <div aria-live="polite">
        {planState === "error" && <p className="rounded-2xl bg-warn-soft p-5 text-warn-ink">{planError}</p>}
      </div>

      {result && (
        <section aria-labelledby="plan-heading" className="space-y-6">
          <h2 id="plan-heading" ref={planHeading} tabIndex={-1} className="text-2xl font-semibold">
            Your plan for today
          </h2>
          <PlanView result={result} />

          <form
            className="rounded-2xl border border-line bg-card p-5 shadow-sm"
            onSubmit={(e) => {
              e.preventDefault();
              if (question.trim()) makePlan(question);
            }}
          >
            <label htmlFor="ask" className="text-lg font-semibold">
              Ask Saans
            </label>
            <p className="text-sm text-muted">Gemini answers using today&apos;s live data and your household.</p>
            <div className="mt-3 flex flex-col gap-3 sm:flex-row">
              <input
                id="ask"
                value={question}
                maxLength={300}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="e.g. Should we skip the school bus today?"
                className="h-12 flex-1 rounded-lg border border-line bg-bg px-3 text-base"
              />
              <button
                type="submit"
                disabled={planState === "loading" || !question.trim()}
                className="h-12 rounded-lg bg-accent px-6 font-semibold text-accent-ink disabled:opacity-60"
              >
                {planState === "loading" ? "Thinking…" : "Ask"}
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {SAMPLE_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setQuestion(q)}
                  className="min-h-11 rounded-full border border-line px-3 text-left text-sm hover:border-accent"
                >
                  {q}
                </button>
              ))}
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
