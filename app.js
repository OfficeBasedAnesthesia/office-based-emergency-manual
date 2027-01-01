const protocols = window.protocols || [];

const app = document.querySelector("#app");
const navButtons = [...document.querySelectorAll(".top-nav button")];
const mobileNav = document.querySelector("#mobile-app-nav");
const currentDirectory = window.location.pathname.replace(/\/+$/, "");
const appDirectoryMode = currentDirectory.endsWith("/app");
const websiteDirectoryMode = currentDirectory.endsWith("/website");
const phonePreviewMode = new URLSearchParams(window.location.search).get("phonePreview") === "1" || appDirectoryMode;
const FAVORITES_KEY = "oba-favorite-protocols";
const RECENTS_KEY = "oba-recent-protocols";
const navigationHistory = [];

function lockWebsiteLayout() {
  if (!websiteDirectoryMode) return;
  document.documentElement.classList.add("website-only-mode");
  for (const sheet of document.styleSheets) {
    let rules;
    try {
      rules = sheet.cssRules;
    } catch {
      continue;
    }
    for (const rule of rules) {
      if (rule instanceof CSSMediaRule && rule.conditionText.includes("max-width")) {
        rule.media.mediaText = "not all";
      }
    }
  }
}

lockWebsiteLayout();

// Favorites are an app convenience. Keep the public website navigation focused
// on Back, Home, and the PDF manual—even when the website is viewed on a phone.
if (!phonePreviewMode && mobileNav) {
  mobileNav.querySelector('[data-mobile-route="favorites"]')?.remove();
  mobileNav.style.gridTemplateColumns = "repeat(3, minmax(0, 1fr))";
}

function enablePhonePreviewMode() {
  if (!phonePreviewMode) return;

  document.documentElement.classList.add("phone-preview-mode");
  const forcedMobileRules = [];

  for (const sheet of document.styleSheets) {
    let rules;
    try {
      rules = sheet.cssRules;
    } catch {
      continue;
    }

    for (const rule of rules) {
      if (rule instanceof CSSMediaRule && rule.conditionText.includes("max-width")) {
        forcedMobileRules.push(...[...rule.cssRules].map((nestedRule) => nestedRule.cssText));
      }
    }
  }

  const style = document.createElement("style");
  style.dataset.phonePreview = "true";
  style.textContent = `
    ${forcedMobileRules.join("\n")}
    html.phone-preview-mode { background: #dfe7f1; }
    html.phone-preview-mode body {
      width: 390px;
      max-width: calc(100vw - 24px);
      min-height: calc(100vh - 24px);
      margin: 12px auto;
      overflow-x: hidden;
      background: #fff;
      border: 8px solid #17243a;
      border-radius: 30px;
      box-shadow: 0 18px 55px rgba(23, 36, 58, 0.28);
    }
    html.phone-preview-mode .site-shell {
      display: flex;
      flex-direction: column;
      min-height: calc(100dvh - 116px - env(safe-area-inset-bottom));
      width: 100%;
      max-width: 100%;
      padding: 0 0 28px;
    }
    html.phone-preview-mode .site-header {
      grid-template-columns: minmax(0, 1fr) !important;
      gap: 10px;
      padding: 12px 16px;
      border-left: 0;
      border-right: 0;
      border-radius: 20px 20px 0 0;
    }
    html.phone-preview-mode .brand-lockup { display: flex; padding-top: 3px; padding-bottom: 3px; }
    html.phone-preview-mode .site-header .brand-lockup .mgb-logo { width: 120px; max-width: 100%; height: auto; }
    html.phone-preview-mode .site-header > div:nth-child(2) {
      min-width: 0;
      container-type: inline-size;
      text-align: center;
    }
    html.phone-preview-mode .site-header .eyebrow,
    html.phone-preview-mode .site-header h1 {
      margin: 0;
      font-family: "Helvetica Neue", Helvetica, Arial, sans-serif;
      font-size: clamp(0.8rem, 6.4cqi, 1.3rem);
      font-weight: 800;
      line-height: 1.35;
      letter-spacing: 0;
      text-transform: none;
      color: var(--ink);
      white-space: nowrap;
    }
    html.phone-preview-mode .header-copy { margin-top: 8px; font-size: 0.95rem; }
    html.phone-preview-mode .top-nav {
      display: none;
    }
    html.phone-preview-mode #app { width: 100%; padding: 12px; }
    html.phone-preview-mode #app:has(.mobile-home-page) { flex: 1; display: flex; align-items: center; padding-top: 36px; padding-bottom: 36px; }
    html.phone-preview-mode .mobile-home-page { width: 100%; gap: 24px; }
    html.phone-preview-mode .category-page-heading { border: 0; border-radius: 0; background: transparent; box-shadow: none; padding: 4px 2px 8px; }
    html.phone-preview-mode .category-page-heading h2 { margin: 0; font-size: 1.6rem; letter-spacing: -0.02em; }
    html.phone-preview-mode .category-page-heading p { margin: 8px 0 0; line-height: 1.45; }
    html.phone-preview-mode .mobile-home-intro { text-align: center; }
    html.phone-preview-mode .mobile-home-search { grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 8px; }
    html.phone-preview-mode .mobile-home-search button { min-width: 0; min-height: 56px; padding: 0 14px; font-size: 0.9rem; }
    html.phone-preview-mode .mobile-home-search input { padding-left: 8px; padding-right: 4px; font-size: clamp(0.7rem, 3.85vw, 0.95rem); }
    html.phone-preview-mode .mobile-home-search input::placeholder { letter-spacing: -0.025em; }
    html.phone-preview-mode .mobile-home-actions { gap: 22px; }
    html.phone-preview-mode .mobile-primary-action { padding-top: 20px; padding-bottom: 20px; }

    html.phone-preview-mode .category-grid,
    html.phone-preview-mode .protocol-grid,
    html.phone-preview-mode .search-grid {
      grid-template-columns: minmax(0, 1fr) !important;
    }
    html.phone-preview-mode .site-disclaimer { margin-left: 12px; margin-right: 12px; margin-top: auto; padding-top: 24px; font-size: 0.8rem; }
    html.phone-preview-mode .mobile-app-nav {
      right: auto;
      left: 50%;
      width: 390px;
      max-width: calc(100vw - 24px);
      transform: translateX(-50%);
    }
  `;
  document.head.appendChild(style);
}

const state = {
  route: "home",
  selectedCategory: "critical-events",
  selectedProtocolId: protocols.find((p) => p.id === "allergies-anaphylaxis")?.id ?? protocols[0]?.id ?? "",
  categoryView: "categories",
  homeQuery: "",
  searchQuery: ""
};

function navigationSnapshot() {
  return {
    route: state.route,
    selectedCategory: state.selectedCategory,
    selectedProtocolId: state.selectedProtocolId,
    categoryView: state.categoryView,
    homeQuery: state.homeQuery,
    searchQuery: state.searchQuery
  };
}

function navigationSnapshotLabel(snapshot) {
  if (snapshot.route === "categories" && snapshot.categoryView === "detail") {
    return protocols.find((protocol) => protocol.id === snapshot.selectedProtocolId)?.title || "previous checklist";
  }
  if (snapshot.route === "categories" && snapshot.categoryView === "protocols") {
    return titleCaseCategory(snapshot.selectedCategory);
  }
  if (snapshot.route === "categories") return "Categories";
  if (snapshot.route === "search") return "Search results";
  if (snapshot.route === "favorites") return "Favorites";
  if (snapshot.route === "manual") return "Manual";
  return "Home";
}

function rememberCurrentLocation() {
  navigationHistory.push(navigationSnapshot());
  if (navigationHistory.length > 50) navigationHistory.shift();
}

function restorePreviousLocation() {
  const previous = navigationHistory.pop();
  if (!previous) return false;
  Object.assign(state, previous);
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
  return true;
}

