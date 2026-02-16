import { useState, useRef } from "react";

// ═══════════════════════════════════════════
// CONSTANTS
// ═══════════════════════════════════════════
const CATEGORIES = {
  seating: { label: "Seating", icon: "🛋️", color: "#9B7E5E" },
  tables: { label: "Tables", icon: "🪑", color: "#7A6B5A" },
  lighting: { label: "Lighting", icon: "💡", color: "#C5A55A" },
  art: { label: "Art & Pictures", icon: "🖼️", color: "#7B6B8A" },
  decor: { label: "Small Décor", icon: "✨", color: "#A0707E" },
  rugs: { label: "Rugs & Textiles", icon: "🏠", color: "#5A7080" },
  bedroom: { label: "Bedroom", icon: "🛏️", color: "#6A8A7A" },
  outdoor: { label: "Outdoor", icon: "🌿", color: "#6E9060" },
};

const WEIGHT_CLASSES = [
  { label: "Light (<15 lbs)", value: "light", factor: 0 },
  { label: "Medium (15-50 lbs)", value: "medium", factor: 0.05 },
  { label: "Heavy (50-100 lbs)", value: "heavy", factor: 0.12 },
  { label: "Very Heavy (100+ lbs)", value: "vheavy", factor: 0.2 },
];

const SIZE_CLASSES = [
  { label: "Small", value: "small", factor: 0 },
  { label: "Medium", value: "medium", factor: 0.03 },
  { label: "Large", value: "large", factor: 0.08 },
  { label: "Oversized", value: "oversized", factor: 0.15 },
];

// Condition is now the PRIMARY price driver
const CONDITION_LEVELS = [
  { label: "New / Like New", value: "new", factor: 1.0, color: "#4A8C5C", tag: null },
  { label: "Good — Minor wear", value: "good", factor: 0.85, color: "#7A9B60", tag: "Damaged - Minor" },
  { label: "Fair — Visible wear", value: "fair", factor: 0.65, color: "#C49A3C", tag: "Damaged - Mild" },
  { label: "Damaged — Needs repair", value: "damaged", factor: 0.40, color: "#C0584B", tag: "Damaged - Heavily" },
  { label: "Unusable — Write off", value: "severe", factor: 0.15, color: "#7A2020", tag: "Damaged - Unusable" },
];

const DAMAGE_TAG_MAP = {
  "damaged - minor": "good",
  "damaged - mild": "fair",
  "damaged - heavily": "damaged",
  "damaged - unusable": "severe",
};

const DURATION_OPTIONS = [
  { label: "1 Mo", value: 1, multiplier: 1.0 },
  { label: "2 Mo", value: 2, multiplier: 1.8 },
  { label: "3 Mo", value: 3, multiplier: 2.5 },
  { label: "4 Mo", value: 4, multiplier: 3.1 },
  { label: "5 Mo", value: 5, multiplier: 3.6 },
  { label: "6 Mo", value: 6, multiplier: 4.0 },
  { label: "Custom", value: -1, multiplier: null },
];

const TOOLTIPS = {
  baseRate: "Monthly rental fee as a percentage of item retail value. This is your primary revenue lever. At 8%, a $1,000 item rents for $80/month.",
  baseFlatFee: "A minimum flat fee added to every item regardless of its value. Ensures you never rent an item for less than this amount. Covers your baseline handling, cleaning, and storage costs per piece.",
  seasonal: "Adjust all prices up or down based on market demand. In hot real estate markets (spring/summer), staging demand is high — charge a premium. In slow months (winter), offer a discount to keep inventory moving. Applied as a multiplier on the total quote.",
  wearCurve: "A gentle tracking adjustment for item usage. Uses a logarithmic curve so the first few uses barely affect price. This is secondary to condition — think of it as a small freshness bonus for newer items.",
  wearFloor: "The minimum wear multiplier. An item's price never drops below this percentage due to usage alone. At 0.85, even a heavily-used item only loses 15% from wear tracking.",
  weightSizeSurcharge: "Adds a flat percentage for heavier/larger items to cover extra labor, truck space, and handling risk. Weight and size factors are combined (added together, not multiplied), so a heavy + oversized item gets +27%, not +29%.",
  conditionPricing: "THE PRIMARY price adjustment. Condition directly reflects what the customer receives. New items rent at full price. Damaged items rent at 40% — enough to cover handling but reflects reduced staging value. This is intentionally aggressive because damaged items hurt staging presentation.",
  artHanging: "Flat fee per art item for wall mounting — covers nails, hooks, wire, leveling, and labor time.",
  decorFee: "Small décor uses a flat fee instead of value-based pricing since handling costs are consistent regardless of item value.",
  duration: "Volume discount for longer staging. The multiplier is total cost — 3 months at ×2.5 means you pay 2.5 months instead of 3.",
  delivery: "Covers truck, fuel, loading labor, and drive time. Base fee is per-trip fixed cost, per-mile covers distance.",
  roi: "Return on Investment — estimated total rental revenue divided by purchase value. Auto-estimated as current rental price × times used (shown with ~ prefix). Override with actual revenue for exact tracking. Over 100% means the item has paid for itself.",
};

const SAMPLE_ITEMS = [
  { name: "Modern Sofa", category: "seating", value: 1200, weight: "heavy", size: "large", timesUsed: 5, condition: "good", damageNotes: "", baseRate: null, notes: "", revenueOverride: null },
  { name: "Accent Chair", category: "seating", value: 600, weight: "medium", size: "medium", timesUsed: 12, condition: "new", damageNotes: "", baseRate: null, notes: "", revenueOverride: null },
  { name: "Coffee Table", category: "tables", value: 450, weight: "medium", size: "medium", timesUsed: 8, condition: "fair", damageNotes: "Small scratch on top surface", baseRate: null, notes: "", revenueOverride: null },
  { name: "Floor Lamp", category: "lighting", value: 180, weight: "light", size: "medium", timesUsed: 20, condition: "good", damageNotes: "", baseRate: null, notes: "", revenueOverride: null },
  { name: "Table Lamp", category: "lighting", value: 90, weight: "light", size: "small", timesUsed: 30, condition: "fair", damageNotes: "Shade slightly bent", baseRate: null, notes: "", revenueOverride: null },
  { name: "Large Canvas Art", category: "art", value: 300, weight: "medium", size: "large", timesUsed: 6, condition: "new", damageNotes: "", baseRate: null, notes: "Requires wall mounting", revenueOverride: null },
  { name: "Framed Print Set (3)", category: "art", value: 150, weight: "light", size: "medium", timesUsed: 15, condition: "good", damageNotes: "", baseRate: null, notes: "", revenueOverride: null },
  { name: "Decorative Vase", category: "decor", value: 60, weight: "light", size: "small", timesUsed: 25, condition: "new", damageNotes: "", baseRate: null, notes: "", revenueOverride: null },
  { name: "Throw Pillows (set)", category: "decor", value: 90, weight: "light", size: "small", timesUsed: 18, condition: "damaged", damageNotes: "One pillow has a torn seam", baseRate: null, notes: "", revenueOverride: null },
  { name: "Area Rug 8×10", category: "rugs", value: 800, weight: "heavy", size: "oversized", timesUsed: 4, condition: "good", damageNotes: "", baseRate: null, notes: "", revenueOverride: null },
  { name: "Queen Bed Frame", category: "bedroom", value: 900, weight: "vheavy", size: "oversized", timesUsed: 3, condition: "new", damageNotes: "", baseRate: null, notes: "", revenueOverride: null },
  { name: "Nightstand", category: "bedroom", value: 250, weight: "medium", size: "small", timesUsed: 10, condition: "fair", damageNotes: "Water ring mark", baseRate: null, notes: "", revenueOverride: null },
];

