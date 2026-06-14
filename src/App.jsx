const { useState, useEffect, useRef, useCallback } = React;

/* ── Emission calculation constants ── */
const EMISSION_FACTORS = {
  car: 0.00021,        // tCO2e per km per week -> per year = * 52
  flight: 1.5,         // tCO2e per flight (avg international)
  transit: 0.03,       // tCO2e per commute day per week -> * 52 (saved vs car)
  electricity: 0.00023,// tCO2e per kWh per month -> * 12
  gas: 0.002,          // tCO2e per unit per month -> * 12
  waste: 0.005,        // multiplier per % waste
  shopping: 0.0004,    // tCO2e per ₹ per month -> * 12
};

const DIET_EMISSIONS = {
  "heavy-meat": 3.3,
  "average": 2.5,
  "flexitarian": 1.9,
  "vegetarian": 1.4,
  "vegan": 1.1,
};

const CATEGORY_COLORS = {
  Transport: "#42a5f5",
  Home: "#4caf50",
  Food: "#ffb300",
  Shopping: "#ef5350",
};

function calcEmissions(inputs) {
  const transport = Math.max(0,
    (inputs.car * EMISSION_FACTORS.car * 52) +
    (inputs.flights * EMISSION_FACTORS.flight) -
    (inputs.transit * EMISSION_FACTORS.transit * 52)
  );
  const home = Math.max(0,
    (inputs.electricity * EMISSION_FACTORS.electricity * 12) +
    (inputs.gas * EMISSION_FACTORS.gas * 12)
  );
  const food = Math.max(0,
    DIET_EMISSIONS[inputs.diet] + (inputs.foodWaste * EMISSION_FACTORS.waste)
  );
  const shopping = Math.max(0, inputs.shopping * EMISSION_FACTORS.shopping * 12);
  return {
    transport: +transport.toFixed(2),
    home: +home.toFixed(2),
    food: +food.toFixed(2),
    shopping: +shopping.toFixed(2),
    total: +(transport + home + food + shopping).toFixed(2),
  };
}

/* ── Default inputs ── */
const DEFAULT_INPUTS = {
  car: 150, flights: 2, transit: 2,
  electricity: 300, gas: 30,
  diet: "average", foodWaste: 30,
  shopping: 400,
};

/* ── Actions catalogue ── */
const ACTIONS = [
  { id: 1, emoji: "🚲", label: "Cycle or walk short trips", desc: "Replace car trips under 5 km with cycling or walking.", save: 0.40, color: "#e3f2fd", cat: "Transport" },
  { id: 2, emoji: "🥗", label: "Meat-free Mondays", desc: "Skip meat one day per week — the single easiest food change.", save: 0.15, color: "#f1f8e9", cat: "Food" },
  { id: 3, emoji: "⚡", label: "Switch to renewable energy", desc: "Move to a green electricity tariff with minimal effort.", save: 0.60, color: "#e8f5e9", cat: "Home" },
  { id: 4, emoji: "🌡️", label: "Lower thermostat by 2°C", desc: "Saves ~10% on heating bills and cuts emissions meaningfully.", save: 0.20, color: "#fff3e0", cat: "Home" },
  { id: 5, emoji: "✈️", label: "Skip one long-haul flight", desc: "Take the train or video-call instead of flying once a year.", save: 0.80, color: "#fce4ec", cat: "Transport" },
  { id: 6, emoji: "👕", label: "Buy secondhand clothing", desc: "Choose pre-loved items over new — cuts embodied carbon 60–80%.", save: 0.25, color: "#f3e5f5", cat: "Shopping" },
  { id: 7, emoji: "♻️", label: "Halve your food waste", desc: "Plan meals and store food properly — less waste = less emissions.", save: 0.18, color: "#f1f8e9", cat: "Food" },
  { id: 8, emoji: "🔌", label: "Unplug standby devices", desc: "Fully power down electronics when not in use.", save: 0.10, color: "#e3f2fd", cat: "Home" },
];

