"use client";

import type { ReactNode } from "react";
import { MODES } from "@/domain/emissions";
import { COMMUTE_MODES, type Profile } from "@/domain/profile";

type Setter = (update: (p: Profile) => Profile) => void;

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-line bg-bg px-3 py-2">
      <input type="checkbox" className="h-5 w-5 accent-[var(--accent)]" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

const selectClass = "mt-1 h-12 w-full rounded-lg border border-line bg-bg px-3 text-base";

export function ProfileForm({ profile, setProfile }: { profile: Profile; setProfile: Setter }) {
  const h = profile.household;
  const shareable = ["car_small", "car_suv", "auto_cng"].includes(profile.commute.mode);

  return (
    <div className="space-y-6">
      <fieldset>
        <legend className="font-semibold">Who lives at home?</legend>
        <p className="text-sm text-muted">Tick everyone the plan should protect.</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <Check label="Children" checked={h.children} onChange={(v) => setProfile((p) => ({ ...p, household: { ...p.household, children: v } }))} />
          <Check label="Older adults (60+)" checked={h.olderAdults} onChange={(v) => setProfile((p) => ({ ...p, household: { ...p.household, olderAdults: v } }))} />
          <Check
            label="Asthma, lung or heart condition"
            checked={h.breathingOrHeartCondition}
            onChange={(v) => setProfile((p) => ({ ...p, household: { ...p.household, breathingOrHeartCondition: v } }))}
          />
          <Check label="Someone pregnant" checked={h.pregnant} onChange={(v) => setProfile((p) => ({ ...p, household: { ...p.household, pregnant: v } }))} />
        </div>
      </fieldset>

      <fieldset>
        <legend className="font-semibold">Daily travel</legend>
        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Main commute">
            <select
              className={selectClass}
              value={profile.commute.mode}
              onChange={(e) => setProfile((p) => ({ ...p, commute: { ...p.commute, mode: e.target.value as Profile["commute"]["mode"] } }))}
            >
              {COMMUTE_MODES.map((m) => (
                <option key={m} value={m}>
                  {MODES[m].label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="One way (km)">
            <input
              type="number"
              inputMode="decimal"
              min={0}
              max={200}
              step={0.5}
              className={selectClass}
              value={profile.commute.oneWayKm}
              onChange={(e) =>
                setProfile((p) => ({ ...p, commute: { ...p.commute, oneWayKm: Math.min(200, Math.max(0, Number(e.target.value) || 0)) } }))
              }
            />
          </Field>
          <Field label="Days a week">
            <select
              className={selectClass}
              value={profile.commute.daysPerWeek}
              onChange={(e) => setProfile((p) => ({ ...p, commute: { ...p.commute, daysPerWeek: Number(e.target.value) } }))}
            >
              {[0, 1, 2, 3, 4, 5, 6, 7].map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </Field>
          {shareable && (
            <Field label="People in the vehicle">
              <select
                className={selectClass}
                value={profile.commute.sharedBy ?? 1}
                onChange={(e) => setProfile((p) => ({ ...p, commute: { ...p.commute, sharedBy: Number(e.target.value) } }))}
              >
                {[1, 2, 3, 4, 5].map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </Field>
          )}
        </div>
        <div className="mt-3 sm:max-w-md">
          <Check
            label="Someone walks, runs or plays sport outdoors most days"
            checked={profile.outdoorExercise}
            onChange={(v) => setProfile((p) => ({ ...p, outdoorExercise: v }))}
          />
        </div>
      </fieldset>

      <fieldset>
        <legend className="font-semibold">Home</legend>
        <div className="mt-3 grid gap-4 sm:grid-cols-3">
          <Field label="Cooking fuel">
            <select
              className={selectClass}
              value={profile.home.cookingFuel}
              onChange={(e) => setProfile((p) => ({ ...p, home: { ...p.home, cookingFuel: e.target.value as Profile["home"]["cookingFuel"] } }))}
            >
              <option value="lpg_png">LPG or piped gas</option>
              <option value="induction">Induction or electric</option>
              <option value="biomass">Wood, coal or dung</option>
            </select>
          </Field>
          <Field label="Winter heating">
            <select
              className={selectClass}
              value={profile.home.heating}
              onChange={(e) => setProfile((p) => ({ ...p, home: { ...p.home, heating: e.target.value as Profile["home"]["heating"] } }))}
            >
              <option value="none">None</option>
              <option value="electric">Electric heater</option>
              <option value="coal_wood">Angithi, coal or wood fire</option>
            </select>
          </Field>
          <Field label="Bedroom size (m²)" hint="A 3 m × 4 m room is 12 m².">
            <input
              type="number"
              inputMode="decimal"
              min={4}
              max={100}
              className={selectClass}
              value={profile.home.bedroomAreaSqM}
              onChange={(e) =>
                setProfile((p) => ({ ...p, home: { ...p.home, bedroomAreaSqM: Math.min(100, Math.max(4, Number(e.target.value) || 4)) } }))
              }
            />
          </Field>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <Check label="We have an air purifier" checked={profile.home.hasPurifier} onChange={(v) => setProfile((p) => ({ ...p, home: { ...p.home, hasPurifier: v } }))} />
          <Check
            label="We burn agarbatti, dhoop or mosquito coils"
            checked={profile.home.burnsIncenseOrCoils}
            onChange={(v) => setProfile((p) => ({ ...p, home: { ...p.home, burnsIncenseOrCoils: v } }))}
          />
          <Check label="Someone smokes indoors" checked={profile.home.smokingIndoors} onChange={(v) => setProfile((p) => ({ ...p, home: { ...p.home, smokingIndoors: v } }))} />
        </div>
      </fieldset>
    </div>
  );
}