// ═══════════════════════════════════════════
// PRICING ENGINE (restructured)
// ═══════════════════════════════════════════
function calcItemPrice(item, settings) {
  const { baseRatePercent, baseFlatFee, wearCurve, wearFloor, handlingSurchargeEnabled, conditionEnabled, flatDecorFee, artHangingFee, seasonalMultiplier } = settings;

  if (item.category === "decor") {
    let p = flatDecorFee;
    if (conditionEnabled && item.condition) {
      const cl = CONDITION_LEVELS.find(c => c.value === item.condition);
      if (cl) p *= cl.factor;
    }
    p *= seasonalMultiplier;
    return item.baseRate ?? Math.round(p * 100) / 100;
  }

  // Step 1: Base rate (percentage of value)
  let price = item.value * (baseRatePercent / 100);

  // Step 2: Base flat fee — minimum floor per item
  price = Math.max(price, baseFlatFee);

  // Step 3: CONDITION — primary multiplier
  if (conditionEnabled && item.condition) {
    const cl = CONDITION_LEVELS.find(c => c.value === item.condition);
    if (cl) price *= cl.factor;
  }

  // Step 4: Wear — light tracking adjustment
  if (item.timesUsed > 0) {
    price *= Math.max(wearFloor, 1 - (wearCurve / 100) * Math.log2(1 + item.timesUsed));
  }

  // Step 5: Weight + Size — ADDITIVE
  if (handlingSurchargeEnabled) {
    const wc = WEIGHT_CLASSES.find(w => w.value === item.weight);
    const sc = SIZE_CLASSES.find(s => s.value === item.size);
    const combinedSurcharge = (wc?.factor || 0) + (sc?.factor || 0);
    price *= 1 + combinedSurcharge;
  }

  // Step 6: Category fees
  if (item.category === "art") price += artHangingFee;

  // Step 7: Seasonal multiplier
  price *= seasonalMultiplier;

  return item.baseRate ?? Math.round(price * 100) / 100;
}

function calcItemROI(item, settings) {
  if (!item.value || item.value === 0) return { roi: 0, revenue: 0, isEstimate: true };
  const currentPrice = calcItemPrice({ ...item, baseRate: null }, settings);
  const estimatedRevenue = Math.round(currentPrice * item.timesUsed * 100) / 100;
  const revenue = item.revenueOverride !== null ? item.revenueOverride : estimatedRevenue;
  const roi = Math.round((revenue / item.value) * 100);
  return { roi, revenue, estimatedRevenue, isEstimate: item.revenueOverride === null };
}

function calcDurationMultiplier(dur) {
  const p = DURATION_OPTIONS.find(d => d.value === dur.months);
  if (p?.multiplier !== null) return p.multiplier;
  const m = dur.customMonths || 1;
  return m <= 1 ? 1 : Math.round((1 + (m - 1) * 0.7) * 100) / 100;
}

function calcDeliveryFee(del) {
  if (!del.enabled) return 0;
  if (del.overrideFee !== null) return del.overrideFee;
  return Math.round((del.baseFee + del.distance * del.perMileRate) * del.trips * 100) / 100;
}

// ═══════════════════════════════════════════
// CSV PARSER
// ═══════════════════════════════════════════
function parseShopifyCSV(csvText) {
  const lines = []; let cur = "", inQ = false;
  for (let i = 0; i < csvText.length; i++) {
    const c = csvText[i];
    if (c === '"') { inQ = !inQ; continue; }
    if (c === "\n" && !inQ) { lines.push(cur); cur = ""; continue; }
    if (c === "\r" && !inQ) continue;
    cur += c;
  }
  if (cur.trim()) lines.push(cur);
  if (lines.length < 2) return { items: [], errors: ["CSV has no data rows"] };

  const headers = lines[0].split(",").map(h => h.trim().toLowerCase());
  const rows = lines.slice(1).map(line => {
    const vals = []; let v = "", q = false;
    for (let i = 0; i < line.length; i++) {
      if (line[i] === '"') { q = !q; continue; }
      if (line[i] === "," && !q) { vals.push(v.trim()); v = ""; continue; }
      v += line[i];
    }
    vals.push(v.trim());
    const obj = {};
    headers.forEach((h, i) => { obj[h] = vals[i] || ""; });
    return obj;
  });

  const items = [], errors = [];
  rows.forEach(row => {
    const title = row["title"] || row["name"] || row["product name"] || "";
    if (!title) return;
    const priceStr = row["variant price"] || row["price"] || row["cost per item"] || "0";
    const value = parseFloat(priceStr.replace(/[^0-9.]/g, "")) || 0;
    const grams = parseFloat(row["variant grams"] || row["weight"] || "0") || 0;
    const lbs = grams / 453.592;
    const weight = lbs < 15 ? "light" : lbs < 50 ? "medium" : lbs < 100 ? "heavy" : "vheavy";
    const tags = (row["tags"] || "").toLowerCase();
    let condition = "new";
    for (const [tag, cond] of Object.entries(DAMAGE_TAG_MAP)) { if (tags.includes(tag)) { condition = cond; break; } }
    const typeField = (row["type"] || row["product type"] || tags).toLowerCase();
    let category = "decor";
    if (/sofa|couch|chair|seat|bench|ottoman/i.test(title + typeField)) category = "seating";
    else if (/table|desk|console|shelf|bookcase/i.test(title + typeField)) category = "tables";
    else if (/lamp|light|candle|sconce|chandelier/i.test(title + typeField)) category = "lighting";
    else if (/art|print|canvas|frame|photo|picture|mirror/i.test(title + typeField)) category = "art";
    else if (/rug|carpet|throw|blanket|curtain|pillow|textile/i.test(title + typeField)) category = "rugs";
    else if (/bed|mattress|nightstand|dresser|headboard/i.test(title + typeField)) category = "bedroom";
    else if (/plant|outdoor|patio|garden|planter/i.test(title + typeField)) category = "outdoor";
    const desc = row["body (html)"] || row["body"] || row["description"] || row["item description"] || "";
    const cleanDesc = desc.replace(/<[^>]*>/g, "").trim();
    items.push({ name: title, category, value, weight, size: "medium", timesUsed: 0,
      condition, damageNotes: cleanDesc, baseRate: null, notes: row["variant sku"] ? `SKU: ${row["variant sku"]}` : "", revenueOverride: null });
  });
  if (items.length === 0) errors.push("No valid items found. Ensure CSV has a 'Title' column.");
  return { items, errors };
}

// ═══════════════════════════════════════════
// DEFAULTS
// ═══════════════════════════════════════════
const DEFAULT_SETTINGS = {
  baseRatePercent: 8, baseFlatFee: 0, wearCurve: 3, wearFloor: 0.85,
  handlingSurchargeEnabled: true, conditionEnabled: true,
  artHangingFee: 25, flatDecorFee: 15,
  seasonalMultiplier: 1.0,
};
const DEFAULT_DURATION = { months: 2, customMonths: 7 };
const DEFAULT_DELIVERY = { enabled: true, distance: 18, baseFee: 75, perMileRate: 2.5, trips: 2, overrideFee: null };

// ═══════════════════════════════════════════
// STYLES
// ═══════════════════════════════════════════
const T = {
  display: "'Cormorant Garamond', Georgia, serif",
  body: "'Outfit', -apple-system, sans-serif",
  mono: "'JetBrains Mono', 'SF Mono', monospace",
};
const C = {
  bg: "#FAF9F6", bgWarm: "#F5F3EE", bgDark: "#1C1C1E", bgCard: "#FFFFFF",
  border: "#E5E1DA", borderLight: "#F0ECE6",
  text: "#1C1C1E", textMuted: "#8A857E", textLight: "#B5B0A8",
  accent: "#9B7E5E", accentLight: "#C5AB8A", accentDark: "#7A6348",
  blue: "#5A7D9A", blueLight: "#8AAFC5",
  red: "#C0584B", green: "#4A8C5C", gold: "#C5A55A",
};
const labelStyle = { display: "flex", flexDirection: "column", gap: 5 };
const labelTextStyle = { fontSize: 11.5, fontWeight: 600, color: C.textMuted, textTransform: "uppercase", letterSpacing: "0.1em", fontFamily: T.body };
const inputStyle = { border: `1px solid ${C.border}`, borderRadius: 6, padding: "10px 13px", fontSize: 14.5, fontFamily: T.body, background: C.bgCard, color: C.text, outline: "none", width: "100%", boxSizing: "border-box", transition: "border-color 0.2s" };

