/**
 * Local "smart assistant" engine.
 *
 * Produces personalised, context-aware responses about the user's
 * carbon footprint WITHOUT calling any external API. This is the
 * default mode — fully offline, no API key, no data leaves the browser.
 *
 * The optional live-AI mode (Anthropic API) in App.jsx can supplement
 * this, but every core "smart assistant" behaviour works here first.
 */

const TREES_PER_TONNE = 45;
const GLOBAL_AVG = 7.1;
const PARIS_TARGET = 2.0;

const DIET_LABELS = {
  "heavy-meat": "heavy meat-eater",
  "average": "average omnivore",
  "flexitarian": "flexitarian",
  "vegetarian": "vegetarian",
  "vegan": "vegan",
};

function categoryEntries(emissions) {
  return [
    ["Transport", emissions.transport],
    ["Home energy", emissions.home],
    ["Food", emissions.food],
    ["Shopping", emissions.shopping],
  ];
}

function topCategory(emissions) {
  return categoryEntries(emissions).sort((a, b) => b[1] - a[1])[0];
}

function fmt(n) {
  return n.toFixed(2).replace(/\.00$/, "");
}

/* ── Individual response builders ── */

function biggestSourceResponse(emissions) {
  const [label, value] = topCategory(emissions);
  const pct = Math.round((value / emissions.total) * 100);
  const tips = {
    "Transport": "Cycling or using transit for short trips, and considering one fewer flight a year, are the highest-leverage changes here.",
    "Home energy": "Switching to a renewable electricity tariff and lowering your thermostat by 2°C are the quickest wins.",
    "Food": "Cutting red meat to a couple of times a week and halving food waste both make a noticeable dent.",
    "Shopping": "Buying secondhand and repairing instead of replacing electronics cuts embodied carbon significantly.",
  };
  return `Your biggest source is **${label}**, at ${fmt(value)} t CO₂e — that's ${pct}% of your total ${fmt(emissions.total)} t CO₂e footprint.\n\n${tips[label]}\n\nTackling your top category first usually gives the best return for the least effort. Head to the Actions tab to pledge a change in this area.`;
}

function thirtyDayChallenge(emissions, inputs) {
  const sorted = categoryEntries(emissions).sort((a, b) => b[1] - a[1]);
  const [first, second] = sorted;
  const weeks = {
    "Transport": "swap two car trips for cycling, walking, or public transit each week",
    "Home energy": "switch one device fully off standby and lower your thermostat by 1°C",
    "Food": "try two meat-free days and plan meals to cut food waste",
    "Shopping": "pause non-essential purchases and check secondhand options first",
  };
  return `Here's a focused 30-day challenge based on your data — your top two areas are **${first[0]}** (${fmt(first[1])} t) and **${second[0]}** (${fmt(second[1])} t):\n\nWeek 1–2: ${weeks[first[0]]}.\nWeek 3: ${weeks[second[0]]}.\nWeek 4: Pick your favourite change from weeks 1–3 and make it permanent — log it in the Actions tab so it's tracked going forward.\n\nSmall consistent swaps in your highest categories compound fast. Even one permanent habit change from this challenge could save 0.2–0.6 t CO₂e per year.`;
}

function parisTargetResponse(emissions) {
  const gap = emissions.total - PARIS_TARGET;
  if (gap <= 0) {
    return `Great news — at ${fmt(emissions.total)} t CO₂e/year, you're already at or below the Paris Agreement-aligned target of ${PARIS_TARGET} t per person for 1.5°C. Maintaining this, and helping others reduce, is now the highest-impact thing you can do.`;
  }
  const pctReduction = Math.round((gap / emissions.total) * 100);
  return `The Paris Agreement-aligned per-person target for 1.5°C is roughly ${PARIS_TARGET} t CO₂e/year. You're currently at ${fmt(emissions.total)} t, so you'd need to cut about ${fmt(gap)} t (${pctReduction}% of your footprint).\n\nThat's ambitious but not impossible — it usually requires changes across multiple categories: a low-carbon diet, minimal flying, renewable home energy, and reduced consumption. Check the Tips tab for "High impact" actions, which collectively can close 40–60% of that gap for most people.`;
}