/* ── Tip catalogue ── */
const TIPS = [
  { emoji: "🚌", cat: "Transport", catColor: "#e3f2fd", catText: "#1565c0", title: "Use public transit", desc: "Swapping a 20 km daily car commute to bus or train saves roughly 1.4 t CO₂e annually.", impact: "High", impactColor: "#fce4ec", impactText: "#c62828" },
  { emoji: "🌱", cat: "Food", catColor: "#f1f8e9", catText: "#2e7d32", title: "Eat seasonal & local", desc: "Food miles matter less than food type, but seasonal produce uses far less energy in production.", impact: "Medium", impactColor: "#fff3e0", impactText: "#e65100" },
  { emoji: "💡", cat: "Home", catColor: "#e8f5e9", catText: "#1b5e20", title: "Switch to LED lighting", desc: "LEDs use 75% less energy than incandescents and last 25× longer.", impact: "Low", impactColor: "#e8f5e9", impactText: "#2e7d32" },
  { emoji: "🛁", cat: "Home", catColor: "#e8f5e9", catText: "#1b5e20", title: "Shorten your showers", desc: "Each minute off your daily shower saves around 15 litres and cuts water-heating energy by 10%.", impact: "Low", impactColor: "#e8f5e9", impactText: "#2e7d32" },
  { emoji: "🐄", cat: "Food", catColor: "#f1f8e9", catText: "#2e7d32", title: "Cut beef & lamb", desc: "Beef emits 20× more CO₂e per gram of protein than plant proteins. Even halving saves 0.5 t/yr.", impact: "High", impactColor: "#fce4ec", impactText: "#c62828" },
  { emoji: "🚗", cat: "Transport", catColor: "#e3f2fd", catText: "#1565c0", title: "Try an EV or hybrid", desc: "Switching from a petrol car to an EV cuts transport emissions by up to 70% on the average grid.", impact: "High", impactColor: "#fce4ec", impactText: "#c62828" },
  { emoji: "🏠", cat: "Home", catColor: "#e8f5e9", catText: "#1b5e20", title: "Insulate your home", desc: "Proper loft and cavity wall insulation can cut heating energy by 30%, saving ~0.5 t/yr.", impact: "High", impactColor: "#fce4ec", impactText: "#c62828" },
  { emoji: "📦", cat: "Shopping", catColor: "#f3e5f5", catText: "#6a1b9a", title: "Repair before replace", desc: "Repairing electronics extends their life and avoids the large manufacturing carbon footprint.", impact: "Medium", impactColor: "#fff3e0", impactText: "#e65100" },
  { emoji: "🌳", cat: "Offset", catColor: "#f1f8e9", catText: "#2e7d32", title: "Offset unavoidable emissions", desc: "After reducing what you can, verified offsets (Gold Standard, VCS) compensate the rest.", impact: "Medium", impactColor: "#fff3e0", impactText: "#e65100" },
];

/* ── AI system prompt ── */
const SYSTEM_PROMPT = `You are CarbonLens AI, a friendly, knowledgeable, and actionable carbon footprint advisor embedded in the CarbonLens app. Your role is to help users understand, track, and reduce their personal carbon emissions.

Keep responses concise (2–4 short paragraphs max), warm, and practical. Always:
- Cite specific numbers when possible (e.g. "switching to a flexitarian diet saves ~0.6 t CO₂e/year")
- Prioritise high-impact actions over minor tweaks
- Be encouraging, never preachy or guilt-tripping
- Tailor advice to the user's context when they share it
- Use simple analogies (e.g. "equivalent to planting X trees" or "like taking Y cars off the road")

Focus areas: transport, food, home energy, shopping, and travel. You can also explain climate science simply when asked.`;

/* ── Donut Chart ── */
function DonutChart({ data }) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);
  useEffect(() => {
    if (!canvasRef.current) return;
    if (chartRef.current) chartRef.current.destroy();
    const labels = Object.keys(data);
    const values = Object.values(data);
    const colors = labels.map(l => CATEGORY_COLORS[l] || "#9e9e9e");
    chartRef.current = new Chart(canvasRef.current, {
      type: "doughnut",
      data: { labels, datasets: [{ data: values, backgroundColor: colors, borderWidth: 2, borderColor: "#fff", hoverOffset: 6 }] },
      options: {
        cutout: "70%",
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => ` ${ctx.label}: ${ctx.parsed.toFixed(2)} t CO₂e` } } },
        animation: { animateRotate: true, duration: 500 },
      },
    });
    return () => { if (chartRef.current) chartRef.current.destroy(); };
  }, [data]);
  return React.createElement("canvas", { ref: canvasRef, style: { width: "160px", height: "160px" }, "aria-label": "Donut chart of carbon footprint by category" });
}

/* ── Bar component ── */
function EmissionBar({ label, value, max, color }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return React.createElement("div", { className: "bar-row" },
    React.createElement("div", { className: "bar-meta" },
      React.createElement("span", null, label),
      React.createElement("span", { style: { fontWeight: 600, color } }, `${value.toFixed(2)} t CO₂e`)
    ),
    React.createElement("div", { className: "bar-track" },
      React.createElement("div", { className: "bar-fill", style: { width: `${pct}%`, background: color } })
    )
  );
}