// ═══════════════════════════════════════════
// COMPONENTS
// ═══════════════════════════════════════════
function Tip({ text }) {
  const [show, setShow] = useState(false);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const ref = useRef(null);
  const handleEnter = () => {
    if (ref.current) { const r = ref.current.getBoundingClientRect(); setPos({ x: r.left + r.width / 2, y: r.top }); }
    setShow(true);
  };
  return (
    <span ref={ref} style={{ position: "relative", display: "inline-flex", marginLeft: 5, cursor: "help" }}
      onMouseEnter={handleEnter} onMouseLeave={() => setShow(false)}>
      <span style={{ width: 16, height: 16, borderRadius: "50%", background: C.border, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 800, color: C.textMuted, fontFamily: T.body, lineHeight: 1, flexShrink: 0 }}>?</span>
      {show && (
        <div style={{ position: "fixed", top: pos.y - 10, left: pos.x, transform: "translate(-50%, -100%)", width: 280, padding: "11px 14px", borderRadius: 8, background: C.bgDark, color: "#E8E4DD", fontSize: 13, fontFamily: T.body, lineHeight: 1.55, fontWeight: 400, boxShadow: "0 8px 32px rgba(0,0,0,0.3)", zIndex: 99999, pointerEvents: "none" }}>
          {text}
          <div style={{ position: "absolute", bottom: -5, left: "50%", transform: "translateX(-50%) rotate(45deg)", width: 10, height: 10, background: C.bgDark }} />
        </div>
      )}
    </span>
  );
}

function ResetButton({ onClick, label }) {
  const [confirm, setConfirm] = useState(false);
  return confirm ? (
    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
      <span style={{ fontSize: 11.5, color: C.textMuted, fontFamily: T.body }}>Reset?</span>
      <button onClick={() => { onClick(); setConfirm(false); }} style={{ background: C.red, color: "#fff", border: "none", borderRadius: 4, padding: "3px 10px", fontSize: 11, fontWeight: 600, cursor: "pointer", fontFamily: T.body }}>Yes</button>
      <button onClick={() => setConfirm(false)} style={{ background: "none", border: `1px solid ${C.border}`, borderRadius: 4, padding: "3px 8px", fontSize: 11, color: C.textMuted, cursor: "pointer", fontFamily: T.body }}>No</button>
    </div>
  ) : (
    <button onClick={e => { e.stopPropagation(); setConfirm(true); }} style={{ background: "none", border: `1px solid ${C.border}`, borderRadius: 4, padding: "3px 10px", fontSize: 10.5, color: C.textMuted, cursor: "pointer", fontFamily: T.body, fontWeight: 500, transition: "all 0.15s", whiteSpace: "nowrap" }}
      onMouseOver={e => { e.currentTarget.style.borderColor = C.red; e.currentTarget.style.color = C.red; }}
      onMouseOut={e => { e.currentTarget.style.borderColor = C.border; e.currentTarget.style.color = C.textMuted; }}>
      {label || "Reset"}
    </button>
  );
}

function CollapsibleSection({ icon, title, badge, defaultOpen, children, noPrint, onReset }) {
  const [open, setOpen] = useState(defaultOpen || false);
  return (
    <div className={noPrint ? "no-print" : ""} style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 10, marginBottom: 14, boxShadow: "0 1px 3px rgba(0,0,0,0.03)" }}>
      <div onClick={() => setOpen(!open)} style={{ padding: "13px 18px", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
          <span style={{ fontSize: 15, opacity: 0.8 }}>{icon}</span>
          <span style={{ fontWeight: 600, fontSize: 14.5, fontFamily: T.body, color: C.text }}>{title}</span>
          {badge && <span style={{ background: C.accent + "15", color: C.accent, fontSize: 10.5, fontWeight: 700, padding: "2px 8px", borderRadius: 10, fontFamily: T.mono }}>{badge}</span>}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {open && onReset && <ResetButton onClick={onReset} />}
          <span style={{ fontSize: 10, color: C.textLight, transition: "transform 0.25s", transform: open ? "rotate(180deg)" : "rotate(0)" }}>▼</span>
        </div>
      </div>
      {open && <div style={{ padding: "2px 18px 18px" }}>{children}</div>}
    </div>
  );
}

function Toggle({ label, value, onChange, tip }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 13 }}>
      <div style={{ display: "flex", alignItems: "center" }}>
        <span style={{ fontSize: 14, fontWeight: 500, color: C.text, fontFamily: T.body }}>{label}</span>
        {tip && <Tip text={tip} />}
      </div>
      <div onClick={onChange} style={{ width: 38, height: 20, borderRadius: 10, background: value ? C.accent : C.border, cursor: "pointer", position: "relative", transition: "background 0.2s", flexShrink: 0 }}>
        <div style={{ width: 16, height: 16, borderRadius: 8, background: "#fff", position: "absolute", top: 2, left: value ? 20 : 2, transition: "left 0.2s", boxShadow: "0 1px 3px rgba(0,0,0,0.12)" }} />
      </div>
    </div>
  );
}

function SliderRow({ label, value, onChange, min, max, step, unit, tip }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
        <div style={{ display: "flex", alignItems: "center" }}>
          <span style={{ fontSize: 14, fontWeight: 500, color: C.text, fontFamily: T.body }}>{label}</span>
          {tip && <Tip text={tip} />}
        </div>
        <span style={{ fontFamily: T.mono, fontSize: 13, color: C.accent, fontWeight: 600 }}>{unit === "$" ? `$${value}` : `${value}${unit}`}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={onChange} style={{ width: "100%", accentColor: C.accent, height: 4 }} />
    </div>
  );
}

function ConditionDot({ condition }) {
  const cl = CONDITION_LEVELS.find(c => c.value === condition);
  if (!cl) return null;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 10, fontWeight: 600, color: cl.color, fontFamily: T.body, background: cl.color + "10", padding: "2px 7px", borderRadius: 8 }}>
      <span style={{ width: 6, height: 6, borderRadius: 3, background: cl.color, flexShrink: 0 }} />
      {cl.label.split("—")[0].trim()}
    </span>
  );
}

function ROIBadge({ roiData }) {
  const color = roiData.roi >= 100 ? C.green : roiData.roi >= 50 ? C.gold : C.textMuted;
  return (
    <span style={{ fontSize: 10, fontWeight: 600, fontFamily: T.mono, color, background: color + "10", padding: "1px 6px", borderRadius: 6 }}>
      {roiData.isEstimate ? "~" : ""}{roiData.roi}% ROI
    </span>
  );
}

function PriceBadge({ price, overridden }) {
  return (
    <span style={{ fontFamily: T.mono, fontWeight: 600, fontSize: 15.5, color: overridden ? C.red : C.text, letterSpacing: "-0.02em" }}>
      ${price.toFixed(2)}{overridden && <span style={{ fontSize: 9, marginLeft: 3, opacity: 0.6 }}>✎</span>}
    </span>
  );
}

