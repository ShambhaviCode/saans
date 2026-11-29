import type { Action, ActionCategory } from "@/domain/plan";
import type { AssistantResponse } from "@/lib/api-types";
import { BandSwatch } from "./AirCard";

const CATEGORY: Record<ActionCategory, { title: string; blurb: string }> = {
  safety: { title: "Safety first", blurb: "Do these whatever the AQI says." },
  routine: { title: "Today's routine", blurb: "When to go out, and how." },
  indoor: { title: "Indoor air", blurb: "Cleaner air where your family spends most hours." },
  commute: { title: "Low-emission travel", blurb: "Less smog for everyone, and what each change saves." },
  community: { title: "Beyond your home", blurb: "Small acts that cut smog on your street." },
};
const ORDER: ActionCategory[] = ["safety", "routine", "indoor", "commute", "community"];

const AI_NOTE: Record<AssistantResponse["aiStatus"], string> = {
  ok: "",
  not_configured: "Gemini is not configured on this server, so this plan comes from Saans's rules alone.",
  unavailable: "Gemini did not respond, so this plan comes from Saans's rules alone. Try again in a moment.",
  rate_limited: "You've asked a lot in the last minute, so this plan comes from Saans's rules alone.",
};

function ActionCard({ action, reason }: { action: Action; reason?: string }) {
  return (
    <li className="rounded-xl border border-line bg-card p-4">
      <p className="font-semibold">{action.title}</p>
      {reason && <p className="mt-1 text-sm font-medium text-accent">{reason}</p>}
      <p className="mt-2 text-sm">{action.detail}</p>
      <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
        <div className="rounded-lg bg-bg p-2">
          <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Why</dt>
          <dd className="mt-0.5">{action.why}</dd>
        </div>
        <div className="rounded-lg bg-accent-soft p-2">
          <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Impact</dt>
          <dd className="mt-0.5">{action.impact}</dd>
        </div>
      </dl>
    </li>
  );
}

export function PlanView({ result }: { result: AssistantResponse }) {
  const { plan, ai, aiStatus } = result;
  const byId = new Map(plan.actions.map((a) => [a.id, a]));
  const top = ai?.priorities.length
    ? ai.priorities.flatMap((p) => (byId.has(p.id) ? [{ action: byId.get(p.id)!, reason: p.reason }] : []))
    : plan.actions.slice(0, 3).map((a) => ({ action: a, reason: undefined }));
  const topIds = new Set(top.map((t) => t.action.id));
  const lang = ai?.language === "hi" ? "hi" : "en";

  return (
    <div className="space-y-8">
      <div className="rounded-2xl border border-line bg-card p-5 shadow-sm">
        <p className="flex items-center gap-2 text-sm font-medium text-muted">
          <BandSwatch level={plan.band.level} className="h-3 w-3" />
          {plan.band.label}
          {!plan.bandFrom24hMean && " (from this hour's reading)"}
        </p>
        <p className="mt-2 text-xl font-semibold">{plan.headline}</p>
        {ai && (
          <div className="mt-4 rounded-xl bg-accent-soft p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-accent">Your brief from Gemini</p>
            <p className="mt-1" lang={lang}>
              {ai.summary}
            </p>
            {ai.answer && (
              <div className="mt-3 border-t border-line pt-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-accent">Answer to your question</p>
                <p className="mt-1 whitespace-pre-line" lang={lang}>
                  {ai.answer}
                </p>
              </div>
            )}
            <p className="mt-3 text-xs text-muted">
              Written by {ai.model}.{" "}
              {ai.removed.length
                ? `Saans removed ${ai.removed.length} part${ai.removed.length > 1 ? "s" : ""} that used numbers it could not verify.`
                : "Every number in it was checked against the live data."}
            </p>
          </div>
        )}
        {aiStatus !== "ok" && <p className="mt-4 rounded-lg bg-warn-soft p-3 text-sm text-warn-ink">{AI_NOTE[aiStatus]}</p>}
      </div>

      <section aria-labelledby="top-heading">
        <h3 id="top-heading" className="text-lg font-semibold">
          Top {top.length} for your family {ai?.priorities.length ? "(chosen by Gemini)" : ""}
        </h3>
        <ol className="mt-3 grid gap-3 md:grid-cols-3">
          {top.map(({ action, reason }) => (
            <ActionCard key={action.id} action={action} reason={reason} />
          ))}
        </ol>
      </section>

      {ORDER.map((cat) => {
        const items = plan.actions.filter((a) => a.category === cat && !topIds.has(a.id));
        if (!items.length) return null;
        return (
          <section key={cat} aria-labelledby={`cat-${cat}`}>
            <h3 id={`cat-${cat}`} className="text-lg font-semibold">
              {CATEGORY[cat].title}
            </h3>
            <p className="text-sm text-muted">{CATEGORY[cat].blurb}</p>
            <ul className="mt-3 grid gap-3 md:grid-cols-2">
              {items.map((a) => (
                <ActionCard key={a.id} action={a} />
              ))}
            </ul>
          </section>
        );
      })}

      {plan.swaps.length > 0 && (
        <section aria-labelledby="swaps-heading" className="rounded-2xl border border-line bg-card p-5">
          <h3 id="swaps-heading" className="text-lg font-semibold">
            What your commute choices change
          </h3>
          <p className="mt-1 text-sm text-muted">
            Now: {plan.commute.mode}
            {plan.commute.weeklyGrams !== null && `, about ${(plan.commute.weeklyGrams / 1000).toFixed(1)} kg of CO2 a week`}. CO2 is a
            stand-in for exhaust: the same fuel that makes it also makes the smog-forming gases.
          </p>
          <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-label="Commute alternatives table, scrolls sideways">
            <table className="w-full min-w-[32rem] text-left text-sm">
              <caption className="sr-only">Alternatives to your commute and what they save</caption>
              <thead>
                <tr className="border-b border-line">
                  <th scope="col" className="py-2 pr-3">Switch to</th>
                  <th scope="col" className="py-2 pr-3">CO2 saved every 4 weeks</th>
                  <th scope="col" className="py-2 pr-3">Smog you breathe</th>
                  <th scope="col" className="py-2">Note</th>
                </tr>
              </thead>
              <tbody>
                {plan.swaps.map((s) => (
                  <tr key={s.label} className="border-b border-line align-top">
                    <th scope="row" className="py-2 pr-3 font-medium">{s.label}</th>
                    <td className="py-2 pr-3 tabular-nums">{s.kgSavedPer4Weeks !== null ? `${s.kgSavedPer4Weeks} kg` : "No sourced figure"}</td>
                    <td className="py-2 pr-3">{s.exposure === "lower" ? "Less" : s.exposure === "higher" ? "More" : "About the same"}</td>
                    <td className="py-2 text-muted">{s.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-muted">Tailpipe CO2 from the India GHG Program&apos;s 2015 road transport factors.</p>
        </section>
      )}
    </div>
  );
}
