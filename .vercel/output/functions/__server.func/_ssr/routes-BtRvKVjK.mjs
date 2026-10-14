import { i as __toESM } from "../_runtime.mjs";
import { b as require_jsx_runtime, q as require_react } from "../_libs/@tanstack/react-router+[...].mjs";
import { i as PLACES } from "./places-C3aUdc8E.mjs";
import { a as RefreshCw, c as CloudLightning, i as Snowflake, o as Flame, r as Thermometer, s as Droplets, t as Wind } from "../_libs/lucide-react.mjs";
import { n as Route, r as getTexasDesk } from "./router-BQkO0fGu.mjs";
import { a as Bar, i as Area, n as YAxis, o as ResponsiveContainer, r as XAxis, s as Tooltip, t as ComposedChart } from "../_libs/recharts+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-BtRvKVjK.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var SEV_TEXT = {
	none: "text-ok",
	watch: "text-watch",
	advisory: "text-watch",
	warning: "text-warn",
	emergency: "text-emerg"
};
var SEV_LABEL = {
	none: "Quiet",
	watch: "Watch",
	advisory: "Advisory",
	warning: "Warning",
	emergency: "Emergency"
};
var ICONS = {
	flood: Droplets,
	severe: CloudLightning,
	heat: Thermometer,
	fire: Flame,
	freeze: Snowflake,
	wind: Wind
};
function fmt(value, digits = 0) {
	if (value == null || Number.isNaN(value)) return "—";
	return value.toFixed(digits);
}
function sky(code, text) {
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
function stamp(iso) {
	return new Intl.DateTimeFormat("en-US", {
		hour: "numeric",
		minute: "2-digit",
		timeZone: "America/Chicago",
		timeZoneName: "short"
	}).format(new Date(iso));
}
function TexasBoard({ desk, places, pending, error, onChoose, onRefresh }) {
	const [chartReady, setChartReady] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => setChartReady(true), []);
	const temp = desk.observed?.tempF ?? desk.model.tempF;
	const source = desk.observed?.tempF != null ? `Observed ${desk.station ?? "NWS"}` : "Model guidance";
	const regions = [...new Set(places.map((place) => place.region))];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "mx-auto min-h-screen w-full max-w-6xl overflow-x-hidden px-4 py-5 sm:px-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs font-medium tracking-[0.18em] text-watch uppercase",
						children: "MYSTIC Texas Desk"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "font-display text-4xl leading-none font-medium text-fg sm:text-5xl",
						children: desk.place.name
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-2 max-w-xl text-sm text-muted",
						children: [
							desk.place.region,
							". ",
							desk.place.note,
							". Official forecast from NWS",
							desk.office ? ` ${desk.office}` : "",
							", model spread shown separately."
						]
					})
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-right text-xs text-muted",
						children: [
							"Updated ",
							stamp(desk.generatedAt),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("br", {}),
							desk.place.lat.toFixed(2),
							"°, ",
							desk.place.lon.toFixed(2),
							"°"
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: onRefresh,
						className: "inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-raised px-4 text-sm text-fg",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `size-4 ${pending ? "animate-spin" : ""}` }), "Refresh"]
					})]
				})]
			}),
			error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-4 rounded-card border border-emerg/40 bg-emerg/10 px-4 py-3 text-sm text-fg",
				children: error
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-5 grid min-w-0 gap-5 lg:grid-cols-[220px_1fr]",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "desk-card block p-3 lg:hidden",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-xs tracking-wide text-muted uppercase",
							children: "Place"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
							value: desk.place.id,
							onChange: (event) => onChoose(event.target.value),
							className: "mt-2 min-h-11 w-full rounded-lg border border-line bg-raised px-3 text-sm text-fg",
							children: places.map((place) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
								value: place.id,
								children: [
									place.region,
									" — ",
									place.name
								]
							}, place.id))
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
						className: "desk-card hidden max-h-[70vh] overflow-auto p-2 lg:sticky lg:top-4 lg:block lg:max-h-[calc(100vh-2rem)]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "px-2 py-2 text-xs tracking-wide text-muted uppercase",
							children: "Places"
						}), regions.map((region) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mb-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "px-2 pt-2 text-xs text-muted",
								children: region
							}), places.filter((place) => place.region === region).map((place) => {
								const active = place.id === desk.place.id;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => onChoose(place.id),
									className: `flex min-h-11 w-full items-center rounded-lg px-2 text-left text-sm ${active ? "bg-watch text-bg" : "text-fg hover:bg-raised"}`,
									children: place.name
								}, place.id);
							})]
						}, region))]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `grid min-w-0 gap-4 ${pending ? "opacity-70" : ""}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "desk-card grid gap-4 p-5 sm:grid-cols-[1.1fr_0.9fr]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: `text-xs tracking-wide uppercase ${SEV_TEXT[desk.banner]}`,
										children: SEV_LABEL[desk.banner]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "font-display text-7xl leading-none text-fg",
										children: [fmt(temp), "°"]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-2 text-sm text-muted",
										children: [
											sky(desk.model.code, desk.observed?.text ?? null),
											" · ",
											source
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-3 text-sm text-fg",
										children: [
											"Feels ",
											fmt(desk.observed?.feelsF ?? desk.model.feelsF),
											"° · Dew point",
											" ",
											fmt(desk.observed?.dewF ?? desk.model.dewF),
											"° · Wind",
											" ",
											fmt(desk.observed?.windMph ?? desk.model.windMph),
											" mph ·",
											" ",
											fmt(desk.observed?.pressureHpa ?? desk.model.pressureHpa, 0),
											" hPa"
										]
									})
								] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-3 gap-2 self-end",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Metric, {
											label: "SPC D1",
											value: desk.spc.day1 ?? "None"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Metric, {
											label: "D2",
											value: desk.spc.day2 ?? "None"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Metric, {
											label: "D3",
											value: desk.spc.day3 ?? "None"
										})
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertRow, {
								title: "At this place",
								alerts: desk.alertsHere,
								empty: "No active NWS alerts on this point."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertRow, {
								title: "Across Texas",
								alerts: desk.alertsTexas,
								empty: "No active statewide alerts in the feed."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "grid gap-4 md:grid-cols-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(HazardColumn, {
									title: "This hour",
									hazards: desk.hazardsNow
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HazardColumn, {
									title: "Next 24 hours",
									hazards: desk.hazardsNext
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "desk-card p-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mb-2 flex items-baseline justify-between gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "font-display text-2xl text-fg",
										children: "Next 36 hours"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-muted",
										children: "Model temperature and chance of rain"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "h-52",
									children: chartReady ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, {
										width: "100%",
										height: "100%",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(ComposedChart, {
											data: desk.hours,
											margin: {
												top: 8,
												right: 8,
												left: 0,
												bottom: 0
											},
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(XAxis, {
													dataKey: "label",
													tick: {
														fill: "#93a59a",
														fontSize: 11
													},
													interval: 5,
													axisLine: false,
													tickLine: false
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, {
													yAxisId: "t",
													tick: {
														fill: "#93a59a",
														fontSize: 11
													},
													width: 36,
													axisLine: false,
													tickLine: false
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, {
													yAxisId: "p",
													orientation: "right",
													tick: {
														fill: "#93a59a",
														fontSize: 11
													},
													width: 32,
													axisLine: false,
													tickLine: false
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, { contentStyle: {
													background: "#1b2420",
													border: "1px solid #33423a",
													borderRadius: 12,
													color: "#e7f0e4"
												} }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bar, {
													yAxisId: "p",
													dataKey: "pop",
													fill: "#d7a441",
													radius: [
														3,
														3,
														0,
														0
													],
													maxBarSize: 10
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Area, {
													yAxisId: "t",
													type: "monotone",
													dataKey: "tempF",
													stroke: "#e7f0e4",
													fill: "#8eae86",
													fillOpacity: .25
												})
											]
										})
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-full rounded-lg bg-raised" })
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "grid gap-4 lg:grid-cols-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "desk-card p-4",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
											className: "font-display text-2xl text-fg",
											children: "Official forecast"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mb-3 text-xs text-muted",
											children: "National Weather Service grid, not rewritten by the model."
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
											className: "divide-y divide-line",
											children: desk.periods.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
												className: "py-3 text-sm text-muted",
												children: "NWS forecast did not load."
											}) : desk.periods.map((period) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
												className: "grid grid-cols-[4.5rem_2.5rem_1fr] items-baseline gap-2 py-2 text-sm sm:grid-cols-[7rem_3rem_1fr]",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-muted",
														children: period.name
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "font-medium text-fg",
														children: [fmt(period.tempF), "°"]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "text-fg",
														children: [period.forecast, period.pop != null ? ` · ${Math.round(period.pop)}%` : ""]
													})
												]
											}, period.name))
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "desk-card p-4",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
											className: "font-display text-2xl text-fg",
											children: "Model days"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mb-3 text-xs text-muted",
											children: "Open-Meteo with GFS ensemble high-temperature band. Confidence falls with lead time."
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
											className: "divide-y divide-line",
											children: desk.days.map((day) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
												className: "grid min-w-0 grid-cols-1 gap-1 py-2 text-sm sm:grid-cols-[6.5rem_1fr]",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-muted",
													children: day.label
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "min-w-0 text-fg",
													children: [
														fmt(day.highF),
														"° / ",
														fmt(day.lowF),
														"°",
														day.highLow != null && day.highHigh != null ? ` · band ${fmt(day.highLow)}–${fmt(day.highHigh)}°` : "",
														" · ",
														fmt(day.rainIn, 2),
														" in",
														day.rainHigh != null ? ` (upper ${fmt(day.rainHigh, 2)})` : "",
														" · ",
														Math.round(day.tempConfidence * 100),
														"% temp confidence"
													]
												})]
											}, day.label))
										})
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "desk-card min-w-0 p-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "font-display text-2xl text-fg",
										children: "Rivers"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mb-3 text-xs text-muted",
										children: "USGS instantaneous discharge. A 6-hour jump is a rise, not a flood stage. Stage is feet on the gauge, not action stage."
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "max-w-full overflow-x-auto",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
											className: "w-full text-left text-sm",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
												className: "text-xs text-muted",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
														className: "py-2 font-medium",
														children: "Gauge"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
														className: "py-2 font-medium",
														children: "cfs"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
														className: "py-2 font-medium",
														children: "Stage ft"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
														className: "py-2 font-medium",
														children: "6h change"
													})
												] })
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: desk.gauges.map((gauge) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
												className: "border-t border-line",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
														className: "py-2 pr-3 text-fg",
														children: [gauge.name, gauge.primary ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "ml-2 text-xs text-watch",
															children: "local"
														}) : null]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "py-2 text-fg",
														children: fmt(gauge.cfs, gauge.cfs != null && gauge.cfs < 20 ? 1 : 0)
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "py-2 text-fg",
														children: fmt(gauge.stageFt, 2)
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "py-2 text-fg",
														children: gauge.jumpCfs == null ? "—" : `${gauge.jumpCfs > 0 ? "+" : ""}${Math.round(gauge.jumpCfs)} cfs`
													})
												]
											}, gauge.id)) })]
										})
									}),
									desk.discharge.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-3 text-xs text-muted",
										children: [
											"Modeled river discharge near this point (not a gauge):",
											" ",
											desk.discharge.slice(0, 5).map((day) => `${day.label} ${fmt(day.cfs, day.cfs != null && day.cfs < 50 ? 1 : 0)} cfs`).join(" · ")
										]
									}) : null
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "desk-card p-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "font-display text-2xl text-fg",
										children: "What the old forecast got wrong"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
										className: "mt-3 grid gap-3 text-sm text-fg",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
												"Pressure of ",
												fmt(desk.scaleDemo.pressureHpa, 1),
												" hPa was stored as hPa times 10, then divided by 100 inside the phase-space bin. That bin is ",
												desk.scaleDemo.legacyBin ?? "—",
												". The same pressure at the scale the forecaster expected lands in bin ",
												desk.scaleDemo.fixedBin ?? "—",
												". This desk keeps physical units."
											] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Humidity from the live feed was a raw percent. The forecaster integer-divided that by 100 before scoring, so every realistic humidity became bin 0. Moisture is scored from dewpoint depression instead." }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
												"Dewpoint depression here is ",
												fmt(desk.scaleDemo.depressionF, 0),
												"°F, moisture index",
												" ",
												fmt(desk.scaleDemo.moisture, 2),
												". The old instability term adds temperature minus dewpoint, so a dry 98/40 West Texas afternoon scored ",
												fmt(desk.scaleDemo.legacyDry, 0),
												" against",
												" ",
												fmt(desk.scaleDemo.legacyHere, 0),
												" here. Drier air was treated as more unstable. That sign is reversed."
											] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "A 1-day and a 14-day call ran the same series and only changed the label. This hour and the next 24 hours are separate, and confidence drops as the lead grows. Nothing is scored at 100%." }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Guadalupe at Comfort is gauge 08167000, not Kerrville. Kerrville is 08166200. The North Fork gauge at Hunt is 08165300, upstream of Kerrville. Those names now match the USGS site file." }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "The previous operator page animated counters and did not load a forecast. Integer arithmetic does not cancel chaos. This desk shows the NWS forecast, SPC polygons, USGS gauges, and a labeled model with spread." })
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-4 text-xs text-muted",
										children: [
											"Feeds:",
											" ",
											desk.sources.map((sourceNote) => `${sourceNote.id} ${sourceNote.ok ? "up" : "down"}`).join(" · ")
										]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "desk-card p-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "font-display text-2xl text-fg",
										children: "What the new papers add"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-2 text-sm text-muted",
										children: "The Safe Basis, Saros, and exact-integer Navier–Stokes notes were checked in integer arithmetic. A line is used for the forecast only when it changes the sky. None of them do."
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
										className: "mt-3 grid gap-3",
										children: desk.register.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
											className: "min-w-0 text-sm",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-fg",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: row.verdict === "fails" ? "text-warn" : "text-ok",
													children: row.verdict === "fails" ? "Rejected" : "Filed"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "ml-2",
													children: row.title
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-muted",
												children: row.detail
											})]
										}, row.id))
									})
								]
							})
						]
					})
				]
			})
		]
	});
}
function Metric({ label, value }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-lg bg-raised px-3 py-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-xs tracking-wide text-muted uppercase",
			children: label
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-1 text-lg text-fg",
			children: value
		})]
	});
}
function AlertRow({ title, alerts, empty }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "desk-card p-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
			className: "font-display text-xl text-fg",
			children: title
		}), alerts.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-2 text-sm text-muted",
			children: empty
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
			className: "mt-2 grid gap-2",
			children: alerts.map((alert) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
				className: "text-sm",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-warn",
						children: alert.event
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-muted",
						children: [" · ", alert.severity]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm break-words text-fg",
						children: alert.headline
					})
				]
			}, `${alert.event}-${alert.area}`))
		})]
	});
}
function HazardColumn({ title, hazards }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "desk-card p-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
			className: "font-display text-2xl text-fg",
			children: title
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
			className: "mt-3 grid gap-3",
			children: hazards.map((hazard) => {
				const Icon = ICONS[hazard.id];
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
					className: "grid grid-cols-[1.5rem_1fr] gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
						className: `mt-0.5 size-4 ${SEV_TEXT[hazard.severity]}`,
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-sm text-fg",
						children: [
							hazard.title,
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `ml-2 ${SEV_TEXT[hazard.severity]}`,
								children: SEV_LABEL[hazard.severity]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "ml-2 text-xs text-muted",
								children: [Math.round(hazard.confidence * 100), "% guidance skill"]
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted",
						children: hazard.drivers[0]
					})] })]
				}, hazard.id);
			})
		})]
	});
}
function Home() {
	const initial = Route.useLoaderData();
	const [desk, setDesk] = (0, import_react.useState)(initial);
	const [pending, setPending] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	async function choose(placeId) {
		setPending(true);
		setError(null);
		try {
			const next = await getTexasDesk({ data: { placeId } });
			setDesk(next);
		} catch (cause) {
			setError(cause instanceof Error ? cause.message : "Forecast refresh failed");
		} finally {
			setPending(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TexasBoard, {
		desk,
		places: PLACES,
		pending,
		error,
		onChoose: (placeId) => void choose(placeId),
		onRefresh: () => void choose(desk.place.id)
	});
}
//#endregion
export { Home as component };
