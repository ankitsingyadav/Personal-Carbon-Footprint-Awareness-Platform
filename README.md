# 🌿 CarbonLens — Personal Carbon Footprint Awareness Platform

> **Challenge vertical:** Carbon Footprint Awareness Platform
> A smart, dynamic assistant that helps individuals **understand, track, and reduce** their carbon footprint through simple actions and personalised, context-aware insights.

**Live demo:** open `index.html` in any modern browser, or serve the folder with any static file server (no build step required).

---

## 1. Chosen Vertical

This project targets the **Carbon Footprint Awareness Platform** vertical. The persona is an everyday individual — not a climate expert — who wants to:

- See a clear, honest picture of their personal carbon footprint
- Understand *which* of their habits matter most
- Get small, achievable actions instead of overwhelming lectures
- Ask follow-up questions in plain language and get answers grounded in *their own numbers*

---

## 2. Approach & Logic

### 2.1 Estimation engine
All emissions are computed client-side from five everyday inputs, using published per-unit emission factors (broadly aligned with IPCC / Our World in Data averages):

| Category | Inputs | Factor |
|---|---|---|
| Transport | car km/week, flights/year, transit days/week | ~0.21 kg CO₂e/km (car), 1.5 t CO₂e/flight, transit offsets car use |
| Home energy | electricity (kWh/month), gas/heating units | ~0.23 kg CO₂e/kWh, ~2 kg CO₂e/unit |
| Food | diet type (5 presets), food waste % | 1.1–3.3 t CO₂e/year baseline by diet |
| Shopping | monthly spend | ~0.4 kg CO₂e per ₹ spent/month |

These combine into a live **total annual footprint (t CO₂e)**, broken down by category, and compared against:
- The **global average** (7.1 t CO₂e/person/year)
- The **Paris Agreement 1.5°C-aligned target** (~2 t CO₂e/person/year)

### 2.2 "Smart, dynamic assistant" — logic, not just chat
The core decision-making logic lives in [`src/utils/assistantEngine.js`](./src/utils/assistantEngine.js), a **rule-based reasoning engine** that runs entirely in the browser:

1. It reads the user's *live* emissions breakdown and raw inputs (diet, car usage, flights, etc.)
2. It matches the user's question against intent categories (biggest source, 30-day challenge, Paris target gap, diet impact, flights, offsets, comparisons, CO₂ equivalence, category-specific advice)
3. It generates a response **using the user's actual numbers** — not generic text. For example, asking "what's my biggest emission source?" returns the user's actual top category, its tonnage, its % share of their total, and category-specific next steps.

This means the assistant is genuinely **context-aware and deterministic** — no API key, no network call, and no risk of hallucinated numbers, by default.

### 2.3 Optional live-AI upgrade (opt-in, secure by design)
For users who want more open-ended conversation, the AI advisor screen has a **Settings** panel where a personal Anthropic API key can optionally be pasted in. If present:
- Requests go directly from the browser to `api.anthropic.com` with the user's own key
- The key is stored only in `localStorage` (never committed to the repo, never sent anywhere else)
- If the request fails for any reason, the app **falls back to the offline rule engine** automatically

No API keys are hardcoded anywhere in this repository — this was a deliberate security decision (see §6).

### 2.4 Action-based reduction tracking
The **Actions** tab lists 8 concrete, evidence-based actions (e.g. "Switch to renewable energy", "Skip one long-haul flight"), each with an estimated annual saving. Toggling actions on:
- Updates a live "potential savings" total
- Updates a progress ring (% of total possible savings pledged)
- Converts savings into a relatable "trees planted/year" equivalent
- Feeds back into the Dashboard's "with pledged actions" projection

---

## 3. How the Solution Works

### Pages
| Page | Purpose |
|---|---|
| **Dashboard** | Live total footprint, comparison to global average & Paris target, category donut chart, category bars, and auto-generated insights (biggest lever, flight impact, diet impact) |
| **Log habits** | Sliders/selects for car use, flights, transit, electricity, gas, diet type, food waste, and shopping spend — every change recalculates emissions instantly |
| **Actions** | Pledge-able reduction actions with per-action savings, a live progress ring, and tree-equivalent impact |
| **Tips** | Filterable library of practical, impact-rated tips (High/Medium/Low) across Transport, Food, Home, Shopping, and Offsets |
| **AI advisor** | Chat interface powered by the local rule engine by default, with an optional live-AI mode |