// ═══════════════════════════════════════════
// ITEM CARD
// ═══════════════════════════════════════════
function ItemCard({ item, index, settings, onUpdate, onRemove }) {
  const [expanded, setExpanded] = useState(false);
  const price = calcItemPrice(item, settings);
  const cat = CATEGORIES[item.category];
  const condLevel = CONDITION_LEVELS.find(c => c.value === item.condition);
  const isDamaged = item.condition === "damaged" || item.condition === "severe";
  const roiData = calcItemROI(item, settings);

  return (
    <div style={{
      background: C.bgCard, border: `1px solid ${isDamaged ? C.red + "30" : C.border}`,
      borderLeft: isDamaged ? `3px solid ${condLevel?.color}` : `1px solid ${C.border}`,
      borderRadius: 8, padding: "12px 16px", marginBottom: 6,
      transition: "all 0.15s", boxShadow: expanded ? "0 4px 16px rgba(0,0,0,0.05)" : "none",
    }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer" }}
        onClick={() => setExpanded(!expanded)}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0, flex: 1 }}>
          <span style={{ width: 32, height: 32, borderRadius: 6, background: cat.color + "10", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, flexShrink: 0 }}>{cat.icon}</span>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
              <span style={{ fontWeight: 600, fontSize: 14.5, color: C.text, fontFamily: T.body }}>{item.name}</span>
              {settings.conditionEnabled && <ConditionDot condition={item.condition} />}
              {item.timesUsed > 0 && <ROIBadge roiData={roiData} />}
            </div>
            <div style={{ fontSize: 12, color: C.textMuted, fontFamily: T.body, marginTop: 1 }}>
              {cat.label} · Used {item.timesUsed}× · Value ${item.value}
            </div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
          <PriceBadge price={price} overridden={item.baseRate !== null} />
          <span style={{ fontSize: 9, color: C.textLight, transition: "transform 0.2s", transform: expanded ? "rotate(180deg)" : "rotate(0)" }}>▼</span>
        </div>
      </div>

      {expanded && (
        <div className="no-print" style={{ marginTop: 12, paddingTop: 12, borderTop: `1px solid ${C.borderLight}`, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 9 }}>
          <label style={labelStyle}><span style={labelTextStyle}>Item Name</span>
            <input style={inputStyle} value={item.name} onChange={e => onUpdate(index, { name: e.target.value })} /></label>
          <label style={labelStyle}><span style={labelTextStyle}>Category</span>
            <select style={inputStyle} value={item.category} onChange={e => onUpdate(index, { category: e.target.value })}>
              {Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v.icon} {v.label}</option>)}</select></label>
          <label style={labelStyle}><span style={labelTextStyle}>Value ($)</span>
            <input style={inputStyle} type="number" min={0} value={item.value} onChange={e => onUpdate(index, { value: Number(e.target.value) })} /></label>
          <label style={labelStyle}><span style={labelTextStyle}>Times Used</span>
            <input style={inputStyle} type="number" min={0} value={item.timesUsed} onChange={e => onUpdate(index, { timesUsed: Number(e.target.value) })} /></label>
          <label style={labelStyle}><span style={labelTextStyle}>Weight</span>
            <select style={inputStyle} value={item.weight} onChange={e => onUpdate(index, { weight: e.target.value })}>
              {WEIGHT_CLASSES.map(w => <option key={w.value} value={w.value}>{w.label}</option>)}</select></label>
          <label style={labelStyle}><span style={labelTextStyle}>Size</span>
            <select style={inputStyle} value={item.size} onChange={e => onUpdate(index, { size: e.target.value })}>
              {SIZE_CLASSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}</select></label>

          {/* Condition */}
          <div style={{ gridColumn: "1 / -1", background: C.bgWarm, border: `1px solid ${C.border}`, borderRadius: 8, padding: 12 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: C.text, marginBottom: 9, fontFamily: T.body }}>Condition & ROI</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 9 }}>
              <label style={labelStyle}><span style={labelTextStyle}>Status</span>
                <select style={{ ...inputStyle, color: condLevel?.color, fontWeight: 600 }} value={item.condition}
                  onChange={e => onUpdate(index, { condition: e.target.value })}>
                  {CONDITION_LEVELS.map(cl => <option key={cl.value} value={cl.value}>{cl.label}</option>)}</select></label>
              <label style={labelStyle}><span style={labelTextStyle}>Price Impact</span>
                <div style={{ ...inputStyle, background: C.bgWarm, fontFamily: T.mono, fontWeight: 600, fontSize: 13,
                  color: condLevel?.factor === 1 ? C.green : condLevel?.factor >= 0.65 ? C.gold : C.red }}>
                  {condLevel ? `${Math.round(condLevel.factor * 100)}%` : "—"} of base
                </div></label>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 9, marginTop: 9 }}>
              <label style={labelStyle}>
                <div style={{ display: "flex", alignItems: "center" }}>
                  <span style={labelTextStyle}>Revenue Override ($)</span>
                  <Tip text="By default, revenue is estimated as: current rental price × times used. If you know the actual lifetime revenue, enter it here to override the estimate." />
                </div>
                <div style={{ display: "flex", gap: 7 }}>
                  <input style={{ ...inputStyle, flex: 1 }} type="number" min={0} step={10}
                    placeholder={`Est: $${roiData.estimatedRevenue?.toFixed(2) || "0.00"}`}
                    value={item.revenueOverride ?? ""}
                    onChange={e => onUpdate(index, { revenueOverride: e.target.value === "" ? null : Math.max(0, Number(e.target.value)) })} />
                  {item.revenueOverride !== null && (
                    <button onClick={() => onUpdate(index, { revenueOverride: null })} style={{ background: C.red, color: "#fff", border: "none", borderRadius: 5, padding: "8px 10px", fontSize: 10, cursor: "pointer", fontWeight: 600, fontFamily: T.body }}>Auto</button>
                  )}
                </div>
              </label>
              <label style={labelStyle}>
                <div style={{ display: "flex", alignItems: "center" }}>
                  <span style={labelTextStyle}>ROI</span>
                  <Tip text={TOOLTIPS.roi} />
                </div>
                <div style={{ ...inputStyle, background: C.bgWarm, fontFamily: T.mono, fontWeight: 600, fontSize: 13,
                  color: roiData.roi >= 100 ? C.green : roiData.roi >= 50 ? C.gold : C.textMuted }}>
                  {roiData.isEstimate ? "~" : ""}{roiData.roi}%
                  {roiData.roi >= 100 ? " ✓ Paid off" : ` — $${Math.max(0, Math.round(item.value - roiData.revenue))} to go`}
                  {roiData.isEstimate && <span style={{ fontSize: 10, fontWeight: 400, color: C.textLight, marginLeft: 4 }}>(est)</span>}
                </div></label>
            </div>
            <label style={{ ...labelStyle, marginTop: 9 }}><span style={labelTextStyle}>Item Description</span>
              <input style={{ ...inputStyle, background: isDamaged ? "#FFF8F6" : C.bgCard }} value={item.damageNotes}
                placeholder={isDamaged ? "Describe the damage..." : "Optional description"}
                onChange={e => onUpdate(index, { damageNotes: e.target.value })} /></label>
            {isDamaged && (
              <div style={{ marginTop: 8, padding: "7px 10px", borderRadius: 5, background: C.red + "08", border: `1px solid ${C.red}20`, fontSize: 10.5, color: C.red, fontFamily: T.body }}>
                ⚠ {item.condition === "severe" ? "Unusable — consider removing from inventory." : "Damaged — price reduced automatically."}
              </div>
            )}
          </div>

          <label style={{ ...labelStyle, gridColumn: "1 / -1" }}><span style={labelTextStyle}>Price Override</span>
            <div style={{ display: "flex", gap: 7 }}>
              <input style={{ ...inputStyle, flex: 1 }} type="number" min={0} step={0.01}
                placeholder={`Auto: $${calcItemPrice({ ...item, baseRate: null }, settings).toFixed(2)}`}
                value={item.baseRate ?? ""} onChange={e => onUpdate(index, { baseRate: e.target.value === "" ? null : Number(e.target.value) })} />
              {item.baseRate !== null && (
                <button onClick={() => onUpdate(index, { baseRate: null })} style={{ background: C.red, color: "#fff", border: "none", borderRadius: 5, padding: "8px 10px", fontSize: 10, cursor: "pointer", fontWeight: 600, fontFamily: T.body }}>Reset</button>
              )}
            </div></label>
          <div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "flex-end" }}>
            <button onClick={() => onRemove(index)} style={{ background: "none", border: `1px solid ${C.border}`, borderRadius: 5, padding: "5px 12px", fontSize: 11, color: C.red, cursor: "pointer", fontFamily: T.body, fontWeight: 500 }}>Remove</button>
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════
// PANELS
// ═══════════════════════════════════════════
function SettingsPanel({ settings, onChange, onReset }) {
  const seasonLabel = settings.seasonalMultiplier > 1 ? "High Season" : settings.seasonalMultiplier < 1 ? "Low Season" : "Standard";
  const seasonColor = settings.seasonalMultiplier > 1 ? C.red : settings.seasonalMultiplier < 1 ? C.blue : C.textMuted;

  return (
    <CollapsibleSection icon="⚙" title="Pricing Formula" badge={settings.seasonalMultiplier !== 1 ? `${seasonLabel} ×${settings.seasonalMultiplier.toFixed(2)}` : null} noPrint onReset={onReset}>
      <SliderRow label="Base Rental Rate" value={settings.baseRatePercent} min={1} max={75} step={0.5} unit="%"
        tip={TOOLTIPS.baseRate} onChange={e => onChange({ baseRatePercent: Number(e.target.value) })} />
      <SliderRow label="Minimum Base Fee" value={settings.baseFlatFee} min={0} max={100} step={5} unit="$"
        tip={TOOLTIPS.baseFlatFee} onChange={e => onChange({ baseFlatFee: Number(e.target.value) })} />
      <div style={{ borderTop: `1px solid ${C.borderLight}`, margin: "10px 0", paddingTop: 10 }} />
      <SliderRow label="Wear Tracking" value={settings.wearCurve} min={0} max={10} step={0.5} unit="%"
        tip={TOOLTIPS.wearCurve} onChange={e => onChange({ wearCurve: Number(e.target.value) })} />
      <SliderRow label="Wear Floor" value={settings.wearFloor} min={0.7} max={1} step={0.01} unit=""
        tip={TOOLTIPS.wearFloor} onChange={e => onChange({ wearFloor: Number(e.target.value) })} />
      <div style={{ borderTop: `1px solid ${C.borderLight}`, margin: "10px 0", paddingTop: 10 }} />
      <Toggle label="Handling Surcharge (Weight + Size)" value={settings.handlingSurchargeEnabled} tip={TOOLTIPS.weightSizeSurcharge}
        onChange={() => onChange({ handlingSurchargeEnabled: !settings.handlingSurchargeEnabled })} />
      <Toggle label="Condition Pricing" value={settings.conditionEnabled} tip={TOOLTIPS.conditionPricing}
        onChange={() => onChange({ conditionEnabled: !settings.conditionEnabled })} />
      <div style={{ borderTop: `1px solid ${C.borderLight}`, margin: "10px 0", paddingTop: 10 }} />
      <SliderRow label="Art Hanging Fee" value={settings.artHangingFee} min={0} max={75} step={5} unit="$"
        tip={TOOLTIPS.artHanging} onChange={e => onChange({ artHangingFee: Number(e.target.value) })} />
      <SliderRow label="Décor Flat Fee" value={settings.flatDecorFee} min={5} max={50} step={1} unit="$"
        tip={TOOLTIPS.decorFee} onChange={e => onChange({ flatDecorFee: Number(e.target.value) })} />

      {/* Seasonal Pricing */}
      <div style={{ borderTop: `1px solid ${C.borderLight}`, margin: "10px 0", paddingTop: 10 }} />
      <div style={{ marginBottom: 8 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <span style={{ fontSize: 14, fontWeight: 500, color: C.text, fontFamily: T.body }}>Seasonal Pricing</span>
            <Tip text={TOOLTIPS.seasonal} />
          </div>
          <span style={{ fontFamily: T.mono, fontSize: 13, fontWeight: 600, color: seasonColor }}>
            ×{settings.seasonalMultiplier.toFixed(2)} {seasonLabel}
          </span>
        </div>
        <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginBottom: 10 }}>
          {[
            { label: "🔥 Peak", value: 1.25, tip: "+25%" },
            { label: "📈 High", value: 1.15, tip: "+15%" },
            { label: "— Standard", value: 1.0, tip: "0%" },
            { label: "📉 Slow", value: 0.90, tip: "-10%" },
            { label: "❄️ Off-Season", value: 0.80, tip: "-20%" },
          ].map(opt => {
            const active = Math.abs(settings.seasonalMultiplier - opt.value) < 0.01;
            return (
              <button key={opt.value} onClick={() => onChange({ seasonalMultiplier: opt.value })} style={{
                padding: "6px 12px", borderRadius: 6,
                border: active ? `1.5px solid ${C.accent}` : `1px solid ${C.border}`,
                background: active ? C.accent : C.bgCard, color: active ? "#fff" : C.textMuted,
                fontSize: 11.5, fontWeight: 600, cursor: "pointer", fontFamily: T.body, transition: "all 0.15s",
              }}>
                {opt.label} <span style={{ fontSize: 9, opacity: 0.7 }}>{opt.tip}</span>
              </button>
            );
          })}
        </div>
        <input type="range" min={0.5} max={1.5} step={0.01} value={settings.seasonalMultiplier}
          onChange={e => onChange({ seasonalMultiplier: Number(e.target.value) })}
          style={{ width: "100%", accentColor: seasonColor, height: 4 }} />
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: C.textLight, marginTop: 3, fontFamily: T.body }}>
          <span>-50% Off-Season</span>
          <span>Standard</span>
          <span>+50% Peak</span>
        </div>
      </div>
    </CollapsibleSection>
  );
}

