import { useEffect, useState } from "react";
import {
  CloudLightning,
  Droplets,
  Flame,
  RefreshCw,
  Snowflake,
  Thermometer,
  Wind,
} from "lucide-react";
import {
  Area,
  Bar,
  ComposedChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Place } from "@/lib/texas/places";
import type { Desk, Hazard, Severity } from "@/lib/texas/types";

const SEV_TEXT: Record<Severity, string> = {
  none: "text-ok",
  watch: "text-watch",
  advisory: "text-watch",
  warning: "text-warn",
  emergency: "text-emerg",
};

const SEV_LABEL: Record<Severity, string> = {
  none: "Quiet",
  watch: "Watch",
  advisory: "Advisory",
  warning: "Warning",
  emergency: "Emergency",
};

const ICONS = {
  flood: Droplets,
  severe: CloudLightning,
  heat: Thermometer,
  fire: Flame,
  freeze: Snowflake,
  wind: Wind,
} as const;

function fmt(value: number | null | undefined, digits = 0): string {
  if (value == null || Number.isNaN(value)) return "—";
  return value.toFixed(digits);
}

function sky(code: number | null, text: string | null): string {
  if (text) return text;
  if (code == null) return "Waiting on observations";
  if (code === 0) return "Clear";
  if (code <= 3) return "Partly cloudy";
  if (code <= 48) return "Fog";
  if (code <= 67) return "Rain";
  if (code <= 77) return "Wintry mix";
  if (code <= 82) return "Showers";
  if (code >= 95) return "Thunderstorms";
  return "Cloudy";
}

function stamp(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/Chicago",
    timeZoneName: "short",
  }).format(new Date(iso));
}