/* ── Progress Ring ── */
function ProgressRing({ pct, saved, pledged }) {
  const r = 30, C = 2 * Math.PI * r;
  const offset = C - (pct / 100) * C;
  return React.createElement("div", { className: "progress-section" },
    React.createElement("div", { className: "progress-ring-wrap" },
      React.createElement("svg", { width: 80, height: 80, viewBox: "0 0 80 80" },
        React.createElement("circle", { cx: 40, cy: 40, r, fill: "none", stroke: "#d4edda", strokeWidth: 8 }),
        React.createElement("circle", { cx: 40, cy: 40, r, fill: "none", stroke: "#2e7d32", strokeWidth: 8, strokeDasharray: C, strokeDashoffset: offset, strokeLinecap: "round" })
      ),
      React.createElement("div", { className: "progress-ring-label" }, `${Math.round(pct)}%`, React.createElement("small", null, "done"))
    ),
    React.createElement("div", { className: "progress-info" },
      React.createElement("h4", null, `${saved.toFixed(1)} t CO₂e saved / year`),
      React.createElement("p", null, `${pledged} of ${ACTIONS.length} actions pledged · equivalent to planting ${Math.round(saved * 45)} trees`)
    )
  );
}

/* ── Header ── */
function Header({ page, setPage }) {
  const pages = [
    { id: "home", label: "Dashboard", icon: "📊" },
    { id: "tracker", label: "Log habits", icon: "📝" },
    { id: "actions", label: "Actions", icon: "🌱" },
    { id: "tips", label: "Tips", icon: "💡" },
    { id: "assistant", label: "AI advisor", icon: "💬" },
  ];
  return React.createElement(React.Fragment, null,
    React.createElement("header", { className: "header" },
      React.createElement("div", { className: "header-inner" },
        React.createElement("div", { className: "logo" },
          React.createElement("span", { className: "logo-leaf" }, "🌿"),
          React.createElement("div", null,
            React.createElement("div", null, "CarbonLens"),
            React.createElement("div", { className: "logo-tagline" }, "Know your footprint")
          )
        ),
        React.createElement("nav", { className: "header-nav", "aria-label": "Main navigation" },
          ...pages.map(p =>
            React.createElement("button", {
              key: p.id,
              className: `nav-btn ${page === p.id ? "active" : ""}`,
              onClick: () => setPage(p.id),
              "aria-current": page === p.id ? "page" : undefined,
            }, p.label)
          )
        )
      )
    ),
    React.createElement("nav", { className: "bottom-nav", "aria-label": "Main navigation" },
      ...pages.map(p =>
        React.createElement("button", {
          key: p.id,
          className: `bottom-nav-btn ${page === p.id ? "active" : ""}`,
          onClick: () => setPage(p.id),
          "aria-current": page === p.id ? "page" : undefined,
          "aria-label": p.label,
        },
          React.createElement("span", { className: "bottom-nav-icon", "aria-hidden": "true" }, p.icon),
          React.createElement("span", { className: "bottom-nav-label" }, p.label)
        )
      )
    )
  );
}