function DurationPanel({ duration, onChange, onReset }) {
  const mult = calcDurationMultiplier(duration);
  const isCustom = duration.months === -1;
  const months = isCustom ? (duration.customMonths || 1) : (duration.months || 1);
  const savings = months > 1 ? Math.round((1 - mult / months) * 100) : 0;
  return (
    <CollapsibleSection icon="📅" title="Duration" badge={`×${mult.toFixed(2)}`} defaultOpen noPrint onReset={onReset}>
      <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginBottom: 14 }}>
        {DURATION_OPTIONS.map(opt => {
          const active = duration.months === opt.value;
          return (<button key={opt.value} onClick={() => onChange({ months: opt.value })} style={{ padding: "7px 14px", borderRadius: 6, border: active ? `1.5px solid ${C.accent}` : `1px solid ${C.border}`, background: active ? C.accent : C.bgCard, color: active ? "#fff" : C.textMuted, fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: T.body, transition: "all 0.15s" }}>
            {opt.label}{opt.multiplier !== null && <span style={{ fontSize: 9, marginLeft: 4, opacity: 0.6 }}>×{opt.multiplier}</span>}
          </button>);
        })}
      </div>
      {isCustom && (
        <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 12 }}>
          <label style={{ ...labelStyle, flex: 1 }}><span style={labelTextStyle}>Months</span>
            <input style={inputStyle} type="number" min={1} max={24} value={duration.customMonths}
              onChange={e => onChange({ customMonths: Math.max(1, Number(e.target.value)) })} /></label>
          <div style={{ textAlign: "center", paddingTop: 14 }}>
            <div style={{ fontFamily: T.mono, fontSize: 18, fontWeight: 600, color: C.accent }}>×{mult.toFixed(2)}</div>
          </div>
        </div>
      )}
      {savings > 0 && <div style={{ fontSize: 12, color: C.green, fontWeight: 600, fontFamily: T.body }}>Saving {savings}% vs monthly rate</div>}
    </CollapsibleSection>
  );
}