function dietResponse(emissions, inputs) {
  const dietLabel = DIET_LABELS[inputs.diet] || "your current diet";
  const foodPct = Math.round((emissions.food / emissions.total) * 100);
  const comparisons = {
    "heavy-meat": "Moving from a heavy meat diet to an average omnivore diet saves around 0.8 t CO₂e/year — and going flexitarian saves closer to 1.4 t.",
    "average": "Going flexitarian (red meat just 1–2x/week) typically saves about 0.6 t CO₂e/year compared to an average omnivore diet.",
    "flexitarian": "You're already doing well — going vegetarian could save roughly another 0.5 t CO₂e/year if you want to push further.",
    "vegetarian": "Your diet is already low-impact. Going fully vegan would save a further ~0.3 t CO₂e/year, mainly from dairy.",
    "vegan": "Your diet is already one of the lowest-carbon options available — food waste reduction is now your main remaining lever here.",
  };
  return `Food makes up ${fmt(emissions.food)} t CO₂e (${foodPct}%) of your footprint, based on a ${dietLabel} diet plus your current food-waste level.\n\n${comparisons[inputs.diet] || comparisons["average"]}\n\nFood waste also matters: halving waste from your current level saves roughly 0.1–0.2 t CO₂e/year on its own, regardless of diet.`;
}

function flightResponse(emissions, inputs) {
  const flightEmissions = +(inputs.flights * 1.5).toFixed(2);
  if (inputs.flights === 0) {
    return `You've logged zero flights this year — that's already a major advantage, since a single long-haul flight emits roughly 1.5 t CO₂e (about 20% of the global average footprint). If this changes, even one trip can significantly shift your total.`;
  }
  return `You've logged ${inputs.flights} flight(s)/year, contributing roughly ${flightEmissions} t CO₂e — about ${Math.round((flightEmissions / emissions.total) * 100)}% of your total footprint.\n\nIf even one of these could become a train journey or video call, you'd save ~1.5 t CO₂e — more than most people save through months of dietary or home-energy changes combined. Flights are usually the single most concentrated emission source per trip.`;
}

function offsetResponse(emissions) {
  const trees = Math.round(emissions.total * TREES_PER_TONNE);
  return `Your ${fmt(emissions.total)} t CO₂e/year is roughly equivalent to the carbon absorbed by ${trees} mature trees over a year.\n\nOffsets (like Gold Standard or Verified Carbon Standard projects) can compensate for emissions that are hard to eliminate — but they work best as a last step, after reducing what you can directly. Reducing 1 t CO₂e through lifestyle change is generally more reliable than purchasing 1 t of offsets, since offset quality varies a lot.`;
}

function compareResponse(emissions) {
  const diff = emissions.total - GLOBAL_AVG;
  const pct = Math.round((Math.abs(diff) / GLOBAL_AVG) * 100);
  if (diff > 0) {
    return `Your footprint of ${fmt(emissions.total)} t CO₂e/year is about ${pct}% **above** the global average of ${GLOBAL_AVG} t. The gap is mostly explained by your ${topCategory(emissions)[0].toLowerCase()} emissions, which are your largest category at ${fmt(topCategory(emissions)[1])} t.\n\nFor context, the global average itself is well above the ${PARIS_TARGET} t/year needed for 1.5°C alignment — so most people, including the average person, have room to reduce.`;
  }
  return `Your footprint of ${fmt(emissions.total)} t CO₂e/year is about ${pct}% **below** the global average of ${GLOBAL_AVG} t — nice work. The remaining gap to the Paris-aligned target of ${PARIS_TARGET} t is ${fmt(Math.max(0, emissions.total - PARIS_TARGET))} t.`;
}

function co2ExplainerResponse() {
  return `One tonne of CO₂ is roughly equivalent to:\n\n• Driving an average petrol car for about 4,800 km\n• 2,400 kWh of grid electricity in a typical region\n• Around 22 mature trees absorbing carbon for a full year\n\nThe average global footprint (${GLOBAL_AVG} t/year) is therefore equivalent to roughly 160 trees working all year just to offset one person's emissions — which is why direct reduction matters more than offsetting alone.`;
}