export function TexasBoard({
  desk,
  places,
  pending,
  error,
  onChoose,
  onRefresh,
}: {
  desk: Desk;
  places: Place[];
  pending: boolean;
  error: string | null;
  onChoose: (placeId: string) => void;
  onRefresh: () => void;
}) {
  const [chartReady, setChartReady] = useState(false);
  useEffect(() => setChartReady(true), []);

  const temp = desk.observed?.tempF ?? desk.model.tempF;
  const source = desk.observed?.tempF != null ? `Observed ${desk.station ?? "NWS"}` : "Model guidance";
  const regions = [...new Set(places.map((place) => place.region))];

  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl overflow-x-hidden px-4 py-5 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <p className="text-xs font-medium tracking-[0.18em] text-watch uppercase">MYSTIC Texas Desk</p>
          <h1 className="font-display text-4xl leading-none font-medium text-fg sm:text-5xl">{desk.place.name}</h1>
          <p className="mt-2 max-w-xl text-sm text-muted">
            {desk.place.region}. {desk.place.note}. Official forecast from NWS
            {desk.office ? ` ${desk.office}` : ""}, model spread shown separately.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <p className="text-right text-xs text-muted">
            Updated {stamp(desk.generatedAt)}
            <br />
            {desk.place.lat.toFixed(2)}°, {desk.place.lon.toFixed(2)}°
          </p>
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-raised px-4 text-sm text-fg"
          >
            <RefreshCw className={`size-4 ${pending ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </header>

      {error ? (
        <p className="mt-4 rounded-card border border-emerg/40 bg-emerg/10 px-4 py-3 text-sm text-fg">{error}</p>
      ) : null}

      <div className="mt-5 grid min-w-0 gap-5 lg:grid-cols-[220px_1fr]">
        <label className="desk-card block p-3 lg:hidden">
          <span className="text-xs tracking-wide text-muted uppercase">Place</span>
          <select
            value={desk.place.id}
            onChange={(event) => onChoose(event.target.value)}
            className="mt-2 min-h-11 w-full rounded-lg border border-line bg-raised px-3 text-sm text-fg"
          >
            {places.map((place) => (
              <option key={place.id} value={place.id}>
                {place.region} — {place.name}
              </option>
            ))}
          </select>
        </label>
        <nav className="desk-card hidden max-h-[70vh] overflow-auto p-2 lg:sticky lg:top-4 lg:block lg:max-h-[calc(100vh-2rem)]">
          <p className="px-2 py-2 text-xs tracking-wide text-muted uppercase">Places</p>
          {regions.map((region) => (
            <div key={region} className="mb-2">
              <p className="px-2 pt-2 text-xs text-muted">{region}</p>
              {places
                .filter((place) => place.region === region)
                .map((place) => {
                  const active = place.id === desk.place.id;
                  return (
                    <button
                      key={place.id}
                      type="button"
                      onClick={() => onChoose(place.id)}
                      className={`flex min-h-11 w-full items-center rounded-lg px-2 text-left text-sm ${
                        active ? "bg-watch text-bg" : "text-fg hover:bg-raised"
                      }`}
                    >
                      {place.name}
                    </button>
                  );
                })}
            </div>
          ))}
        </nav>

        <div className={`grid min-w-0 gap-4 ${pending ? "opacity-70" : ""}`}>
          <section className="desk-card grid gap-4 p-5 sm:grid-cols-[1.1fr_0.9fr]">
            <div>
              <p className={`text-xs tracking-wide uppercase ${SEV_TEXT[desk.banner]}`}>{SEV_LABEL[desk.banner]}</p>
              <p className="font-display text-7xl leading-none text-fg">{fmt(temp)}°</p>
              <p className="mt-2 text-sm text-muted">
                {sky(desk.model.code, desk.observed?.text ?? null)} · {source}
              </p>
              <p className="mt-3 text-sm text-fg">
                Feels {fmt(desk.observed?.feelsF ?? desk.model.feelsF)}° · Dew point{" "}
                {fmt(desk.observed?.dewF ?? desk.model.dewF)}° · Wind{" "}
                {fmt(desk.observed?.windMph ?? desk.model.windMph)} mph ·{" "}
                {fmt(desk.observed?.pressureHpa ?? desk.model.pressureHpa, 0)} hPa
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2 self-end">
              <Metric label="SPC D1" value={desk.spc.day1 ?? "None"} />
              <Metric label="D2" value={desk.spc.day2 ?? "None"} />
              <Metric label="D3" value={desk.spc.day3 ?? "None"} />
            </div>
          </section>

          <AlertRow title="At this place" alerts={desk.alertsHere} empty="No active NWS alerts on this point." />
          <AlertRow title="Across Texas" alerts={desk.alertsTexas} empty="No active statewide alerts in the feed." />

          <section className="grid gap-4 md:grid-cols-2">
            <HazardColumn title="This hour" hazards={desk.hazardsNow} />
            <HazardColumn title="Next 24 hours" hazards={desk.hazardsNext} />
          </section>

          <section className="desk-card p-4">
            <div className="mb-2 flex items-baseline justify-between gap-3">
              <h2 className="font-display text-2xl text-fg">Next 36 hours</h2>
              <p className="text-xs text-muted">Model temperature and chance of rain</p>
            </div>
            <div className="h-52">
              {chartReady ? (
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={desk.hours} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <XAxis dataKey="label" tick={{ fill: "#93a59a", fontSize: 11 }} interval={5} axisLine={false} tickLine={false} />
                    <YAxis yAxisId="t" tick={{ fill: "#93a59a", fontSize: 11 }} width={36} axisLine={false} tickLine={false} />
                    <YAxis yAxisId="p" orientation="right" tick={{ fill: "#93a59a", fontSize: 11 }} width={32} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{ background: "#1b2420", border: "1px solid #33423a", borderRadius: 12, color: "#e7f0e4" }}
                    />
                    <Bar yAxisId="p" dataKey="pop" fill="#d7a441" radius={[3, 3, 0, 0]} maxBarSize={10} />
                    <Area yAxisId="t" type="monotone" dataKey="tempF" stroke="#e7f0e4" fill="#8eae86" fillOpacity={0.25} />
                  </ComposedChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full rounded-lg bg-raised" />
              )}
            </div>
          </section>

          <section className="grid gap-4 lg:grid-cols-2">
            <div className="desk-card p-4">
              <h2 className="font-display text-2xl text-fg">Official forecast</h2>
              <p className="mb-3 text-xs text-muted">National Weather Service grid, not rewritten by the model.</p>
              <ul className="divide-y divide-line">
                {desk.periods.length === 0 ? (
                  <li className="py-3 text-sm text-muted">NWS forecast did not load.</li>
                ) : (
                  desk.periods.map((period) => (
                    <li key={period.name} className="grid grid-cols-[4.5rem_2.5rem_1fr] items-baseline gap-2 py-2 text-sm sm:grid-cols-[7rem_3rem_1fr]">
                      <span className="text-muted">{period.name}</span>
                      <span className="font-medium text-fg">{fmt(period.tempF)}°</span>
                      <span className="text-fg">
                        {period.forecast}
                        {period.pop != null ? ` · ${Math.round(period.pop)}%` : ""}
                      </span>
                    </li>
                  ))
                )}
              </ul>
            </div>
            <div className="desk-card p-4">
              <h2 className="font-display text-2xl text-fg">Model days</h2>
              <p className="mb-3 text-xs text-muted">Open-Meteo with GFS ensemble high-temperature band. Confidence falls with lead time.</p>
              <ul className="divide-y divide-line">
                {desk.days.map((day) => (
                  <li key={day.label} className="grid min-w-0 grid-cols-1 gap-1 py-2 text-sm sm:grid-cols-[6.5rem_1fr]">
                    <span className="text-muted">{day.label}</span>
                    <span className="min-w-0 text-fg">
                      {fmt(day.highF)}° / {fmt(day.lowF)}°
                      {day.highLow != null && day.highHigh != null
                        ? ` · band ${fmt(day.highLow)}–${fmt(day.highHigh)}°`
                        : ""}
                      {" · "}
                      {fmt(day.rainIn, 2)} in
                      {day.rainHigh != null ? ` (upper ${fmt(day.rainHigh, 2)})` : ""}
                      {" · "}
                      {Math.round(day.tempConfidence * 100)}% temp confidence
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="desk-card min-w-0 p-4">
            <h2 className="font-display text-2xl text-fg">Rivers</h2>
            <p className="mb-3 text-xs text-muted">
              USGS instantaneous discharge. A 6-hour jump is a rise, not a flood stage. Stage is feet on the gauge, not action stage.
            </p>
            <div className="max-w-full overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs text-muted">
                  <tr>
                    <th className="py-2 font-medium">Gauge</th>
                    <th className="py-2 font-medium">cfs</th>
                    <th className="py-2 font-medium">Stage ft</th>
                    <th className="py-2 font-medium">6h change</th>
                  </tr>
                </thead>
                <tbody>
                  {desk.gauges.map((gauge) => (
                    <tr key={gauge.id} className="border-t border-line">
                      <td className="py-2 pr-3 text-fg">
                        {gauge.name}
                        {gauge.primary ? <span className="ml-2 text-xs text-watch">local</span> : null}
                      </td>
                      <td className="py-2 text-fg">{fmt(gauge.cfs, gauge.cfs != null && gauge.cfs < 20 ? 1 : 0)}</td>
                      <td className="py-2 text-fg">{fmt(gauge.stageFt, 2)}</td>
                      <td className="py-2 text-fg">
                        {gauge.jumpCfs == null ? "—" : `${gauge.jumpCfs > 0 ? "+" : ""}${Math.round(gauge.jumpCfs)} cfs`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {desk.discharge.length > 0 ? (
              <p className="mt-3 text-xs text-muted">
                Modeled river discharge near this point (not a gauge):{" "}
                {desk.discharge
                  .slice(0, 5)
                  .map((day) => `${day.label} ${fmt(day.cfs, day.cfs != null && day.cfs < 50 ? 1 : 0)} cfs`)
                  .join(" · ")}
              </p>
            ) : null}
          </section>

          <section className="desk-card p-4">
            <h2 className="font-display text-2xl text-fg">What the old forecast got wrong</h2>
            <ul className="mt-3 grid gap-3 text-sm text-fg">
              <li>
                Pressure of {fmt(desk.scaleDemo.pressureHpa, 1)} hPa was stored as hPa times 10, then divided by 100
                inside the phase-space bin. That bin is {desk.scaleDemo.legacyBin ?? "—"}. The same pressure at the
                scale the forecaster expected lands in bin {desk.scaleDemo.fixedBin ?? "—"}. This desk keeps physical units.
              </li>
              <li>
                Humidity from the live feed was a raw percent. The forecaster integer-divided that by 100 before
                scoring, so every realistic humidity became bin 0. Moisture is scored from dewpoint depression instead.
              </li>
              <li>
                Dewpoint depression here is {fmt(desk.scaleDemo.depressionF, 0)}°F, moisture index{" "}
                {fmt(desk.scaleDemo.moisture, 2)}. The old instability term adds temperature minus dewpoint, so a dry
                98/40 West Texas afternoon scored {fmt(desk.scaleDemo.legacyDry, 0)} against{" "}
                {fmt(desk.scaleDemo.legacyHere, 0)} here. Drier air was treated as more unstable. That sign is reversed.
              </li>
              <li>
                A 1-day and a 14-day call ran the same series and only changed the label. This hour and the next 24
                hours are separate, and confidence drops as the lead grows. Nothing is scored at 100%.
              </li>
              <li>
                Guadalupe at Comfort is gauge 08167000, not Kerrville. Kerrville is 08166200. The North Fork gauge at Hunt is 08165300, upstream of Kerrville. Those names now match the USGS site file.
              </li>
              <li>
                The previous operator page animated counters and did not load a forecast. Integer arithmetic does not
                cancel chaos. This desk shows the NWS forecast, SPC polygons, USGS gauges, and a labeled model with spread.
              </li>
            </ul>
            <p className="mt-4 text-xs text-muted">
              Feeds:{" "}
              {desk.sources.map((sourceNote) => `${sourceNote.id} ${sourceNote.ok ? "up" : "down"}`).join(" · ")}
            </p>
          </section>

          <section className="desk-card p-4">
            <h2 className="font-display text-2xl text-fg">What the new papers add</h2>
            <p className="mt-2 text-sm text-muted">
              The Safe Basis, Saros, and exact-integer Navier–Stokes notes were checked in integer arithmetic.
              A line is used for the forecast only when it changes the sky. None of them do.
            </p>
            <ul className="mt-3 grid gap-3">
              {desk.register.map((row) => (
                <li key={row.id} className="min-w-0 text-sm">
                  <p className="text-fg">
                    <span className={row.verdict === "fails" ? "text-warn" : "text-ok"}>
                      {row.verdict === "fails" ? "Rejected" : "Filed"}
                    </span>
                    <span className="ml-2">{row.title}</span>
                  </p>
                  <p className="text-muted">{row.detail}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </main>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-raised px-3 py-3">
      <p className="text-xs tracking-wide text-muted uppercase">{label}</p>
      <p className="mt-1 text-lg text-fg">{value}</p>
    </div>
  );
}

function AlertRow({ title, alerts, empty }: { title: string; alerts: Desk["alertsHere"]; empty: string }) {
  return (
    <section className="desk-card p-4">
      <h2 className="font-display text-xl text-fg">{title}</h2>
      {alerts.length === 0 ? (
        <p className="mt-2 text-sm text-muted">{empty}</p>
      ) : (
        <ul className="mt-2 grid gap-2">
          {alerts.map((alert) => (
            <li key={`${alert.event}-${alert.area}`} className="text-sm">
              <span className="text-warn">{alert.event}</span>
              <span className="text-muted"> · {alert.severity}</span>
              <p className="text-sm break-words text-fg">{alert.headline}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function HazardColumn({ title, hazards }: { title: string; hazards: Hazard[] }) {
  return (
    <section className="desk-card p-4">
      <h2 className="font-display text-2xl text-fg">{title}</h2>
      <ul className="mt-3 grid gap-3">
        {hazards.map((hazard) => {
          const Icon = ICONS[hazard.id];
          return (
            <li key={hazard.id} className="grid grid-cols-[1.5rem_1fr] gap-3">
              <Icon className={`mt-0.5 size-4 ${SEV_TEXT[hazard.severity]}`} aria-hidden="true" />
              <div>
                <p className="text-sm text-fg">
                  {hazard.title}
                  <span className={`ml-2 ${SEV_TEXT[hazard.severity]}`}>{SEV_LABEL[hazard.severity]}</span>
                  <span className="ml-2 text-xs text-muted">{Math.round(hazard.confidence * 100)}% guidance skill</span>
                </p>
                <p className="text-xs text-muted">{hazard.drivers[0]}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