function storedProtocolIds(key) {
  try {
    const value = JSON.parse(window.localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value.filter((id) => protocols.some((protocol) => protocol.id === id)) : [];
  } catch {
    return [];
  }
}

function saveProtocolIds(key, ids) {
  try {
    window.localStorage.setItem(key, JSON.stringify(ids));
  } catch {}
}

function recordRecentProtocol(id) {
  saveProtocolIds(RECENTS_KEY, [id, ...storedProtocolIds(RECENTS_KEY).filter((item) => item !== id)].slice(0, 5));
}

function toggleFavoriteProtocol(id) {
  const favorites = storedProtocolIds(FAVORITES_KEY);
  saveProtocolIds(FAVORITES_KEY, favorites.includes(id) ? favorites.filter((item) => item !== id) : [id, ...favorites]);
}

function syncHash() {
  const params = new URLSearchParams();
  params.set("route", state.route);
  if (state.selectedCategory) params.set("category", state.selectedCategory);
  if (state.selectedProtocolId) params.set("case", state.selectedProtocolId);
  if (state.route === "categories") params.set("view", state.categoryView);
  if (state.homeQuery) params.set("homeQuery", state.homeQuery);
  if (state.searchQuery) params.set("searchQuery", state.searchQuery);
  history.replaceState(null, "", `${window.location.pathname}${window.location.search}#${params.toString()}`);
}

function loadHash() {
  const raw = window.location.hash.replace(/^#/, "");
  if (!raw) return;
  const params = new URLSearchParams(raw);
  const route = params.get("route");
  if (route && ["home", "categories", "search", "favorites", "manual"].includes(route)) state.route = route;
  const category = params.get("category");
  if (category && protocols.some((protocol) => protocol.category === category)) state.selectedCategory = category;
  const selectedCase = params.get("case");
  if (selectedCase && protocols.some((protocol) => protocol.id === selectedCase)) state.selectedProtocolId = selectedCase;
  const categoryView = params.get("view");
  if (["categories", "protocols", "detail"].includes(categoryView)) state.categoryView = categoryView;
  else if (route === "categories" && selectedCase) state.categoryView = "detail";
  state.homeQuery = params.get("homeQuery") || "";
  state.searchQuery = params.get("searchQuery") || "";
}

const stopWords = new Set([
  "a","an","and","the","is","are","was","were","be","been","being","just","there","someone","somebody","patient","has","have","had","with","in","on","of","to","for","from","at","it"
]);

const phraseSignals = [
  { patterns: ["unresponsive", "no pulse", "pulseless", "code blue", "cardiac arrest", "collapsed"], expansions: ["cardiac arrest", "cpr", "vf", "vt", "pea", "asystole"] },
  { patterns: ["slow heart rate", "heart rate low", "low heart rate", "brady", "bradycardia"], expansions: ["bradycardia", "atropine", "pacing"] },
  { patterns: ["fast heart rate", "heart racing", "rapid pulse", "palpitations", "tachy", "tachycardia"], expansions: ["tachycardia", "cardioversion", "adenosine"] },
  { patterns: ["patient just desaturated", "patient desaturated", "desaturated", "desatting", "desat", "sats dropping", "oxygen dropping", "blue lips", "cyanotic", "low spo2"], expansions: ["hypoxia", "desaturation", "low oxygen", "oxygen saturation"] },
  { patterns: ["oxygen tank empty", "no oxygen", "oxygen supply", "pipeline pressure", "low o2 pressure", "gas contamination"], expansions: ["loss of oxygen", "inadequate pressure", "backup oxygen cylinder"] },
  { patterns: ["patient is bleeding", "bleeding", "blood loss", "hemorrhaging", "hemorrhage", "surgical bleeding"], expansions: ["hemorrhage", "bleeding", "blood loss", "massive transfusion"] },
  { patterns: ["low blood pressure", "bp low", "pressure dropping", "hypotensive", "shock"], expansions: ["hypotension", "fluid bolus", "vasopressor"] },
  { patterns: ["rash", "hives", "swelling", "allergic reaction", "allergy", "wheezing after medication", "anaphylaxis"], expansions: ["anaphylaxis", "allergy", "rash", "urticaria", "epinephrine"] },
  { patterns: ["cant ventilate", "cannot ventilate", "can't ventilate", "cant intubate", "cannot intubate", "can't intubate", "airway obstruction", "difficult intubation", "no end tidal"], expansions: ["difficult airway", "airway obstruction", "cricothyrotomy"] },
  { patterns: ["stridor", "laryngospasm", "post op airway", "postoperative airway", "airway swelling after surgery"], expansions: ["postoperative airway problem", "laryngospasm", "stridor"] },
  { patterns: ["vomit", "vomiting", "regurgitation", "aspirated", "aspiration", "stomach contents"], expansions: ["aspiration", "suction", "bronchoscopy"] },
  { patterns: ["high co2", "co2 rising", "etco2 rising", "elevated etco2", "hypercarbia", "hypercapnia"], expansions: ["hypercapnia", "carbon dioxide", "ventilation"] },
  { patterns: ["local anesthetic toxicity", "local anesthetic overdose", "last", "metallic taste", "ringing ears", "tinnitus after block", "seizure after block", "intralipid"], expansions: ["last", "local anesthetic systemic toxicity", "lipid emulsion"] },
  { patterns: ["malignant hyperthermia", "mh", "rigid", "rigidity", "masseter spasm", "temperature rising", "high fever during anesthesia", "dantrolene"], expansions: ["malignant hyperthermia", "mh", "dantrolene", "triggering agents"] },
  { patterns: ["embolism", "air embolism", "fat embolism", "pulmonary embolism", "sudden etco2 drop"], expansions: ["embolism", "venous air", "pulmonary", "fat embolism"] },
  { patterns: ["iv out", "iv infiltrated", "lost iv", "no iv", "cannot get access", "intraosseous", "io access"], expansions: ["loss of access", "vascular access", "iv", "io"] },
  { patterns: ["confused", "confusion", "delirium", "not waking up", "slow to wake", "altered mental status", "memory problem"], expansions: ["mental status change", "postoperative cognitive dysfunction", "delirium"] },
  { patterns: ["high spinal", "total spinal", "spinal complication", "spinal hypotension", "spinal anesthesia problem"], expansions: ["spinal anesthesia adverse events", "high spinal", "hypotension", "bradycardia"] },
  { patterns: ["pacemaker", "icd", "aicd", "cied", "device malfunction", "magnet"], expansions: ["failure malfunction cied", "pacemaker", "defibrillator device"] },
  { patterns: ["fire in the building", "there is a fire", "building fire", "smoke in building", "airway fire", "drapes on fire", "fire"], expansions: ["fire", "evacuation", "building fire", "emergency preparedness"] },
  { patterns: ["lights out", "power outage", "electricity off", "machine lost power", "generator"], expansions: ["loss of power", "backup generator", "ventilator"] },
  { patterns: ["evacuate", "evacuation", "leave building", "disaster", "emergency exit"], expansions: ["evacuation", "emergency preparedness"] },
  { patterns: ["someone has a knife", "knife", "weapon", "gun", "active shooter", "violent patient", "assault", "threat"], expansions: ["workplace violence", "weapon", "active threat", "security", "run hide fight"] },
  { patterns: ["transfer", "send to hospital", "ems", "ambulance", "911", "higher level of care"], expansions: ["transfer of care", "receiving healthcare facility", "emergency transport"] },
  { patterns: ["epi", "adrenaline"], expansions: ["epinephrine", "anaphylaxis", "cardiac arrest"] },
  { patterns: ["amio"], expansions: ["amiodarone", "vf", "vt", "tachycardia"] },
  { patterns: ["patient is cold", "cold patient", "hypothermic", "low temperature"], expansions: ["hypothermia", "temperature abnormal", "cold patient"] },
  { patterns: ["baby", "infant", "child", "kid", "pediatric", "peds"], expansions: ["pediatric", "pals", "child", "infant"] },
  { patterns: ["adult", "grown up"], expansions: ["adult", "acls"] }
];

function normalizeText(value) {
  return value.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

function stemTerm(term) {
  const stems = {
    desaturated: "desaturation",
    desatting: "desaturation",
    bleeding: "bleed",
    hemorrhaging: "hemorrhage",
    aspirated: "aspiration",
    stabbing: "stab",
    shooter: "shoot",
    hypothermic: "hypothermia",
    wheezing: "wheeze",
    vomiting: "vomit",
    confused: "confusion",
    collapsed: "collapse",
    pulseless: "pulse",
    pediatric: "peds",
    children: "child",
    babies: "infant"
  };
  return stems[term] || term;
}

function expandQuery(query) {
  const normalized = normalizeText(query);
  const tokens = normalized.split(" ").filter(Boolean).filter((t) => !stopWords.has(t)).map(stemTerm);
  const expansions = new Set([normalized, ...tokens]);
  for (const signal of phraseSignals) {
    if (signal.patterns.some((pattern) => normalized.includes(normalizeText(pattern)))) {
      for (const expansion of signal.expansions) {
        expansions.add(normalizeText(expansion));
        for (const token of normalizeText(expansion).split(" ").filter(Boolean)) expansions.add(stemTerm(token));
      }
    }
  }
  return [...expansions].filter(Boolean);
}

function editDistance(left, right) {
  if (left === right) return 0;
  if (!left.length) return right.length;
  if (!right.length) return left.length;
  const previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let i = 1; i <= left.length; i += 1) {
    let diagonal = previous[0];
    previous[0] = i;
    for (let j = 1; j <= right.length; j += 1) {
      const above = previous[j];
      previous[j] = Math.min(
        previous[j] + 1,
        previous[j - 1] + 1,
        diagonal + (left[i - 1] === right[j - 1] ? 0 : 1)
      );
      diagonal = above;
    }
  }
  return previous[right.length];
}

function fuzzyTermMatch(term, candidate) {
  if (term.length < 4 || candidate.length < 4) return false;
  const allowedDistance = Math.max(term.length, candidate.length) >= 8 ? 2 : 1;
  if (Math.abs(term.length - candidate.length) > allowedDistance) return false;
  return editDistance(term, candidate) <= allowedDistance;
}

function titleCaseCategory(category) {
  switch (category) {
    case "critical-events": return "Critical Events";
    case "acls": return "ACLS";
    case "pals": return "PALS";
    case "emergency": return "Emergency";
    case "administrative": return "Administrative";
    default: return category;
  }
}

function isPhoneLayout() {
  return phonePreviewMode;
}

function categoryColor(category) {
  return {
    "critical-events": "#c24b44",
    emergency: "#ce7b2f",
    acls: "#245f8f",
    pals: "#2f7a68",
    administrative: "#6f5a92"
  }[category] || "#6d7f8f";
}

// Everything a protocol page shows (boxes, tabs, drug tables), built once per
// protocol from its page HTML so search can find any wording on the page.
const protocolScreenTextCache = new Map();

function protocolScreenText(protocol) {
  if (!protocolScreenTextCache.has(protocol.id)) {
    let text = "";
    const savedProtocolId = state.selectedProtocolId;
    try {
      state.selectedProtocolId = protocol.id;
      const template = document.createElement("template"); // template content never loads images
      template.innerHTML = renderCaseContent(protocol);
      text = template.content.textContent || "";
    } catch {
      text = "";
    } finally {
      state.selectedProtocolId = savedProtocolId;
    }
    protocolScreenTextCache.set(protocol.id, text.replace(/\s+/g, " "));
  }
  return protocolScreenTextCache.get(protocol.id);
}

// "numbers to call", "phone", "hotline", "contact"... (typos allowed) finds pages with phone numbers.
const PHONE_QUERY_WORDS = ["number", "numbers", "phone", "phones", "telephone", "hotline", "hotlines", "contact", "contacts", "dial"];
const PHONE_NUMBER_PATTERN = /\b911\b|1[.-]800|\b\d{3}[.-]\d{4}\b/g;

function isPhoneQuery(normalized) {
  if (/\bwho (do i |to )?call\b|\bcall who\b/.test(normalized)) return true;
  return normalized.split(" ").some((token) =>
    PHONE_QUERY_WORDS.includes(token) || PHONE_QUERY_WORDS.some((word) => fuzzyTermMatch(token, word))
  );
}

function protocolPhoneNumbers(protocol) {
  return [...new Set(protocolScreenText(protocol).match(PHONE_NUMBER_PATTERN) || [])];
}

function buildSearchText(protocol) {
  return [
    protocolScreenText(protocol),
    protocol.id,
    protocol.title,
    protocol.category,
    protocol.population,
    protocol.summary,
    ...protocol.tags,
    ...protocol.whenToSuspect,
    ...protocol.immediateActions,
    ...protocol.airway,
    ...protocol.monitoring,
    ...protocol.escalation,
    ...protocol.pearls,
    ...protocol.medications,
    ...protocol.equipment,
    ...protocol.rawChecklist,
    JSON.stringify(protocol.rawSections || []),
    ...(protocol.searchAliases || [])
  ].join(" ").toLowerCase();
}

function rankProtocols(items, query) {
  const normalized = normalizeText(query);
  if (!normalized) return items;
  const baseTerms = normalized.split(" ").filter(Boolean).filter((term) => !stopWords.has(term)).map(stemTerm);
  const expandedTerms = expandQuery(normalized).filter((term) => term !== normalized && !baseTerms.includes(term));
  const phoneQuery = isPhoneQuery(normalized);
  const ranked = [...items]
    .map((protocol) => {
      const haystack = buildSearchText(protocol);
      // Same text with punctuation removed, so "walkie talkie" finds "walkie-talkie".
      const haystackPlain = normalizeText(haystack);
      const haystackTokens = [...new Set(haystackPlain.split(" ").filter(Boolean).map(stemTerm))];
      const title = normalizeText(protocol.title);
      const tags = normalizeText(protocol.tags.join(" "));
      const aliases = normalizeText((protocol.searchAliases || []).join(" "));
      const summary = normalizeText(protocol.summary || "");
      const priorityText = `${title} ${tags} ${aliases}`;
      const priorityTokens = priorityText.split(" ").filter(Boolean).map(stemTerm);
      let score = 0;
      let expansionMatches = 0;

      if (title.includes(normalized)) score += 70;
      if (aliases.includes(normalized)) score += 60;
      if (tags.includes(normalized)) score += 50;
      if (summary.includes(normalized)) score += 35;
      if (haystack.includes(normalized) || haystackPlain.includes(normalized)) score += 20;

      const baseMatches = baseTerms.map((term) => {
        const exactPriority = priorityText.includes(term);
        const fuzzyPriority = !exactPriority && priorityTokens.some((candidate) => fuzzyTermMatch(term, candidate));
        const exactAnywhere = haystack.includes(term) || haystackPlain.includes(term);
        const fuzzyAnywhere = !exactAnywhere && haystackTokens.some((candidate) => fuzzyTermMatch(term, candidate));
        if (exactPriority) score += 16;
        else if (fuzzyPriority) score += 12;
        else if (exactAnywhere) score += 5;
        else if (fuzzyAnywhere) score += 2;
        return exactPriority || fuzzyPriority || exactAnywhere || fuzzyAnywhere;
      });

      // Related concepts help discover the right protocol, but only when they
      // occur in concise descriptive fields—not incidentally in a long checklist.
      for (const term of expandedTerms) {
        if (title.includes(term) || aliases.includes(term)) {
          score += 14;
          expansionMatches += 1;
        } else if (tags.includes(term)) {
          score += 10;
          expansionMatches += 1;
        } else if (summary.includes(term)) {
          score += 6;
          expansionMatches += 1;
        }
      }

      let phoneMatch = false;
      if (phoneQuery) {
        const numbers = protocolPhoneNumbers(protocol);
        if (numbers.length) {
          phoneMatch = true;
          // Pages with dedicated hotlines (more than just 911) come first.
          score += 20 + 6 * numbers.filter((number) => number !== "911").length;
        }
      }

      const directPhraseMatch = title.includes(normalized) || tags.includes(normalized) || aliases.includes(normalized) || summary.includes(normalized);
      const allBaseTermsMatch = baseTerms.length > 0 && baseMatches.every(Boolean);
      const eligible = phoneQuery
        ? phoneMatch || directPhraseMatch
        : directPhraseMatch || allBaseTermsMatch || expansionMatches > 0;
      return { protocol, score, eligible };
    })
    .filter((entry) => entry.eligible && entry.score > 0)
    .sort((a, b) => b.score - a.score || a.protocol.title.localeCompare(b.protocol.title));

  if (!ranked.length) return [];
  // A phone-number search lists every page that has a number to call.
  if (phoneQuery) return ranked.map((entry) => entry.protocol);
  const relevanceFloor = Math.max(12, ranked[0].score * 0.24);
  return ranked.filter((entry) => entry.score >= relevanceFloor).slice(0, 12).map((entry) => entry.protocol);
}

function getSectionTone(title) {
  const normalized = title.toLowerCase();
  if (normalized === "start" || normalized === "immediate actions") return "start";
  if (normalized === "medications" || normalized.startsWith("drug doses")) return "drug";
  if (normalized.startsWith("critical changes")) return "critical";
  if (normalized.includes("defibrillator") || normalized.includes("cardioversion") || normalized.includes("pacing")) return "technical";
  if (normalized.startsWith("during ") || normalized === "escalation / transfer" || normalized === "source") return "operational";
  if (normalized === "when to suspect" || normalized === "monitoring" || normalized.startsWith("common causes") || normalized.startsWith("differential") || normalized.startsWith("hs and ts") || normalized.startsWith("triggering agents") || normalized.startsWith("airway management")) return "reference";
  return "default";
}

function selectedProtocol() {
  return protocols.find((protocol) => protocol.id === state.selectedProtocolId) || protocols[0];
}

function sectionCard(title, body, tone = getSectionTone(title)) {
  return `
    <section class="section-card section-${tone}">
      <div class="section-header">${escapeHtml(title)}</div>
      <div class="section-body">${body}</div>
    </section>
  `;
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function fallbackChecklist(items) {
  return `
    <div class="list-block">
      ${items.map((item) => {
        const isPrimary = /^\d+\s/.test(item.trim());
        const isIndent = /^(Ask:|Say:|Call:|If |Perform |Defibrillate|Give |Consider |Assess |Check |Treat |Resume |Shock |Place |Turn |Open |Secure |Monitor |Arrange |Collect |Notify )/i.test(item.trim()) && !isPrimary;
        return `
          <div class="check-row ${isPrimary ? "primary" : ""} ${isIndent ? "indent" : ""}">
            <div class="dot">•</div>
            <div class="text">${escapeHtml(item)}</div>
          </div>
        `;
      }).join("")}
    </div>
  `;
}

function splitLabelValue(item) {
  const match = item.match(/^([^:]+):\s*(.+)$/);
  return match ? { label: match[1].trim(), value: match[2].trim() } : null;
}

function drugSection(section) {
  const rows = (items) => `
    <div class="drug-table">
      ${items.map((item) => {
        const pair = splitLabelValue(item);
        if (pair) {
          return `<div class="drug-row"><div class="drug-label">${escapeHtml(pair.label)}:</div><div class="drug-value">${escapeHtml(pair.value)}</div></div>`;
        }
        return `<div class="drug-row"><div class="drug-value" style="grid-column:1 / -1">${escapeHtml(item)}</div></div>`;
      }).join("")}
    </div>
  `;

  return `
    <section class="section-card section-drug">
      <div class="section-header">${escapeHtml(section.title)}</div>
      <div class="section-body">
        ${rows(section.items)}
        ${(section.subSections || []).map((subSection) => `
          <div class="subsection">
            <h4 class="subsection-title">${escapeHtml(subSection.title)}</h4>
            ${rows(subSection.items)}
          </div>
        `).join("")}
      </div>
    </section>
  `;
}

function normalizeDrugItem(item) {
  return item
    .replace(/^Diphenhydramine\s*(?=\d)/, "Diphenhydramine: ")
    .replace(/^H2 Blockers\s+/, "H2 Blockers: ")
    .replace(/^Hydrocortisone\s+/, "Hydrocortisone: ")
    .replace(/^Famotidine\s+/, "Famotidine: ")
    .replace(/^Methylprednisolone\s+/, "Methylprednisolone: ");
}

function drugRowsForSlide(items) {
  const grouped = [];
  items.forEach((item) => {
    const normalized = normalizeDrugItem(item);
    const pair = splitLabelValue(normalized);
    if (pair) {
      if (pair.label.toLowerCase() === "famotidine" && grouped.at(-1)?.label?.toLowerCase() === "h2 blockers") {
        grouped.at(-1).values.push(`Famotidine ${pair.value}`);
        return;
      }
      grouped.push({ label: pair.label, values: [pair.value] });
      return;
    }

    if (/^Infusion\b/i.test(normalized) && grouped.at(-1)?.label?.toLowerCase() === "epinephrine") {
      grouped.at(-1).values.push(normalized);
      return;
    }

    grouped.push({ label: "", values: [normalized] });
  });

  return grouped.map((row) => row.label
    ? `<div class="drug-row"><div class="drug-label">${escapeHtml(row.label)}:</div><div class="drug-value">${row.values.map((value) => `<div class="drug-option">${escapeHtml(value)}</div>`).join("")}</div></div>`
    : `<div class="drug-row"><div class="drug-value" style="grid-column:1 / -1">${escapeHtml(row.values[0])}</div></div>`
  ).join("");
}

function renderSlideChecklist(items, formatText = escapeHtml) {
  const additionalConsiderationsIndex = items.findIndex((item) => /^\d+\s+Additional Considerations/i.test(item));
  const startItems = additionalConsiderationsIndex === -1 ? items : items.slice(0, additionalConsiderationsIndex);
  const additionalItems = additionalConsiderationsIndex === -1 ? [] : items.slice(additionalConsiderationsIndex + 1);

  return `
    <div class="anaphylaxis-checklist">
      ${startItems.map((item) => {
        const trimmed = item.trim();
        if (/^Emergency or disaster preparedness$/i.test(trimmed)) {
          return `<div class="anaphylaxis-subhead evacuation-preparedness-heading">${escapeHtml(trimmed)}</div>`;
        }
        const alternative = trimmed.match(/^--\s*or\s*--\s*(.+)$/i);
        if (alternative) {
          return `
            <div class="alternative-divider">-- or --</div>
            <div class="anaphylaxis-line detail">${formatText(alternative[1])}</div>
          `;
        }
        const fluidBolus = trimmed.match(/^4\s+(.+?)\s+ADULTS:\s*(.+?)\s+PEDS:\s*(.+)$/i);
        if (fluidBolus) {
          return `
            <div class="anaphylaxis-line primary fluid-bolus-step">
              <div>4 ${escapeHtml(fluidBolus[1])}</div>
              <div class="fluid-dose"><b>ADULTS:</b> ${escapeHtml(fluidBolus[2])}</div>
              <div class="fluid-dose"><b>PEDS:</b> ${escapeHtml(fluidBolus[3])}</div>
            </div>
          `;
        }
        const isPrimary = /^\d+\s/.test(trimmed) && !/^10 breaths\/min/i.test(trimmed);
        const isPrompt = /^(Ask:|Say:|Call:|If |Perform |Defibrillate|Give |Consider |Assess |Check |Treat |Resume |Shock |Place |Turn |Open |Secure |Monitor |Arrange |Collect |Notify )/i.test(trimmed) && !isPrimary;
        const isDetail = !isPrimary && !isPrompt;
        return `
          <div class="anaphylaxis-line ${isPrimary ? "primary" : ""} ${isPrompt ? "prompt" : ""} ${isDetail ? "detail" : ""}">
            ${formatText(trimmed)}
          </div>
        `;
      }).join("")}
      ${additionalItems.length ? `
        <div class="anaphylaxis-subhead">Additional Considerations</div>
        ${additionalItems.map((item) => `<div class="anaphylaxis-line prompt">${formatText(item)}</div>`).join("")}
      ` : ""}
    </div>
  `;
}

function renderSlideSection(section, protocolId = "") {
  let html = renderSlideSectionContent(section, protocolId);
  if (["acls-bradycardia-unstable", "acls-tachycardia-unstable"].includes(protocolId)) html = html.replaceAll("Critical CHANGES", "Critical Changes").replaceAll(">During resuscitation<", ">During Resuscitation<");
  if (protocolId === "acls-tachycardia-unstable") html = html.replaceAll("BIPHASIC CARDIOVERSION energy levels", "Biphasic Conversion Energy Levels");
  if (protocolId === "pals-tachycardia-unstable") html = html.replaceAll("BIPHASIC CARDIOVERSION energy levels", "Biphasic Cardioversion Energy Levels");
  if (["pals-tachycardia-unstable", "pals-bradycardia-unstable"].includes(protocolId)) html = html.replaceAll(">During resuscitation<", ">During Resuscitation<");
  if (["allergies-anaphylaxis", "embolism-fat-venous-pulmonary", "failure-or-malfunction-of-cied"].includes(protocolId)) html = html.replaceAll("Critical CHANGES", "Critical Changes");
  if (protocolId === "allergies-anaphylaxis") html = html.replaceAll("Common causes", "Common Causes");
  if (protocolId === "failure-or-malfunction-of-cied") html = html.replaceAll("Essential information for surgical team", "Essential Information for Surgical Team").replaceAll("CIED technical support numbers", "CIED Technical Support Numbers");
  const collapsibleTitles = [
    "Critical CHANGES",
    "Drug Doses and Treatments ADULT",
    "Common causes",
    "Drug Doses and Treatments PEDS"
  ];
  if (!appDirectoryMode || protocolId !== "allergies-anaphylaxis" || !collapsibleTitles.includes(section.title)) return html;

  // Native disclosure controls support touch, keyboard, and screen readers.
  return html
    .replace('<section class="', '<details open class="app-collapsible ')
    .replace(/<div class="(section-header|anaphylaxis-critical-header)">([^<]*)<\/div>/,
      '<summary class="$1">$2</summary>')
    .replace(/<\/section>\s*$/, '</details>');
}

function renderSlideSectionContent(section, protocolId = "") {
  const tone = getSectionTone(section.title);
  const extraClass =
    tone === "drug" ? "anaphylaxis-drug-card" :
    /PEDS/i.test(section.title) ? "anaphylaxis-peds-card" :
    section.title === "Common causes" ? "anaphylaxis-causes-card" :
    section.title === "Critical CHANGES" ? "anaphylaxis-critical-card" :
    "";

  if (["acls-tachycardia-unstable", "pals-tachycardia-unstable"].includes(protocolId) && section.title === "Critical CHANGES") {
    const peds = protocolId === "pals-tachycardia-unstable";
    return `
      ${peds ? `<section class="section-card pals-treatment-card">
        <div class="section-header">Condition with Pulse PEDS TREATMENT</div>
        <div class="pals-treatment-grid">
          ${[
            ["Narrow Complex, regular:", ["Adenosine: 0.1-0.3mg/kg IV push (1st dose 6mg max, 2nd dose 12mg max)"]],
            ["Wide complex, regular:", ["Amiodarone: 5mg/kg IV over 20-60min", "Procainamide: 15mg/kg IV over 30-60min", "Lidocaine: 1mg/kg IV"]],
            ["Torsades de Pointes:", ["MgSO4: 25-50 mg/kg/dose", "Lidocaine: 1mg/kg IV", "NaBicarb", "Temp pacing → CHKLST 7"]]
          ].map(([label, items]) => `<div><b>${escapeHtml(label)}</b><ul class="vfvt-dose-list">${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul></div>`).join("")}
        </div>
      </section>` : ""}
      <section class="anaphylaxis-critical tachy-critical-card">
        <div class="anaphylaxis-critical-header">Critical CHANGES</div>
        <div class="tachy-critical-body">
          <p>If cardioversion required but unable to synchronize shock, use<br>HIGH-ENERGY unsynchronized shocks</p>
          <h4>If cardiac arrest:</h4>
          <div class="tachy-arrest-row"><b>VF/VT:</b><span>Go to <button class="manual-case-link" type="button" data-open-protocol="${peds ? "pals-cardiac-arrest-vf-vt" : "acls-cardiac-arrest-vf-vt"}">CHKLST ${peds ? "5" : "1"}-VF/VT</button></span></div>
          <div class="tachy-arrest-row"><b>Asystole/PEA:</b><span>Go to <button class="manual-case-link" type="button" data-open-protocol="${peds ? "pals-cardiac-arrest-asystole-pea" : "acls-cardiac-arrest-asystole-pea"}">CHKLST ${peds ? "6" : "2"}-Asystole/PEA</button></span></div>
        </div>
      </section>
    `;
  }

  if (["acls-tachycardia-unstable", "pals-tachycardia-unstable"].includes(protocolId) && section.title === "During resuscitation") {
    return `
      <section class="section-card tachy-during-card ${protocolId === "pals-tachycardia-unstable" ? "pals-tachy-during-card" : ""}">
        <div class="section-header">During resuscitation</div>
        <div class="tachy-during-body">
          ${[
            ["Airway:", ["Assess and secure"]],
            ["Circulation:", ["Confirm adequate IV/IO access", "Consider IV fluids wide open"]],
            ["Assign roles:", ["Airway", "Vascular access", "Timing", "Code Cart", "Documentation"]]
          ].map(([label, items]) => `<b>${label}</b><span><ul class="vfvt-cause-list">${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul></span>`).join("")}
        </div>
      </section>
    `;
  }

  if (["acls-cardiac-arrest-asystole-pea", "pals-cardiac-arrest-asystole-pea"].includes(protocolId) && tone === "drug") {
    const peds = protocolId === "pals-cardiac-arrest-asystole-pea";
    const doseInstructions = (items) => `<ul class="vfvt-dose-list">${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`;
    const toxin = section.subSections?.find((item) => item.title === "TOXIN Treatments");
    const hyperkalemia = section.subSections?.find((item) => item.title === "HYPERKALEMIA treatment");
    return `
      <section class="section-card section-drug anaphylaxis-drug-card asystole-drug-table ${peds ? "pals-asystole-drug-table" : ""}">
        <div class="section-header">${escapeHtml(section.title)}</div>
        <div class="asystole-drug-body">
          <div class="asystole-drug-row"><b>Epinephrine:</b><span>${doseInstructions([`${peds ? "10 MICROgrams IV" : "1mg IV"}, repeat every 3-5 min`])}</span></div>
          <div class="asystole-drug-group">
            <h4>${escapeHtml(toxin?.title || "TOXIN Treatments")}</h4>
            <div class="asystole-drug-row"><b>Local Anesthetic:</b><span>${doseInstructions(["Intralipid 1.5ml/kg bolus, repeat for persistent asystole", "Start 0.25-0.5ml/kg/min; 30-60min if refractory hypotension"])}</span></div>
            <div class="asystole-drug-row"><b>Beta-blocker:</b><span>${doseInstructions(["Glucagon 2-4mg IV push"])}</span></div>
            ${peds ? "" : `<div class="asystole-drug-row"><b>Ca chan blocker:</b><span>${doseInstructions(["Ca chloride 1g IV push"])}</span></div>`}
          </div>
          <div class="asystole-drug-row separated"><b>Bicarbonate:</b><span>${doseInstructions(["1-2mEq/kg, slow IV push; max 50mEq"])}</span></div>
          <div class="asystole-drug-group">
            <h4>${escapeHtml((hyperkalemia?.title || "HYPERKALEMIA treatment").replace(/treatment$/i, "Treatments"))}</h4>
            <div class="asystole-drug-row"><b>Ca gluconate:</b><span>${doseInstructions([`${peds ? "60" : "30"}mg/kg IV, max 3000mg`])}</span></div>
            <div class="asystole-dose-alternative">--- or ---</div><div class="asystole-drug-row"><b>Ca chloride:</b><span>${doseInstructions([`${peds ? "20" : "10"}mg/kg IV, max 2000mg`])}</span></div>
          </div>
          <div class="asystole-drug-row separated"><b>Insulin:</b><span>${doseInstructions([peds ? "0.1 units/kg IV with Dextrose 0.25-1g/kg" : "10 units regular IV with 1-2 amps D50W"])}</span></div>
        </div>
      </section>
    `;
  }

  if (["acls-cardiac-arrest-asystole-pea", "pals-cardiac-arrest-asystole-pea"].includes(protocolId) && section.title === "During CPR") {
    const peds = protocolId === "pals-cardiac-arrest-asystole-pea";
    return `
      <section class="section-card asystole-during-card">
        <div class="section-header">During CPR</div>
        <div class="asystole-during-body">
          ${[
            ["Airway:", ["Bag-mask sufficient (if ventilation adequate)"]],
            ["Circulation:", ["Confirm adequate IV/IO access", "Consider IV fluids wide open", peds ? "Consider ECMO if cardiac arrest > 6min" : "Consider ECMO for select potentially reversible causes"]],
            ["Assign roles:", ["Chest compression", "Airway", "Vascular access", "Timing", "Code Cart", "Documentation"]]
          ].map(([label, items]) => `<b>${label}</b><span><ul class="vfvt-cause-list">${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul></span>`).join("")}
        </div>
      </section>
    `;
  }

  if (["acls-bradycardia-unstable", "pals-bradycardia-unstable"].includes(protocolId) && section.title === "During resuscitation") {
    return `
      <section class="section-card brady-during-card ${protocolId === "pals-bradycardia-unstable" ? "pals-brady-during-card" : ""}">
        <div class="section-header">During resuscitation</div>
        <div class="brady-during-body">
          ${[
            ["Airway:", ["Assess and secure"]],
            ["Circulation:", ["Confirm adequate IV/IO access", "Consider IV fluids wide open"]],
            ["Assign roles:", ["Airway", "Vascular access", "Timing", "Code Cart", "Documentation"]]
          ].map(([label, items]) => `<b>${label}</b><span><ul class="vfvt-cause-list">${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul></span>`).join("")}
        </div>
      </section>
    `;
  }

  if (protocolId === "pals-bradycardia-unstable" && tone === "drug") {
    return `
      <section class="section-card pals-brady-drug-card">
        <div class="section-header">Drug Doses and Treatments PEDS</div>
        <div class="pals-brady-drug-body">
          <div class="pals-brady-dose-row"><b>Atropine:</b><span><ul class="vfvt-dose-list"><li>0.01-0.2mg/kg IV; max 3mg total</li></ul></span></div>
          <div class="pals-brady-dose-row"><b>Epinephrine:</b><span><ul class="vfvt-dose-list"><li>10 MICROgram/kg IV</li></ul></span></div>
          <div class="pals-brady-overdose">
            <h4>Overdose Treatments</h4>
            <div class="pals-brady-dose-row"><b>Ca chan blocker:</b><span><ul class="vfvt-dose-list"><li>Ca chloride 10-20mg IV push</li></ul></span></div>
            <div class="pals-brady-or">--- or ---</div>
            <div class="pals-brady-dose-row"><b>Ca gluconate:</b><span><ul class="vfvt-dose-list"><li>50mg/kg IV<ul class="pals-dose-sublist"><li>If ineffective, then Glucagon at above doses</li></ul></li></ul></span></div>
          </div>
        </div>
      </section>
    `;
  }

  if (tone === "drug") {
    const heading = protocolId === "acls-bradycardia-unstable"
      ? section.title.replace("DOSES", "doses")
      : section.title;
    const renderDrugRows = (items) => {
      if (protocolId !== "acls-bradycardia-unstable") return drugRowsForSlide(items);
      const renderRows = (entries) => entries.map((item) => {
        const match = normalizeDrugItem(item).match(/^(Atropine|Epinephrine|Dopamine|Beta-blocker|Ca chan blocker):?\s+(.+)$/i);
        return match
          ? `<div class="drug-row"><div class="drug-value" style="grid-column:1 / -1"><b>${escapeHtml(match[1])}:</b> <span class="brady-dose-marker" aria-hidden="true">›</span> <span class="brady-dose-text">${escapeHtml(match[2])}</span></div></div>`
          : drugRowsForSlide([item]);
      }).join("");
      const overdoseIndex = items.findIndex(item => /^Overdose Treatments$/i.test(item));
      if (overdoseIndex < 0) return renderRows(items);
      return `${renderRows(items.slice(0, overdoseIndex))}<section class="brady-overdose-group" aria-label="Overdose Treatments"><h4>Overdose Treatments</h4>${renderRows(items.slice(overdoseIndex + 1))}</section>`;
    };
    return `
      <section class="section-card section-${tone} ${extraClass} ${protocolId === "allergies-anaphylaxis" && /ADULT|PEDS/i.test(section.title) ? "anaphylaxis-aligned-drugs" : ""}">
        <div class="section-header">${escapeHtml(heading)}</div>
        <div class="section-body">
          <div class="drug-table">
            ${renderDrugRows(section.items)}
          </div>
          ${(section.subSections || []).map((subSection) => `
            <div class="subsection">
              <h4 class="subsection-title">${escapeHtml(subSection.title)}</h4>
              <div class="drug-table">
                ${renderDrugRows(subSection.items)}
              </div>
            </div>
          `).join("")}
        </div>
      </section>
    `;
  }

  if (section.title === "BIPHASIC CARDIOVERSION energy levels") {
    const rows = section.items.slice(1).map((item) => {
      const match = item.match(/^(Narrow complex, regular|Narrow complex, irregular|Wide complex, regular|Wide complex, irregular|SVT, tachyarrhythmia)\s+(.+)$/i);
      return match ? [match[1], match[2]] : [item, ""];
    });
    return `
      <section class="section-card tachy-energy-card">
        <div class="section-header">${escapeHtml(section.title)}</div>
        <div class="tachy-energy-table">
          <div class="tachy-energy-heading">CONDITION</div><div class="tachy-energy-heading">ENERGY LEVEL -&gt; PROGRESSION</div>
          ${rows.map(([condition, energy]) => `<div>${escapeHtml(condition)}</div><div>${linkifyChecklistReferences(energy)}</div>`).join("")}
        </div>
      </section>
    `;
  }

  if (section.title === "Critical CHANGES") {
    if (protocolId === "pals-bradycardia-unstable") {
      return `
        <section class="section-card pals-heart-rate-card">
          <div class="pals-heart-rate-grid">
            <b>Age</b><b>HR</b>
            <span>&lt; 30 days</span><span>&lt; 100</span>
            <span>&gt; 30 days &amp; &lt; 1 yr</span><span>&lt; 80</span>
            <span>&gt; 1 yr</span><span>&lt; 60</span>
          </div>
        </section>
        <section class="anaphylaxis-critical tachy-critical-card">
          <div class="anaphylaxis-critical-header">Critical CHANGES</div>
          <div class="tachy-critical-body">
            <p>If PEA develops (no pulse):</p>
            <div class="pals-pea-link"><span aria-hidden="true">›</span><span>Go to <button class="manual-case-link" type="button" data-open-protocol="pals-cardiac-arrest-asystole-pea">CHKLST 6-Asystole/PEA</button></span></div>
          </div>
        </section>
      `;
    }
    const adultArrest = section.items.find((item) => /^If cardiac arrest ADULT/i.test(item));
    const pedsArrest = section.items.find((item) => /^If cardiac arrest PEDS/i.test(item));
    const remaining = section.items.filter((item) => item !== adultArrest && item !== pedsArrest);
    if (adultArrest && pedsArrest) {
      return `
        <section class="anaphylaxis-critical arrest-critical-table">
          <div class="anaphylaxis-critical-header">${escapeHtml(section.title)}</div>
          <div class="arrest-critical-grid">
            <div>
              <h4>If cardiac arrest <strong>ADULT</strong>${protocolId === "failure-or-malfunction-of-cied" ? ":" : ""}</h4>
              <div class="arrest-row"><span>VF/VT</span><b>Go to <button class="manual-case-link" type="button" data-open-protocol="acls-cardiac-arrest-vf-vt">CHKLST 1-VF/VT</button></b></div>
              <div class="arrest-row"><span>Asystole/PEA</span><b>Go to <button class="manual-case-link" type="button" data-open-protocol="acls-cardiac-arrest-asystole-pea">CHKLST 2-Asystole/PEA</button></b></div>
            </div>
            <div>
              <h4>If cardiac arrest <strong>PEDS:</strong></h4>
              <div class="arrest-row"><span>VF/VT</span><b>Go to <button class="manual-case-link" type="button" data-open-protocol="pals-cardiac-arrest-vf-vt">CHKLST 5-VF/VT</button></b></div>
              <div class="arrest-row"><span>Asystole/PEA</span><b>Go to <button class="manual-case-link" type="button" data-open-protocol="pals-cardiac-arrest-asystole-pea">CHKLST 6-Asystole/PEA</button></b></div>
            </div>
          </div>
          ${remaining.length ? `<div class="critical-symptoms">${remaining.map(escapeHtml).join("<br>")}</div>` : ""}
        </section>
      `;
    }
    return `
      <section class="anaphylaxis-critical">
        <div class="anaphylaxis-critical-header">${escapeHtml(section.title)}</div>
        <div class="anaphylaxis-critical-body single">
          <div class="anaphylaxis-critical-col">
            ${section.items.map((item) => `<div>${protocolId === "acls-bradycardia-unstable" ? linkifyChecklistReferences(item).replace(": go to ", ":<br>Go to ") : linkifyChecklistReferences(item)}</div>`).join("")}
          </div>
        </div>
      </section>
    `;
  }

  if (section.title === "CIED technical support numbers") {
    const rows = [];
    for (let index = 0; index < section.items.length; index += 2) {
      rows.push([section.items[index], section.items[index + 1] || ""]);
    }
    return `
      <section class="section-card cied-support-table">
        <div class="section-header">${escapeHtml(section.title)}</div>
        <div class="cied-support-body">
          ${rows.map(([company, phone]) => `<div class="cied-support-row"><span>${escapeHtml(company)}</span><b>${escapeHtml(phone)}</b></div>`).join("")}
        </div>
      </section>
    `;
  }

  if (/^Hs and Ts/i.test(section.title)) {
    const splitAt = Math.ceil(section.items.length / 2);
    const renderCauses = (items) => ["acls-cardiac-arrest-asystole-pea", "pals-cardiac-arrest-asystole-pea"].includes(protocolId)
      ? `<ul class="vfvt-cause-list">${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`
      : items.map((item) => `<div>${escapeHtml(item)}</div>`).join("");
    return `
      <section class="section-card section-reference anaphylaxis-reference-table">
        <div class="section-header">${escapeHtml(section.title)}</div>
        <div class="section-body two-column-reference">
          <div>${renderCauses(section.items.slice(0, splitAt))}</div>
          <div>${renderCauses(section.items.slice(splitAt))}</div>
        </div>
      </section>
    `;
  }

  const labelPairs = section.items.map(splitLabelValue);
  const useLabelGrid = labelPairs.filter(Boolean).length >= Math.max(2, Math.ceil(section.items.length / 2));

  return `
    <section class="section-card section-${tone} ${extraClass}">
      <div class="section-header">${escapeHtml(section.title)}</div>
      <div class="section-body">
        <div class="list-block ${useLabelGrid ? "manual-label-grid" : ""}">
          ${section.items.map((item, index) => {
            const pair = labelPairs[index];
            return pair
              ? `<div class="manual-label-row"><b>${escapeHtml(pair.label)}:</b><span>${escapeHtml(pair.value)}</span></div>`
              : `<div class="anaphylaxis-cause-item">${escapeHtml(item)}</div>`;
          }).join("")}
        </div>
      </div>
    </section>
  `;
}

function isInlineSlideSection(title) {
  return ["Differential", "Differential Diagnosis"].includes(title);
}

function renderSlideInlineSection(section) {
  if (/^TRANSCUTANEOUS pacing instructions$/i.test(section.title)) {
    const numberedItems = section.items.slice(0, 7);
    const captureDetails = section.items.slice(7);
    return `
      <section class="section-card brady-pacing-box">
        <div class="section-header">${escapeHtml(section.title.replace(/pacing instructions/i, "Pacing Instructions"))}</div>
        <div class="brady-pacing-body">
          ${numberedItems.map((item, index) => `
            <div class="brady-pacing-row"><b>${index + 1}.</b><span>${escapeHtml(item.replace(/^Confirm effective capture$/, "Confirm effective capture:"))}</span></div>
          `).join("")}
          <div class="brady-capture-details">
            ${captureDetails.map((item) => {
              const pair = splitLabelValue(item);
              return pair ? `<div><b>${escapeHtml(pair.label)}:</b> ${escapeHtml(pair.value)}</div>` : `<div>${escapeHtml(item)}</div>`;
            }).join("")}
          </div>
        </div>
      </section>
    `;
  }
  return `
    <section class="slide-inline-section">
      <h3>${escapeHtml(section.title)}</h3>
      <div class="list-block">
        ${section.items.map((item) => `<div class="anaphylaxis-cause-item">${escapeHtml(item)}</div>`).join("")}
      </div>
    </section>
  `;
}

function getPrimarySlideSection(rawSections) {
  return rawSections.find((section) => ["Checklist", "CAB Protocol", "ABC Assessment"].includes(section.title))
    || rawSections[0];
}

function getSlideBadgeLabel(title) {
  if (title === "Checklist") return "START";
  return title;
}

function getManualSectionLabel(protocol) {
  return {
    acls: "ACLS",
    pals: "PALS",
    emergency: "EMERGENCY",
    "critical-events": "CRITICAL EVENTS",
    administrative: "ADMINISTRATIVE"
  }[protocol.category] || titleCaseCategory(protocol.category).toUpperCase();
}

function getPopulationLabel(protocol) {
  if (protocol.population === "adult") return "Adult";
  if (protocol.population === "pediatric") return "Pediatric";
  if (protocol.population === "mixed") return "Adult + Pediatric";
  return protocol.population;
}

function renderSlideCase(protocol) {
  const isAsystole = ["acls-cardiac-arrest-asystole-pea", "pals-cardiac-arrest-asystole-pea"].includes(protocol.id);
  const isBradycardia = ["acls-bradycardia-unstable", "pals-bradycardia-unstable"].includes(protocol.id);
  const isTachycardia = ["acls-tachycardia-unstable", "pals-tachycardia-unstable"].includes(protocol.id);
  const isPeds = protocol.category === "pals";
  const usesReferenceLayout = isBradycardia || isTachycardia;
  const primarySection = getPrimarySlideSection(protocol.rawSections);
  const criticalChanges = protocol.rawSections.find((section) => section.title === "Critical CHANGES");
  const supportingSections = protocol.rawSections.filter((section) => section !== primarySection && (usesReferenceLayout || section !== criticalChanges));
  const inlineSections = supportingSections.filter((section) => isInlineSlideSection(section.title) || (isBradycardia && /^TRANSCUTANEOUS/i.test(section.title)));
  let rightSections = supportingSections.filter((section) => !inlineSections.includes(section));
  if (usesReferenceLayout) {
    const panelOrder = isBradycardia
      ? ["Critical CHANGES", `Drug Doses and Treatments ${isPeds ? "PEDS" : "ADULT"}`, "During resuscitation"]
      : ["BIPHASIC CARDIOVERSION energy levels", "Critical CHANGES", "During resuscitation"];
    rightSections = rightSections.sort((a, b) => panelOrder.indexOf(a.title) - panelOrder.indexOf(b.title));
  }
  const suspectLine = protocol.whenToSuspect[0] || protocol.summary;

  return `
    <section class="anaphylaxis-sheet ${protocol.id === "loss-of-access" ? "loss-access-sheet" : ""} ${isAsystole ? "asystole-sheet" : ""} ${isBradycardia ? "bradycardia-sheet" : ""} ${isTachycardia ? "tachycardia-sheet" : ""}">
      <div class="anaphylaxis-header">
        <div class="anaphylaxis-title-block">
          ${isAsystole ? `
            <div class="asystole-title-row">
              <h2>${escapeHtml(protocol.title)}</h2>
              <div class="asystole-rhythm-strips" aria-label="Asystole and PEA rhythm examples">
                <div class="rhythm-strip"><b>Asystole</b><span class="flat-rhythm"></span></div>
                <div class="rhythm-strip"><b>PEA</b><svg viewBox="0 0 150 38" role="img" aria-label="PEA rhythm"><polyline points="0,23 8,22 13,10 18,31 24,20 31,22 37,13 43,29 49,19 56,22 62,12 68,30 74,19 81,22 87,13 93,29 99,19 106,22 112,12 118,30 124,19 132,22 138,14 145,27 150,21" /></svg></div>
              </div>
            </div>
          ` : `
            ${protocol.id === "evacuation" ? "" : `<div class="manual-section-kicker">${escapeHtml(getManualSectionLabel(protocol))} <span>• ${escapeHtml(getPopulationLabel(protocol))}</span></div>`}
            <h2>${escapeHtml(protocol.title)}</h2>
          `}
          <p>${escapeHtml(suspectLine)}</p>
        </div>
      </div>

      <div class="anaphylaxis-grid ${rightSections.length ? "" : "no-side"}">
        <div class="anaphylaxis-main">
          <div class="anaphylaxis-start-badge">${escapeHtml(getSlideBadgeLabel(primarySection.title))}</div>
          <div class="anaphylaxis-main-box">
            ${isAsystole
              ? renderAsystoleChecklist(isPeds)
              : isTachycardia
              ? renderTachycardiaChecklist(primarySection.items)
              : renderSlideChecklist(primarySection.items, isAsystole ? linkifyAsystoleChecklist : (text) => protocol.id === "loss-of-access" ? escapeHtml(text).replace(/^(\d+)\s+/, "$1. ") : escapeHtml(text))}
          </div>
          ${inlineSections.map((section) => renderSlideInlineSection(section)).join("")}
          ${criticalChanges && !usesReferenceLayout ? renderSlideSection(criticalChanges, protocol.id) : ""}
        </div>

        <div class="anaphylaxis-side">
          ${rightSections.map((section) => renderSlideSection(section, protocol.id)).join("")}
        </div>
      </div>
    </section>
  `;
}

function linkifyAsystoleChecklist(text) {
  const label = "CHKLST 1-VF/VT";
  const html = escapeHtml(text);
  return html.replace(label, `<button class="manual-case-link" type="button" data-open-protocol="acls-cardiac-arrest-vf-vt">${label}</button>`);
}

function renderAsystoleChecklist(isPeds = false) {
  return `
    <div class="asystole-checklist">
      <div class="anaphylaxis-line primary">1 Call for help and a code cart</div>
      <div class="anaphylaxis-line prompt">Ask: “Who will be the crisis manager”?</div>
      <div class="anaphylaxis-line prompt">Say: “High quality CPR”</div>
      <div class="anaphylaxis-line prompt">Call: “Initiate Transfer Protocol”</div>
      <div class="anaphylaxis-line primary">2 Put backboard under patient, supine</div>
      <div class="anaphylaxis-line primary">3 Turn FiO2 to 100%, turn off volatile anesthetics</div>
      <div class="anaphylaxis-line primary">4 Start CPR and assessment cycle</div>

      <div class="asystole-action">Perform CPR</div>
      <div class="asystole-bullet">“Hard and fast” 100-120 compressions/min to depth of 2-2.3 inches</div>
      <div class="asystole-bullet">Ensure full chest recoil with minimal interruptions</div>
      <div class="asystole-bullet">${isPeds ? "8" : "10"} breaths/min, do not over-ventilate</div>
      ${isPeds ? `<div class="asystole-bullet">Do not stop compressions for pulse check, use ETCO<sub>2</sub> for ROSC</div>` : ""}

      <div class="asystole-action">Give epinephrine</div>
      <div class="asystole-bullet">Repeat epinephrine every 3-5 min</div>

      <div class="asystole-action">Assess every 2 minutes</div>
      <div class="asystole-bullet">Change CPR compression provider</div>
      <div class="asystole-bullet">Check ETCO2</div>
      <div class="asystole-deep">If &lt;10mmHg: evaluate CPR technique</div>
      <div class="asystole-deep">If suddenly &gt;40mmHg: may indicate ROSC</div>
      <div class="asystole-bullet">Check rhythm; if rhythm organized, check pulse</div>
      <div class="asystole-deep">If asystole/PEA continues:</div>
      <div class="asystole-hollow">Resume CPR and assessment cycle (restart Step 4)</div>
      <div class="asystole-hollow">Read aloud Hs and Ts</div>
      <div class="asystole-deep">If VF/VT:</div>
      <div class="asystole-hollow">Resume CPR</div>
      <div class="asystole-hollow">Go to <button class="manual-case-link" type="button" data-open-protocol="${isPeds ? "pals-cardiac-arrest-vf-vt" : "acls-cardiac-arrest-vf-vt"}">CHKLST ${isPeds ? "5" : "1"}-VF/VT</button></div>
    </div>
  `;
}

function linkifyChecklistReferences(text) {
  const targets = {
    "CHKLST 1-VF/VT": "acls-cardiac-arrest-vf-vt",
    "CHKLST 2-Asystole/PEA": "acls-cardiac-arrest-asystole-pea",
    "CHKLST 3-Asystole/PEA": "acls-cardiac-arrest-asystole-pea",
    "CHKLST 5-VF/VT": "pals-cardiac-arrest-vf-vt",
    "CHKLST 6-Asystole/PEA": "pals-cardiac-arrest-asystole-pea"
  };
  let html = escapeHtml(text);
  Object.entries(targets).forEach(([label, target]) => {
    html = html.replace(label, `<button class="manual-case-link" type="button" data-open-protocol="${target}">${label}</button>`);
  });
  return html;
}

function renderTachycardiaChecklist(items) {
  const additionalIndex = items.findIndex((item) => /^6\s+Additional Considerations/i.test(item));
  const mainItems = items.slice(0, additionalIndex);
  const additionalItems = items.slice(additionalIndex + 1);
  let activeStep = 0;
  let nestedNumber = 0;
  return `
    <div class="anaphylaxis-checklist tachy-checklist">
      ${mainItems.map((item) => {
        const trimmed = item.trim();
        const stepMatch = trimmed.match(/^(\d+)\s/);
        if (stepMatch) {
          activeStep = Number(stepMatch[1]);
          nestedNumber = 0;
          return `<div class="anaphylaxis-line primary">${linkifyChecklistReferences(trimmed)}</div>`;
        }
        if (activeStep === 4 || activeStep === 5) {
          nestedNumber += 1;
          return `<div class="tachy-numbered-detail"><b>${nestedNumber}.</b><span>${linkifyChecklistReferences(trimmed)}</span></div>`;
        }
        return `<div class="anaphylaxis-line prompt">${linkifyChecklistReferences(trimmed)}</div>`;
      }).join("")}
      <div class="anaphylaxis-subhead">6 Additional Considerations</div>
      ${additionalItems.map((item) => `<div class="anaphylaxis-line prompt">${linkifyChecklistReferences(item)}</div>`).join("")}
    </div>
  `;
}

function renderProtocolCard(protocol) {
  return `
    <article class="protocol-card" data-open-protocol="${protocol.id}">
      <span class="category-chip" style="background:${categoryColor(protocol.category)}">${escapeHtml(titleCaseCategory(protocol.category))}</span>
      <h3>${escapeHtml(protocol.title)}</h3>
      <p class="muted">${escapeHtml(protocol.summary)}</p>
      ${protocol.callEms ? `<div class="flag">EMS / transfer likely needed</div>` : ""}
    </article>
  `;
}

function bindProtocolCards(scope = app) {
  scope.querySelectorAll("[data-open-protocol]").forEach((element) => {
    element.addEventListener("click", () => {
      const openingCurrentDetail = state.route === "categories"
        && state.categoryView === "detail"
        && state.selectedProtocolId === element.dataset.openProtocol;
      if (!openingCurrentDetail) rememberCurrentLocation();
      state.selectedProtocolId = element.dataset.openProtocol;
      const protocol = selectedProtocol();
      state.selectedCategory = protocol.category;
      state.route = "categories";
      state.categoryView = "detail";
      recordRecentProtocol(protocol.id);
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });
}

function renderHomeResults() {
  const matches = state.homeQuery
    ? rankProtocols(protocols, state.homeQuery).slice(0, 8)
    : protocols.filter((p) => ["allergies-anaphylaxis","hypoxia","last-adult-ped-dosing","mh-adult-ped-dosing","difficult-airway"].includes(p.id));
  const title = state.homeQuery ? "Best Matches" : "Priority Cases";
  const container = document.querySelector("#home-results");
  if (!container) return;
  container.innerHTML = `
    <h2>${title}</h2>
    <div class="protocol-grid">${matches.map(renderProtocolCard).join("")}</div>
  `;
  bindProtocolCards(container);
}

function renderSearchResults() {
  const matches = state.searchQuery ? rankProtocols(protocols, state.searchQuery) : protocols;
  const container = document.querySelector("#search-results");
  if (!container) return;
  container.innerHTML = `
    <div class="search-results-heading">
      <h2>${state.searchQuery ? `${matches.length} match${matches.length === 1 ? "" : "es"}` : "All protocols"}</h2>
      ${state.searchQuery ? `<p class="muted">Results include related symptoms, abbreviations, medications and likely misspellings.</p>` : ""}
    </div>
    ${matches.length
      ? `<div class="protocol-grid">${matches.map(renderProtocolCard).join("")}</div>`
      : `<div class="search-empty"><h3>No strong match found</h3><p>Try describing what you see, such as “oxygen dropping,” “slow heart rate,” or “rash after medication.”</p></div>`}
  `;
  bindProtocolCards(container);
}

function renderHome() {
  if (isPhoneLayout()) {
    app.innerHTML = `
      <div class="page-stack mobile-home-page">
        <section class="mobile-home-intro">
          <p>Find the correct emergency protocol quickly.</p>
        </section>
        <div class="mobile-home-actions">
          <form class="mobile-home-search" id="mobile-home-search-form" role="search">
            <input id="mobile-home-search" type="search" autocomplete="off" aria-label="Search emergency protocols" placeholder="Search emergency protocols" value="${escapeHtml(state.homeQuery)}" />
            <button type="submit">Search</button>
          </form>
          <button class="mobile-primary-action" type="button" data-route="categories"><span>▦</span><b>Browse categories</b><small>Choose a clinical section</small></button>
        </div>
      </div>
    `;
    const homeSearch = document.querySelector("#mobile-home-search");
    homeSearch?.addEventListener("input", (event) => {
      state.homeQuery = event.target.value;
    });
    document.querySelector("#mobile-home-search-form")?.addEventListener("submit", (event) => {
      event.preventDefault();
      state.homeQuery = homeSearch?.value.trim() ?? "";
      state.searchQuery = state.homeQuery;
      if (!state.searchQuery) {
        homeSearch?.focus();
        return;
      }
      state.route = "search";
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    return;
  }

  app.innerHTML = `
    <div class="page-stack home-page">
      <section class="card home-panel">
        <h2>Browse Categories</h2>
        <div class="category-grid">
          ${["acls","pals","emergency","critical-events","administrative"].map((category) => `
            <article class="category-card" data-open-category="${category}">
              <h3>${escapeHtml(titleCaseCategory(category))}</h3>
              <p class="muted">${protocols.filter((protocol) => protocol.category === category).length} protocols</p>
            </article>
          `).join("")}
        </div>
      </section>
    </div>
  `;

}

function renderFavorites() {
  const favoriteProtocols = storedProtocolIds(FAVORITES_KEY)
    .map((id) => protocols.find((protocol) => protocol.id === id))
    .filter(Boolean);
  app.innerHTML = `
    <div class="page-stack mobile-category-flow">
      <section class="card mobile-picker-heading">
        <h2>Favorites</h2>
        <p class="muted">Your saved emergency protocols.</p>
      </section>
      ${favoriteProtocols.length
        ? `<div class="protocol-grid">${favoriteProtocols.map(renderProtocolCard).join("")}</div>`
        : `<section class="card mobile-empty-state"><h3>No favorites yet</h3><p class="muted">Open a protocol and tap “Add favorite.”</p><button class="button-link" type="button" data-route="categories">Browse protocols</button></section>`}
    </div>
  `;
}

function renderCategories() {
  const categoryProtocols = protocols.filter((protocol) => protocol.category === state.selectedCategory);
  if (isPhoneLayout() && state.categoryView === "categories") {
    app.innerHTML = `
      <div class="page-stack mobile-category-flow">
        <header class="category-page-heading">
          <h2>Categories</h2>
          <p class="muted">Choose a category to see its emergency protocols.</p>
        </header>
        <div class="category-grid">
          ${["acls","pals","emergency","critical-events","administrative"].map((category) => `
            <article class="category-card" data-open-category="${category}">
              <h3>${escapeHtml(titleCaseCategory(category))}</h3>
              <p class="muted">${protocols.filter((protocol) => protocol.category === category).length} protocols</p>
            </article>
          `).join("")}
        </div>
      </div>
    `;
    return;
  }

  if (isPhoneLayout() && state.categoryView === "protocols") {
    app.innerHTML = `
      <div class="page-stack mobile-category-flow">
        <button class="mobile-back-button" type="button" data-category-back="categories">← All Categories</button>
        <section class="card mobile-picker-heading">
          <h2>${escapeHtml(titleCaseCategory(state.selectedCategory))}</h2>
          <p class="muted">Choose the emergency protocol you need.</p>
        </section>
        <div class="protocol-grid">
          ${categoryProtocols.map(renderProtocolCard).join("")}
        </div>
      </div>
    `;
    return;
  }

  const isVfVt = state.selectedProtocolId === "acls-cardiac-arrest-vf-vt";
  const isWideManual = isVfVt || state.selectedProtocolId === "difficult-airway";
  const previousLocation = navigationHistory[navigationHistory.length - 1];
  const detailBackLabel = previousLocation
    ? navigationSnapshotLabel(previousLocation)
    : (isPhoneLayout() ? titleCaseCategory(state.selectedCategory) : "Home");
  const detailBackAttribute = previousLocation
    ? "data-history-back"
    : (isPhoneLayout() ? 'data-category-back="protocols"' : 'data-route="home"');
  recordRecentProtocol(state.selectedProtocolId);
  app.innerHTML = `
    <div class="page-columns manual-detail-page ${isWideManual ? "wide-manual-page" : ""} ${isVfVt ? "vfvt-page" : ""}" data-protocol-category="${escapeHtml(protocols.find((protocol) => protocol.id === state.selectedProtocolId)?.category || "")}">
      <aside class="sidebar-stack">
        <section class="card">
          <h2>Categories</h2>
          <div class="pill-wrap">
            ${["acls","pals","emergency","critical-events","administrative"].map((category) => `
              <button class="pill ${state.selectedCategory === category ? "active" : ""}" data-open-category="${category}">
                ${escapeHtml(titleCaseCategory(category))}
              </button>
            `).join("")}
          </div>
        </section>

        <section class="card">
          <h2>${escapeHtml(titleCaseCategory(state.selectedCategory))}</h2>
          <div class="protocol-grid">
            ${categoryProtocols.map(renderProtocolCard).join("")}
          </div>
        </section>
      </aside>

      <div class="page-stack">
        <div class="protocol-navigation-toolbar">
          <button class="protocol-history-back" type="button" ${detailBackAttribute}>← Back to ${escapeHtml(detailBackLabel)}</button>
          ${phonePreviewMode ? `<button class="mobile-favorite-button ${storedProtocolIds(FAVORITES_KEY).includes(state.selectedProtocolId) ? "saved" : ""}" type="button" data-toggle-favorite="${escapeHtml(state.selectedProtocolId)}">${storedProtocolIds(FAVORITES_KEY).includes(state.selectedProtocolId) ? "★ Saved" : "☆ Add favorite"}</button>` : ""}
        </div>
        ${renderCaseContent(selectedProtocol())}
      </div>
    </div>
  `;
}

function renderCaseContent(protocol) {
  if (["acls-cardiac-arrest-vf-vt", "pals-cardiac-arrest-vf-vt"].includes(protocol.id)) {
    return renderVfVtCase(protocol);
  }

  if (protocol.id === "difficult-airway") {
    return renderDifficultAirwayCase(protocol);
  }

  if (protocol.id === "embolism-fat-venous-pulmonary") {
    return renderEmbolismCase(protocol);
  }

  if (protocol.id === "hemorrhage") {
    return renderHemorrhageCase(protocol);
  }

  if (protocol.id === "hypercapnia") {
    return renderHypercapniaCase(protocol);
  }

  if (protocol.id === "hypotension-adult-ped-dosing") {
    return renderHypotensionCase(protocol);
  }

  if (protocol.id === "hypoxia") {
    return renderHypoxiaCase(protocol);
  }

  if (protocol.id === "last-adult-ped-dosing") {
    return renderLastCase(protocol);
  }

  if (protocol.id === "mental-status-change-postoperative-cognitive-dysfunction") {
    return renderMentalStatusCase(protocol);
  }

  if (protocol.id === "mh-adult-ped-dosing") {
    return renderMhCase(protocol);
  }

  if (protocol.id === "spinal-anesthesia-adverse-events") {
    return renderSpinalCase(protocol);
  }

  if (protocol.id === "aspiration") {
    return renderAspirationCase(protocol);
  }

  if (protocol.id === "fire-airway-or-surroundings") {
    return renderFireCase(protocol);
  }

  if (protocol.id === "loss-of-power") {
    return renderPowerLossCase(protocol);
  }

  if (protocol.id === "loss-of-oxygen") {
    return renderOxygenLossCase(protocol);
  }

  if (protocol.id === "workplace-violence") {
    return renderWorkplaceViolenceCase(protocol);
  }

  if (protocol.id === "transfer-of-care-mh-patient") {
    return renderMhTransferCase(protocol);
  }

  if (protocol.id === "transfer-of-care-non-mh-patient") {
    return renderNonMhTransferCase(protocol);
  }

  if (protocol.id === "postoperative-airway-problem") {
    return renderPostoperativeAirwayCase(protocol);
  }

  if (protocol.rawSections?.length) {
    return renderSlideCase(protocol);
  }

  const structured = [];
  if (protocol.whenToSuspect.length) structured.push(sectionCard("When To Suspect", fallbackChecklist(protocol.whenToSuspect), "reference"));
  if (protocol.immediateActions.length) structured.push(sectionCard("Immediate Actions", fallbackChecklist(protocol.immediateActions), "start"));
  if (protocol.medications.length) {
    structured.push(sectionCard("Medications", `
      <div class="drug-table">
        ${protocol.medications.map((med) => `
          <div class="drug-row">
            <div class="drug-label">${escapeHtml(med.name)}</div>
            <div class="drug-value">${escapeHtml([med.dose, med.route, med.notes].filter(Boolean).join(" • "))}</div>
          </div>
        `).join("")}
      </div>
    `, "drug"));
  }
  if (protocol.airway.length) structured.push(sectionCard("Airway", fallbackChecklist(protocol.airway), "default"));
  if (protocol.monitoring.length) structured.push(sectionCard("Monitoring", fallbackChecklist(protocol.monitoring), "reference"));
  if (protocol.escalation.length) structured.push(sectionCard("Escalation / Transfer", fallbackChecklist(protocol.escalation), "operational"));
  if (protocol.equipment.length) structured.push(sectionCard("Equipment", fallbackChecklist(protocol.equipment), "default"));
  if (protocol.pearls.length) structured.push(sectionCard("Pearls", fallbackChecklist(protocol.pearls), "default"));
  if (protocol.references.length) structured.push(sectionCard("Source", fallbackChecklist(protocol.references), "operational"));

  const raw = structured.length
    ? ""
    : protocol.rawSections.map((section) => /^DRUG DOSES/i.test(section.title) ? drugSection(section) : sectionCard(section.title, fallbackChecklist(section.items))).join("");

  return `
    <section class="case-hero">
      <h2>${escapeHtml(protocol.title)}</h2>
      <p class="muted" style="color:#d8e2ee">${escapeHtml(protocol.summary)}</p>
      <div class="meta-row">
        <span class="meta-pill">${escapeHtml(protocol.population === "mixed" ? "Adult + Pediatric" : protocol.population)}</span>
        ${protocol.callEms ? `<span class="meta-pill urgent">Transfer / EMS</span>` : ""}
      </div>
    </section>
    ${structured.join("")}
    ${raw}
  `;
}

function renderHypotensionCase(protocol) {
  const checklist = (protocol.rawSections.find((section) => section.title === "Checklist")?.items || [])
    .flatMap(text => text === "Pulse, BP, HR, Equipment" ? ["Pulse, BP, Equipment", "HR"] : [text])
    .filter(text => !/^If (Bradycardia|VF\/VT|asystole\/PEA),/i.test(text));
  const adult = protocol.rawSections.find((section) => /ADULT/i.test(section.title))?.items || [];
  const pedsSource = protocol.rawSections.find((section) => /PEDS/i.test(section.title))?.items || [];
  const differentialIndex = pedsSource.findIndex((item) => /^8 Differential Diagnosis/i.test(item));
  const peds = differentialIndex === -1 ? pedsSource : pedsSource.slice(0, differentialIndex);
  const differentialEnd = pedsSource.indexOf("Tamponade Age");
  const differential = differentialIndex === -1 ? [] : [
    ...pedsSource.slice(differentialIndex + 1, differentialEnd === -1 ? undefined : differentialEnd),
    ...(differentialEnd === -1 ? [] : ["Tamponade"])
  ];
  const differentialHeads = new Set(["Operative field", "Unaccounted blood loss", "Drugs/Allergy", "Breathing", "Circulation"]);
  const differentialGroups = [];
  differential.forEach((item) => {
    if (differentialHeads.has(item)) differentialGroups.push({ title: item, items: [] });
    else if (differentialGroups.length) differentialGroups.at(-1).items.push(item);
  });

  const doseBox = (title, items, tone) => `
    <section class="hypotension-dose-box anaphylaxis-aligned-drugs ${tone}">
      <h3>${escapeHtml(title)}</h3>
      <div class="hypotension-dose-body">${drugRowsForSlide(items)}</div>
    </section>
  `;

  return `
    <section class="anaphylaxis-sheet hypotension-sheet">
      <header class="anaphylaxis-header">
        <div class="anaphylaxis-title-block">
          <div class="manual-section-kicker">${escapeHtml(getManualSectionLabel(protocol))} <span>• ${escapeHtml(getPopulationLabel(protocol))}</span></div>
          <h2>${escapeHtml(protocol.title)}</h2>
          <p>${escapeHtml(protocol.summary)}</p>
        </div>
      </header>

      <div class="hypotension-layout">
        <div class="hypotension-main">
          <div class="anaphylaxis-start-badge">START</div>
          <div class="anaphylaxis-main-box">${renderSlideChecklist(checklist, renderHypotensionStepText)}</div>

        </div>

        <aside class="hypotension-dose-stack">
          ${doseBox("Drug Doses and Treatments ADULT", adult, "adult")}
          ${doseBox("Drug Doses and Treatments PEDS", peds, "peds")}
          <section class="hypotension-bp-box">
            <div class="hypotension-bp-head"><span>Age</span><span>&lt;5<sup>th</sup> % systolic BP</span></div>
            <div class="hypotension-bp-row"><span>Preemie</span><b>&lt;57</b></div>
            <div class="hypotension-bp-row"><span>0-3 mo</span><b>&lt;60</b></div>
            <div class="hypotension-bp-row"><span>3-12 mo</span><b>&lt;70</b></div>
            <div class="hypotension-bp-row"><span>1-10 yr</span><b>&lt;70 + (age in years × 2)</b></div>
            <div class="hypotension-bp-row"><span>&gt;10 yr</span><b>&lt;90</b></div>
          </section>
        </aside>
          ${differential.length ? `
            <section class="hypotension-differential">
              <h3>Differential Diagnosis</h3>
              <div class="hypotension-differential-groups">
                ${differentialGroups.map((group) => `
                  <section class="hypotension-differential-group">
                    <h4>${escapeHtml(group.title)}:</h4>
                    <ul>${group.items.map((item) => `<li>${linkifyHypotensionDifferential(item)}</li>`).join("")}</ul>
                  </section>
                `).join("")}
              </div>
            </section>
          ` : ""}
      </div>
    </section>
  `;
}

function linkifyHypotensionDifferential(text) {
  const names = { "3": "BRADYCARDIA", "7": "BRADYCARDIA", "4": "TACHYCARDIA", "8": "TACHYCARDIA", "23": "MH", "15": "EMBOLISM" };
  return linkifyHypotensionChecklist(text).replace(/>CHKLST (3|7|4|8|23|15)<\/button>/g, (_, number) => `>CHKLST ${number}-${names[number]}</button>`);
}

function renderHypotensionStepText(text) {
  if (text === "HR") return `HR<ul class="hypotension-nested-checks"><li>${renderHypotensionStepText("If Bradycardia,")}</li></ul>`;
  if (text === "Rhythm") return `Rhythm<ul class="hypotension-nested-checks"><li>${renderHypotensionStepText("If VF/VT,")}</li><li>${renderHypotensionStepText("If asystole/PEA,")}</li></ul>`;
  const rhythms = [
    [/^If Bradycardia,/i, "Bradycardia", "acls-bradycardia-unstable", "pals-bradycardia-unstable"],
    [/^If VF\/VT,/i, "VF/VT", "acls-cardiac-arrest-vf-vt", "pals-cardiac-arrest-vf-vt"],
    [/^If asystole\/PEA,/i, "Asystole/PEA", "acls-cardiac-arrest-asystole-pea", "pals-cardiac-arrest-asystole-pea"]
  ];
  const rhythm = rhythms.find(([pattern]) => pattern.test(text));
  if (!rhythm) return linkifyHypotensionChecklist(text).replace(/^(\d+)\s+/, "$1. ");
  const [, label, adultId, pedsId] = rhythm;
  return `<span class="hypotension-rhythm-links"><span>${label}:</span> <button class="manual-case-link" type="button" data-open-protocol="${adultId}" aria-label="Adult ${label} checklist">Adult</button><span aria-hidden="true"> · </span><button class="manual-case-link" type="button" data-open-protocol="${pedsId}" aria-label="Pediatric ${label} checklist">Peds</button></span>`;
}

function linkifyHypotensionChecklist(text) {
  const links = [
    ["CHKLST 3-BRADYCARDIA", "acls-bradycardia-unstable"],
    ["CHKLST 8-BRADYCARDIA", "pals-bradycardia-unstable"],
    ["CHKLST 2-Asystole/PEA", "acls-cardiac-arrest-asystole-pea"],
    ["CHKLST 6-Asystole/PEA", "pals-cardiac-arrest-asystole-pea"],
    ["CHKLST 16-HEMORRHAGE", "hemorrhage"],
    ["CHKLST 13-ANAPHYLAXIS", "allergies-anaphylaxis"],
    ["CHKLST 20-LAST", "last-adult-ped-dosing"],
    ["CHKLST 19-HYPOXIA", "hypoxia"],
    ["CHKLST 1-VF/VT", "acls-cardiac-arrest-vf-vt"],
    ["CHKLST 5- VF/VT", "pals-cardiac-arrest-vf-vt"],
    ["CHKLST 5-VF/VT", "pals-cardiac-arrest-vf-vt"],
    ["CHKLST 23", "mh-adult-ped-dosing"],
    ["CHKLST 15", "embolism-fat-venous-pulmonary"],
    ["CHKLST 3", "acls-bradycardia-unstable"],
    ["CHKLST 7", "pals-bradycardia-unstable"],
    ["CHKLST 4", "acls-tachycardia-unstable"],
    ["CHKLST 8", "pals-tachycardia-unstable"]
  ];
  const matches = [];
  links.forEach(([label, id]) => {
    let start = text.indexOf(label);
    while (start !== -1) {
      if (!matches.some((match) => start < match.end && start + label.length > match.start)) {
        matches.push({ start, end: start + label.length, label, id });
      }
      start = text.indexOf(label, start + label.length);
    }
  });
  matches.sort((a, b) => a.start - b.start);
  if (!matches.length) return escapeHtml(text);
  let cursor = 0;
  return matches.map((match) => {
    const before = escapeHtml(text.slice(cursor, match.start));
    cursor = match.end;
    return `${before}<button class="manual-case-link" type="button" data-open-protocol="${match.id}">${escapeHtml(match.label)}</button>`;
  }).join("") + escapeHtml(text.slice(cursor));
}

function renderHypoxiaCase(protocol) {
  const list = (items) => `<ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`;
  return `
    <section class="anaphylaxis-sheet hypoxia-sheet">
      <header class="anaphylaxis-header">
        <div class="anaphylaxis-title-block">
          <div class="manual-section-kicker">${escapeHtml(getManualSectionLabel(protocol))} <span>• ${escapeHtml(getPopulationLabel(protocol))}</span></div>
          <h2>${escapeHtml(protocol.title)}</h2>
          <p>Unexplained oxygen desaturation.</p>
        </div>
      </header>

      <div class="hypoxia-flow">
        <section class="hypoxia-actions">
          <div class="hypoxia-step"><b>1. Call for help and a code cart</b><span>Ask: “Who will be the crisis manager”?</span></div>
          <div class="hypoxia-step"><b>2. Turn FiO<sub>2</sub> to 100% and turn off volatile anesthetics</b><span>Confirm inspired FiO<sub>2</sub> = 100% on gas analyzer</span><span>Confirm ETCO<sub>2</sub> and changes in capnography morphology</span></div>
          <div class="hypoxia-step"><b>3. Hand ventilate to assess compliance</b></div>
          <div class="hypoxia-step"><b>4. Listen to breath sounds</b></div>
        </section>

        <section class="hypoxia-consider">
          ${list(["Draw blood gas for transfer", "Suction (to clear secretions, mucus plug)", "Disconnect circuit and hand-mask"])}
        </section>

        <section class="hypoxia-transfer-box">
          <h3>Additional Tests to Suggest during Transfer</h3>
          ${list(["Fiberoptic bronchoscopy", "Chest x-ray", "Electrocardiogram", "Transesophageal echocardiogram", "Chest ultrasound"])}
        </section>

        <section class="hypoxia-check-list">
          <ol>
            ${["Pulse, BP, PIP", "ET tube position", "Pulse oximeter placement", "Circuit integrity: disconnection, bends, holes"].map(item => `<li>${escapeHtml(item)}</li>`).join("")}
          </ol>
        </section>

        <section class="hypoxia-differential">
          <h3>Differential Diagnosis</h3>
          <div class="app-choice hypoxia-ddx-choice">
            <div class="app-choice-q" id="hypoxia-airway-question">Airway issue suspected?</div>
            <button type="button" class="app-choice-yes" aria-pressed="false" aria-controls="hypoxia-airway-yes">YES</button>
            <button type="button" class="app-choice-no" aria-pressed="false" aria-controls="hypoxia-airway-no">NO</button>
            <div class="app-branch app-branch-yes" id="hypoxia-airway-yes" hidden>
              <div class="hypoxia-branch-box">
                <h5>Airway/Breathing:</h5>
                ${list(["Aspiration", "Atelectasis", "Bronchospasm", "Hypoventilation", "Laryngospasm", "Obesity/positioning", "Pneumothorax", "Pulmonary edema", "Right mainstem intubation", "Ventilator settings → autoPEEP"])}
              </div>
            </div>
            <div class="app-branch app-branch-no" id="hypoxia-airway-no" hidden>
              <div class="hypoxia-branch-box">
                <h5>Circulation:</h5>
                <ul>
                  <li>Embolism, go to <button class="manual-case-link" type="button" data-open-protocol="embolism-fat-venous-pulmonary">CHKLST 16-EMBOLISM</button></li>
                  <li>Heart disease</li><li>Severe sepsis</li>
                  <li>If hypoxia is associated with hypotension, go to <button class="manual-case-link" type="button" data-open-protocol="hypotension-adult-ped-dosing">CHKLST 19-HYPOTENSION</button></li>
                </ul>
                <h5>Drugs/Allergies:</h5>
                <ul>
                  <li>Recent drugs given, ie NMB</li>
                  <li>Dose error/allergy/anaphylaxis, go to <button class="manual-case-link" type="button" data-open-protocol="allergies-anaphylaxis">CHKLST 14-ANAPHYLAXIS</button></li>
                  <li>Dyes and abnormal hemoglobin, ie methemoglobinemia, methylene blue</li>
                </ul>
              </div>
            </div>
          </div>
        </section>
      </div>
    </section>
  `;
}

function renderLastCase(protocol) {
  const checklist = (protocol.rawSections.find((section) => section.title === "Checklist")?.items || [])
    .filter((item) => !/^Altered mental status, neurological symptoms/i.test(item));
  const dosePanel = (population, midazolam, tone) => `
    <section class="last-dose-box anaphylaxis-aligned-drugs ${tone}">
      <h3>Drug Doses and Treatments ${population}</h3>
      <div class="last-dose-body">
        <div class="drug-row"><div class="drug-label">Lipid emulsion:</div><div class="drug-value"><div class="drug-option">Bolus 1.5 ml/kg IV over 1 min</div><div class="drug-option">Continue infusion 0.25 ml/kg/min</div><div class="drug-option">Increase infusion to 0.5 ml/kg/min if BP remains low</div></div></div>
        <div class="drug-row"><div class="drug-label">Midazolam:</div><div class="drug-value"><div class="drug-option">${escapeHtml(midazolam)}</div></div></div>
        <div class="drug-row"><div class="drug-label">Epinephrine:</div><div class="drug-value"><div class="drug-option">&lt;1 MICROgram/kg</div></div></div>
      </div>
    </section>
  `;

  return `
    <section class="anaphylaxis-sheet last-sheet">
      <header class="anaphylaxis-header">
        <div class="anaphylaxis-title-block">
          <div class="manual-section-kicker">${escapeHtml(getManualSectionLabel(protocol))} <span>• ${escapeHtml(getPopulationLabel(protocol))}</span></div>
          <h2>${escapeHtml(protocol.title)}</h2>
          <p>${escapeHtml(protocol.whenToSuspect[0] || protocol.summary)}</p>
        </div>
      </header>

      <div class="last-layout">
        <div class="last-primary">
          <div class="anaphylaxis-main-box">${renderSlideChecklist(checklist, (text) => linkifyLastChecklist(text).replace(/^(\d+)\s+/, "$1. "))}</div>
        </div>

        <section class="last-therapy">
          <div class="last-step"><b>8. Give Lipid emulsion 20% therapy</b>
            <span>Bolus 1.5 ml/kg over 1 min</span>
            <span>Start continuous infusion</span>
            <span>Repeat bolus for persistent cardiovascular collapse</span>
            <span>Double infusion rate if BP remains low</span>
            <span>Continue infusion for at least 10 min after stable vitals</span>
            <span>Max 10 ml/kg over first 30 min</span>
          </div>
          <div class="last-step"><b>9. Post LAST events at</b><span><a class="last-external-link" href="https://lipidrescue.org/" target="_blank" rel="noopener noreferrer">www.lipidrescue.org</a></span></div>
          <div class="last-step"><b>10. Report use of LIPID at</b><span><a class="last-external-link" href="https://www.lipidregistry.org/" target="_blank" rel="noopener noreferrer">www.lipidregistry.org</a></span></div>
        </section>

        <aside class="last-dose-stack">
          ${dosePanel("ADULT", "2mg", "adult")}
          ${dosePanel("PEDS", "0.05-1 mg/kg IV", "peds")}
        </aside>
      </div>
    </section>
  `;
}

function linkifyLastChecklist(text) {
  const rhythms = [
    [/^If VF\/VT/i, "VF/VT", "acls-cardiac-arrest-vf-vt", "pals-cardiac-arrest-vf-vt"],
    [/^If asystole\/PEA/i, "Asystole/PEA", "acls-cardiac-arrest-asystole-pea", "pals-cardiac-arrest-asystole-pea"]
  ];
  const rhythm = rhythms.find(([pattern]) => pattern.test(text));
  if (rhythm) {
    const [, label, adultId, pedsId] = rhythm;
    return `<span class="last-rhythm-links"><span>${label}:</span><button class="manual-case-link" type="button" data-open-protocol="${adultId}" aria-label="Adult ${label} checklist">Adult</button><span aria-hidden="true">·</span><button class="manual-case-link" type="button" data-open-protocol="${pedsId}" aria-label="Pediatric ${label} checklist">Peds</button></span>`;
  }
  return linkifyHypotensionChecklist(text).replace(
    "CHKLST 26-Transfer of non-MH patient",
    '<button class="manual-case-link" type="button" data-open-protocol="transfer-of-care-non-mh-patient">CHKLST 26-Transfer of non-MH patient</button>'
  );
}

function renderMentalStatusCase(protocol) {
  const checklist = protocol.rawSections.find((section) => section.title === "Checklist")?.items.slice(0, -1) || [];
  const critical = [
    "If bleeding:", "Go to CHKLST 16- HEMORRHAGE", "If hemodynamically unstable:", "Start CPR",
    "If VF/VT, adult CHKLST 1-VF/VT; peds CHKLST 5-VF/VT",
    "If asystole/PEA, adult CHKLST 2- Asystole/PEA; peds CHKLST 6- Asystole/PEA",
    "If Bradycardia, adult CHKLST 3- BRADYCARDIA; peds CHKLST 8- BRADYCARDIA"
  ];
  const reversibleLeft = ["Hypoglycemia", "Hyperglycemia", "Opioids", "Benzodiazepines", "Acid-base disturbance", "Electrolyte abnormalities", "Hypoxia, go to CHKLST 20-HYPOXIA", "Hypercapnia, go to CHKLST 18-HYPERCAPNIA", "Azotemia"];
  const reversibleRight = ["Hypovolemia", "Hypotension, go to CHKLST 19-HYPOTENSION", "Acute blood loss, go to CHKLST 17-HEMORRHAGE", "Urinary retention", "Infection, i.e. pneumonia, UTI", "Steroids", "Anticholinergics", "DKA"];

  return `
    <section class="anaphylaxis-sheet mental-sheet">
      <header class="anaphylaxis-header">
        <div class="anaphylaxis-title-block">
          <div class="manual-section-kicker">${escapeHtml(getManualSectionLabel(protocol))} <span>• ${escapeHtml(getPopulationLabel(protocol))}</span></div>
          <h2>${escapeHtml(protocol.title)}</h2>
          <p>Delirium, obtundation, coma, confusion, speech deficit</p>
        </div>
      </header>

      <div class="mental-layout">
        <div class="mental-primary">
          <div class="anaphylaxis-start-badge">START</div>
          <div class="anaphylaxis-main-box">${renderSlideChecklist(checklist, (text) => escapeHtml(text).replace(/^(\d+)\s+/, "$1. "))}</div>
        </div>

        <div class="mental-center-stack">
          <section class="mental-panel labs">
            <h3>Consider Labs during Transfer Sign-Out</h3>
            <div>Complete blood count, metabolic panel, electrolytes, liver function tests</div>
            <div>Urinalysis, urine toxicology</div>
          </section>
          <section class="mental-panel stroke">
            <h3>Stroke Assessment</h3>
            <div class="mental-stroke-row"><b>Facial droop:</b><span>Smile, show teeth</span></div>
            <div class="mental-stroke-row"><b>Arm drift:</b><span>Close eyes, extend arms forward, palms up for 10 sec</span></div>
            <div class="mental-stroke-row"><b>Speech:</b><span>Say “It is a sunny day in Boston”</span></div>
            <div class="mental-stroke-row"><b>Time:</b><span>Recognize symptoms fast</span></div>
          </section>
        </div>

        <div class="mental-right-stack">
          <section class="mental-panel mental-drugs anaphylaxis-aligned-drugs">
            <h3>Drug Doses and Treatments ADULT</h3>
            <div class="mental-dose-body">
              <div class="drug-row"><div class="drug-label">Naloxone:</div><div class="drug-value"><div class="drug-option">0.4-2mg IV/IM/SC, repeat every 3 min as necessary</div></div></div>
              <div class="drug-row"><div class="drug-label">Flumazenil:</div><div class="drug-value"><div class="drug-option">0.2mg IV, repeat as necessary</div></div></div>
              <div class="drug-row"><div class="drug-label">Dextrose:</div><div class="drug-value"><div class="drug-option">50 cc D50W IV</div></div></div>
            </div>
          </section>
          <section class="mental-panel mental-critical">
            <h3>Critical Changes</h3>
            <div class="mental-critical-body">${critical.map((item) => `<div class="${item.endsWith(":") ? "mental-critical-condition" : "mental-critical-direction"}">${item === "Start CPR" ? `<strong>${escapeHtml(item)}</strong>` : linkifyMentalText(item)}</div>`).join("")}</div>
          </section>
        </div>

        <section class="mental-panel mental-reversible">
          <h3>Reversible Causes</h3>
          <div class="mental-reversible-grid">
            <div>${[...reversibleLeft, ...reversibleRight].map((item) => `<div>${linkifyMentalText(item)}</div>`).join("")}</div>
          </div>
        </section>
      </div>
    </section>
  `;
}

function linkifyMentalText(text) {
  const links = [
    ["CHKLST 16- HEMORRHAGE", "hemorrhage"], ["CHKLST 1-VF/VT", "acls-cardiac-arrest-vf-vt"],
    ["CHKLST 5-VF/VT", "pals-cardiac-arrest-vf-vt"], ["CHKLST 2- Asystole/PEA", "acls-cardiac-arrest-asystole-pea"],
    ["CHKLST 6- Asystole/PEA", "pals-cardiac-arrest-asystole-pea"], ["CHKLST 3- BRADYCARDIA", "acls-bradycardia-unstable"],
    ["CHKLST 8- BRADYCARDIA", "pals-bradycardia-unstable"], ["CHKLST 20-HYPOXIA", "hypoxia"],
    ["CHKLST 18-HYPERCAPNIA", "hypercapnia"], ["CHKLST 19-HYPOTENSION", "hypotension-adult-ped-dosing"],
    ["CHKLST 17-HEMORRHAGE", "hemorrhage"]
  ];
  let html = escapeHtml(text);
  links.forEach(([label, id]) => {
    html = html.replace(label, `<button class="manual-case-link" type="button" data-open-protocol="${id}">${escapeHtml(label)}</button>`);
  });
  return html;
}

function renderMhCase(protocol) {
  const checklist = protocol.rawSections.find((section) => section.title === "Checklist")?.items || [];
  const diff = [
    ["Cardiopulmonary", ["Hypoventilation", "Sepsis"], "Endocrine", ["Thyrotoxicosis", "Pheochromocytoma"]],
    ["Iatrogenic", ["Exogenous CO₂ source", "Overwarming", "Neuroleptic Malignant Syndrome"]],
    ["Neurologic", ["Meningitis", "Intracranial bleed", "Hypoxic encephalopathy", "Traumatic brain injury"]],
    ["Toxins", ["Radiologic contrast", "Anticholinergic syndrome", "Cocaine, amphetamine, salicylate, alcohol withdrawal"]]
  ];
  const diffColumn = groups => groups.map((group, index) => index % 2 === 0 ? `
    <div class="drug-row">
      <div class="drug-label">${escapeHtml(group)}:</div>
      <div class="drug-value">${groups[index + 1].map(item => `<div class="drug-option">${escapeHtml(item)}</div>`).join("")}</div>
    </div>` : "").join("");

  return `
    <section class="anaphylaxis-sheet mh-sheet">
      <header class="anaphylaxis-header">
        <div class="anaphylaxis-title-block">
          <div class="manual-section-kicker">${escapeHtml(getManualSectionLabel(protocol))} <span>• ${escapeHtml(getPopulationLabel(protocol))}</span></div>
          <h2>Malignant Hyperthermia</h2>
          <p>In presence of triggering agent: unexpected increase in ETCO2, unexplained tachycardia/tachypnea, prolonged masseter muscle spasm after succinylcholine. Hyperthermia is a LATE sign.</p>
        </div>
      </header>

      <div class="mh-layout">
        <div class="mh-primary">
          <div class="anaphylaxis-start-badge">START</div>
          <div class="anaphylaxis-main-box">${renderSlideChecklist(checklist, (text) => escapeHtml(text).replace(/^(\d+)\s+/, "$1. "))}</div>
        </div>

        <div class="mh-center-stack">
          <section class="mh-followup">
            <div class="mh-follow-step"><b>14. Consider drawing labs for transfer</b>${["Arterial blood gas", "Electrolytes", "Serum creatinine kinase", "Serum/urine myoglobin", "Coagulation profile"].map((x) => `<span>${escapeHtml(x)}</span>`).join("")}</div>
            <div class="mh-follow-step"><b>15. Initiate supportive care</b><span>Consider cooling patient if T &gt; 38.5C</span><span>Place Foley catheter, monitor urine output</span></div>
          </section>
          <section class="mh-trigger-box"><h3>TRIGGERING AGENTS</h3><div>Inhalational (volatile) anesthetics</div><div>Succinylcholine</div></section>
        </div>

        <aside class="mh-dose-box anaphylaxis-aligned-drugs">
          <h3>Drug Doses and Treatments ADULT</h3>
          <div class="mh-aligned-dose-body">
            <div class="drug-row"><div class="drug-label">Dantrolene:</div><div class="drug-value"><div class="drug-option">Reconstitute 20mg vial in 60cc sterile water (shake until dilute)</div></div></div>
            <div class="mh-dose-alternative">--- or ---</div>
            <div class="drug-row"><div class="drug-label">Ryanodex:</div><div class="drug-value"><div class="drug-option">Reconstitute 250mg vial with 5 cc sterile water (shake until orange and opaque)</div></div></div>
            <div class="drug-row mh-dosing-row">
              <div class="drug-label">Dantrolene / Ryanodex dosing:</div>
              <div class="drug-value">
                <div class="drug-option">Give 2.5mg/kg, repeat up to 10mg/kg until symptoms subside</div>
                <div class="drug-option">Rarely may require up to 30mg/kg</div>
              </div>
            </div>
            <div class="drug-row"><div class="drug-label">Bicarbonate:</div><div class="drug-value"><div class="drug-option">1-2mEq/kg, slow IV push max 50mEq</div></div></div>
          </div>
          <h4>HYPERKALEMIA <span>Treatments</span></h4>
          <div class="mh-aligned-dose-body mh-hyperkalemia-body">
            <div class="drug-row"><div class="drug-label">Ca gluconate:</div><div class="drug-value"><div class="drug-option">30mg/kg IV, max 3000mg</div></div></div>
            <div class="mh-dose-alternative">--- or ---</div>
            <div class="drug-row"><div class="drug-label">Ca chloride:</div><div class="drug-value"><div class="drug-option">10mg/kg IV, max 2000mg</div></div></div>
            <div class="drug-row"><div class="drug-label">Insulin:</div><div class="drug-value"><div class="drug-option">10 units regular IV</div><div class="drug-option">1-2 amps D50W</div></div></div>
          </div>
        </aside>

        <section class="mh-differential anaphylaxis-aligned-drugs">
          <h3>Differential Diagnosis <span>(consider if refractory to high doses of dantrolene)</span></h3>
          <div class="mh-differential-rows">${diff.map(diffColumn).join("")}</div>
        </section>
      </div>
    </section>
  `;
}

function renderSpinalCase(protocol) {
  const checklist = protocol.rawSections.find((section) => section.title === "Checklist")?.items || [];
  const link = (label, id) => `<button class="manual-case-link" type="button" data-open-protocol="${id}">${escapeHtml(label)}</button>`;
  const bulletList = (items) => `<ul>${items.map((item) => `<li>${item}</li>`).join("")}</ul>`;

  return `
    <section class="anaphylaxis-sheet spinal-sheet">
      <header class="anaphylaxis-header">
        <div class="anaphylaxis-title-block">
          <div class="manual-section-kicker">${escapeHtml(getManualSectionLabel(protocol))} <span>• ${escapeHtml(getPopulationLabel(protocol))}</span></div>
          <h2>${escapeHtml(protocol.title)}</h2>
          <p>Hypotension, decreased respiratory effort, bradycardia, numbness or tingling in the fingers and hands, cardiopulmonary instability after spinal procedure</p>
        </div>
      </header>

      <div class="spinal-layout">
        <div class="spinal-primary">
          <div class="anaphylaxis-start-badge">START</div>
          <div class="anaphylaxis-main-box">${renderSlideChecklist(checklist, (text) => escapeHtml(text).replace(/^(\d+)\s+/, "$1. "))}</div>
          <section class="spinal-treatment spinal-treatment-steps">
            <ol start="4">
              <li><strong>Treat hypotension</strong>
                <ul><li>Phenylephrine first line</li></ul>
              </li>
              <li><strong>Treat bradycardia</strong>
                <ul>
                  <li>Reverse with atropine and ephedrine</li>
                  <li>Epinephrine second line</li>
                  <li>${link("Go to CHKLST 3-BRADYCARDIA", "acls-bradycardia-unstable")}</li>
                </ul>
              </li>
              <li><strong>Treat respiratory insufficiency</strong>
                <ul><li>Reverse with naloxone, flumazenil if necessary</li></ul>
              </li>
              <li><strong>Consider drawing labs for transfer</strong>
                <ul><li>CBC, electrolytes, ABG</li></ul>
              </li>
            </ol>
          </section>
        </div>

        <div class="spinal-center">
          <section class="spinal-diff-box">
            <h3 class="spinal-diff-title">Differential Diagnosis</h3>
            <div class="spinal-differential">
            <section><h4>Drugs/Allergy:</h4>${bulletList([
              `Anaphylaxis, go to ${link("CHKLST 13-ANAPHYLAXIS", "allergies-anaphylaxis")}`,
              "Recent drugs given, ie vasodilators", "Dose error, wrong drug",
              `Drugs used on field, ie systemic injection of local anesthetic, go to ${link("CHKLST 21-LAST", "last-adult-ped-dosing")}`
            ])}</section>
            <section><h4>Breathing:</h4>${bulletList(["High Spinal", "Hypoventilation", `Hypoxia, go to ${link("CHKLST 20-HYPOXIA", "hypoxia")}`, "Increased PEEP", "Increased valsalva", "Persistent hyperventilation", "Pneumothorax", "Pulmonary edema"])}</section>
            <section><h4>Circulation:</h4>${bulletList([
              `Bradycardia, adult ${link("CHKLST 3-BRADYCARDIA", "acls-bradycardia-unstable")}; peds ${link("CHKLST 7-BRADYCARDIA", "pals-bradycardia-unstable")}`,
              `Malignant hyperthermia, go to ${link("CHKLST 23-MH", "mh-adult-ped-dosing")}`,
              `Tachycardia, adult ${link("CHKLST 4-TACHYCARDIA", "acls-tachycardia-unstable")}; peds ${link("CHKLST 8-TACHYCARDIA", "pals-tachycardia-unstable")}`,
              "Bone cementing", "Myocardial infarction", `Emboli, go to ${link("CHKLST 16-EMBOLI", "embolism-fat-venous-pulmonary")}`, "Tamponade"
            ])}</section>
            </div>
          </section>
        </div>

        <aside class="spinal-dose-box anaphylaxis-aligned-drugs">
          <h3>Drug Doses <span>and Treatments ADULT</span></h3>
          <div class="spinal-aligned-dose-body">${[
            ["Atropine", "0.5mg IV; max 3mg total"], ["Naloxone", "0.4-2mg IV/IM/SC, repeat every 3 min as necessary"],
            ["Flumazenil", "0.2mg IV, repeat as necessary"], ["Ephedrine", "5-25mg IV, repeat as necessary"],
            ["Phenylephrine", "40-200 MICROgrams IV, repeat as necessary"], ["Epinephrine", "2-10 MICROgram/min IV"]
          ].map(([name, dose]) => `<div class="drug-row"><div class="drug-label">${name}:</div><div class="drug-value"><div class="drug-option">${dose}</div></div></div>`).join("")}</div>
        </aside>
      </div>
    </section>
  `;
}

function renderAspirationCase(protocol) {
  const checklist = protocol.rawSections.find((section) => section.title === "Checklist")?.items.slice(0, 10) || [];
  return `
    <section class="anaphylaxis-sheet aspiration-sheet">
      <header class="anaphylaxis-header">
        <div class="anaphylaxis-title-block">
          <div class="manual-section-kicker">${escapeHtml(getManualSectionLabel(protocol))} <span>• ${escapeHtml(getPopulationLabel(protocol))}</span></div>
          <h2>${escapeHtml(protocol.title)}</h2>
          <p>${escapeHtml(protocol.summary)}</p>
        </div>
      </header>
      <div class="aspiration-layout">
        <div class="anaphylaxis-start-badge">START</div>
        <div class="anaphylaxis-main-box">${renderSlideChecklist(checklist, (text) => {
          const step = text.match(/^(\d+)\s+(.+)$/);
          return step ? `<span class="aspiration-step-number">${escapeHtml(step[1])}.</span> <span class="aspiration-step-text">${escapeHtml(step[2])}</span>` : escapeHtml(text);
        })}</div>
        <section class="aspiration-airway-box">
          <div>
            <h3>Airway Management Strategies</h3>
            <table class="aspiration-strategies-table" aria-label="Airway Management Strategies">
              <tbody>
                <tr><td><span class="aspiration-strategy">If gastric volume should be reduced, consider nasogastric aspiration</span></td></tr>
                <tr><td><span class="aspiration-strategy">If gastric acidity should be reduced, consider antacids, H2 histamine antagonist, or proton pump inhibitors</span></td></tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </section>
  `;
}

function renderPostoperativeAirwayCase(protocol) {
  const alignedRows = groups => `<div class="postop-reference-rows">${groups.map(([label, items]) => `
    <div class="postop-reference-row">
      <b class="postop-reference-label">${label}:</b>
      <div class="postop-reference-items">${items.map(item => `<div class="postop-reference-item">${item}</div>`).join("")}</div>
    </div>`).join("")}</div>`;
  const panel = (title, groups) => `
    <section class="postop-panel ${title === "ABC Assessment" ? "postop-abc-reference" : "postop-cab-reference"}">
      <h3>${escapeHtml(title)}</h3>
      ${groups.filter(([label]) => !label).map(([, items]) => `<div class="postop-reference-intro">${items.join("<br>")}</div>`).join("")}
      ${alignedRows(groups.filter(([label]) => label))}
    </section>`;
  const cardiacLink = '<button class="manual-case-link" type="button" data-open-protocol="acls-cardiac-arrest-vf-vt">CHKLST 1-CARDIAC ARREST</button>';

  return `
    <section class="anaphylaxis-sheet postop-sheet">
      <header class="anaphylaxis-header">
        <div class="anaphylaxis-title-block">
          <div class="manual-section-kicker">${escapeHtml(getManualSectionLabel(protocol))} <span>• ${escapeHtml(getPopulationLabel(protocol))}</span></div>
          <h2>${escapeHtml(protocol.title)}</h2>
          <p>${escapeHtml(protocol.summary)}</p>
        </div>
      </header>
      <div class="postop-layout">
        <div class="postop-left">
          <div class="anaphylaxis-start-badge">START</div>
          <div class="postop-actions">
            <b><span class="postop-step-number">1.</span><span class="postop-step-text">Call for help and a code cart</span></b>
            <b><span class="postop-step-number">2.</span><span class="postop-step-text">Check ABCs and consider CAB protocols</span></b>
            <b><span class="postop-step-number">3.</span><span class="postop-step-text">Call 911, consider sending the patient to the operating room</span></b>
            <b><span class="postop-step-number">4.</span><span class="postop-step-text">Determine patient disposition</span></b>
          </div>
        </div>
        <section class="postop-diff-box">
          <h3>Differential Diagnosis</h3>
          ${alignedRows([
            ["Airway obstruction", ["100% oxygen, suction, jaw thrust; insert oral or nasal airway."]],
            ["Anatomical management", ["Laryngospasm: remove stimulus; hyperextend neck, elevate head; oxygen, suction or positive-pressure ventilation."]],
            ["Obstruction sleep apnea", ["Monitor apnea and oxygen saturation."]],
            ["Postoperative hypoxemia", ["Address causes: opioids/anesthesia, incomplete neuromuscular reversal, reduced chest compliance, abdominal distension, tight dressings or pain."]]
          ])}
        </section>
        <aside class="postop-side">
          ${panel("ABC Assessment", [
            ["Airway", ["Determine if the patient is able to talk", "Look for edema, blood, vomiting, foreign body", "Listen for any noise or obstructions"]],
            ["Breathing", ["Look for work of breathing, respiratory rate", "Listen for breath sounds", "Check pulse oximetry"]],
            ["Circulation", ["Look at mental status, color", "Feel peripheral pulse", "Check heart rate, cardiac rhythm, bloood pressure"]]
          ])}
          ${panel("CAB Protocol", [
            ["", [`For CPR, go to ${cardiacLink}`]],
            ["Compression", ["Push hard and fast on the center of the adult patient's chest"]],
            ["Airway", ["Tilt the patient's head back and lift the chin to open the airway"]],
            ["Breathing", ["Give mouth to mouth rescue breaths"]]
          ])}
        </aside>
      </div>
    </section>
  `;
}

function renderDifficultAirwayCaseLegacy(protocol) {
  return `
    <div class="airway-case-wrap">
      <header class="vfvt-context-header">
        <div class="manual-section-kicker">${escapeHtml(getManualSectionLabel(protocol))} <span>• ${escapeHtml(getPopulationLabel(protocol))}</span></div>
        <h2>${escapeHtml(protocol.title)}</h2>
        <p>Two unsuccessful intubation attempts by an airway expert</p>
      </header>

      <section class="airway-flow" aria-label="Difficult airway decision flowchart">
        <svg class="airway-flow-lines" viewBox="0 0 1000 760" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <marker id="airway-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto" markerUnits="strokeWidth">
              <path d="M0,0 L8,4 L0,8 z"></path>
            </marker>
          </defs>
          <path d="M135 175 L135 245"></path>
          <path d="M270 150 L410 150 L410 105 L505 105"></path>
          <path d="M640 105 L835 105 L835 150"></path>
          <path d="M270 475 L410 475 L410 105 L505 105"></path>
          <path d="M270 475 L370 475 L370 555 L430 555"></path>
          <path d="M135 625 L135 705 L430 705 L430 650"></path>
          <path d="M650 650 L710 650"></path>
          <path d="M820 650 L875 650"></path>
        </svg>
        <div class="airway-start-block">
          <div class="vfvt-start">START</div>
          <div class="airway-primary">1 Call for help and a code cart</div>
          <div class="airway-prompt">Consider initiating transfer protocol</div>
          <div class="airway-primary">2 Call for airway cart and video laryngoscope</div>
          <div class="airway-primary">3 Turn FiO<sub>2</sub> to 100%, <span>bag mask ventilate</span></div>
          <div class="airway-primary">4 Confirm adequate ventilation</div>
        </div>

        <div class="airway-branch airway-adequate">If ventilation <strong>ADEQUATE</strong></div>

        <div class="airway-box airway-consider">
          <h3>Consider</h3>
          <div class="airway-box-body">
            <div class="airway-major">Awakening patient or other means to secure airway</div>
            <div class="airway-item">LMA or face mask for duration of operation</div>
            <div class="airway-item">Video laryngoscope</div>
            <div class="airway-item">LMA as conduit to intubation</div>
            <div class="airway-item">Spontaneous ventilation</div>
            <div class="airway-item">Different blades</div>
            <div class="airway-item">Intubating stylet</div>
            <div class="airway-item">Light wand</div>
            <div class="airway-item">Fiberoptic intubation</div>
            <div class="airway-item">Retrograde intubation</div>
            <div class="airway-item">Blind oral/nasal intubation</div>
            <div class="airway-major">If awakening patient, try</div>
            <div class="airway-item">Awake intubation</div>
            <div class="airway-item">Regional or local for procedure</div>
            <div class="airway-item">Canceling the case</div>
          </div>
        </div>

        <div class="airway-branch airway-not-adequate">If ventilation <strong>NOT ADEQUATE</strong></div>

        <div class="airway-box airway-optimize">
          <div class="airway-box-body">
            <div class="airway-major">Optimize Ventilation</div>
            <div class="airway-item">Reposition Patient</div>
            <div class="airway-item">Oral/nasal airway</div>
            <div class="airway-item">Two-handed mask</div>
            <div class="airway-major">Check Equipment</div>
            <div class="airway-item">Use 100% O<sub>2</sub></div>
            <div class="airway-item">Capnography</div>
            <div class="airway-item">Circuit integrity</div>
            <div class="airway-major">Check Ventilation</div>
          </div>
        </div>

        <div class="airway-branch airway-still-left">If still <strong>NOT ADEQUATE</strong></div>

        <div class="airway-box airway-rescue">
          <div class="airway-box-body">
            <div class="airway-major">Place LMA or other supraglottic device or attempt intubation by video laryngoscope</div>
            <div class="airway-major">If considering trach (if available)</div>
            <div class="airway-major">Prep neck, call code airway <span>(tracheostomy kit, surgeon)</span></div>
            <div class="airway-major">Re-check ventilation</div>
          </div>
        </div>

        <div class="airway-branch airway-still-right">Still <strong>NOT ADEQUATE</strong></div>

        <div class="airway-box airway-surgical">
          <div class="airway-box-body">
            <div class="airway-major">Surgical Airway</div>
            <div class="airway-major airway-transfer">Mandatory transfer</div>
          </div>
        </div>
      </section>
    </div>
  `;
}

function renderDifficultAirwayCase(protocol) {
  return `
    <div class="airway-case-wrap airway-source-layout">
      <header class="vfvt-context-header">
        <div class="manual-section-kicker">${escapeHtml(getManualSectionLabel(protocol))} <span>• ${escapeHtml(getPopulationLabel(protocol))}</span></div>
        <h2>${escapeHtml(protocol.title)}</h2>
        <p>Two unsuccessful intubation attempts by an airway expert</p>
      </header>
      <figure class="airway-source-figure">
        <img src="./assets/difficult-airway-flowchart.png" alt="Difficult airway decision flowchart showing adequate and inadequate ventilation pathways, rescue airway options, and mandatory transfer." />
      </figure>
    </div>
  `;
}

function bindEmbolismChoices(root) {
  const buttons = root.querySelectorAll("[data-embolism-choice]");
  const panels = root.querySelectorAll("[data-embolism-panel]");
  if (!buttons.length) return;
  panels.forEach(panel => { panel.hidden = true; });
  buttons.forEach(button => button.addEventListener("click", () => {
    const selected = button.dataset.embolismChoice;
    buttons.forEach(item => item.setAttribute("aria-pressed", String(item === button)));
    panels.forEach(panel => { panel.hidden = panel.dataset.embolismPanel !== selected; });
  }));
}

function renderEmbolismCase(protocol) {
  return `
    <div class="embolism-case-wrap">
      <header class="vfvt-context-header">
        <div class="manual-section-kicker">${escapeHtml(getManualSectionLabel(protocol))} <span>• ${escapeHtml(getPopulationLabel(protocol))}</span></div>
        <h2>${escapeHtml(protocol.title)}</h2>
        <p>Decreased end-tidal CO2, decreased oxygen saturation, hypotension</p>
      </header>
      <div class="embolism-layout">
        <div class="embolism-main">
          <section class="embolism-box embolism-initial">
            <div class="vfvt-start">START</div>
            <div class="embolism-step"><strong>1. Call for help and a code cart</strong></div>
            <div class="embolism-substep">Ask: “Who will be the crisis manager?”</div>
            <div class="embolism-substep">Call: “Initiate Transfer Protocol”</div>
            <div class="embolism-step"><strong>2. Turn FiO<sub>2</sub> to 100%,</strong> bag-mask ventilate</div>
            <div class="embolism-step"><strong>3. Turn off nitrous oxide and volatile anesthetics</strong></div>
            <div class="embolism-step"><strong>4. Secure airway,</strong> confirm adequate ventilation</div>
            <div class="embolism-step"><strong>5. Monitor vitals</strong></div>
            <div class="embolism-substep">BP, O<sub>2</sub>, pulse</div>
          </section>

          <div class="embolism-choice-label" id="embolism-choice-label">Choose the suspected embolism type:</div>
          <div class="embolism-choice-buttons" role="group" aria-labelledby="embolism-choice-label">
            <button type="button" class="embolism-choice-button" id="embolism-choice-venous" aria-controls="embolism-panel-venous" aria-pressed="false" data-embolism-choice="venous">Venous/air embolism</button>
            <button type="button" class="embolism-choice-button" id="embolism-choice-pulmonary" aria-controls="embolism-panel-pulmonary" aria-pressed="false" data-embolism-choice="pulmonary">Pulmonary embolism</button>
            <button type="button" class="embolism-choice-button" id="embolism-choice-fat" aria-controls="embolism-panel-fat" aria-pressed="false" data-embolism-choice="fat">Fat embolism</button>
          </div>
          <div class="embolism-types">
            <section class="embolism-type-card" id="embolism-panel-venous" role="region" aria-labelledby="embolism-choice-venous" data-embolism-panel="venous">
              <ul class="vfvt-cause-list">
                <li>Find source and stop entry of air, including open venous lines</li>
                <li>Ask surgeon to irrigate wound with saline</li>
                <li>Turn off all sources of pressurized air (laparoscopy, endoscopy)</li>
                <li>Lower surgical site below heart, if possible (reverse Trendelenburg)</li>
                <li>Consider labs for transfer: ABG, BMP</li>
              </ul>
            </section>
            <section class="embolism-type-card" id="embolism-panel-pulmonary" role="region" aria-labelledby="embolism-choice-pulmonary" data-embolism-panel="pulmonary">
              <div class="embolism-ecg">ECG <strong>S1Q3T3</strong></div>
              <ul class="vfvt-cause-list">
                <li>Identify risk factors: neoplasm, immobility, lack of anticoagulation</li>
                <li>Use vasopressors (norepinephrine) to improve RV function and maintain BP; titrate to effect</li>
                <li>Support airway</li>
                <li>Inform EMS of suspected PE and consideration for thrombolysis, STAT cardiovascular surgery, or interventional radiology</li>
              </ul>
            </section>
            <section class="embolism-type-card" id="embolism-panel-fat" role="region" aria-labelledby="embolism-choice-fat" data-embolism-panel="fat">
              <ul class="vfvt-cause-list">
                <li>Look for petechial rash, fever, tachycardia, and tachypnea</li>
                <li>Ask surgeon to irrigate wound with saline</li>
                <li>Maintain adequate BP while avoiding volume overload</li>
                <li>Consider labs: ABG, BMP, ESR, fibrinogen, serum microglobulin</li>
              </ul>
            </section>
          </div>

          <section class="embolism-box embolism-followup">
            <div class="embolism-step"><strong>6. If hypotensive, give IV fluids</strong></div>
            <div class="embolism-substep">If severe, give vasopressors</div>
            <div class="embolism-substep"><button class="manual-case-link" type="button" data-open-protocol="hypotension-adult-ped-dosing">Go to CHKLST 19-HYPOTENSION</button></div>
            <div class="embolism-step"><strong>7. Consider</strong></div>
            <div class="embolism-substep">Left lateral decubitus positioning</div>
            <div class="embolism-substep">TEE, CT, and anticoagulation during transfer sign-out</div>
          </section>
        </div>

        <aside class="embolism-side">
          <section class="vfvt-panel vfvt-drugs">
            <h3>Drug Doses and Treatments ADULT</h3>
            <div class="vfvt-panel-body">
              <div class="embolism-treatment">
                <ul class="embolism-treatment-list">
                  <li>Anticoagulant treatment for acute PE</li>
                  <li>IV UFH, TPA alteplase: Suggest to 911/ambulance as treatment.</li>
                </ul>
              </div>
            </div>
          </section>
          <section class="vfvt-panel embolism-critical-panel">
            <h3>Critical Changes</h3>
            <div class="vfvt-panel-body">
              <p>If PEA develops (no pulse):</p>
              <ul class="vfvt-cause-list">
                <li>Start CPR</li>
                <li>Adults: <button class="manual-case-link" type="button" data-open-protocol="acls-cardiac-arrest-asystole-pea">CHKLST 2-Asystole/PEA</button></li>
                <li>Peds: <button class="manual-case-link" type="button" data-open-protocol="pals-cardiac-arrest-asystole-pea">CHKLST 6-Asystole/PEA</button></li>
              </ul>
            </div>
          </section>
        </aside>
      </div>
    </div>
  `;
}

function renderHemorrhageCase(protocol) {
  const checklist = [
    "1 Call for help and a code cart",
    "Ask: “Who will be the crisis manager”?",
    "Call: “Initiate Transfer Protocol”",
    "2 Open IV fluids and ensure adequate access",
    "3 Turn FiO2 to 100%, turn down volatile anesthetics",
    "4 Hold pressure over area of bleeding",
    "5 Discuss management plan between surgical, anesthesiology, and nursing teams",
    "6 Damage control surgery (pack, close, resuscitate)",
    "7 Keep patient warm",
    "8 Consider drawing labs for transfer",
    "CBC, coags, BMP, ABG, ionized calcium"
  ];

  return `
    <section class="anaphylaxis-sheet hemorrhage-sheet">
      <div class="anaphylaxis-header">
        <div class="anaphylaxis-title-block">
          <div class="manual-section-kicker">${escapeHtml(getManualSectionLabel(protocol))} <span>• ${escapeHtml(getPopulationLabel(protocol))}</span></div>
          <h2>${escapeHtml(protocol.title)}</h2>
          <p>Uncontrolled, acute bleeding</p>
        </div>
      </div>
      <div class="anaphylaxis-grid hemorrhage-grid">
        <div class="anaphylaxis-main">
          <div class="anaphylaxis-start-badge">START</div>
          <div class="anaphylaxis-main-box">
            ${renderSlideChecklist(checklist, (text) => escapeHtml(text).replace(/^(\d+)\s+/, "$1. "))}
          </div>
        </div>
        <aside class="anaphylaxis-side">
          <section class="section-card section-operational hemorrhage-hospital-box">
            <div class="section-header">Suggestions for Hospital Actions…</div>
            <div class="section-body">
              <div class="anaphylaxis-line prompt">Assess electrolyte disturbances</div>
              <div class="anaphylaxis-line prompt">Contact blood bank</div>
              <div class="anaphylaxis-line prompt"><strong>Suggest expert consultation, transfusion medicine, vascular surgery, during transfer-signout</strong></div>
            </div>
          </section>
        </aside>
      </div>
    </section>
  `;
}

function renderHypercapniaCase(protocol) {
  const differential = [
    "Laparoscopic procedure (consider diaphragmatic incompetence)",
    "Hypermetabolic state: thyroid storm, pheochromocytoma, sepsis",
    "Drug-induced respiratory depression: opioids, benzodiazepines, propofol, inhaled halogenated anesthetics",
    "Malignant hyperthermia",
    "Physiologic: increased dead space (COPD), hypoventilation"
  ];

  return `
    <section class="hypercapnia-sheet">
      <header class="vfvt-context-header">
        <div class="manual-section-kicker">${escapeHtml(getManualSectionLabel(protocol))} <span>• ${escapeHtml(getPopulationLabel(protocol))}</span></div>
        <h2>${escapeHtml(protocol.title)}</h2>
        <p>${escapeHtml(protocol.summary)}</p>
      </header>
      <div class="hypercapnia-layout">
        <div class="hypercapnia-algorithm">
          <ol class="hypercapnia-steps">
            <li><strong>Call for help</strong></li>
            <li><strong>Secure airway and ventilate</strong>
              <ul><li>Ensure mechanical ventilation has adequate tidal volumes</li></ul>
            </li>
            <li><strong>Assess minute ventilation</strong>
              <ul><li>Ensure adequate tidal volumes</li></ul>
            </li>
            <li><strong>Reverse known drug-induced depression of respiratory rate</strong>
              <ul><li>Opioids, benzodiazepines; turn off inhaled halogenated agents</li></ul>
            </li>
            <li><strong>Check anesthesia machine</strong>
              <ul>
                <li>Check fresh gas circuit</li>
                <li>Check absorbent CO<sub>2</sub> agent</li>
                <li>Check expiratory valve</li>
              </ul>
            </li>
            <li><strong>Check temperature</strong>
              <ul><li>If suspect <strong class="mh-emphasis">MH</strong>, go to <button class="manual-case-link" type="button" data-open-protocol="mh-adult-ped-dosing">CHKLST 23-MH</button></li></ul>
            </li>
          </ol>
        </div>
        <aside class="section-card section-reference hypercapnia-differential">
          <div class="section-header">Differential Diagnosis</div>
          <div class="section-body">
            ${differential.map((item) => `<div class="anaphylaxis-line prompt">${escapeHtml(item)}</div>`).join("")}
          </div>
        </aside>
      </div>
    </section>
  `;
}

function renderVfVtCase(protocol) {
  const isPeds = protocol.id === "pals-cardiac-arrest-vf-vt";
  return `
    <div class="vfvt-case-wrap">
      <header class="vfvt-context-header">
        <div class="vfvt-title-row">
          <h2>${escapeHtml(protocol.title)}</h2>
          <div class="vfvt-rhythm-strips" aria-label="VF and VT rhythm examples">
            <div class="rhythm-strip"><b>VF</b><svg viewBox="0 0 150 38" role="img" aria-label="Ventricular fibrillation rhythm"><polyline points="0,29 3,8 6,31 9,5 12,28 15,11 18,34 21,6 24,26 27,13 30,32 33,7 36,25 39,12 42,31 45,9 48,27 51,14 54,33 57,8 60,26 63,11 66,30 69,13 72,34 75,7 78,25 81,12 84,31 87,9 90,27 93,14 96,33 99,8 102,26 105,11 108,30 111,13 114,34 117,7 120,25 123,12 126,31 129,9 132,27 135,14 138,33 141,8 144,26 147,11 150,29" /></svg></div>
            <div class="rhythm-strip"><b>VT</b><svg viewBox="0 0 150 38" role="img" aria-label="Ventricular tachycardia rhythm"><polyline points="0,28 7,5 15,9 22,31 30,28 37,5 45,9 52,31 60,28 67,5 75,9 82,31 90,28 97,5 105,9 112,31 120,28 127,5 135,9 142,31 150,28" /></svg></div>
          </div>
        </div>
        <p>${escapeHtml(protocol.summary)}</p>
      </header>
    <section class="vfvt-sheet" aria-label="${isPeds ? "Pediatric" : "Adult"} VF and VT cardiac arrest checklist">
      <div class="vfvt-left">
        <div class="vfvt-start">START</div>
        <div class="vfvt-checklist">
          <div class="vfvt-step">1 Call for help and a code cart</div>
          <div class="vfvt-chevron">Ask: “Who will be the crisis manager”?</div>
          <div class="vfvt-chevron">Say: “Shock patient as soon as defibrillator arrives”</div>
          <div class="vfvt-chevron">Call: “Initiate Transfer Protocol”</div>
          <div class="vfvt-step">2 Put backboard under patient, supine</div>
          <div class="vfvt-step">3 Turn FiO<sub>2</sub> to 100%, turn off volatile anesthetics</div>
          <div class="vfvt-step">4 Start CPR – defibrillation – assessment cycle</div>
          <div class="vfvt-chevron">Perform CPR</div>
          <div class="vfvt-bullet">“Hard and fast” ${isPeds ? "100" : "100-120"} compressions/min to depth of 2-2.3 inches</div>
          <div class="vfvt-bullet">Ensure full chest recoil with minimal interruptions</div>
          <div class="vfvt-bullet">${isPeds ? "8" : "10"} breaths/min, do not over-ventilate</div>
          <div class="vfvt-chevron">Defibrillate</div>
          <div class="vfvt-bullet">Shock at highest setting (${isPeds ? "2-4 J/kg" : "200J"} biphasic in defibrillator mode)</div>
          <div class="vfvt-bullet">Resume CPR immediately after shock</div>
          <div class="vfvt-chevron">Give epinephrine</div>
          <div class="vfvt-bullet">Repeat epinephrine every 3-5 min</div>
          <div class="vfvt-chevron">Consider antiarrhythmics for refractory VF/VT (amiodarone)</div>
          <div class="vfvt-chevron">Assess every 2 minutes</div>
          <div class="vfvt-bullet">Change CPR compression provider</div>
          <div class="vfvt-bullet">Check ETCO<sub>2</sub></div>
          <div class="vfvt-subbullet">If &lt;10mmHg: evaluate CPR technique</div>
          <div class="vfvt-subbullet">If suddenly &gt;40mmHg: may indicate ROSC</div>
          <div class="vfvt-bullet">Treat reversible causes, consider reading aloud Hs and Ts (see list on right)</div>
          <div class="vfvt-bullet">Check rhythm; if rhythm organized, check pulse</div>
          <div class="vfvt-subbullet">If VF/VT continues:</div>
          <div class="vfvt-deep">Resume CPR – defibrillation – assessment cycle (${isPeds ? "repeat step 4), Shock 4 J/kg" : "restart step 4)"}</div>
          ${isPeds ? `<div class="vfvt-subbullet">If VF/VT continues 2 min after previous attempt:</div><div class="vfvt-deep">Restart step 4, Shock 4-10 J/kg</div>` : ""}
          <div class="vfvt-subbullet">If asystole/PEA:</div>
          ${isPeds ? "" : `<div class="vfvt-deep">Resume CPR</div>`}
          <div class="vfvt-deep">Go to <button class="manual-case-link" type="button" data-open-protocol="${isPeds ? "pals-cardiac-arrest-asystole-pea" : "acls-cardiac-arrest-asystole-pea"}">CHKLST ${isPeds ? "6" : "2"}-Asystole/PEA</button></div>
        </div>
      </div>

      <div class="vfvt-right">
        <section class="vfvt-panel vfvt-drugs">
          <h3>Drug Doses <span>and Treatments ${isPeds ? "PEDS" : "ADULT"}</span></h3>
          <div class="vfvt-panel-body">
            <div class="vfvt-dose-row"><b>Epinephrine:</b><span>${isPeds ? `<ul class="vfvt-dose-list"><li>10 MICROgrams IV, repeat every 3-5 min</li></ul>` : `<ul class="vfvt-dose-list"><li>1mg IV, repeat every 3-5 min</li></ul>`}</span></div>
            <h4 class="vfvt-antiarrhythmics-subheading">Antiarrhythmics</h4>
            <div class="vfvt-dose-row"><b>Amiodarone:</b><span>${isPeds ? `<ul class="vfvt-dose-list"><li>1st and 2nd dose: 5mg/kg bolus</li></ul>` : `<ul class="vfvt-dose-list"><li>1<sup>st</sup> dose: 300mg/IV/IO</li><li>2<sup>nd</sup> dose: 150mg/IV/IO</li></ul>`}</span></div>
            ${isPeds ? `<div class="vfvt-dose-row"><b>Lidocaine:</b><span><ul class="vfvt-dose-list"><li>1mg/kg bolus</li></ul></span></div>` : `<div class="vfvt-dose-row"><b>Magnesium:</b><span><ul class="vfvt-dose-list"><li>1 to 2 g IV/IO for TdP</li></ul></span></div>`}
          </div>
        </section>

        <section class="vfvt-panel vfvt-defib">
          <h3>DEFIBRILLATOR <span>Instructions</span></h3>
          <div class="vfvt-panel-body vfvt-instructions">
            <ol class="vfvt-defib-steps">
              <li>Place electrodes on chest</li>
              <li>Turn defibrillator ON, set to DEFIB mode, and increase ENERGY LEVEL to ${isPeds ? "2-4 J/kg" : "highest setting"}</li>
              <li>Deliver shock: press CHARGE, then SHOCK</li>
            </ol>
          </div>
        </section>

        <section class="vfvt-panel vfvt-causes">
          <h3>Hs and Ts: Reversible Causes</h3>
          <div class="vfvt-cause-grid">
            ${[
              ["Hydrogen ions (acidosis)", "Hyperkalemia", "Hypothermia", "Hypovolemia", "Hypoxia", ...(isPeds ? ["Hypoglycemia"] : [])],
              ["Tamponade (cardiac)", "Tension pneumothorax", "Thrombosis (coronary/pulmonary)", "Toxin (local anesthetic, beta blocker, calcium channel blocker)", ...(isPeds ? ["Trauma (bleeding)"] : [])]
            ].map((group) => `<div><ul class="vfvt-cause-list">${group.map((cause) => `<li>${escapeHtml(cause)}</li>`).join("")}</ul></div>`).join("")}
          </div>
        </section>

        <section class="vfvt-panel vfvt-during">
          <h3>During CPR</h3>
          <div class="vfvt-panel-body vfvt-during-body">
            ${[
              ["Airway:", ["Bag-mask sufficient (if ventilation adequate)"]],
              ["Circulation:", ["Confirm adequate IV/IO access", "Consider IV fluids wide open", isPeds ? "Consider ECMO if cardiac arrest > 6min" : "Consider ECMO for select potentially reversible causes"]],
              ["Assign roles:", ["Chest compression", "Airway", "Vascular access", "Timing", "Code Cart", "Documentation"]]
            ].map(([label, items]) => `<b>${label}</b><span><ul class="vfvt-cause-list">${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul></span>`).join("")}
          </div>
        </section>
      </div>
    </section>
    </div>
  `;
}

function renderFireCase(protocol) {
  return `
    <section class="fire-sheet">
      <header class="vfvt-context-header">
        <h2>${escapeHtml(protocol.title)}</h2>
        <p>Evidence of fire (odor, smoke, flash) on patient or drapes, or in patient’s airway</p>
      </header>
      <div class="vfvt-start fire-start">START</div>
      <div class="fire-callout"><b>1 Call for help, call 911 and call Code Red</b><span>Ask: “Who will be the crisis manager”?</span><span>Call: “Initiate Transfer Protocol”</span><b>2 Obtain fire extinguisher, if needed</b></div>
      <div class="fire-flow-grid">
        <section class="fire-path airway-path">
          <h3>If <strong>AIRWAY</strong> fire</h3>
          <div class="fire-arrow">↓</div>
          <div class="fire-node"><h4>Attempt to extinguish fire</h4><ul><li>Shut off medical gases</li><li>Disconnect ventilator</li><li>Remove endotracheal tube</li><li>Remove flammable material from airway</li><li>Pour saline into airway</li></ul></div>
          <div class="fire-arrow">↓</div>
          <div class="fire-node"><h4>After fire extinguished</h4><ul><li>Re-establish ventilation using self-inflating bag with room air</li><li>If unable to re-establish ventilation, go to <button class="manual-case-link" type="button" data-open-protocol="difficult-airway">CHKLST 14-DIFFICULT AIRWAY</button></li><li>Avoid N<sub>2</sub>O and minimize FiO<sub>2</sub></li></ul></div>
        </section>
        <section class="fire-path nonairway-path">
          <h3>If <strong>NON-AIRWAY</strong> fire <span>(equipment/electrical)</span></h3>
          <div class="fire-arrow">↓</div>
          <div class="fire-node"><ul><li>Avoid N<sub>2</sub>O and minimize FiO<sub>2</sub></li><li>Remove drapes/all flammable materials from patient</li><li>Extinguish burning materials with saline/saline-soaked gauze</li></ul><div class="fire-warning"><b>DO NOT use</b><span>Alcohol-based solutions</span><span>Any liquid on energized electrical items</span></div></div>
          <div class="fire-decision">Fire PERSISTS after 1 ATTEMPT?</div>
          <div class="fire-split"><div><b>NO</b><span>After fire extinguished<br>Maintain airway</span></div><div><b>YES</b><span>Use fire extinguisher<br>(safe in wounds)</span></div></div>
          <div class="fire-decision">Fire STILL PERSISTS?</div>
          <div class="fire-split"><div><b>NO</b><span>After fire extinguished<br>Maintain airway</span></div><div><b>YES</b><span>Evacuate patient<br>Close OR door<br>Turn OFF gas supply to OR room</span></div></div>
        </section>
      </div>
      <div class="fire-convergence">
        <div class="fire-converge-label">Both pathways continue</div>
        <section class="fire-final-node"><h3>Confirm no secondary fire</h3><p>Check surgical area, drapes, towels</p><h3>Assess airway for injury or foreign body</h3><p>Assess ETT integrity · Consider bronchoscopy, if available</p><h3>Assess patient status and devise ongoing management plan</h3><b>Save involved materials/devices for review</b></section>
      </div>
    </section>
  `;
}

function renderPowerLossCase(protocol) {
  return `
    <section class="power-sheet">
      <header class="vfvt-context-header"><h2>${escapeHtml(protocol.title)}</h2><p>Lights off, loss of suction, loss of ventilation, etc.</p></header>
      <div class="vfvt-start">START</div>
      <div class="power-flow-grid">
        <section class="power-actions">
          <div class="power-step"><b>1 Call for help</b><span>Ask: “Who will be the crisis manager”?</span><span>Activate: “Facility Power Failure Policy”</span></div>
          <div class="power-step"><b>2 Have designated person call facility administrator</b><span>Facility must have prior plan to ensure backup generator/power is turned on</span></div>
          <div class="power-step"><b>3 Find portable flashlights, additional light sources, walkie-talkie, etc.</b></div>
          <div class="power-step"><b>4 PAUSE surgery</b></div>
          <div class="power-step"><b>5 Communicate</b><span>With anesthesia, surgery, administrators, OR staff</span></div>
          <div class="power-step"><b>6 Check outlets and plugs</b><span>Mission-critical machines normally use <strong class="power-red">RED</strong> outlets</span><span>If power is off on a red outlet, try a normal outlet</span></div>
          <div class="power-decision">VENTILATOR on?</div>
          <div class="power-responses two"><div><b>YES</b><span>Switch to 100% O<sub>2</sub></span></div><div><b>NO</b><span>Manual ventilation; obtain external O<sub>2</sub> source (pipeline, machine, cylinder)</span></div></div>
        </section>
        <section class="power-generator-flow">
          <div class="power-decision">Backup generator on?</div>
          <div class="power-responses two generator-responses">
            <div><b>YES</b><span>Determine with surgeon if safe to proceed, depending on duration of surgery and load of backup generator.<br><br>Cycle mission-critical machines; ensure they are on.</span></div>
            <div class="power-generator-no"><b>NO</b><ul><li>ABCs of patient; maintain adequate anesthesia/sedation</li><li>Monitoring: portable pulse oximeter, manual blood pressure, portable transport vital signs machine</li><li>All new-generation anesthesia machines have 30–60 min backup power (longer if mechanical ventilation is off); older machines do not</li><li>Obtain a portable battery for any mission-critical machines, if possible</li><li class="power-red">Switch desflurane to sevoflurane, isoflurane, or IV anesthesia<ul><li>Desflurane vaporizer is unreliable during power loss</li><li>Backup power on the anesthesia machine can deliver sevoflurane/isoflurane</li></ul></li><li class="power-red">Obtain adequate drug supplies; do not depend on automated dispensing systems</li><li>Start paper anesthetic record</li><li>Administration should obtain emergency generators, industrial-length power cords, etc.</li><li>Plan for orderly shutdown of OR suites</li></ul></div>
          </div>
        </section>
      </div>
    </section>
  `;
}

function renderOxygenLossCase(protocol) {
  return `
    <section class="oxygen-flow-sheet">
      <header class="vfvt-context-header"><h2>Oxygen Loss or Desaturation</h2><p>Sudden decrease in oxygen saturation despite flows</p></header>
      <div class="vfvt-start">START</div>
      <div class="oxygen-callout">1 Call for help</div>
      <div class="oxygen-flow-main">
        <div class="oxygen-node primary">Oxygen Loss or Desaturation</div>
        <div class="oxygen-arrow">↓</div>
        <div class="oxygen-node resuscitation">ABCs for patient resuscitation</div>
        <div class="oxygen-arrow">↓</div>
        <div class="oxygen-node status">Airway patent, breathing effort, circulating well?</div>
        <div class="oxygen-branch-arrows" aria-hidden="true"><span>↙</span><span>↘</span></div>
        <div class="oxygen-branches">
          <section class="oxygen-branch power-branch">
            <div class="oxygen-branch-label">POWER LOSS?</div>
            <div class="oxygen-arrow">↓</div>
            <button class="oxygen-link-node" type="button" data-open-protocol="loss-of-power">Go to CHKLST 11-POWER LOSS</button>
          </section>
          <section class="oxygen-branch common-branch">
            <div class="oxygen-branch-label">MOST FREQUENTLY</div>
            <div class="oxygen-subbranches">
              <div class="oxygen-response-card"><h3>Gas contamination</h3><ul><li>Ventilate manually with room air, if necessary</li><li>Obtain backup O<sub>2</sub> cylinder</li><li>Disconnect pipeline from wall</li><li>Monitor vitals</li></ul></div>
              <div class="oxygen-response-card"><h3>Inadequate pressure <span>(&lt;30 psi)</span></h3><ul><li>Ventilate manually with room air, if necessary</li><li>Obtain backup O<sub>2</sub> cylinder</li><li>Search for source of failure</li><li>Monitor vitals</li></ul></div>
            </div>
          </section>
        </div>
      </div>
    </section>
  `;
}

function renderWorkplaceViolenceCase(protocol) {
  const safetyRows = [
    ["Awareness", "Understand the situation and analyze risks"],
    ["Vigilance", "Pay attention to gut feelings and external signals"],
    ["Avoidance", "Place yourself in a position to minimize threats (seeming confident, recognizing dangers, using physical barriers)"],
    ["Defense", "Defend yourself as a last resort. As needed, scream, use distractions, avoid tunnel vision"],
    ["Escape", "Go to nearest exit, maintain distance"]
  ];
  return `
    <section class="violence-sheet">
      <header class="vfvt-context-header"><h2>${escapeHtml(protocol.title)}</h2><p>Threat of a weapon, physical assault, or verbal assault</p></header>
      <div class="vfvt-start">START</div>
      <div class="violence-grid">
        <section class="violence-primary">
          <div class="violence-steps">
            <b>1 Use de-escalation tips and be aware of safety principles</b>
            <b>2 Call 911 when safe to do so</b>
            <b>3 If an individual has a weapon or is an active threat:</b>
          </div>
          <div class="violence-arrow">↓</div>
          <div class="violence-action-box">
            <div class="violence-mantra"><strong>Run first.</strong> <em>If you cannot run, hide.</em> <span>If you cannot hide, fight.</span></div>
            <section class="violence-action run"><h3>Run</h3><ul><li>Run if not directly involved with patient care</li><li>Have an escape route in mind</li><li>Leave physical belongings behind</li><li>Keep your hands visible (palms out)</li></ul></section>
            <section class="violence-action hide"><h3>Hide</h3><ul><li>Hide if running is not safe or patients cannot run</li><li>Use large objects to block entry and lock the door</li><li>Silence your cell phone or pager</li></ul></section>
            <section class="violence-action fight"><h3>Fight only as a last resort</h3><ul><li>Use objects as makeshift weapons</li><li>Throw objects; punch; fight together if possible</li></ul></section>
          </div>
        </section>
        <aside class="violence-guidance">
          <section class="violence-panel deescalation-panel"><h3>De-escalation tips</h3>${["Maintain awareness of your surroundings and have an escape plan", "Approach the individual at a 45-degree angle", "Keep your palms up", "Use your name, ask for theirs, and state why you are here", "Do not take their statements personally"].map((item) => `<p>${item}</p>`).join("")}</section>
          <section class="violence-panel safety-panel"><h3>Safety Principles</h3><div class="violence-table">${safetyRows.map(([label, text]) => `<div class="violence-term">${label}</div><div>${text}</div>`).join("")}</div></section>
        </aside>
      </div>
    </section>
  `;
}

function renderMhTransferCase(protocol) {
  return `
    <section class="mh-transfer-sheet">
      <header class="vfvt-context-header">
        <h2>Transfer of care Malignant Hyperthermia patient</h2>
        <p>In presence of triggering agent: unexpected increase in ETCO<sub>2</sub>, unexplained tachycardia/tachypnea, prolonged masseter muscle spasm after succinylcholine. Hyperthermia is a LATE sign</p>
      </header>
      <div class="vfvt-start mh-transfer-start">START</div>
      <div class="mh-transfer-grid">
        <div class="mh-transfer-column">
          <section class="mh-transfer-step"><h3>1 Recognize suspected MH</h3><ul><li><strong>Have designated person call 911 and EMT #</strong> upon recognition</li><li>Indicate that it is an <strong>“Immediate Arrest Situation”</strong></li><li>Call MHAUS MH Hotline <strong>1.800.MH.HYPER (644.9737)</strong> for additional assistance 24/7/365</li><li>Use MHAUS “Emergency Therapy for MH” protocol poster criteria once MH diagnosis is made or suspected</li><li>Qualified on-site Anesthesia Care Provider at OBA facility will serve as primary consultants for recognition and treatment of MH and decisions regarding TT, receiving health care facility (RHCF), and timing of transfer</li></ul></section>
          <section class="mh-transfer-step"><h3>2 Discontinue triggering agents, initiate treatment</h3><ul><li>IV Dantrolene 2.5mg/kg (dissolved in sterile preservative-free water) should be given immediately</li><li>See <button class="manual-case-link" type="button" data-open-protocol="mh-adult-ped-dosing">CKLST 24-MH</button>; initiate pending transfer</li><li><strong>36 vials of Dantrolene sodium must be available wherever MH triggering agents are used</strong></li></ul></section>
        </div>
        <div class="mh-transfer-column">
          <section class="mh-transfer-step"><h3>3 Implement Emergent MH Transfer plan</h3><ul><li>Collect patient data: vital signs, temperature, ETCO<sub>2</sub> trends, electrolytes, ECG</li><li>Do not delay transfer!</li><li class="mh-transfer-alert">Emergency transfer is mandatory</li></ul></section>
          <section class="mh-transfer-step"><h3>4 Notify <span class="mh-transfer-alert">Receiving Healthcare Facility (RHCF)</span>: coordinate communication</h3><ul><li>Direct personal communication is ideal between:<div class="mh-transfer-indent">Anesthesia Care Provider at OBA facility<br>Receiving Physician (critical care, primary, or emergency medicine providers at RHCF)</div></li><li>Coordination of anticipated post-resuscitation needs is ESSENTIAL between Anesthesia Care Provider and Receiving Physician</li></ul></section>
        </div>
      </div>
    </section>
  `;
}

function renderNonMhTransferCase(protocol) {
  return `
    <section class="mh-transfer-sheet non-mh-transfer-sheet">
      <header class="vfvt-context-header">
        <h2>Transfer of care non-Malignant Hyperthermia patient</h2>
        <p>In need of emergency transfer for cardiopulmonary reasons or unable to provide necessary and required care at current ambulatory facility</p>
      </header>
      <div class="vfvt-start mh-transfer-start">START</div>
      <div class="mh-transfer-grid">
        <div class="mh-transfer-column">
          <section class="mh-transfer-step non-mh-primary-steps">
            <h3><span class="nonmh-step-number">1</span> <span class="nonmh-step-text">Recognize signs of an emergency</span></h3>
            <h3><span class="nonmh-step-number">2</span> <span class="nonmh-step-text">Initiate Facility Transfer Protocol</span></h3>
            <h3><span class="nonmh-step-number">3</span> <span class="nonmh-step-text">Have <strong>designated person call 911 and contact EMT #</strong> for emergency</span></h3>
            <h3><span class="nonmh-step-number">4</span> <span class="nonmh-step-text">Office <strong>must have prior plan/transfer of care agreement</strong> in place to ensure EMT arrives within 10 min</span></h3>
            <h3><span class="nonmh-step-number">5</span> <span class="nonmh-step-text">Qualified Office-based facility Anesthesia care provider must serve as primary provider for the patient</span></h3>
          </section>
        </div>
        <div class="mh-transfer-column">
          <section class="mh-transfer-step"><h3><span class="nonmh-step-number">6</span> <span class="nonmh-step-text">Implement Emergent non-MH Facility Transfer plan</span></h3><ul><li>Collect patient data: vital signs, temperature, ETCO<sub>2</sub> trends, labs, ECG</li></ul></section>
          <section class="mh-transfer-step"><h3><span class="nonmh-step-number">7</span> <span class="nonmh-step-text">Notify <span class="mh-transfer-alert">Receiving Healthcare Facility (RHCF)</span>: coordinate communication</span></h3><ul><li>Direct personal communication is ideal between:<ul><li><strong>Anesthesia Care Provider at OBA facility</strong></li><li><strong>Receiving Physician (critical care, primary, or emergency medicine providers at RHCF)</strong></li></ul></li><li>Coordination of anticipated post-resuscitation needs is ESSENTIAL between Anesthesia Care Provider and Receiving Physician</li></ul></section>
        </div>
      </div>
    </section>
  `;
}

function renderSearch() {
  app.innerHTML = `
    <div class="page-stack search-page">
      <section class="card search-controls">
        <form class="search-form" id="site-search-form">
          <input class="search-bar" id="site-search" type="search" enterkeyhint="search" aria-label="Search emergency protocols" placeholder="Search case name, symptom, medication, or concern..." value="${escapeHtml(state.searchQuery)}" />
          <button class="button-link search-submit" type="submit">Search</button>
        </form>
        ${isPhoneLayout() ? `<details class="search-help"><summary>Search tips</summary>` : ""}
        <p class="muted">Use symptoms, abbreviations, medication names, diagnoses, or a natural-language description.</p>
        <div class="search-example-chips" aria-label="Search examples">
          ${["oxygen dropping", "slow heart rate", "rash after medication", "can't intubate", "local anesthetic toxicity", "power outage"].map((example) => `<button type="button" data-search-example="${escapeHtml(example)}">${escapeHtml(example)}</button>`).join("")}
        </div>
        ${isPhoneLayout() ? "</details>" : ""}
      </section>
      <section class="card" id="search-results">
      </section>
    </div>
  `;
  renderSearchResults();
  document.querySelector("#site-search-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    state.searchQuery = document.querySelector("#site-search")?.value ?? "";
    syncHash();
    renderSearchResults();
    if (isPhoneLayout()) {
      document.querySelector("#site-search")?.blur();
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  });
  document.querySelector("#site-search")?.addEventListener("input", (event) => {
    state.searchQuery = event.target.value;
    syncHash();
    renderSearchResults();
  });
  document.querySelectorAll("[data-search-example]").forEach((button) => {
    button.addEventListener("click", () => {
      state.searchQuery = button.dataset.searchExample;
      const input = document.querySelector("#site-search");
      if (input) input.value = state.searchQuery;
      syncHash();
      renderSearchResults();
    });
  });
}

const MANUAL_PAGE_COUNT = 45;

// App only: show the manual as fast-loading page images with a Back button,
// instead of handing off to the slow PDF viewer (which has no way back).
function renderAppManual() {
  const pages = Array.from({ length: MANUAL_PAGE_COUNT }, (_, index) => {
    const number = String(index + 1).padStart(2, "0");
    return `<img class="app-pdf-page" src="./assets/manual-pages/page-${number}.webp" alt="Manual page ${index + 1}" width="1600" height="899" ${index < 2 ? "" : 'loading="lazy" decoding="async"'} />`;
  }).join("");
  app.innerHTML = `
    <div class="app-pdf-view">
      <div class="app-pdf-bar">
        <button class="app-pdf-back" type="button">← Back</button>
        <span>Original manual</span>
      </div>
      <p class="app-pdf-hint">Pinch to zoom.</p>
      <div class="app-pdf-pages">${pages}</div>
    </div>
  `;
  app.querySelector(".app-pdf-back").addEventListener("click", () => goBackInApp());
}

function renderManual() {
  if (phonePreviewMode) {
    renderAppManual();
    return;
  }
  app.innerHTML = `
    <div class="page-stack">
      <section class="card">
        <h2>Office-Based Emergency Manual</h2>
        <p class="muted">Download the original PDF manual.</p>
        <div class="manual-actions">
          <a class="button-link" href="./assets/office-based-emergency-manual.pdf" download>Download PDF</a>
        </div>
      </section>
    </div>
  `;
}

function render() {
  syncHash();
  navButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.route === state.route);
  });

  if (state.route === "home") renderHome();
  if (state.route === "categories") renderCategories();
  if (state.route === "search") renderSearch();
  if (state.route === "favorites") renderFavorites();
  if (state.route === "manual") renderManual();

  document.documentElement.classList.toggle("app-search-page", appDirectoryMode && state.route === "search");

  // App only: slim header on protocol pages so the checklist starts higher up.
  document.documentElement.classList.toggle(
    "app-protocol-page",
    appDirectoryMode && state.route === "categories" && Boolean(app.querySelector(".manual-detail-page"))
  );

  if (phonePreviewMode) {
    applyAppShortSteps(app);
    removeAppAnaphylaxisConsiderations(app);
    if (state.route === "categories" && app.querySelector(".manual-detail-page")) {
      applyAppFlowChecklist(app);
      bindAppChoiceTrees(app);
      applyAppShortDescription(app);
    }
    removeAppScriptLines(app);
  }
  bindEmbolismChoices(app);
  bindProtocolCards(app);
  if (phonePreviewMode) {
    addSectionTabs(app);
    bindSectionLinks(app);
  }
  linkPhoneNumbers(app);
  if (phonePreviewMode && state.route === "categories") {
    applyAppShortTitle(app);
    standardizeAppSectionHeadings(app);
    moveAppDrugsTabSecond(app);
    alignAppTabRow(app);
    // Some tab rows are added a moment later (protocol-tabs.js), so fix them up again then.
    requestAnimationFrame(() => {
      moveAppDrugsTabSecond(app);
      alignAppTabRow(app);
    });
    setTimeout(() => {
      moveAppDrugsTabSecond(app);
      alignAppTabRow(app);
    }, 150);
  }

  app.querySelectorAll("[data-toggle-favorite]").forEach((element) => {
    element.addEventListener("click", () => {
      toggleFavoriteProtocol(element.dataset.toggleFavorite);
      render();
    });
  });

  app.querySelectorAll("[data-open-category]").forEach((element) => {
    element.addEventListener("click", () => {
      rememberCurrentLocation();
      state.selectedCategory = element.dataset.openCategory;
      state.route = "categories";
      state.categoryView = isPhoneLayout() ? "protocols" : "detail";
      if (!isPhoneLayout()) {
        const first = protocols.find((protocol) => protocol.category === state.selectedCategory);
        if (first) state.selectedProtocolId = first.id;
      }
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });

  app.querySelectorAll("[data-category-back]").forEach((element) => {
    element.addEventListener("click", () => {
      state.route = "categories";
      state.categoryView = element.dataset.categoryBack;
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });

  app.querySelectorAll("[data-history-back]").forEach((element) => {
    element.addEventListener("click", restorePreviousLocation);
  });

  app.querySelectorAll("[data-route]").forEach((element) => {
    element.addEventListener("click", () => {
      if (state.route !== element.dataset.route || (element.dataset.route === "categories" && state.categoryView !== "categories")) {
        rememberCurrentLocation();
      }
      state.route = element.dataset.route;
      if (state.route === "categories") state.categoryView = "categories";
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });

  updateMobileNav();
}

// App only: shorter STEPS for the cardiac checklists. Keeps the bold main steps
// word for word plus the key sub-points, doses and links to other checklists.
// The website keeps the full wording.
function appShortStepsLink(protocolId, label) {
  return `<button class="manual-case-link" type="button" data-open-protocol="${protocolId}">${label}</button>`;
}

function appShortStepsTabLink(tab, label) {
  return `<button class="manual-case-link" type="button" data-section-link="${escapeHtml(tab)}">${label}</button>`;
}

function appShortVfVtSteps(isPeds) {
  const step = (text) => `<div class="vfvt-step">${text.replace(/^(\d+)\s/, "$1. ")}</div>`;
  const chevron = (text) => `<div class="vfvt-chevron">${text}</div>`;
  const bullet = (text) => `<div class="vfvt-bullet">${text}</div>`;
  const sub = (text) => `<div class="vfvt-subbullet">${text}</div>`;
  const asystole = isPeds
    ? appShortStepsLink("pals-cardiac-arrest-asystole-pea", "CHKLST 6-Asystole/PEA")
    : appShortStepsLink("acls-cardiac-arrest-asystole-pea", "CHKLST 2-Asystole/PEA");
  return [
    step("1 Call for help and a code cart"),
    step("2 Put backboard under patient, supine"),
    step("3 Turn FiO<sub>2</sub> to 100%, turn off volatile anesthetics"),
    step("4 Start CPR – defibrillation – assessment cycle"),
    chevron(`Perform CPR: ${isPeds ? "100/min, 8" : "100-120/min, 10"} breaths/min`),
    chevron(`Defibrillate: ${isPeds ? "2-4 J/kg" : "200J"} biphasic, resume CPR immediately`),
    chevron(`Give epinephrine every 3-5 min (${appShortStepsTabLink("DRUGS", "doses")})`),
    chevron("Amiodarone for refractory VF/VT"),
    chevron("Assess every 2 minutes"),
    bullet(`Treat reversible causes (${appShortStepsTabLink("H&Ts", "Hs and Ts")})`),
    bullet("Check rhythm; if organized, check pulse"),
    isPeds ? sub("If VF/VT continues: repeat step 4, shock 4 J/kg") : sub("If VF/VT continues: restart step 4"),
    isPeds ? sub("Still VF/VT 2 min later: restart step 4, shock 4-10 J/kg") : "",
    sub(`If asystole/PEA: ${isPeds ? "" : "resume CPR, "}go to ${asystole}`)
  ].join("");
}

function appShortAsystoleSteps(isPeds) {
  const primary = (text) => `<div class="anaphylaxis-line primary">${text.replace(/^(\d+)\s/, "$1. ")}</div>`;
  const prompt = (text) => `<div class="anaphylaxis-line prompt">${text}</div>`;
  const action = (text) => `<div class="asystole-action">${text}</div>`;
  const bullet = (text) => `<div class="asystole-bullet">${text}</div>`;
  const deep = (text) => `<div class="asystole-deep asystole-followup">${text}</div>`;
  const vfvt = isPeds
    ? appShortStepsLink("pals-cardiac-arrest-vf-vt", "CHKLST 5-VF/VT")
    : appShortStepsLink("acls-cardiac-arrest-vf-vt", "CHKLST 1-VF/VT");
  return [
    primary("1 Call for help and a code cart"),
    prompt("Say: “High quality CPR”"),
    primary("2 Put backboard under patient, supine"),
    primary("3 Turn FiO<sub>2</sub> to 100%, turn off volatile anesthetics"),
    primary("4 Start CPR and assessment cycle"),
    action(`Perform CPR: 100-120/min, ${isPeds ? "8" : "10"} breaths/min`),
    isPeds ? bullet("Do not stop compressions for pulse check, use ETCO<sub>2</sub> for ROSC") : "",
    action(`Give epinephrine every 3-5 min (${appShortStepsTabLink("DRUGS", "DRUGS")})`),
    action("Assess every 2 minutes"),
    bullet("Check rhythm; if organized, check pulse"),
    deep(`If asystole/PEA continues: restart step 4, read ${appShortStepsTabLink("H&Ts", "H&Ts")}`),
    deep(`If VF/VT: resume CPR, go to ${vfvt}`)
  ].join("");
}

function appShortBradycardiaSteps(isPeds) {
  const primary = (text) => `<div class="anaphylaxis-line primary">${text.replace(/^(\d+)\s/, "$1. ")}</div>`;
  const prompt = (text) => `<div class="anaphylaxis-line prompt">${text}</div>`;
  const detail = (text) => `<div class="anaphylaxis-line prompt">${text}</div>`;
  return [
    primary("1 Call for help and a code cart"),
    primary("2 Turn FiO<sub>2</sub> to 100%, turn off volatile anesthetics"),
    prompt("Assess adequate ventilation/oxygenation"),
    primary(`3 Give atropine <span class="brady-inline-reference">(${appShortStepsTabLink("DRUGS", "DRUGS")})</span>`),
    primary("4 Stop surgical stimulation (if laparoscopy, desufflate)"),
    primary("5 If refractory to atropine"),
    detail(`${isPeds ? "Start epinephrine" : "Start epinephrine or dopamine infusion"} <span class="brady-inline-reference">(${appShortStepsTabLink("DRUGS", "DRUGS")})</span>`),
    `<div class="alternative-divider">-- or --</div>`,
    detail(`Start transcutaneous pacing <span class="brady-inline-reference">(${appShortStepsTabLink("PACING", "PACING")})</span>`),
    `<div class="anaphylaxis-subhead">Consider</div>`,
    prompt(`Drug-induced causes (beta-blockers, Ca chan blockers${isPeds ? "" : ", digoxin"})`)
  ].join("");
}

function appShortTachycardiaSteps(isPeds) {
  const primary = (text) => `<div class="anaphylaxis-line primary">${text.replace(/^(\d+)\s/, "$1. ")}</div>`;
  const prompt = (text) => `<div class="anaphylaxis-line prompt">${text}</div>`;
  const detail = (text) => `<div class="anaphylaxis-line prompt">${text}</div>`;
  return [
    primary("1 Call for help and a code cart"),
    primary("2 Turn FiO<sub>2</sub> to 100%, turn off volatile anesthetics"),
    primary("3 Analyze rhythm"),
    isPeds
      ? prompt(`If no pulse: go to ${appShortStepsLink("pals-cardiac-arrest-asystole-pea", "CHKLST 6-Asystole/PEA")}`)
      : prompt(`If wide complex, irregular: treat as VF, go to ${appShortStepsLink("acls-cardiac-arrest-vf-vt", "CHKLST 1-VF/VT")}`),
    isPeds ? prompt(`If pulse: see ${appShortStepsTabLink("TREATMENT", "treatment")}`) : "",
    prompt("Otherwise continue to step 4"),
    primary("4 Prepare for immediate synchronized cardioversion"),
    detail("Sedate conscious patients unless rapid deterioration"),
    detail("DEFIB mode, electrodes on chest, press SYNC"),
    detail("Confirm SYNC spike on each R-wave"),
    primary(`5 Cardiovert at appropriate energy level <span class="tachy-inline-reference">(${appShortStepsTabLink("CARDIOVERT", "energy levels")})</span>`),
    detail("Begin at lowest; increase if tachycardia persists"),
    detail("Press SYNC again after each shock")
  ].join("");
}

// App only: short checklists in place of the flowcharts on Fire, Loss of power,
// Oxygen loss, Workplace violence and Evacuation. Same look as the cardiac STEPS.
// The website keeps the full flowcharts.
function appFlowChecklist(id) {
  const primary = (text) => `<div class="anaphylaxis-line primary">${text.replace(/^(\d+)\s/, "$1. ")}</div>`;
  const prompt = (text) => `<div class="anaphylaxis-line prompt">${text}</div>`;
  const detail = (text) => `<div class="anaphylaxis-line detail">${text}</div>`;
  const warn = (text) => `<div class="anaphylaxis-line prompt app-flow-warning">${text}</div>`;
  const lists = {
    "fire-airway-or-surroundings": [
      primary("1 Call for help, call 911 and call Code Red"),
      primary("2 Obtain fire extinguisher, if needed"),
      primary("3 If AIRWAY fire"),
      prompt("Shut off gases, disconnect ventilator, remove ETT"),
      prompt("Pour saline into airway"),
      prompt("Ventilate with self-inflating bag on room air"),
      prompt(`Can't ventilate: go to ${appShortStepsLink("difficult-airway", "CHKLST 14-DIFFICULT AIRWAY")}`),
      primary("4 If NON-AIRWAY fire"),
      prompt("Remove drapes and all flammable material"),
      prompt("Put out with saline or saline-soaked gauze"),
      warn("Do NOT use alcohol solutions or liquid on live electrical items"),
      primary("5 Fire persists after 1 attempt"),
      prompt("Use fire extinguisher (safe in wounds)"),
      prompt("Still burning: evacuate patient, close OR door, turn OFF OR gas"),
      primary("6 After fire is out"),
      prompt("Avoid N<sub>2</sub>O, minimize FiO<sub>2</sub>"),
      prompt("Check for secondary fire (drapes, towels)"),
      prompt("Check airway for injury; consider bronchoscopy"),
      prompt("Save involved materials/devices for review")
    ],
    "loss-of-power": [
      primary("1 Call for help"),
      prompt("Activate: “Facility Power Failure Policy”"),
      primary("2 Call facility administrator"),
      prompt("Make sure backup generator is on"),
      primary("3 Get flashlights and walkie-talkies"),
      primary("4 PAUSE surgery and tell the team"),
      primary("5 Check outlets and plugs"),
      prompt("Mission-critical machines use RED outlets; if dead, try a normal outlet"),
      primary("6 Ventilator on?"),
      prompt("YES: switch to 100% O<sub>2</sub>"),
      prompt("NO: ventilate manually; get external O<sub>2</sub> (pipeline, machine, cylinder)"),
      primary("7 Backup generator on?"),
      prompt("YES: decide with surgeon if safe to proceed"),
      prompt("NO: keep ABCs and anesthesia/sedation going"),
      `<ul class="power-backup-sublist">
        <li>Portable pulse ox, manual BP</li>
        <li>Machine battery 30–60 min; avoid desflurane</li>
        <li>Paper record; no automated drug dispensing</li>
      </ul>`
    ],
    "loss-of-oxygen": [
      primary("1 Call for help"),
      primary("2 ABCs"),
      prompt("Airway patent, breathing, circulating well?"),
      primary(`3 Power loss? Go to ${appShortStepsLink("loss-of-power", "CHKLST 11-POWER LOSS")}`),
      primary("4 Otherwise: gas contamination or low pressure (<30 psi)"),
      prompt("Ventilate manually with room air, if necessary"),
      prompt("Get backup O<sub>2</sub> cylinder"),
      prompt("Contamination: disconnect pipeline from wall"),
      prompt("Low pressure: search for source of failure"),
      prompt("Monitor vitals")
    ],
    "workplace-violence": [
      primary("1 De-escalate"),
      prompt("Approach at a 45-degree angle, palms up"),
      prompt("Give your name, ask theirs, say why you're there"),
      prompt("Know your escape route"),
      primary("2 Call 911 when safe to do so"),
      primary("3 Weapon or active threat: Run, Hide, Fight"),
      prompt("<b>Run</b> if not directly caring for a patient; leave belongings, hands visible"),
      prompt("<b>Hide</b> if you can't run: block and lock the door, silence phones"),
      prompt("<b>Fight</b> only as a last resort, together if possible")
    ],
    "difficult-airway": [
      primary("1 Call for help and a code cart"),
      primary("2 Call for airway cart and video laryngoscope"),
      primary("3 Turn FiO<sub>2</sub> to 100%, bag mask ventilate"),
      primary("4 Confirm adequate ventilation"),
      appDifficultAirwayTree()
    ],
    "transfer-of-care-mh-patient": [
      primary("1. Recognize suspected MH"),
      prompt("Designated person calls 911: “Immediate Arrest Situation”"),
      prompt("MHAUS MH Hotline: <b>1.800.MH.HYPER (644.9737)</b>, 24/7"),
      primary("2. Stop triggering agents, start treatment"),
      prompt("Dantrolene 2.5 mg/kg IV immediately"),
      prompt(`Go to ${appShortStepsLink("mh-adult-ped-dosing", "CHKLST 24-MH")}`),
      primary("3. Emergency transfer is mandatory"),
      warn("Do not delay transfer!"),
      prompt("Send vitals, temperature, ETCO<sub>2</sub> trends, electrolytes, ECG"),
      primary("4. Notify receiving facility (RHCF)"),
      prompt("Anesthesia provider and receiving physician plan post-resuscitation care")
    ],
    "transfer-of-care-non-mh-patient": [
      primary("1. Recognize signs of an emergency"),
      primary("2. Initiate Facility Transfer Protocol"),
      primary("3. Designated person calls 911"),
      primary("4. OBA anesthesia provider stays primary provider"),
      primary("5. Implement emergent transfer plan"),
      prompt("Send vitals, temperature, ETCO<sub>2</sub> trends, labs, ECG"),
      primary("6. Notify receiving facility (RHCF)")
    ],
    evacuation: [
      primary("1 Call for help"),
      prompt("Activate: “Facility Evacuation Policy”"),
      primary("2 Have designated person call 911"),
      primary("3 Secure airway and ventilation"),
      prompt("Check vitals; attach portable monitor if time"),
      primary("4 Review available resources in the OR"),
      primary("5 Open communication with receiving facility (RHCF)"),
      prompt("Make sure transport team can monitor patient"),
      primary("6 Prepare to evacuate"),
      prompt("Bring medications, airway equipment, extra IV")
    ]
  };
  return lists[id] ? lists[id].join("") : "";
}

// App only: Difficult airway after step 4 is a decision tree. Tap "Adequate" or
// "NOT adequate" and only the matching section opens; re-check questions follow.
function appDifficultAirwayTree() {
  const primary = (text) => `<div class="anaphylaxis-line primary">${text}</div>`;
  const prompt = (text) => `<div class="anaphylaxis-line prompt">${text}</div>`;
  const warn = (text) => `<div class="anaphylaxis-line prompt app-flow-warning">${text}</div>`;
  const choice = (question, yesLabel, noLabel, yesBranch, noBranch) => `
    <div class="app-choice">
      <div class="app-choice-q">${question}</div>
      <button type="button" class="app-choice-yes">${yesLabel}</button>
      <button type="button" class="app-choice-no">${noLabel}</button>
      <div class="app-branch app-branch-yes" hidden>${yesBranch}</div>
      <div class="app-branch app-branch-no" hidden>${noBranch}</div>
    </div>`;
  const secure = [
    primary("If ventilation adequate: secure the airway"),
    prompt("Video laryngoscope, LMA (alone or as conduit to intubation), fiberoptic"),
    prompt("Different blade or intubating stylet"),
    prompt("Or wake patient: awake intubation, regional/local, or cancel case")
  ].join("");
  const surgical = [
    primary("Still NOT adequate"),
    prompt("<b>Surgical airway</b>"),
    warn("Mandatory transfer")
  ].join("");
  const supraglottic = [
    primary("If still NOT adequate"),
    prompt("Place LMA/supraglottic device or try video laryngoscope intubation"),
    prompt("Consider trach (if available): prep neck, call code airway (tracheostomy kit, surgeon)"),
    choice("Re-check ventilation", "Adequate", "Still NOT adequate", secure, surgical)
  ].join("");
  const optimize = [
    primary("If ventilation NOT adequate"),
    prompt("<b>Optimize:</b> reposition, oral/nasal airway, two-handed mask"),
    prompt("<b>Check equipment:</b> 100% O<sub>2</sub>, capnography, circuit integrity"),
    choice("Re-check ventilation", "Adequate", "Still NOT adequate", secure, supraglottic)
  ].join("");
  return choice("Is ventilation adequate?", "Adequate", "NOT adequate", secure, optimize);
}

function bindAppChoiceTrees(root) {
  root.querySelectorAll(".app-choice").forEach((box) => {
    const yes = box.querySelector(":scope > .app-choice-yes");
    const no = box.querySelector(":scope > .app-choice-no");
    const yesBranch = box.querySelector(":scope > .app-branch-yes");
    const noBranch = box.querySelector(":scope > .app-branch-no");
    const closeBelow = (branch) => {
      branch.hidden = true;
      branch.querySelectorAll(".app-choice-yes, .app-choice-no").forEach((button) => button.classList.remove("on"));
      branch.querySelectorAll(".app-branch").forEach((inner) => { inner.hidden = true; });
    };
    const pick = (button, branch) => {
      const turningOn = !button.classList.contains("on");
      [yes, no].forEach((other) => { other.classList.remove("on"); other.setAttribute("aria-pressed", "false"); });
      closeBelow(yesBranch);
      closeBelow(noBranch);
      if (turningOn) {
        button.classList.add("on");
        button.setAttribute("aria-pressed", "true");
        branch.hidden = false;
      }
    };
    yes.addEventListener("click", () => pick(yes, yesBranch));
    no.addEventListener("click", () => pick(no, noBranch));
  });
}

function applyAppFlowChecklist(root) {
  const id = state.selectedProtocolId;
  const html = appFlowChecklist(id);
  const wrap = root.querySelector(".manual-detail-page > :last-child > :nth-child(2)");
  if (!html || !wrap) return;
  const sheet = wrap.querySelector(":scope > .anaphylaxis-sheet") || wrap;
  const header = sheet.querySelector(":scope > header, :scope > .vfvt-context-header, :scope > .anaphylaxis-header");
  [...sheet.children].filter((child) => child !== header).forEach((child) => child.remove());
  sheet.insertAdjacentHTML("beforeend", `
    <div class="app-flow-checklist ${["fire-airway-or-surroundings", "evacuation", "loss-of-power", "loss-of-oxygen", "workplace-violence"].includes(id) ? "emergency-protocol-checklist" : ""}" data-protocol-id="${escapeHtml(id)}">
      <div class="anaphylaxis-start-badge">START</div>
      <div class="anaphylaxis-main-box"><div class="anaphylaxis-checklist">${html}</div></div>
    </div>`);
}

// Difficult airway "Consider" box, shown on its own CONSIDER tab.
function appDifficultAirwayConsider() {
  const line = (text) => `<div class="anaphylaxis-line prompt">${text}</div>`;
  return `
    <section class="section-card section-reference app-flow-consider">
      <div class="section-header">Consider (once ventilation is adequate)</div>
      <div class="anaphylaxis-checklist app-flow-consider-body">
        <div class="anaphylaxis-line primary">Awakening patient or other means to secure airway:</div>
        ${["LMA or face mask for duration of operation", "Video laryngoscope", "LMA as conduit to intubation", "Spontaneous ventilation", "Different blades", "Intubating stylet", "Light wand", "Fiberoptic intubation", "Retrograde intubation", "Blind oral/nasal intubation"].map(line).join("")}
        <div class="anaphylaxis-line primary">If awakening patient, try:</div>
        ${["Awake intubation", "Regional or local for procedure", "Canceling the case"].map(line).join("")}
      </div>
    </section>`;
}

// App only: shorter descriptions under the protocol title (about 2 lines on a phone).
const APP_SHORT_DESCRIPTIONS = {
  "acls-bradycardia-unstable": "HR < 50 with hypotension, heart failure, chest pain or altered mental status",
  "acls-tachycardia-unstable": "Tachycardia with hypotension, chest pain or altered mental status",
  "fire-airway-or-surroundings": "Odor, smoke or flash on the patient, drapes or airway",
  "allergies-anaphylaxis": "Hypotension, high airway pressure, bronchospasm, urticaria",
  "embolism-fat-venous-pulmonary": "Drop in ETCO<sub>2</sub> and O<sub>2</sub> saturation, hypotension",
  "last-adult-ped-dosing": "Neuro changes or cardiovascular instability after local anesthetic",
  "mh-adult-ped-dosing": "Rising ETCO<sub>2</sub>, tachycardia, masseter spasm. Hyperthermia is LATE",
  "spinal-anesthesia-adverse-events": "Hypotension, bradycardia, weak breathing or hand tingling after spinal",
  aspiration: "Gastric or oropharyngeal contents inhaled into the airway",
  "failure-or-malfunction-of-cied": "Battery depletion, reset, pacemaker arrhythmia or loss of capture",
  "postoperative-airway-problem": "Signs of airway obstruction after surgery",
  "transfer-of-care-mh-patient": "Rising ETCO<sub>2</sub>, tachycardia, masseter spasm. Hyperthermia is LATE",
  "transfer-of-care-non-mh-patient": "Cardiopulmonary emergency or care beyond this facility's ability"
};

function applyAppShortDescription(root) {
  const text = APP_SHORT_DESCRIPTIONS[state.selectedProtocolId];
  // The page title is the first h2 in the protocol content (not the hidden sidebar heading).
  const title = root.querySelector(".manual-detail-page > :last-child h2");
  const description = title?.parentElement.querySelector(":scope > p");
  if (text && description) description.innerHTML = text;
}

function applyAppShortSteps(root) {
  if (state.route !== "categories" || !root.querySelector(".manual-detail-page")) return;
  const id = state.selectedProtocolId;
  const isPeds = id.startsWith("pals-");
  if (/cardiac-arrest-vf-vt$/.test(id)) {
    const list = root.querySelector(".vfvt-checklist");
    if (list) list.innerHTML = appShortVfVtSteps(isPeds);
  } else if (/cardiac-arrest-asystole-pea$/.test(id)) {
    const list = root.querySelector(".asystole-checklist");
    if (list) list.innerHTML = appShortAsystoleSteps(isPeds);
  } else if (/bradycardia-unstable$/.test(id)) {
    const box = root.querySelector(".bradycardia-sheet .anaphylaxis-main-box");
    if (box) box.innerHTML = `<div class="anaphylaxis-checklist">${appShortBradycardiaSteps(isPeds)}</div>`;
  } else if (/tachycardia-unstable$/.test(id)) {
    const box = root.querySelector(".tachycardia-sheet .anaphylaxis-main-box");
    if (box) box.innerHTML = `<div class="anaphylaxis-checklist tachy-checklist">${appShortTachycardiaSteps(isPeds)}</div>`;
  }
  if (isPeds) {
    root.querySelector(".vfvt-checklist, .asystole-checklist, .anaphylaxis-main-box .anaphylaxis-checklist")?.classList.add("pals-steps-checklist");
  }
}

// App only: drop the "Ask: Who will be the crisis manager?" and
// "Call: Initiate Transfer Protocol" lines from every protocol.
const APP_REMOVED_LINES = /^(Ask:\s*“Who will be the crisis manager(”\?|\?”)|Call:\s*“Initiate Transfer Protocol”)$/;

function removeAppScriptLines(root) {
  const page = root.querySelector(".manual-detail-page");
  if (!page) return;
  [...page.querySelectorAll("*")]
    .filter((element) => APP_REMOVED_LINES.test(element.textContent.trim().replace(/\s+/g, " ")))
    .filter((element) => !APP_REMOVED_LINES.test(element.parentElement?.textContent.trim().replace(/\s+/g, " ") || ""))
    .forEach((element) => element.remove());
}

// App only: Anaphylaxis drops its "Additional Considerations" block from STEPS.
function removeAppAnaphylaxisConsiderations(root) {
  if (state.selectedProtocolId !== "allergies-anaphylaxis") return;
  root.querySelector(".anaphylaxis-sheet")?.classList.add("anaphylaxis-consistent-type");
  const checklist = root.querySelector(".anaphylaxis-main-box .anaphylaxis-checklist");
  checklist?.classList.add("anaphylaxis-response-checklist");
  checklist?.querySelectorAll(".anaphylaxis-line.primary").forEach((row) => {
    const label = row.classList.contains("fluid-bolus-step") ? row.firstElementChild : row;
    const text = [...label.childNodes].find((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
    if (text) text.textContent = text.textContent.replace(/^(\s*\d+)\s+/, "$1. ");
  });
  const heading = [...root.querySelectorAll(".anaphylaxis-main-box .anaphylaxis-subhead")]
    .find((element) => element.textContent.trim() === "Additional Considerations");
  if (!heading) return;
  let next = heading.nextElementSibling;
  while (next && !next.classList.contains("primary") && !next.classList.contains("anaphylaxis-subhead")) {
    const following = next.nextElementSibling;
    next.remove();
    next = following;
  }
  heading.remove();
}

// App only: shorter titles for the 4 protocols whose titles wrap to 2-3 lines,
// so every tab row can sit at the same spot.
const APP_SHORT_TITLES = {
  "postoperative-airway-problem": "Postoperative Airway Problem",
  "failure-or-malfunction-of-cied": "Failure or Malfunction of CIED",
  "mental-status-change-postoperative-cognitive-dysfunction": "Mental Status Change",
  "embolism-fat-venous-pulmonary": "Embolism",
  "hypotension-adult-ped-dosing": "Hypotension",
  "spinal-anesthesia-adverse-events": "Spinal Anesthesia Events"
};

function applyAppShortTitle(root) {
  const title = APP_SHORT_TITLES[state.selectedProtocolId];
  const heading = root.querySelector(".manual-detail-page > :last-child h2");
  if (title && heading) heading.textContent = title;
}

// App only: the drugs tab (DRUGS, or "Rx") always sits right after the first tab.
function moveAppDrugsTabSecond(root) {
  const bar = [...root.querySelectorAll(".section-tabs, .protocol-section-tabs")].find((element) => element.offsetParent);
  if (!bar) return;
  const buttons = [...bar.querySelectorAll("button")];
  const drugs = buttons.find((button) => /^(drugs|rx)$/i.test(button.textContent.trim()));
  if (!drugs || buttons.indexOf(drugs) <= 1) return;
  buttons[0].after(drugs);
}

// App only: the tab row starts the same distance below the Back/Favorite buttons
// on every protocol. Shorter title areas get extra space under the description.
const APP_TAB_ROW_OFFSET = 105;

function alignAppTabRow(root) {
  const bar = [...root.querySelectorAll(".section-tabs, .protocol-section-tabs")].find((element) => element.offsetParent);
  const toolbar = root.querySelector(".protocol-navigation-toolbar");
  const heading = root.querySelector(".manual-detail-page > :last-child h2");
  const header = heading?.closest("header, .anaphylaxis-header, .vfvt-context-header");
  if (!bar || !toolbar || !header) return;
  if (header.dataset.basePaddingBottom === undefined) {
    header.dataset.basePaddingBottom = String(parseFloat(getComputedStyle(header).paddingBottom) || 0);
  }
  const base = Number(header.dataset.basePaddingBottom);
  header.style.paddingBottom = `${base}px`;
  const extra = APP_TAB_ROW_OFFSET - (bar.getBoundingClientRect().top - toolbar.getBoundingClientRect().bottom);
  if (extra > 0) header.style.paddingBottom = `${base + extra}px`;
}

// Phone numbers on protocol pages become tap-to-call links (911, MH hotline,
// CIED manufacturer support lines, ...).
const PHONE_LINK_PATTERN = /1\.800\.MH\.HYPER \(644\.9737\)|\b1[.-]800[.-]\d{3}[.-]\d{4}\b|\b800[.-]\d{3}[.-]\d{4}\b|\b911\b/g;

function phoneLinkHref(text) {
  if (/MH\.HYPER/.test(text)) return "tel:+18006449737";
  const digits = text.replace(/\D/g, "");
  if (digits === "911") return "tel:911";
  return `tel:+${digits.length === 10 ? `1${digits}` : digits}`;
}

function linkPhoneNumbers(root) {
  const page = root.querySelector(".manual-detail-page > :last-child");
  if (!page) return;
  const walker = document.createTreeWalker(page, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) => node.parentElement.closest("a, button, script, style")
      ? NodeFilter.FILTER_REJECT
      : NodeFilter.FILTER_ACCEPT
  });
  const textNodes = [];
  while (walker.nextNode()) {
    PHONE_LINK_PATTERN.lastIndex = 0;
    if (PHONE_LINK_PATTERN.test(walker.currentNode.nodeValue)) textNodes.push(walker.currentNode);
  }
  textNodes.forEach((node) => {
    const fragment = document.createDocumentFragment();
    let last = 0;
    node.nodeValue.replace(PHONE_LINK_PATTERN, (match, offset) => {
      fragment.append(node.nodeValue.slice(last, offset));
      const link = document.createElement("a");
      link.className = "tel-link";
      link.href = phoneLinkHref(match);
      link.textContent = match;
      fragment.append(link);
      last = offset + match.length;
      return match;
    });
    fragment.append(node.nodeValue.slice(last));
    node.replaceWith(fragment);
  });
}

// Links inside STEPS that jump to another tab on the same page (e.g. "doses" -> DRUGS).
function bindSectionLinks(root) {
  root.querySelectorAll("[data-section-link]").forEach((link) => {
    link.addEventListener("click", () => {
      const bar = root.querySelector(".section-tabs");
      const tab = bar && [...bar.querySelectorAll(".section-tab")].find((button) => button.textContent === link.dataset.sectionLink);
      if (!tab) return;
      tab.click();
      bar.scrollIntoView({ block: "start", behavior: "smooth" });
    });
  });
}

// App only: split the cardiac arrest, bradycardia and tachycardia checklists into
// tabs (STEPS, DRUGS, ...) so each box gets its own screen instead of one long page.
const sectionTabLabels = [
  ["postop-diff-box", "DDx"],
  ["cied-support-table", "SUPPORT"],
  ["vfvt-drugs", "DRUGS"],
  ["section-drug", "DRUGS"],
  ["pals-brady-drug-card", "DRUGS"],
  ["pals-heart-rate-card", "HR"],
  ["pals-treatment-card", "TREATMENT"],
  ["vfvt-defib", "DEFIB"],
  ["vfvt-causes", "H&Ts"],
  ["anaphylaxis-reference-table", "H&Ts"],
  ["vfvt-during", "CPR"],
  ["asystole-during-card", "CPR"],
  ["brady-pacing-box", "PACING"],
  ["tachy-energy-card", "CARDIOVERT"],
  ["anaphylaxis-critical", "CRITICAL"],
  ["brady-during-card", "RESUS"],
  ["tachy-during-card", "RESUS"],
];

function getSectionTabLabel(panel) {
  if (panel.classList.contains("mh-transfer-step")) {
    const heading = panel.querySelector("h3")?.textContent || "";
    if (/Discontinue/.test(heading)) return "TREAT";
    if (/Implement/.test(heading)) return "PLAN";
    if (/Notify/.test(heading)) return "RHCF";
  }
  if (state.selectedProtocolId === "failure-or-malfunction-of-cied") {
    if (panel.classList.contains("anaphylaxis-causes-card")) return "CAUSES";
    if (panel.querySelector(".section-header")?.textContent.trim().toLowerCase() === "essential information for surgical team") return "INFO";
  }
  const additionalLabels = [["mh-followup", "CARE"], ["mh-trigger-box", "TRIG"], ["mh-dose-box", "DRUGS"], ["mh-differential", "DDX"], ["spinal-treatment", "TREAT"], ["spinal-diff-box", "DDx"], ["spinal-dose-box", "DRUGS"]];
  const additionalLabel = additionalLabels.find(([className]) => panel.classList.contains(className));
  if (additionalLabel) return additionalLabel[1];
  const mentalLabels = [["labs", "LABS"], ["stroke", "STROKE"], ["mental-drugs", "DRUGS"], ["mental-critical", "CRITICAL"], ["mental-reversible", "DDX"]];
  const mentalLabel = mentalLabels.find(([className]) => panel.classList.contains(className));
  if (mentalLabel) return mentalLabel[1];
  if (panel.classList.contains("last-therapy")) return "LIPID";
  if (panel.classList.contains("last-dose-box")) return panel.classList.contains("adult") ? "ADULT" : "PEDS";
  const match = sectionTabLabels.find(([className]) => panel.classList.contains(className));
  if (match) return match[1];
  const heading = panel.querySelector("h3, h4");
  return (heading?.textContent.trim().split(/\s+/)[0] || "MORE").toUpperCase();
}

function addAccessSectionTabs(root) {
  const sheet = root.querySelector(".anaphylaxis-sheet");
  const checklist = sheet?.querySelector(".anaphylaxis-checklist");
  const body = sheet?.querySelector(".anaphylaxis-grid");
  if (!checklist || !body) return;
  const definitions = [
    { start: 1, label: "STEPS", name: "Call for help and communicate" },
    { start: 3, label: "CHECK", name: "Check lines" },
    { start: 4, label: "IV", name: "Re-establish access" },
    { start: 5, label: "ALT", name: "If unable to establish access" },
    { start: 6, label: "SECURE", name: "Secure IV" }
  ];
  const rows = [...checklist.children];
  const panels = definitions.map(() => document.createElement("div"));
  const badge = sheet.querySelector(".anaphylaxis-start-badge");
  if (badge) panels[0].appendChild(badge);
  let activePanel = 0;
  rows.forEach((row) => {
    if (row.classList.contains("primary")) {
      const number = Number.parseInt(row.textContent.trim(), 10);
      const index = definitions.findIndex((definition) => definition.start === number);
      if (index !== -1) activePanel = index;
    }
    panels[activePanel].appendChild(row);
  });
  panels.forEach((panel) => checklist.appendChild(panel));
  const bar = document.createElement("nav");
  bar.className = "section-tabs";
  bar.setAttribute("aria-label", "Loss of access sections");
  const buttons = definitions.map((definition, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "section-tab";
    button.textContent = definition.label;
    button.title = definition.name;
    button.setAttribute("aria-label", definition.label + ": " + definition.name);
    button.addEventListener("click", () => showTab(index));
    bar.appendChild(button);
    return button;
  });
  function showTab(index) {
    panels.forEach((panel, panelIndex) => panel.classList.toggle("section-tab-hidden", panelIndex !== index));
    buttons.forEach((button, buttonIndex) => {
      button.classList.toggle("active", buttonIndex === index);
      button.setAttribute("aria-pressed", String(buttonIndex === index));
    });
  }
  body.parentElement.insertBefore(bar, body);
  body.classList.add("has-section-tabs");
  showTab(0);
}

// App only: same section tabs for Anaphylaxis, Embolism, Hemorrhage, Hypercapnia
// and Hypotension. STEPS shows the main checklist; each side box gets its own tab.
const SIMPLE_SECTION_TAB_PAGES = {
  "allergies-anaphylaxis": {
    body: ".anaphylaxis-grid",
    steps: [".anaphylaxis-start-badge", ".anaphylaxis-main-box"],
    panels: [
      [".anaphylaxis-side .anaphylaxis-drug-card", "ADULT", /ADULT/],
      [".anaphylaxis-side .anaphylaxis-drug-card", "PEDS", /PEDS/],
      [".anaphylaxis-side .anaphylaxis-causes-card", "CAUSES"],
      [".anaphylaxis-main .anaphylaxis-critical", "CRITICAL"]
    ]
  },
  "embolism-fat-venous-pulmonary": {
    body: ".embolism-layout",
    steps: [".embolism-main"],
    panels: [[".embolism-side .vfvt-drugs", "DRUGS"], [".embolism-side .embolism-critical-panel", "CRITICAL"]]
  },
  hemorrhage: {
    body: ".anaphylaxis-grid",
    steps: [".anaphylaxis-start-badge", ".anaphylaxis-main-box"],
    panels: [[".anaphylaxis-side .hemorrhage-hospital-box", "SUGGESTIONS FOR HOSPITAL"]]
  },
  hypercapnia: {
    body: ".hypercapnia-layout",
    steps: [".hypercapnia-algorithm"],
    panels: [[".hypercapnia-differential", "DDX"]]
  },
  "hypotension-adult-ped-dosing": {
    body: ".hypotension-layout",
    steps: [".hypotension-main"],
    panels: [
      [".hypotension-dose-box.adult", "ADULT"],
      [".hypotension-dose-box.peds", "PEDS"],
      [".hypotension-bp-box", "BP"],
      [".hypotension-differential", "DDx"]
    ]
  }
};

function addSimpleSectionTabs(root) {
  const config = SIMPLE_SECTION_TAB_PAGES[state.selectedProtocolId];
  if (!config) return false;
  const body = root.querySelector(config.body);
  if (!body) return true;
  const steps = config.steps.map((selector) => body.querySelector(selector)).filter(Boolean);
  const tabs = [{ label: "STEPS", parts: steps }];
  config.panels.forEach(([selector, label, textMatch]) => {
    const panel = [...body.querySelectorAll(selector)].find((element) => !textMatch || textMatch.test(element.textContent));
    if (panel) tabs.push({ label, parts: [panel] });
  });
  if (!steps.length || tabs.length < 2) return true;

  // Tabs replace the collapsible boxes, so open any that were collapsible.
  body.querySelectorAll("details.app-collapsible").forEach((details) => {
    details.open = true;
    details.querySelector("summary")?.addEventListener("click", (event) => event.preventDefault());
  });

  const bar = document.createElement("nav");
  bar.className = `section-tabs${tabs.length > 5 ? " section-tabs-compact" : ""}`;
  bar.setAttribute("aria-label", "Checklist sections");
  bar.innerHTML = tabs
    .map((tab, index) => `<button class="section-tab" type="button" data-section-tab="${index}">${escapeHtml(tab.label)}</button>`)
    .join("");
  body.parentElement.insertBefore(bar, body);
  body.classList.add("has-section-tabs", "simple-section-tabs");

  const allParts = tabs.flatMap((tab) => tab.parts);
  const showTab = (index) => {
    allParts.forEach((part) => part.classList.add("section-tab-hidden"));
    tabs[index].parts.forEach((part) => part.classList.remove("section-tab-hidden"));
    // Hide any column or wrapper that holds nothing from the chosen tab.
    [...body.children].forEach((column) => {
      const holdsActive = tabs[index].parts.some((part) => part === column || column.contains(part));
      const holdsTabbed = allParts.some((part) => part === column || column.contains(part));
      if (holdsTabbed) column.classList.toggle("section-tab-hidden", !holdsActive);
    });
    tabs[index].parts.forEach((part) => {
      for (let parent = part.parentElement; parent && parent !== body; parent = parent.parentElement) {
        parent.classList.remove("section-tab-hidden");
      }
    });
    // Match by each button's own tab number (buttons can be reordered, e.g. DRUGS moved second).
    bar.querySelectorAll(".section-tab").forEach((button) => {
      const active = Number(button.dataset.sectionTab) === index;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
  };
  bar.querySelectorAll(".section-tab").forEach((button) => {
    button.addEventListener("click", () => showTab(Number(button.dataset.sectionTab)));
  });
  showTab(0);
  return true;
}

function addTransferFlowTabs(root) {
  const body = root.querySelector(".mh-transfer-sheet .app-flow-checklist");
  const checklist = body?.querySelector(".anaphylaxis-checklist");
  if (!body || !checklist) return false;
  const isMh = state.selectedProtocolId === "transfer-of-care-mh-patient";
  const definitions = isMh
    ? [{start:1,label:"STEPS"},{start:2,label:"TREAT"},{start:3,label:"PLAN"},{start:4,label:"RHCF"}]
    : [{start:1,label:"STEPS"},{start:5,label:"PLAN"},{start:6,label:"RHCF"}];
  const panels = definitions.map(() => document.createElement("div"));
  const badge = body.querySelector(".anaphylaxis-start-badge");
  if (badge) panels[0].appendChild(badge);
  let active = 0;
  [...checklist.children].forEach((row) => {
    if (row.classList.contains("primary")) {
      const index = definitions.findIndex((definition) => definition.start === Number.parseInt(row.textContent.trim(), 10));
      if (index !== -1) active = index;
    }
    panels[active].appendChild(row);
  });
  panels.forEach((panel) => checklist.appendChild(panel));
  const bar = document.createElement("nav");
  bar.className = "section-tabs";
  bar.setAttribute("aria-label", "Transfer sections");
  const show = (index) => {
    panels.forEach((panel, i) => panel.classList.toggle("section-tab-hidden", i !== index));
    [...bar.children].forEach((button, i) => {
      button.classList.toggle("active", i === index);
      button.setAttribute("aria-pressed", String(i === index));
    });
  };
  definitions.forEach((definition, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "section-tab";
    button.textContent = definition.label;
    button.addEventListener("click", () => show(index));
    bar.appendChild(button);
  });
  body.parentElement.insertBefore(bar, body);
  show(0);
  return true;
}

function addSectionTabs(root) {
  if (state.selectedProtocolId === "failure-or-malfunction-of-cied") {
    const ciedSheet = root.querySelector(".anaphylaxis-sheet");
    ciedSheet?.classList.add("cied-compact-sheet");
    ciedSheet?.querySelectorAll(".section-card").forEach(panel => {
      if (panel.querySelector(".section-header")?.textContent.trim().toLowerCase() === "essential information for surgical team") {
        panel.classList.add("cied-information-table");
      }
    });
    ciedSheet?.querySelectorAll(".anaphylaxis-causes-card").forEach(panel => panel.remove());
    ciedSheet?.querySelectorAll(".anaphylaxis-checklist .anaphylaxis-line.primary").forEach((row) => {
      const first = row.firstChild;
      if (!first || first.nodeType !== Node.TEXT_NODE) return;
      const match = first.textContent.match(/^(\s*)(\d+)(\s+)/);
      if (!match) return;
      first.textContent = first.textContent.slice(match[0].length);
      const number = document.createElement("span");
      number.className = "cied-step-number";
      number.textContent = `${match[2]}.`;
      const text = document.createElement("span");
      text.className = "cied-step-text";
      while (row.firstChild) text.appendChild(row.firstChild);
      row.append(number, document.createTextNode(" "), text);
    });
  }

  // The two transfer-of-care pages are one-screen checklists, so no tabs (Justin's call).
  if (/^transfer-of-care-/.test(state.selectedProtocolId)) return;
  // Loss of access is short enough to read on one screen, so no tabs either.
  if (state.selectedProtocolId === "loss-of-access") return;
  if (addSimpleSectionTabs(root)) return;
  const sheet = state.selectedProtocolId === "failure-or-malfunction-of-cied"
    ? root.querySelector(".anaphylaxis-sheet")
    : root.querySelector(".vfvt-sheet, .asystole-sheet, .bradycardia-sheet, .tachycardia-sheet, .last-sheet, .mental-sheet, .mh-sheet, .spinal-sheet, .aspiration-sheet, .postop-sheet, .mh-transfer-sheet");
  if (!sheet) return;

  const isVfvt = sheet.classList.contains("vfvt-sheet");
  const isLast = sheet.classList.contains("last-sheet");
  const isMental = sheet.classList.contains("mental-sheet");
  const isMh = sheet.classList.contains("mh-sheet");
  const isSpinal = sheet.classList.contains("spinal-sheet");
  const isAspiration = sheet.classList.contains("aspiration-sheet");
  const isPostop = sheet.classList.contains("postop-sheet");
  const isTransfer = sheet.classList.contains("mh-transfer-sheet");
  const body = isVfvt ? sheet : sheet.querySelector(isTransfer ? ".mh-transfer-grid" : isPostop ? ".postop-layout" : isAspiration ? ".aspiration-layout" : isMh ? ".mh-layout" : isSpinal ? ".spinal-layout" : isMental ? ".mental-layout" : isLast ? ".last-layout" : ".anaphylaxis-grid");
  const columns = isTransfer
    ? [...sheet.querySelectorAll(".mh-transfer-column")]
    : isPostop
    ? [sheet.querySelector(".postop-left"), sheet.querySelector(".postop-diff-box"), sheet.querySelector(".postop-side")]
    : isAspiration
    ? [body]
    : isMh
    ? [sheet.querySelector(".mh-primary"), sheet.querySelector(".mh-center-stack"), sheet.querySelector(".mh-dose-box"), sheet.querySelector(".mh-differential")]
    : isSpinal
    ? [sheet.querySelector(".spinal-primary"), sheet.querySelector(".spinal-center"), sheet.querySelector(".spinal-dose-box")]
    : isMental
    ? [sheet.querySelector(".mental-primary"), sheet.querySelector(".mental-center-stack"), sheet.querySelector(".mental-right-stack"), sheet.querySelector(".mental-reversible")]
    : isLast
    ? [sheet.querySelector(".last-primary"), sheet.querySelector(".last-therapy"), sheet.querySelector(".last-dose-stack")]
    : isVfvt
    ? [sheet.querySelector(".vfvt-left"), sheet.querySelector(".vfvt-right")]
    : [sheet.querySelector(".anaphylaxis-main"), sheet.querySelector(".anaphylaxis-side")];
  if (!body || columns.some((column) => !column)) return;

  const stepParts = isTransfer
    ? [sheet.querySelector(".mh-transfer-start"), columns[0].querySelector(".mh-transfer-step")]
    : isVfvt || isLast || isMental || isMh || isPostop || isSpinal
    ? [columns[0]]
    : [...columns[0].children].filter((child) => child.matches(".anaphylaxis-start-badge, .anaphylaxis-main-box"));
  const panels = isTransfer
    ? [...sheet.querySelectorAll(".mh-transfer-step")].filter((panel) => !stepParts.includes(panel))
    : isPostop
    ? [columns[1], ...columns[2].children]
    : isAspiration
    ? [sheet.querySelector(".aspiration-airway-box")]
    : isMh
    ? [...columns[1].children, columns[2], columns[3]]
    : isSpinal
    ? [...columns[1].children, columns[2]]
    : isMental
    ? [...columns[1].children, ...columns[2].children, columns[3]]
    : isLast
    ? [columns[1], ...columns[2].children]
    : isVfvt
    ? [...columns[1].children]
    : [...columns[0].children, ...columns[1].children].filter((child) => !stepParts.includes(child));

  const tabs = [{ label: "STEPS", parts: stepParts }, ...panels.map((panel) => ({ label: getSectionTabLabel(panel), parts: [panel] }))];
  if (isPostop) {
    const order = ["STEPS", "ABC", "CAB", "DDx"];
    tabs.sort((a, b) => order.indexOf(a.label) - order.indexOf(b.label));
  }
  if (state.selectedProtocolId === "failure-or-malfunction-of-cied") {
    const order = ["STEPS", "INFO", "CRITICAL", "SUPPORT"];
    tabs.sort((a, b) => order.indexOf(a.label) - order.indexOf(b.label));
    const support = tabs.find(tab => tab.label === "SUPPORT");
    if (support) support.label = "SUPPORT NUMBER";
  }

  if (tabs.length < 2) return;
  if (isAspiration) panels[0].style.display = "block";

  const bar = document.createElement("nav");
  bar.className = `section-tabs${tabs.length > 5 ? " section-tabs-compact" : ""}`;
  bar.setAttribute("aria-label", "Checklist sections");
  bar.innerHTML = tabs
    .map((tab, index) => `<button class="section-tab" type="button" data-section-tab="${index}">${escapeHtml(tab.label)}</button>`)
    .join("");
  // Tabs always sit above START (the transfer pages have START outside the grid).
  const startBadge = isTransfer ? sheet.querySelector(".mh-transfer-start") : null;
  if (startBadge) startBadge.parentElement.insertBefore(bar, startBadge);
  else body.parentElement.insertBefore(bar, body);
  body.classList.add("has-section-tabs");

  const allParts = tabs.flatMap((tab) => tab.parts);
  const showTab = (index) => {
    allParts.forEach((part) => part.classList.add("section-tab-hidden"));
    tabs[index].parts.forEach((part) => part.classList.remove("section-tab-hidden"));
    columns.forEach((column) => {
      if (tabs[index].parts.includes(column)) return column.classList.remove("section-tab-hidden");
      column.classList.toggle("section-tab-hidden", !tabs[index].parts.some((part) => column.contains(part)));
    });
    // Match by each button's own tab number (buttons can be reordered, e.g. DRUGS moved second).
    bar.querySelectorAll(".section-tab").forEach((button) => {
      const active = Number(button.dataset.sectionTab) === index;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
  };

  bar.querySelectorAll(".section-tab").forEach((button) => {
    button.addEventListener("click", () => showTab(Number(button.dataset.sectionTab)));
  });
  showTab(0);
}

function updateMobileNav() {
  if (!mobileNav) return;
  mobileNav.querySelectorAll("[data-mobile-route]").forEach((button) => {
    button.classList.toggle("active", button.dataset.mobileRoute === state.route);
  });
  const backButton = mobileNav.querySelector("[data-mobile-action='back']");
  if (backButton) backButton.disabled = state.route === "home" && navigationHistory.length === 0;
}

function goBackInApp() {
  if (restorePreviousLocation()) return;
  if (state.route === "categories" && state.categoryView === "detail") {
    state.categoryView = "protocols";
  } else if (state.route === "categories" && state.categoryView === "protocols") {
    state.categoryView = "categories";
  } else if (state.route === "categories" && state.categoryView === "categories") {
    state.route = "home";
  } else {
    state.route = "home";
  }
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

navButtons.forEach((button) => {
  button.addEventListener("click", () => {
    if (state.route !== button.dataset.route || (button.dataset.route === "categories" && state.categoryView !== "categories")) {
      rememberCurrentLocation();
    }
    state.route = button.dataset.route;
    if (state.route === "categories") state.categoryView = "categories";
    render();
  });
});

mobileNav?.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button || button.disabled) return;
  if (button.dataset.mobileAction === "back") {
    goBackInApp();
    return;
  }
  if (!button.dataset.mobileRoute) return;
  if (state.route !== button.dataset.mobileRoute || (button.dataset.mobileRoute === "categories" && state.categoryView !== "categories")) {
    rememberCurrentLocation();
  }
  state.route = button.dataset.mobileRoute;
  if (state.route === "categories") state.categoryView = "categories";
  syncHash();
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
});

window.addEventListener("hashchange", () => {
  navigationHistory.length = 0;
  loadHash();
  render();
});

enablePhonePreviewMode();

// App: the content area (body) scrolls, not the window, so send scroll-to-top there.
if (phonePreviewMode) {
  const scrollWindow = window.scrollTo.bind(window);
  window.scrollTo = (...args) => {
    document.body.scrollTo(...args);
    scrollWindow(...args);
  };
}
loadHash();
render();

// Normalize display headings after tab labels have been resolved from source titles.
function standardizeAppSectionHeadings(root) {
  const sheet = root.querySelector(".manual-detail-page > :last-child");
  if (!sheet) return;
  const replacements = new Map([
    ["DEFIBRILLATOR Instructions", "Defibrillator Instructions"],
    ["TRANSCUTANEOUS Pacing Instructions", "Transcutaneous Pacing Instructions"],
    ["Critical CHANGES", "Critical Changes"],
    ["TRIGGERING AGENTS", "Triggering Agents"],
    ["TOXIN Treatments", "Toxin Treatments"],
    ["HYPERKALEMIA Treatments", "Hyperkalemia Treatments"],
    ["Condition with Pulse PEDS TREATMENT", "Condition with Pulse PEDS Treatment"]
  ]);
  sheet.querySelectorAll("h3, h4, .section-header, .anaphylaxis-critical-header").forEach(heading => {
    const text = heading.textContent.trim().replace(/\s+/g, " ");
    const replacement = replacements.get(text);
    if (!replacement) return;
    // Preserve spans, links, and accessibility structure within the heading.
    const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
    let node;
    const words = replacement.split(/\s+/);
    let index = 0;
    while ((node = walker.nextNode())) {
      node.textContent = node.textContent.replace(/\S+/g, () => words[index++] || "");
    }
  });
}