function generalOverviewResponse(emissions, inputs) {
  const [label, value] = topCategory(emissions);
  return `Here's a quick read on your footprint (${fmt(emissions.total)} t CO₂e/year):\n\n• Transport: ${fmt(emissions.transport)} t\n• Home energy: ${fmt(emissions.home)} t\n• Food: ${fmt(emissions.food)} t\n• Shopping: ${fmt(emissions.shopping)} t\n\nYour biggest category is **${label}**. Try one of the quick prompts below, or ask me things like "how do I cut my transport emissions" or "is flying worth it" — I'll tailor the answer to your numbers.`;
}

function categoryAdviceResponse(category, emissions, inputs) {
  const advice = {
    transport: `Transport is ${fmt(emissions.transport)} t CO₂e for you. Based on ${inputs.car} km/week by car and ${inputs.flights} flight(s)/year: switching ~3 short car trips a week to cycling or transit could save ~0.4 t/year, and skipping one flight saves ~0.8 t/year. Together that's over half this category.`,
    home: `Home energy is ${fmt(emissions.home)} t CO₂e for you, from ${inputs.electricity} kWh/month electricity and ${inputs.gas} units of gas/heating. A renewable electricity tariff alone can cut this category by up to 40% (~0.6 t/year), and a 2°C thermostat reduction saves another ~0.2 t/year.`,
    food: `Food is ${fmt(emissions.food)} t CO₂e for you, based on a ${DIET_LABELS[inputs.diet]} diet and ${inputs.foodWaste}% food waste. Reducing waste to under 15% could save ~0.1 t/year, and shifting toward flexitarian could save ~0.6 t/year.`,
    shopping: `Shopping is ${fmt(emissions.shopping)} t CO₂e for you, based on roughly ₹${inputs.shopping}/month spend. Buying secondhand for big-ticket items (electronics, furniture, clothing) typically cuts embodied carbon by 50–80% per item — worth ~0.25 t/year if applied consistently.`,
  };
  return advice[category];
}

/* ── Intent matching ── */

const INTENT_RULES = [
  { keywords: ["biggest", "largest", "highest", "main source", "top category"], handler: (e) => biggestSourceResponse(e) },
  { keywords: ["30-day", "30 day", "challenge", "month plan", "week-by-week", "weekly plan"], handler: (e, i) => thirtyDayChallenge(e, i) },
  { keywords: ["paris", "1.5", "2°c", "2 degree", "target"], handler: (e) => parisTargetResponse(e) },
  { keywords: ["diet", "vegan", "vegetarian", "meat", "flexitarian", "food waste"], handler: (e, i) => dietResponse(e, i) },
  { keywords: ["flight", "fly", "flying", "plane", "travel abroad"], handler: (e, i) => flightResponse(e, i) },
  { keywords: ["offset", "tree", "trees", "plant"], handler: (e) => offsetResponse(e) },
  { keywords: ["compare", "average", "global", "vs other", "how do i compare"], handler: (e) => compareResponse(e) },
  { keywords: ["what does", "look like", "equivalent", "how much is a tonne", "how much is one ton"], handler: () => co2ExplainerResponse() },
  { keywords: ["transport", "car", "commute", "drive", "driving"], handler: (e, i) => categoryAdviceResponse("transport", e, i) },
  { keywords: ["home", "electricity", "energy", "heating", "gas", "thermostat"], handler: (e, i) => categoryAdviceResponse("home", e, i) },
  { keywords: ["shopping", "clothes", "clothing", "buy", "purchase", "electronics"], handler: (e, i) => categoryAdviceResponse("shopping", e, i) },
];

/**
 * Generate a context-aware response to a user message using
 * the local rule engine. Always returns a string synchronously.
 */
function generateLocalResponse(message, emissions, inputs) {
  const text = message.toLowerCase();
  for (const rule of INTENT_RULES) {
    if (rule.keywords.some(k => text.includes(k))) {
      return rule.handler(emissions, inputs);
    }
  }
  return generalOverviewResponse(emissions, inputs);
}

window.CarbonAssistant = { generateLocalResponse };