/* ── Dashboard page ── */
function DashboardPage({ emissions, inputs, toggledActions, setPage }) {
  const globalAvg = 7.1;
  const parisTarget = 2.0;
  const diff = +(((emissions.total - globalAvg) / globalAvg) * 100).toFixed(0);
  const isAbove = emissions.total > globalAvg;
  const savedByActions = ACTIONS.filter((_, i) => toggledActions[i]).reduce((s, a) => s + a.save, 0);
  const projectedTotal = Math.max(0, emissions.total - savedByActions);
  const donutData = {
    Transport: emissions.transport,
    Home: emissions.home,
    Food: emissions.food,
    Shopping: emissions.shopping,
  };
  const maxCat = Math.max(...Object.values(donutData));

  return React.createElement("div", null,
    React.createElement("div", { className: "hero" },
      React.createElement("div", { className: "hero-eyebrow" }, "Personal Carbon Dashboard"),
      React.createElement("h1", null, "Your footprint is ", React.createElement("em", null, `${emissions.total.toFixed(1)} t CO₂e`), " this year"),
      React.createElement("p", { className: "hero-sub" }, `The global average is ${globalAvg} t. The Paris 1.5°C target is ${parisTarget} t per person. ${emissions.total <= parisTarget ? "You're already within the Paris target — incredible work." : `You'd need to reduce by ${(emissions.total - parisTarget).toFixed(1)} t to reach it.`}`),
      React.createElement("div", { className: "hero-actions" },
        React.createElement("button", { className: "btn btn-primary", onClick: () => setPage("tracker") }, "📝 Update my habits"),
        React.createElement("button", { className: "btn btn-secondary", onClick: () => setPage("assistant") }, "💬 Ask AI advisor")
      )
    ),
    React.createElement("div", { className: "metric-grid" },
      React.createElement("div", { className: `metric-card ${isAbove ? "warning" : "highlight"}` },
        React.createElement("div", { className: "metric-label" }, "vs global average"),
        React.createElement("div", { className: "metric-value" }, (diff >= 0 ? "+" : "") + diff + "%"),
        React.createElement("div", { className: "metric-unit" }, `avg = ${globalAvg} t CO₂e`)
      ),
      React.createElement("div", { className: "metric-card highlight" },
        React.createElement("div", { className: "metric-label" }, "with pledged actions"),
        React.createElement("div", { className: "metric-value" }, projectedTotal.toFixed(1) + " t"),
        React.createElement("div", { className: "metric-unit" }, `saves ${savedByActions.toFixed(1)} t/yr`)
      ),
      React.createElement("div", { className: "metric-card" },
        React.createElement("div", { className: "metric-label" }, "Paris 1.5°C gap"),
        React.createElement("div", { className: "metric-value", style: { color: emissions.total <= parisTarget ? "#2e7d32" : "#c62828" } },
          emissions.total <= parisTarget ? "✓ Done" : (emissions.total - parisTarget).toFixed(1) + " t"
        ),
        React.createElement("div", { className: "metric-unit" }, "target = 2.0 t")
      ),
      React.createElement("div", { className: "metric-card" },
        React.createElement("div", { className: "metric-label" }, "trees to offset"),
        React.createElement("div", { className: "metric-value" }, Math.round(emissions.total * 45)),
        React.createElement("div", { className: "metric-unit" }, "planted per year")
      ),
    ),
    React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "24px" } },
      React.createElement("div", { className: "card" },
        React.createElement("div", { className: "card-header" }, React.createElement("div", { className: "card-title" }, "Breakdown by category")),
        React.createElement("div", { className: "card-body" },
          React.createElement("div", { style: { display: "flex", alignItems: "center", gap: "20px", marginBottom: "20px", flexWrap: "wrap" } },
            React.createElement("div", { style: { flexShrink: 0 } }, React.createElement(DonutChart, { data: donutData })),
            React.createElement("div", { style: { flex: "1 1 140px", minWidth: 0 } },
              ...Object.entries(donutData).map(([label, val]) =>
                React.createElement("div", { key: label, style: { display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px", fontSize: "13px" } },
                  React.createElement("div", { style: { width: 10, height: 10, borderRadius: "50%", background: CATEGORY_COLORS[label], flexShrink: 0 } }),
                  React.createElement("div", { style: { flex: 1, color: "#616161" } }, label),
                  React.createElement("div", { style: { fontWeight: 600, color: CATEGORY_COLORS[label] } }, val.toFixed(2) + " t")
                )
              )
            )
          )
        )
      ),
      React.createElement("div", { className: "card" },
        React.createElement("div", { className: "card-header" }, React.createElement("div", { className: "card-title" }, "Category details")),
        React.createElement("div", { className: "card-body" },
          ...Object.entries(donutData).map(([label, val]) =>
            React.createElement(EmissionBar, { key: label, label, value: val, max: maxCat, color: CATEGORY_COLORS[label] })
          )
        )
      )
    ),
    React.createElement("div", { className: "card", style: { marginBottom: "24px" } },
      React.createElement("div", { className: "card-header" }, React.createElement("div", { className: "card-title" }, "Key insights")),
      React.createElement("div", { className: "card-body" },
        React.createElement("div", { className: "insight-card" },
          React.createElement("div", { className: "insight-icon" }, "🎯"),
          React.createElement("div", { className: "insight-text" },
            React.createElement("strong", null, "Biggest lever: " + Object.entries(donutData).sort(([,a],[,b]) => b-a)[0][0] + "."),
            " That's your top category at " + Object.entries(donutData).sort(([,a],[,b]) => b-a)[0][1].toFixed(2) + " t CO₂e — focus reductions here first for the most impact."
          )
        ),
        React.createElement("div", { className: "insight-card" },
          React.createElement("div", { className: "insight-icon" }, "✈️"),
          React.createElement("div", { className: "insight-text" },
            `One long-haul flight emits ~1.5 t CO₂e — equivalent to `,
            React.createElement("strong", null, "months of dietary improvements"),
            ". Consider whether rail or video calls could replace some trips."
          )
        ),
        React.createElement("div", { className: "insight-card" },
          React.createElement("div", { className: "insight-icon" }, "🌱"),
          React.createElement("div", { className: "insight-text" },
            "Moving to a ",
            React.createElement("strong", null, "flexitarian diet"),
            " alone could save ~0.6 t CO₂e/year — the same impact as skipping a short-haul flight."
          )
        )
      )
    )
  );
}