function DeliveryPanel({ delivery, onChange, onReset }) {
  const autoFee = delivery.enabled ? Math.round((delivery.baseFee + delivery.distance * delivery.perMileRate) * delivery.trips * 100) / 100 : 0;
  const fee = delivery.overrideFee ?? autoFee;
  return (
    <CollapsibleSection icon="🚚" title="Delivery & Pickup" badge={delivery.enabled ? `$${fee.toFixed(2)}` : "Off"} defaultOpen noPrint onReset={onReset}>
      <Toggle label="Include Delivery" value={delivery.enabled} tip={TOOLTIPS.delivery}
        onChange={() => onChange({ enabled: !delivery.enabled })} />
      {delivery.enabled && (<>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 9, marginBottom: 12 }}>
          <label style={labelStyle}><span style={labelTextStyle}>Distance (mi)</span>
            <input style={inputStyle} type="number" min={0} step={0.5} value={delivery.distance} onChange={e => onChange({ distance: Math.max(0, Number(e.target.value)) })} /></label>
          <label style={labelStyle}><span style={labelTextStyle}>Trips</span>
            <select style={inputStyle} value={delivery.trips} onChange={e => onChange({ trips: Number(e.target.value) })}>
              <option value={1}>1 — Delivery only</option><option value={2}>2 — Delivery + Pickup</option><option value={3}>3 — +Swap</option></select></label>
          <label style={labelStyle}><span style={labelTextStyle}>Base Fee / Trip</span>
            <input style={inputStyle} type="number" min={0} step={5} value={delivery.baseFee} onChange={e => onChange({ baseFee: Math.max(0, Number(e.target.value)) })} /></label>
          <label style={labelStyle}><span style={labelTextStyle}>Per Mile ($)</span>
            <input style={inputStyle} type="number" min={0} step={0.25} value={delivery.perMileRate} onChange={e => onChange({ perMileRate: Math.max(0, Number(e.target.value)) })} /></label>
        </div>
        <label style={{ ...labelStyle, marginBottom: 12 }}><span style={labelTextStyle}>Override Fee</span>
          <div style={{ display: "flex", gap: 7 }}>
            <input style={{ ...inputStyle, flex: 1 }} type="number" min={0} placeholder={`Auto: $${autoFee.toFixed(2)}`}
              value={delivery.overrideFee ?? ""} onChange={e => onChange({ overrideFee: e.target.value === "" ? null : Number(e.target.value) })} />
            {delivery.overrideFee !== null && (
              <button onClick={() => onChange({ overrideFee: null })} style={{ background: C.red, color: "#fff", border: "none", borderRadius: 5, padding: "8px 10px", fontSize: 10, cursor: "pointer", fontWeight: 600, fontFamily: T.body }}>Reset</button>)}
          </div></label>
        <div style={{ background: C.bgWarm, borderRadius: 6, padding: 11, fontSize: 12, fontFamily: T.body, color: C.textMuted }}>
          Base: ${delivery.baseFee} × {delivery.trips} = <strong>${(delivery.baseFee * delivery.trips).toFixed(2)}</strong>
          {" + "}Mileage: {delivery.distance}mi × ${delivery.perMileRate} × {delivery.trips} = <strong>${(delivery.distance * delivery.perMileRate * delivery.trips).toFixed(2)}</strong>
          {" = "}<span style={{ color: C.accent, fontWeight: 700, fontFamily: T.mono }}>${autoFee.toFixed(2)}</span>
        </div>
      </>)}
    </CollapsibleSection>
  );
}