### Data persistence
User habits and pledged actions are saved to `localStorage` so progress isn't lost between visits. A **"Reset my data"** control in the footer clears all stored data (habits, pledges, and any API key) in one click.

### Tech stack
- **React 18** (via CDN, no bundler) + **Babel Standalone** for in-browser JSX — zero build step, deployable as static files (e.g. GitHub Pages)
- **Chart.js** for the category donut chart
- Plain CSS with CSS custom properties for theming
- No backend, no database, no tracking scripts

---

## 4. Project Structure

```
carbon-footprint-platform/
├── index.html                  # Entry point, loads React/Babel/Chart.js via CDN
├── styles.css                  # All styling (responsive, accessible)
├── src/
│   ├── App.jsx                 # All UI components (Dashboard, Tracker, Actions, Tips, Assistant)
│   └── utils/
│       └── assistantEngine.js  # Rule-based "smart assistant" reasoning engine
└── README.md
```

---

## 5. Assumptions Made

- **Emission factors** are approximate, illustrative averages suitable for personal awareness and comparison — not a substitute for a certified carbon audit.
- **Currency** for the "monthly spend" input is shown in ₹ (INR) but the underlying factor is a rough generic spend-based estimate; this is easily relabelled/recalibrated for other currencies.
- **Global average (7.1 t)** and **Paris target (~2 t)** are widely cited reference figures used for relatable comparison, not exact figures for any specific country or year.
- The **food emission presets** (heavy meat-eater → vegan) represent typical ranges; an individual's actual diet-related footprint can vary based on local food systems.
- The app assumes a **single-user, client-side** context — there is no login system, multi-user sync, or server storage. All data lives in the user's browser.
- The optional live-AI mode assumes the user has their **own** Anthropic API key and accepts that requests are sent directly from their browser to Anthropic's API.

---

## 6. Security, Accessibility & Quality Notes

- **No secrets in code.** No API keys, tokens, or credentials are committed. The optional AI key is entered by the user at runtime and stored only in their browser.
- **No external data collection.** Everything (habits, pledges, chat with the offline assistant) stays in the browser via `localStorage`.
- **Accessible by default:** semantic HTML, ARIA labels on interactive controls (toggles, tabs, chat input), visible focus states from default browser styles, `aria-live` on the chat log, and `prefers-reduced-motion` support.
- **Responsive:** a dedicated bottom tab bar replaces the top navigation on mobile (≤640px) so all five sections remain reachable on small screens.
- **Single dependency surface:** React, ReactDOM, Babel Standalone, and Chart.js are loaded from public CDNs — no `node_modules` shipped, keeping the repository tiny (well under 1 MB).

---

## 7. Running Locally

No installation needed:

```bash
git clone <your-repo-url>
cd carbon-footprint-platform
python3 -m http.server 8080
# then open http://localhost:8080
```

Or simply open `index.html` directly in a browser.

---

## 8.⚡ Why This Project Stands Out
🔒 Privacy-first (no backend, no tracking)  
⚡ Instant performance (runs entirely in browser)  
🧠 Real intelligence without LLM dependency  
🎯 Action-oriented, not just informative  
🌱 Bridges awareness → behavior change  

---

## 9.🔐 Security & Design
✅ No API keys in code  
✅ No external data sharing  
✅ Fully client-side execution  
✅ Accessible & responsive UI 

---
🌍 Impact Vision  

CarbonLens is designed to make climate awareness actionable for everyday users   — turning small daily decisions into measurable environmental impact.

---

## 10.🔮 Future Enhancements
📱 Mobile app version  
📡 Real-time API integrations (energy, travel)  
🧠 ML-based personalized recommendations  
🌐 Social comparison & gamification  

---
## 👨‍💻 Built By

Ankit Singh Yadav