/* ── Tracker page ── */
function TrackerPage({ inputs, setInputs, emissions }) {
  function updateInput(key, val) {
    setInputs(prev => ({ ...prev, [key]: val }));
  }

  function Slider({ label, id, min, max, step, unit, value }) {
    return React.createElement("div", { className: "slider-row" },
      React.createElement("label", { className: "slider-label", htmlFor: id }, label),
      React.createElement("input", {
        type: "range", id, min, max, step,
        value: inputs[id] !== undefined ? inputs[id] : value,
        onChange: e => updateInput(id, +e.target.value),
      }),
      React.createElement("span", { className: "slider-val" }, `${inputs[id] !== undefined ? inputs[id] : value}${unit}`)
    );
  }

  return React.createElement("div", null,
    React.createElement("div", { style: { marginBottom: "24px" } },
      React.createElement("div", { className: "section-heading" }, "Log your habits"),
      React.createElement("div", { className: "section-sub" }, "Adjust sliders to reflect your typical week — your footprint updates live.")
    ),
    React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" } },
      React.createElement("div", null,
        React.createElement("div", { className: "card", style: { marginBottom: "16px" } },
          React.createElement("div", { className: "card-header" }, React.createElement("div", { className: "card-title" }, "🚗 Transport")),
          React.createElement("div", { className: "card-body" },
            React.createElement(Slider, { label: "Car km / week", id: "car", min: 0, max: 600, step: 10, unit: " km" }),
            React.createElement(Slider, { label: "Flights / year", id: "flights", min: 0, max: 20, step: 1, unit: "" }),
            React.createElement(Slider, { label: "Transit days / week", id: "transit", min: 0, max: 7, step: 1, unit: " days" })
          )
        ),
        React.createElement("div", { className: "card" },
          React.createElement("div", { className: "card-header" }, React.createElement("div", { className: "card-title" }, "🛍️ Shopping")),
          React.createElement("div", { className: "card-body" },
            React.createElement(Slider, { label: "Monthly spend (₹)", id: "shopping", min: 0, max: 3000, step: 50, unit: "" })
          )
        )
      ),
      React.createElement("div", null,
        React.createElement("div", { className: "card", style: { marginBottom: "16px" } },
          React.createElement("div", { className: "card-header" }, React.createElement("div", { className: "card-title" }, "🏠 Home energy")),
          React.createElement("div", { className: "card-body" },
            React.createElement(Slider, { label: "Electricity kWh/mo", id: "electricity", min: 0, max: 1000, step: 10, unit: " kWh" }),
            React.createElement(Slider, { label: "Gas / heating units", id: "gas", min: 0, max: 150, step: 5, unit: "" })
          )
        ),
        React.createElement("div", { className: "card" },
          React.createElement("div", { className: "card-header" }, React.createElement("div", { className: "card-title" }, "🥦 Food")),
          React.createElement("div", { className: "card-body" },
            React.createElement("div", { className: "slider-row" },
              React.createElement("label", { className: "slider-label", htmlFor: "diet" }, "Diet type"),
              React.createElement("select", {
                id: "diet", value: inputs.diet,
                onChange: e => updateInput("diet", e.target.value)
              },
                React.createElement("option", { value: "heavy-meat" }, "Heavy meat-eater"),
                React.createElement("option", { value: "average" }, "Average omnivore"),
                React.createElement("option", { value: "flexitarian" }, "Flexitarian"),
                React.createElement("option", { value: "vegetarian" }, "Vegetarian"),
                React.createElement("option", { value: "vegan" }, "Vegan")
              )
            ),
            React.createElement(Slider, { label: "Food waste (%)", id: "foodWaste", min: 0, max: 100, step: 5, unit: "%" })
          )
        )
      )
    ),
    React.createElement("div", { className: "card", style: { marginTop: "16px", background: "#f0faf0", border: "1px solid #a8dab5" } },
      React.createElement("div", { className: "card-body", style: { display: "flex", alignItems: "center", gap: "24px" } },
        ...["Transport", "Home", "Food", "Shopping"].map((cat, i) => {
          const keys = ["transport", "home", "food", "shopping"];
          const val = emissions[keys[i]];
          return React.createElement("div", { key: cat, style: { textAlign: "center" } },
            React.createElement("div", { style: { fontSize: "11px", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", color: "#666", marginBottom: "4px" } }, cat),
            React.createElement("div", { style: { fontSize: "22px", fontWeight: 700, color: CATEGORY_COLORS[cat] } }, val.toFixed(2)),
            React.createElement("div", { style: { fontSize: "11px", color: "#999" } }, "t CO₂e")
          );
        }),
        React.createElement("div", { style: { marginLeft: "auto", textAlign: "right" } },
          React.createElement("div", { style: { fontSize: "11px", color: "#666", marginBottom: "4px" } }, "TOTAL"),
          React.createElement("div", { style: { fontSize: "28px", fontWeight: 700, color: "#2e7d32" } }, emissions.total.toFixed(1)),
          React.createElement("div", { style: { fontSize: "11px", color: "#999" } }, "t CO₂e / year")
        )
      )
    )
  );
}

/* ── Actions page ── */
function ActionsPage({ toggled, setToggled, emissions }) {
  function toggle(i) {
    setToggled(prev => { const n = [...prev]; n[i] = !n[i]; return n; });
  }
  const totalSaved = ACTIONS.filter((_, i) => toggled[i]).reduce((s, a) => s + a.save, 0);
  const totalPossible = ACTIONS.reduce((s, a) => s + a.save, 0);
  const pledgedCount = toggled.filter(Boolean).length;

  return React.createElement("div", null,
    React.createElement("div", { style: { marginBottom: "24px" } },
      React.createElement("div", { className: "section-heading" }, "Reduction actions"),
      React.createElement("div", { className: "section-sub" }, "Pledge the actions you'll commit to — your savings are tracked automatically.")
    ),
    React.createElement("div", { className: "card", style: { marginBottom: "16px" } },
      React.createElement("div", { className: "card-body" },
        ...ACTIONS.map((action, i) =>
          React.createElement("div", { key: action.id, className: "action-item" },
            React.createElement("div", { className: "action-icon-wrap", style: { background: action.color } }, action.emoji),
            React.createElement("div", { className: "action-content" },
              React.createElement("div", { className: "action-title" }, action.label),
              React.createElement("div", { className: "action-desc" }, action.desc),
              React.createElement("div", { className: "action-saving" }, `saves ~${action.save.toFixed(2)} t CO₂e / year`)
            ),
            React.createElement("div", { className: "toggle-wrap" },
              React.createElement("button", {
                className: `toggle ${toggled[i] ? "on" : ""}`,
                onClick: () => toggle(i),
                "aria-pressed": toggled[i],
                "aria-label": `Toggle: ${action.label}`,
              }),
              React.createElement("span", { className: "toggle-label" }, toggled[i] ? "ON" : "OFF")
            )
          )
        )
      ),
      React.createElement(ProgressRing, { pct: totalPossible > 0 ? (totalSaved / totalPossible) * 100 : 0, saved: totalSaved, pledged: pledgedCount })
    )
  );
}

/* ── Tips page ── */
function TipsPage() {
  const [filter, setFilter] = useState("All");
  const cats = ["All", "Transport", "Food", "Home", "Shopping", "Offset"];
  const visible = filter === "All" ? TIPS : TIPS.filter(t => t.cat === filter);

  return React.createElement("div", null,
    React.createElement("div", { style: { marginBottom: "24px" } },
      React.createElement("div", { className: "section-heading" }, "Practical tips"),
      React.createElement("div", { className: "section-sub" }, "Evidence-backed actions ranked by climate impact.")
    ),
    React.createElement("div", { className: "tab-bar", role: "tablist", "aria-label": "Filter tips by category" },
      ...cats.map(c =>
        React.createElement("button", {
          key: c,
          className: `tab-btn ${filter === c ? "active" : ""}`,
          onClick: () => setFilter(c),
          role: "tab",
          "aria-selected": filter === c,
        }, c)
      )
    ),
    React.createElement("div", { className: "tip-grid" },
      ...visible.map((tip, i) =>
        React.createElement("div", { key: i, className: "tip-card" },
          React.createElement("div", { className: "tip-card-header" },
            React.createElement("div", { className: "tip-emoji" }, tip.emoji),
            React.createElement("span", {
              className: "tip-category",
              style: { background: tip.catColor, color: tip.catText }
            }, tip.cat)
          ),
          React.createElement("div", { className: "tip-title" }, tip.title),
          React.createElement("div", { className: "tip-desc" }, tip.desc),
          React.createElement("div", { className: "tip-impact", style: { color: tip.impactText } },
            React.createElement("span", { style: { background: tip.impactColor, padding: "2px 10px", borderRadius: "999px", fontSize: "11px" } }, tip.impact + " impact")
          )
        )
      )
    )
  );
}

/* ── AI Assistant page ── */
function AssistantPage({ emissions, inputs }) {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: `Hi! I'm your CarbonLens advisor 🌿\n\nI can see your current footprint is around ${emissions.total.toFixed(1)} t CO₂e/year. Ask me anything — what's driving it, how to reduce it, or how you compare to global targets. I work fully offline by default, using your live data from the tracker.`
    }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [apiKey, setApiKey] = useState(() => localStorage.getItem("carbonlens_api_key") || "");
  const chatRef = useRef(null);

  const QUICK_PROMPTS = [
    "What's my biggest emission source?",
    "Give me a 30-day reduction challenge",
    "How do I reach the Paris 2°C target?",
    "Is my diet a big factor?",
    "What does 1 tonne of CO₂ look like?",
  ];

  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [messages, loading]);

  function saveApiKey(key) {
    setApiKey(key);
    if (key) localStorage.setItem("carbonlens_api_key", key);
    else localStorage.removeItem("carbonlens_api_key");
  }

  async function getLiveResponse(text) {
    const contextNote = `User's current footprint: ${emissions.total.toFixed(2)} t CO2e/yr total. Transport: ${emissions.transport.toFixed(2)} t, Home: ${emissions.home.toFixed(2)} t, Food: ${emissions.food.toFixed(2)} t, Shopping: ${emissions.shopping.toFixed(2)} t. Diet: ${inputs.diet}, car: ${inputs.car} km/week, flights: ${inputs.flights}/yr, electricity: ${inputs.electricity} kWh/mo.`;
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 600,
        system: SYSTEM_PROMPT + "\n\n" + contextNote,
        messages: [{ role: "user", content: text }],
      }),
    });
    if (!res.ok) throw new Error("API request failed: " + res.status);
    const data = await res.json();
    return data.content?.find(b => b.type === "text")?.text || "Sorry, I couldn't generate a response.";
  }

  async function sendMessage(text) {
    if (!text.trim() || loading) return;
    setMessages(prev => [...prev, { role: "user", content: text }]);
    setInput("");
    setLoading(true);

    try {
      let reply;
      if (apiKey) {
        try {
          reply = await getLiveResponse(text);
        } catch {
          reply = window.CarbonAssistant.generateLocalResponse(text, emissions, inputs)
            + "\n\n_(Live AI request failed — showing offline analysis instead. Check your API key in Settings.)_";
        }
      } else {
        reply = window.CarbonAssistant.generateLocalResponse(text, emissions, inputs);
      }
      setMessages(prev => [...prev, { role: "assistant", content: reply }]);
    } finally {
      setLoading(false);
    }
  }

  function handleKey(e) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(input); }
  }

  function renderContent(content) {
    // Lightweight markdown: **bold** and bullet lines
    return content.split("\n").map((line, j) => {
      const parts = line.split(/(\*\*[^*]+\*\*)/g).map((part, k) =>
        part.startsWith("**") && part.endsWith("**")
          ? React.createElement("strong", { key: k }, part.slice(2, -2))
          : (part.startsWith("_") && part.endsWith("_") && part.length > 2
              ? React.createElement("em", { key: k, style: { color: "#999", fontSize: "12px" } }, part.slice(1, -1))
              : part)
      );
      return React.createElement("div", { key: j, style: { minHeight: line === "" ? "8px" : "auto" } }, ...parts);
    });
  }

  return React.createElement("div", null,
    React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "24px", flexWrap: "wrap", gap: "12px" } },
      React.createElement("div", null,
        React.createElement("div", { className: "section-heading" }, "AI carbon advisor"),
        React.createElement("div", { className: "section-sub" }, "Ask anything about your footprint, reduction strategies, or climate science.")
      ),
      React.createElement("button", { className: "btn btn-secondary btn-sm", onClick: () => setShowSettings(s => !s) },
        apiKey ? "⚙️ Live AI connected" : "⚙️ Offline mode"
      )
    ),
    showSettings && React.createElement("div", { className: "card", style: { marginBottom: "16px", background: "#f0faf0" } },
      React.createElement("div", { className: "card-body" },
        React.createElement("div", { style: { fontSize: "13px", fontWeight: 600, marginBottom: "8px" } }, "Optional: connect a live AI model"),
        React.createElement("p", { style: { fontSize: "13px", color: "#666", marginBottom: "12px" } },
          "By default, CarbonLens runs a built-in rule engine — fully offline, no data leaves your browser. To get richer, free-form answers from Claude, paste an Anthropic API key below. It's stored only in your browser's local storage."
        ),
        React.createElement("div", { style: { display: "flex", gap: "8px" } },
          React.createElement("input", {
            type: "password",
            className: "chat-input",
            placeholder: "sk-ant-... (optional)",
            value: apiKey,
            onChange: e => saveApiKey(e.target.value),
            "aria-label": "Anthropic API key",
          }),
          React.createElement("button", { className: "btn btn-secondary btn-sm", onClick: () => saveApiKey("") }, "Clear")
        )
      )
    ),
    React.createElement("div", { className: "card" },
      React.createElement("div", { className: "chat-window", ref: chatRef, "aria-live": "polite", "aria-label": "Chat conversation" },
        ...messages.map((m, i) =>
          React.createElement("div", {
            key: i,
            className: `chat-bubble ${m.role}`,
          }, renderContent(m.content))
        ),
        loading && React.createElement("div", { className: "chat-bubble assistant typing" }, "Thinking…")
      ),
      React.createElement("div", { className: "quick-prompts", "aria-label": "Quick prompt suggestions" },
        ...QUICK_PROMPTS.map((p, i) =>
          React.createElement("button", {
            key: i, className: "quick-btn",
            onClick: () => sendMessage(p),
            disabled: loading,
          }, p)
        )
      ),
      React.createElement("div", { className: "chat-input-row" },
        React.createElement("input", {
          className: "chat-input",
          type: "text",
          placeholder: "Ask about your carbon footprint…",
          value: input,
          onChange: e => setInput(e.target.value),
          onKeyDown: handleKey,
          "aria-label": "Message to AI advisor",
          disabled: loading,
        }),
        React.createElement("button", {
          className: "chat-send",
          onClick: () => sendMessage(input),
          disabled: loading || !input.trim(),
          "aria-label": "Send message",
        }, loading ? "…" : "Send")
      )
    )
  );
}