// ═══════════════════════════════════════════
// FLOATING SIDEBAR
// ═══════════════════════════════════════════
function FloatingSummary({ subtotal, durMult, withDur, delFee, total, effMonths, itemCount, dmgCount, seasonal, minimumApplied }) {
  const seasonLabel = seasonal > 1 ? "High Season" : seasonal < 1 ? "Low Season" : null;
  const seasonColor = seasonal > 1 ? "#FF9B7B" : "#8AAFC5";
  return (
    <div className="no-print floating-summary" style={{
      position: "sticky", top: 20, background: C.bgDark, borderRadius: 12,
      padding: "18px 16px 14px", color: "#fff", boxShadow: "0 8px 32px rgba(0,0,0,0.15)",
      fontFamily: T.body, minWidth: 220,
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <span style={{ fontSize: 10, fontWeight: 600, color: C.textLight, textTransform: "uppercase", letterSpacing: "0.12em" }}>Live Total</span>
        {seasonLabel && <span style={{ fontSize: 9, fontWeight: 700, color: seasonColor, background: seasonColor + "20", padding: "2px 6px", borderRadius: 4 }}>{seasonLabel}</span>}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", padding: "3px 0", fontSize: 12, color: "rgba(255,255,255,0.45)" }}>
        <span>Items ({itemCount})</span>
        <span style={{ fontFamily: T.mono, fontSize: 11.5 }}>${subtotal.toFixed(2)}</span>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", padding: "3px 0", fontSize: 12, color: "rgba(255,255,255,0.45)" }}>
        <span>× {effMonths}mo</span>
        <span style={{ fontFamily: T.mono, fontSize: 11.5, color: C.accentLight }}>${withDur.toFixed(2)}</span>
      </div>
      {delFee > 0 && (
        <div style={{ display: "flex", justifyContent: "space-between", padding: "3px 0", fontSize: 12, color: "rgba(255,255,255,0.45)" }}>
          <span>🚚 Delivery</span>
          <span style={{ fontFamily: T.mono, fontSize: 11.5 }}>${delFee.toFixed(2)}</span>
        </div>
      )}

      <div style={{ borderTop: `1px solid ${C.accent}`, marginTop: 10, paddingTop: 10, display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <span style={{ fontSize: 13, fontWeight: 600 }}>Total</span>
        <span style={{ fontFamily: T.mono, fontSize: 22, fontWeight: 600, color: C.gold }}>${total.toFixed(2)}</span>
      </div>
      {dmgCount > 0 && <div style={{ fontSize: 10, color: C.red, marginTop: 4 }}>⚠ {dmgCount} damaged</div>}
      {minimumApplied && <div style={{ fontSize: 10, color: C.gold, marginTop: 4 }}>ⓘ $1,000 minimum applied</div>}
    </div>
  );
}

// ═══════════════════════════════════════════
// MAIN APP
// ═══════════════════════════════════════════
export default function StagingPricer() {
  const [items, setItems] = useState(SAMPLE_ITEMS);
  const [settings, setSettings] = useState({ ...DEFAULT_SETTINGS });
  const [duration, setDuration] = useState({ ...DEFAULT_DURATION });
  const [delivery, setDelivery] = useState({ ...DEFAULT_DELIVERY });
  const [projectName, setProjectName] = useState("123 Maple Street — Living Room");
  const [showAdd, setShowAdd] = useState(false);
  const [newItem, setNewItem] = useState({ name: "", category: "seating", value: 0, weight: "medium", size: "medium", timesUsed: 0, condition: "new", damageNotes: "", baseRate: null, notes: "", revenueOverride: null });
  const [filterCat, setFilterCat] = useState("all");
  const [csvImport, setCsvImport] = useState({ show: false, result: null, preview: null });
  const fileRef = useRef(null);

  const updateItem = (i, p) => setItems(prev => prev.map((it, idx) => idx === i ? { ...it, ...p } : it));
  const removeItem = (i) => setItems(prev => prev.filter((_, idx) => idx !== i));
  const addItem = () => {
    if (!newItem.name.trim()) return;
    setItems(prev => [...prev, { ...newItem }]);
    setNewItem({ name: "", category: "seating", value: 0, weight: "medium", size: "medium", timesUsed: 0, condition: "new", damageNotes: "", baseRate: null, notes: "", revenueOverride: null });
    setShowAdd(false);
  };
  const handleCSV = (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    const r = new FileReader();
    r.onload = (evt) => { const res = parseShopifyCSV(evt.target.result); setCsvImport({ show: true, result: res, preview: res.items.slice(0, 5) }); };
    r.readAsText(f); e.target.value = "";
  };
  const confirmCSV = (mode) => {
    if (!csvImport.result) return;
    setItems(mode === "replace" ? csvImport.result.items : prev => [...prev, ...csvImport.result.items]);
    setCsvImport({ show: false, result: null, preview: null });
  };

  const filtered = filterCat === "all" ? items : items.filter(i => i.category === filterCat);
  const subtotal = items.reduce((s, i) => s + calcItemPrice(i, settings), 0);
  const durMult = calcDurationMultiplier(duration);
  const withDur = Math.round(subtotal * durMult * 100) / 100;
  const delFee = calcDeliveryFee(delivery);
  const rawTotal = withDur + delFee;
  const QUOTE_MINIMUM = 1000;
  const total = items.length > 0 ? Math.max(rawTotal, QUOTE_MINIMUM) : 0;
  const minimumApplied = items.length > 0 && rawTotal < QUOTE_MINIMUM;
  const effMonths = duration.months === -1 ? duration.customMonths : duration.months;
  const dmgCount = items.filter(i => i.condition === "damaged" || i.condition === "severe").length;
  const catTotals = Object.entries(CATEGORIES).map(([k, v]) => {
    const ci = items.filter(i => i.category === k);
    return { key: k, ...v, count: ci.length, total: ci.reduce((s, i) => s + calcItemPrice(i, settings), 0) };
  }).filter(c => c.count > 0);

  return (
    <div style={{ minHeight: "100vh", background: C.bg, fontFamily: T.body }}>
      <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;600;700&family=Outfit:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet" />
      <style>{`
        @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } .no-print { display: none !important; } }
        @media (max-width: 1100px) { .floating-summary { display: none !important; } }
      `}</style>

      {/* Header */}
      <div style={{ background: C.bgDark, color: "#fff", padding: "32px 28px 28px", position: "relative" }}>
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, background: "linear-gradient(135deg, rgba(155,126,94,0.08) 0%, transparent 60%)" }} />
        <div style={{ maxWidth: 1100, margin: "0 auto", position: "relative", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <div style={{ fontFamily: T.display, fontSize: 32, fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1 }}>StagePrice</div>
            <div style={{ fontSize: 11.5, color: C.textLight, letterSpacing: "0.15em", textTransform: "uppercase", marginTop: 6, fontWeight: 300 }}>Staging Quote Calculator</div>
          </div>
          <button className="no-print" onClick={() => window.print()} style={{
            background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)",
            borderRadius: 6, padding: "8px 16px", color: "#fff", fontSize: 12,
            fontWeight: 600, cursor: "pointer", fontFamily: T.body, display: "flex", alignItems: "center", gap: 6,
          }}>📄 Export PDF</button>
        </div>
      </div>

      {/* Main layout with sidebar */}
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "22px 16px 80px", display: "flex", gap: 24 }}>
        {/* Left: main content */}
        <div style={{ flex: 1, maxWidth: 760, minWidth: 0 }}>

          <div style={{ marginBottom: 18 }}>
            <input style={{ ...inputStyle, fontSize: 20, fontWeight: 600, padding: "12px 16px", fontFamily: T.display, background: C.bgCard }} value={projectName} onChange={e => setProjectName(e.target.value)} />
          </div>

          <SettingsPanel settings={settings} onChange={p => setSettings(prev => ({ ...prev, ...p }))} onReset={() => setSettings({ ...DEFAULT_SETTINGS })} />

          {/* CSV Import */}
          <CollapsibleSection icon="🛍" title="Import from Shopify" badge={csvImport.result ? `${csvImport.result.items.length} found` : null} noPrint>
            <div style={{ fontSize: 12, color: C.textMuted, marginBottom: 12, lineHeight: 1.6 }}>
              Export products from Shopify as CSV, then upload. Items, prices, weights, descriptions, and <strong>damage tags</strong> are auto-detected.
            </div>
            <input ref={fileRef} type="file" accept=".csv" style={{ display: "none" }} onChange={handleCSV} />
            <button onClick={() => fileRef.current?.click()} style={{ width: "100%", padding: "12px", borderRadius: 8, border: `2px dashed ${C.green}40`, background: `${C.green}05`, color: C.green, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: T.body }}>📂 Upload Shopify CSV</button>
            {csvImport.result && csvImport.show && csvImport.result.items.length > 0 && (
              <div style={{ marginTop: 14 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: C.text, marginBottom: 8 }}>{csvImport.result.items.length} items found:</div>
                <div style={{ border: `1px solid ${C.border}`, borderRadius: 6, overflow: "hidden", marginBottom: 10 }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11, fontFamily: T.body }}>
                    <thead><tr style={{ background: C.bgWarm }}>
                      {["Name", "Category", "Value", "Condition"].map(h => <th key={h} style={{ padding: "7px 10px", textAlign: h === "Value" ? "right" : "left", ...labelTextStyle, fontSize: 9 }}>{h}</th>)}
                    </tr></thead>
                    <tbody>
                      {csvImport.preview?.map((item, i) => (
                        <tr key={i} style={{ borderTop: `1px solid ${C.borderLight}` }}>
                          <td style={{ padding: "7px 10px", fontWeight: 500 }}>{item.name}</td>
                          <td style={{ padding: "7px 10px", color: C.textMuted }}>{CATEGORIES[item.category]?.label}</td>
                          <td style={{ padding: "7px 10px", textAlign: "right", fontFamily: T.mono }}>${item.value.toFixed(2)}</td>
                          <td style={{ padding: "7px 10px" }}><ConditionDot condition={item.condition} /></td>
                        </tr>))}
                      {csvImport.result.items.length > 5 && <tr><td colSpan={4} style={{ padding: "7px 10px", color: C.textLight, textAlign: "center", fontStyle: "italic" }}>+{csvImport.result.items.length - 5} more</td></tr>}
                    </tbody>
                  </table>
                </div>
                <div style={{ display: "flex", gap: 7 }}>
                  <button onClick={() => confirmCSV("replace")} style={{ flex: 1, padding: "9px", borderRadius: 6, border: "none", background: C.bgDark, color: "#fff", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: T.body }}>Replace All</button>
                  <button onClick={() => confirmCSV("append")} style={{ flex: 1, padding: "9px", borderRadius: 6, border: `1px solid ${C.bgDark}`, background: C.bgCard, color: C.text, fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: T.body }}>Add to Existing</button>
                  <button onClick={() => setCsvImport({ show: false, result: null, preview: null })} style={{ padding: "9px 14px", borderRadius: 6, border: `1px solid ${C.border}`, background: C.bgCard, color: C.textMuted, fontSize: 12, cursor: "pointer", fontFamily: T.body }}>✕</button>
                </div>
              </div>
            )}
          </CollapsibleSection>

          <DurationPanel duration={duration} onChange={p => setDuration(prev => ({ ...prev, ...p }))} onReset={() => setDuration({ ...DEFAULT_DURATION })} />

          {/* Damage alert */}
          {dmgCount > 0 && settings.conditionEnabled && (
            <div className="no-print" style={{ background: `${C.red}06`, border: `1px solid ${C.red}20`, borderRadius: 8, padding: "10px 14px", marginBottom: 14, display: "flex", alignItems: "center", gap: 9 }}>
              <span style={{ fontSize: 16 }}>⚠</span>
              <span style={{ fontSize: 12, color: C.red, fontWeight: 600 }}>{dmgCount} damaged item{dmgCount > 1 ? "s" : ""} — review before sending</span>
            </div>
          )}

          {/* Filters */}
          <div className="no-print" style={{ display: "flex", gap: 5, flexWrap: "wrap", marginBottom: 12, alignItems: "center" }}>
            {[["all", `All (${items.length})`, null]].concat(
              Object.entries(CATEGORIES).map(([k, v]) => {
                const n = items.filter(i => i.category === k).length;
                return n > 0 ? [k, `${v.icon} ${v.label} (${n})`, v.color] : null;
              }).filter(Boolean)
            ).map(([key, label, color]) => {
              const active = filterCat === key;
              const ac = color || C.accent;
              return (<button key={key} onClick={() => setFilterCat(key)} style={{ padding: "5px 12px", borderRadius: 16, border: active ? `1.5px solid ${ac}` : `1px solid ${C.border}`, background: active ? ac + "15" : C.bgCard, color: active ? ac : C.textMuted, fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: T.body }}>{label}</button>);
            })}
            {items.length > 0 && <div style={{ marginLeft: "auto" }}><ResetButton onClick={() => { setItems([]); setFilterCat("all"); }} label="Clear All Items" /></div>}
          </div>

          {/* Items */}
          <div style={{ marginBottom: 12 }}>
            {filtered.map(item => {
              const idx = items.indexOf(item);
              return <ItemCard key={idx} item={item} index={idx} settings={settings} onUpdate={updateItem} onRemove={removeItem} />;
            })}
          </div>

          {/* Add Item */}
          {!showAdd ? (
            <button className="no-print" onClick={() => setShowAdd(true)} style={{ width: "100%", padding: "12px", borderRadius: 8, border: `1.5px dashed ${C.border}`, background: "transparent", color: C.textMuted, fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: T.body, marginBottom: 24 }}
              onMouseOver={e => { e.currentTarget.style.borderColor = C.accent; e.currentTarget.style.color = C.accent; }}
              onMouseOut={e => { e.currentTarget.style.borderColor = C.border; e.currentTarget.style.color = C.textMuted; }}>+ Add Item</button>
          ) : (
            <div className="no-print" style={{ background: C.bgCard, border: `1.5px solid ${C.accent}`, borderRadius: 10, padding: 18, marginBottom: 24 }}>
              <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 12, color: C.text }}>New Item</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 9 }}>
                <label style={labelStyle}><span style={labelTextStyle}>Name</span><input style={inputStyle} value={newItem.name} onChange={e => setNewItem(p => ({ ...p, name: e.target.value }))} placeholder="e.g. Velvet Accent Chair" /></label>
                <label style={labelStyle}><span style={labelTextStyle}>Category</span><select style={inputStyle} value={newItem.category} onChange={e => setNewItem(p => ({ ...p, category: e.target.value }))}>{Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v.icon} {v.label}</option>)}</select></label>
                <label style={labelStyle}><span style={labelTextStyle}>Value ($)</span><input style={inputStyle} type="number" min={0} value={newItem.value} onChange={e => setNewItem(p => ({ ...p, value: Number(e.target.value) }))} /></label>
                <label style={labelStyle}><span style={labelTextStyle}>Condition</span><select style={inputStyle} value={newItem.condition} onChange={e => setNewItem(p => ({ ...p, condition: e.target.value }))}>{CONDITION_LEVELS.map(cl => <option key={cl.value} value={cl.value}>{cl.label}</option>)}</select></label>
              </div>
              <div style={{ display: "flex", gap: 7, marginTop: 12, justifyContent: "flex-end" }}>
                <button onClick={() => setShowAdd(false)} style={{ padding: "8px 16px", borderRadius: 6, border: `1px solid ${C.border}`, background: C.bgCard, color: C.textMuted, fontSize: 12, fontWeight: 500, cursor: "pointer", fontFamily: T.body }}>Cancel</button>
                <button onClick={addItem} style={{ padding: "8px 20px", borderRadius: 6, border: "none", background: C.bgDark, color: "#fff", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: T.body }}>Add</button>
              </div>
            </div>
          )}

          <DeliveryPanel delivery={delivery} onChange={p => setDelivery(prev => ({ ...prev, ...p }))} onReset={() => setDelivery({ ...DEFAULT_DELIVERY })} />

          {/* ═══ DETAILED SUMMARY ═══ */}
          <div style={{ background: C.bgDark, borderRadius: 12, padding: "22px 22px 18px", color: "#fff", boxShadow: "0 8px 32px rgba(0,0,0,0.12)" }}>
            <div style={{ fontFamily: T.display, fontSize: 12, fontWeight: 600, color: C.textLight, textTransform: "uppercase", letterSpacing: "0.15em", marginBottom: 16 }}>
              Quote Summary — {projectName}
            </div>
            {catTotals.map(c => (
              <div key={c.key} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                <span style={{ fontSize: 13 }}>{c.icon} {c.label} <span style={{ color: "rgba(255,255,255,0.3)", fontSize: 11 }}>({c.count})</span></span>
                <span style={{ fontFamily: T.mono, fontWeight: 500, fontSize: 13, color: C.accentLight }}>${c.total.toFixed(2)}</span>
              </div>
            ))}
            <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)", marginTop: 8, paddingTop: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "4px 0", fontSize: 12, color: "rgba(255,255,255,0.4)" }}>
                <span>Items (1-month base{settings.seasonalMultiplier !== 1 ? `, ${settings.seasonalMultiplier > 1 ? "high" : "low"} season ×${settings.seasonalMultiplier.toFixed(2)}` : ""})</span><span style={{ fontFamily: T.mono }}>${subtotal.toFixed(2)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "4px 0", fontSize: 12, color: "rgba(255,255,255,0.4)" }}>
                <span>📅 {effMonths} month{effMonths !== 1 ? "s" : ""} × {durMult.toFixed(2)}</span>
                <span style={{ fontFamily: T.mono, color: C.accentLight }}>${withDur.toFixed(2)}</span>
              </div>
              {delivery.enabled && (
                <div style={{ display: "flex", justifyContent: "space-between", padding: "4px 0", fontSize: 12, color: "rgba(255,255,255,0.4)" }}>
                  <span>🚚 Delivery ({delivery.distance} mi){delivery.overrideFee !== null ? " ✎" : ""}</span>
                  <span style={{ fontFamily: T.mono, color: delivery.overrideFee !== null ? C.gold : C.accentLight }}>${delFee.toFixed(2)}</span>
                </div>
              )}
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: 14, paddingTop: 12, borderTop: `2px solid ${C.accent}` }}>
              <span style={{ fontFamily: T.display, fontSize: 20, fontWeight: 700 }}>Total</span>
              <span style={{ fontFamily: T.mono, fontSize: 30, fontWeight: 600, color: C.gold, letterSpacing: "-0.03em" }}>${total.toFixed(2)}</span>
            </div>
            {minimumApplied && (
              <div style={{ fontSize: 11, color: C.gold, marginTop: 6, fontFamily: T.body, fontWeight: 500 }}>
                ⓘ Quote minimum of ${QUOTE_MINIMUM.toLocaleString()} applied — calculated total was ${rawTotal.toFixed(2)}
              </div>
            )}
            <div style={{ fontSize: 10, color: "rgba(255,255,255,0.25)", marginTop: 6 }}>
              {items.length} items · {effMonths}mo · {items.filter(i => i.baseRate !== null).length} overrides
              {settings.seasonalMultiplier !== 1 && <span style={{ color: settings.seasonalMultiplier > 1 ? "#FF9B7B" : "#8AAFC5" }}> · {settings.seasonalMultiplier > 1 ? "High" : "Low"} season</span>}
              {dmgCount > 0 && <span style={{ color: C.red }}> · {dmgCount} damaged</span>}
            </div>
          </div>
        </div>

        {/* Right: Floating sidebar */}
        <div style={{ width: 260, flexShrink: 0 }}>
          <FloatingSummary subtotal={subtotal} durMult={durMult} withDur={withDur} delFee={delFee} total={total} effMonths={effMonths} itemCount={items.length} dmgCount={dmgCount} seasonal={settings.seasonalMultiplier} minimumApplied={minimumApplied} />
        </div>
      </div>
    </div>
  );
}