/* ── App root ── */
function App() {
  const [page, setPage] = useState("home");
  const [inputs, setInputs] = useState(() => {
    try {
      const saved = localStorage.getItem("carbonlens_inputs");
      return saved ? { ...DEFAULT_INPUTS, ...JSON.parse(saved) } : DEFAULT_INPUTS;
    } catch { return DEFAULT_INPUTS; }
  });
  const [toggledActions, setToggledActions] = useState(() => {
    try {
      const saved = localStorage.getItem("carbonlens_actions");
      const parsed = saved ? JSON.parse(saved) : null;
      return Array.isArray(parsed) && parsed.length === ACTIONS.length ? parsed : ACTIONS.map(() => false);
    } catch { return ACTIONS.map(() => false); }
  });

  useEffect(() => {
    localStorage.setItem("carbonlens_inputs", JSON.stringify(inputs));
  }, [inputs]);

  useEffect(() => {
    localStorage.setItem("carbonlens_actions", JSON.stringify(toggledActions));
  }, [toggledActions]);

  const emissions = calcEmissions(inputs);

  const pages = { home: DashboardPage, tracker: TrackerPage, actions: ActionsPage, tips: TipsPage, assistant: AssistantPage };
  const PageComponent = pages[page] || DashboardPage;

  return React.createElement("div", { className: "app-shell" },
    React.createElement(Header, { page, setPage }),
    React.createElement("main", { id: "main-content", className: "main", tabIndex: -1 },
      React.createElement(PageComponent, {
        emissions, inputs, setInputs,
        toggled: toggledActions, setToggled: setToggledActions,
        toggledActions, setPage,
      })
    ),
    React.createElement("footer", { className: "footer" },
      "CarbonLens — Challenge 3: Carbon Footprint Awareness Platform · Emission factors based on IPCC & Our World in Data",
      React.createElement("br"),
      React.createElement("button", {
        className: "quick-btn",
        style: { marginTop: "10px" },
        onClick: () => {
          if (window.confirm("Reset all saved data (habits, pledged actions, API key)?")) {
            localStorage.removeItem("carbonlens_inputs");
            localStorage.removeItem("carbonlens_actions");
            localStorage.removeItem("carbonlens_api_key");
            window.location.reload();
          }
        }
      }, "Reset my data")
    )
  );
}

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(React.createElement(App));
