import { useState, useEffect, useRef } from "react";

const CATEGORIES = {
  seating: { label: "Seating", icon: "🛋️", color: "#D4A574" },
  tables: { label: "Tables", icon: "🪑", color: "#8B7355" },
  lighting: { label: "Lighting", icon: "💡", color: "#F2C94C" },
  art: { label: "Art & Pictures", icon: "🖼️", color: "#6C5B7B" },
  decor: { label: "Small Décor", icon: "✨", color: "#C06C84" },
  rugs: { label: "Rugs & Textiles", icon: "🏠", color: "#355C7D" },
  bedroom: { label: "Bedroom", icon: "🛏️", color: "#6A8A82" },
  outdoor: { label: "Outdoor", icon: "🌿", color: "#7FB069" },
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

const CONDITION_LEVELS = [
  { label: "New / Like New", value: "new", factor: 1.0, color: "#27AE60", dot: "🟢" },
  { label: "Good — Minor wear", value: "good", factor: 0.9, color: "#7FB069", dot: "🟡" },
  { label: "Fair — Visible wear/scuffs", value: "fair", factor: 0.75, color: "#F2994A", dot: "🟠" },
  { label: "Damaged — Needs repair", value: "damaged", factor: 0.5, color: "#EB5757", dot: "🔴" },
  { label: "Heavily Damaged — Liability risk", value: "severe", factor: 0.25, color: "#8B0000", dot: "⛔" },
];

const DURATION_OPTIONS = [
  { label: "1 Month", value: 1, multiplier: 1.0 },
  { label: "2 Months", value: 2, multiplier: 1.8 },
  { label: "3 Months", value: 3, multiplier: 2.5 },
  { label: "4 Months", value: 4, multiplier: 3.1 },
  { label: "5 Months", value: 5, multiplier: 3.6 },
  { label: "6 Months", value: 6, multiplier: 4.0 },
  { label: "Custom", value: -1, multiplier: null },
];

const SAMPLE_ITEMS = [
  { name: "Modern Sofa", category: "seating", value: 1200, weight: "heavy", size: "large", timesUsed: 5, condition: "good", damageNotes: "", baseRate: null, notes: "" },
  { name: "Accent Chair", category: "seating", value: 600, weight: "medium", size: "medium", timesUsed: 12, condition: "new", damageNotes: "", baseRate: null, notes: "" },
  { name: "Coffee Table", category: "tables", value: 450, weight: "medium", size: "medium", timesUsed: 8, condition: "fair", damageNotes: "Small scratch on top surface", baseRate: null, notes: "" },
  { name: "Floor Lamp", category: "lighting", value: 180, weight: "light", size: "medium", timesUsed: 20, condition: "good", damageNotes: "", baseRate: null, notes: "" },
  { name: "Table Lamp", category: "lighting", value: 90, weight: "light", size: "small", timesUsed: 30, condition: "fair", damageNotes: "Shade slightly bent", baseRate: null, notes: "" },
  { name: "Large Canvas Art", category: "art", value: 300, weight: "medium", size: "large", timesUsed: 6, condition: "new", damageNotes: "", baseRate: null, notes: "Requires wall mounting" },
  { name: "Framed Print Set (3)", category: "art", value: 150, weight: "light", size: "medium", timesUsed: 15, condition: "good", damageNotes: "", baseRate: null, notes: "" },
  { name: "Decorative Vase", category: "decor", value: 60, weight: "light", size: "small", timesUsed: 25, condition: "new", damageNotes: "", baseRate: null, notes: "" },
  { name: "Throw Pillows (set of 3)", category: "decor", value: 90, weight: "light", size: "small", timesUsed: 18, condition: "damaged", damageNotes: "One pillow has a torn seam", baseRate: null, notes: "" },
  { name: "Area Rug 8x10", category: "rugs", value: 800, weight: "heavy", size: "oversized", timesUsed: 4, condition: "good", damageNotes: "", baseRate: null, notes: "" },
  { name: "Queen Bed Frame", category: "bedroom", value: 900, weight: "vheavy", size: "oversized", timesUsed: 3, condition: "new", damageNotes: "", baseRate: null, notes: "" },
  { name: "Nightstand", category: "bedroom", value: 250, weight: "medium", size: "small", timesUsed: 10, condition: "fair", damageNotes: "Water ring mark on top", baseRate: null, notes: "" },
];

// --- PRICING ENGINE ---
function calcItemPrice(item, settings) {
  const { baseRatePercent, wearCurve, wearFloor, weightEnabled, sizeEnabled, conditionEnabled, flatDecorFee, artHangingFee } = settings;

  if (item.category === "decor") {
    let decorPrice = item.baseRate ?? flatDecorFee;
    if (conditionEnabled && item.condition) {
      const cl = CONDITION_LEVELS.find(c => c.value === item.condition);
      if (cl && item.baseRate === null) decorPrice *= cl.factor;
    }
    return item.baseRate ?? Math.round(decorPrice * 100) / 100;
  }

  let price = item.value * (baseRatePercent / 100);

  if (item.timesUsed > 0) {
    const wearFactor = Math.max(wearFloor, 1 - (wearCurve / 100) * Math.log2(1 + item.timesUsed));
    price *= wearFactor;
  }

  if (weightEnabled) {
    const wc = WEIGHT_CLASSES.find((w) => w.value === item.weight);
    if (wc) price *= 1 + wc.factor;
  }

  if (sizeEnabled) {
    const sc = SIZE_CLASSES.find((s) => s.value === item.size);
    if (sc) price *= 1 + sc.factor;
  }

  if (conditionEnabled && item.condition) {
    const cl = CONDITION_LEVELS.find(c => c.value === item.condition);
    if (cl) price *= cl.factor;
  }

  if (item.category === "art") price += artHangingFee;

  return item.baseRate ?? Math.round(price * 100) / 100;
}

function calcDurationMultiplier(duration) {
  const preset = DURATION_OPTIONS.find((d) => d.value === duration.months);
  if (preset && preset.multiplier !== null) return preset.multiplier;
  const m = duration.customMonths || 1;
  if (m <= 1) return 1;
  return Math.round((1 + (m - 1) * 0.7) * 100) / 100;
}

function calcDeliveryFee(delivery) {
  if (!delivery.enabled) return 0;
  if (delivery.overrideFee !== null) return delivery.overrideFee;
  const { distance, baseFee, perMileRate, trips } = delivery;
  return Math.round((baseFee + distance * perMileRate) * trips * 100) / 100;
}

// --- SHOPIFY CSV PARSER ---
function parseShopifyCSV(csvText) {
  // Parse CSV handling quoted fields
  const lines = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    if (ch === '"') { inQuotes = !inQuotes; continue; }
    if (ch === "\n" && !inQuotes) { lines.push(current); current = ""; continue; }
    if (ch === "\r" && !inQuotes) continue;
    current += ch;
  }
  if (current.trim()) lines.push(current);

  if (lines.length < 2) return { items: [], errors: ["CSV has no data rows"] };

  const headers = lines[0].split(",").map(h => h.trim().toLowerCase());
  const rows = lines.slice(1).map(line => {
    const vals = [];
    let v = ""; let q = false;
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

  // Shopify CSV columns: Title, Variant Price, Variant SKU, Variant Grams, 
  // Variant Inventory Qty, Type, Tags, Body (HTML), Status, Vendor
  const items = [];
  const errors = [];

  rows.forEach((row, idx) => {
    const title = row["title"] || row["name"] || row["product name"] || "";
    if (!title || title === "") return; // skip empty / variant-only rows

    const priceStr = row["variant price"] || row["price"] || row["cost per item"] || row["variant compare at price"] || "0";
    const value = parseFloat(priceStr.replace(/[^0-9.]/g, "")) || 0;

    const gramsStr = row["variant grams"] || row["weight"] || "0";
    const grams = parseFloat(gramsStr) || 0;
    const lbs = grams / 453.592;
    const weight = lbs < 15 ? "light" : lbs < 50 ? "medium" : lbs < 100 ? "heavy" : "vheavy";

    const qtyStr = row["variant inventory qty"] || row["inventory"] || row["quantity"] || "0";
    const timesUsed = Math.max(0, parseInt(qtyStr) || 0);

    // Try to guess category from type/tags
    const typeField = (row["type"] || row["product type"] || row["tags"] || "").toLowerCase();
    let category = "decor";
    if (/sofa|couch|chair|seat|bench|ottoman/i.test(title + typeField)) category = "seating";
    else if (/table|desk|console|shelf|bookcase/i.test(title + typeField)) category = "tables";
    else if (/lamp|light|candle|sconce|chandelier/i.test(title + typeField)) category = "lighting";
    else if (/art|print|canvas|frame|photo|picture|mirror/i.test(title + typeField)) category = "art";
    else if (/rug|carpet|throw|blanket|curtain|pillow|textile/i.test(title + typeField)) category = "rugs";
    else if (/bed|mattress|nightstand|dresser|headboard/i.test(title + typeField)) category = "bedroom";
    else if (/plant|outdoor|patio|garden|planter/i.test(title + typeField)) category = "outdoor";

    items.push({
      name: title,
      category,
      value,
      weight,
      size: "medium",
      timesUsed: 0,
      condition: "new",
      damageNotes: "",
      baseRate: null,
      notes: row["variant sku"] ? `SKU: ${row["variant sku"]}` : "",
    });
  });

  if (items.length === 0) {
    errors.push("No valid items found. Make sure your CSV has a 'Title' column.");
  }

  return { items, errors };
}

// --- SHARED STYLES ---
const labelStyle = { display: "flex", flexDirection: "column", gap: 4 };
const labelTextStyle = {
  fontSize: 11, fontWeight: 600, color: "#888", textTransform: "uppercase",
  letterSpacing: "0.06em", fontFamily: "'DM Sans', sans-serif",
};
const inputStyle = {
  border: "1px solid #DDD8D0", borderRadius: 8, padding: "8px 12px",
  fontSize: 14, fontFamily: "'DM Sans', sans-serif", background: "#fff",
  color: "#2C2C2C", outline: "none", width: "100%", boxSizing: "border-box",
};

// --- COMPONENTS ---

function PriceBadge({ price, overridden }) {
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 4,
      background: overridden ? "linear-gradient(135deg, #F2994A, #EB5757)" : "linear-gradient(135deg, #2D9CDB, #56CCF2)",
      color: "#fff", fontFamily: "'DM Mono', monospace", fontWeight: 600,
      fontSize: 15, padding: "4px 12px", borderRadius: 6, letterSpacing: "0.02em",
    }}>
      ${price.toFixed(2)}
      {overridden && <span style={{ fontSize: 10, opacity: 0.9 }}>✎</span>}
    </span>
  );
}

function ConditionBadge({ condition }) {
  const cl = CONDITION_LEVELS.find(c => c.value === condition);
  if (!cl) return null;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 4,
      fontSize: 10, fontWeight: 700, color: cl.color, fontFamily: "'DM Sans', sans-serif",
      background: cl.color + "12", padding: "2px 8px", borderRadius: 10,
      textTransform: "uppercase", letterSpacing: "0.04em",
    }}>
      {cl.dot} {cl.label.split("—")[0].trim()}
    </span>
  );
}

function CollapsibleSection({ icon, title, badge, defaultOpen, children }) {
  const [open, setOpen] = useState(defaultOpen || false);
  return (
    <div style={{ background: "#F5F3EF", border: "1px solid #E8E4DD", borderRadius: 14, marginBottom: 16, overflow: "hidden" }}>
      <div onClick={() => setOpen(!open)} style={{ padding: "14px 20px", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: 18 }}>{icon}</span>
          <span style={{ fontWeight: 700, fontSize: 14, fontFamily: "'DM Sans', sans-serif", color: "#2C2C2C" }}>{title}</span>
          {badge && (
            <span style={{ background: "#2D9CDB20", color: "#2D9CDB", fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 10, fontFamily: "'DM Mono', monospace" }}>
              {badge}
            </span>
          )}
        </div>
        <span style={{ fontSize: 12, color: "#bbb", transition: "transform 0.2s", transform: open ? "rotate(180deg)" : "rotate(0)" }}>▼</span>
      </div>
      {open && <div style={{ padding: "4px 20px 20px" }}>{children}</div>}
    </div>
  );
}

function ItemCard({ item, index, settings, onUpdate, onRemove }) {
  const [expanded, setExpanded] = useState(false);
  const price = calcItemPrice(item, settings);
  const cat = CATEGORIES[item.category];
  const condLevel = CONDITION_LEVELS.find(c => c.value === item.condition);
  const isDamaged = item.condition === "damaged" || item.condition === "severe";

  return (
    <div style={{
      background: isDamaged ? "#FFF8F6" : "#FAFAF7",
      border: `1px solid ${isDamaged ? "#F5D5CC" : "#E8E4DD"}`,
      borderLeft: isDamaged ? `3px solid ${condLevel?.color || "#EB5757"}` : "1px solid #E8E4DD",
      borderRadius: 12, padding: "14px 18px", marginBottom: 8,
      transition: "all 0.2s ease", boxShadow: expanded ? "0 4px 20px rgba(0,0,0,0.06)" : "none",
    }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer" }} onClick={() => setExpanded(!expanded)}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ width: 36, height: 36, borderRadius: 8, background: cat.color + "18", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0 }}>
            {cat.icon}
          </span>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span style={{ fontWeight: 600, fontSize: 14, color: "#2C2C2C", fontFamily: "'DM Sans', sans-serif" }}>{item.name}</span>
              {settings.conditionEnabled && <ConditionBadge condition={item.condition} />}
            </div>
            <div style={{ fontSize: 11, color: "#999", fontFamily: "'DM Sans', sans-serif", marginTop: 1 }}>
              {cat.label} · Used {item.timesUsed}x · Value ${item.value}
              {isDamaged && item.damageNotes && <span style={{ color: "#EB5757" }}> · {item.damageNotes}</span>}
            </div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
          <PriceBadge price={price} overridden={item.baseRate !== null} />
          <span style={{ fontSize: 12, color: "#bbb", transition: "transform 0.2s", transform: expanded ? "rotate(180deg)" : "rotate(0)" }}>▼</span>
        </div>
      </div>

      {expanded && (
        <div style={{ marginTop: 14, paddingTop: 14, borderTop: "1px solid #EAE6DF", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <label style={labelStyle}>
            <span style={labelTextStyle}>Item Name</span>
            <input style={inputStyle} value={item.name} onChange={(e) => onUpdate(index, { name: e.target.value })} />
          </label>
          <label style={labelStyle}>
            <span style={labelTextStyle}>Category</span>
            <select style={inputStyle} value={item.category} onChange={(e) => onUpdate(index, { category: e.target.value })}>
              {Object.entries(CATEGORIES).map(([k, v]) => (<option key={k} value={k}>{v.icon} {v.label}</option>))}
            </select>
          </label>
          <label style={labelStyle}>
            <span style={labelTextStyle}>Item Value ($)</span>
            <input style={inputStyle} type="number" min={0} value={item.value} onChange={(e) => onUpdate(index, { value: Number(e.target.value) })} />
          </label>
          <label style={labelStyle}>
            <span style={labelTextStyle}>Times Used</span>
            <input style={inputStyle} type="number" min={0} value={item.timesUsed} onChange={(e) => onUpdate(index, { timesUsed: Number(e.target.value) })} />
          </label>
          <label style={labelStyle}>
            <span style={labelTextStyle}>Weight Class</span>
            <select style={inputStyle} value={item.weight} onChange={(e) => onUpdate(index, { weight: e.target.value })}>
              {WEIGHT_CLASSES.map((w) => (<option key={w.value} value={w.value}>{w.label}</option>))}
            </select>
          </label>
          <label style={labelStyle}>
            <span style={labelTextStyle}>Size Class</span>
            <select style={inputStyle} value={item.size} onChange={(e) => onUpdate(index, { size: e.target.value })}>
              {SIZE_CLASSES.map((s) => (<option key={s.value} value={s.value}>{s.label}</option>))}
            </select>
          </label>

          {/* CONDITION / DAMAGE SECTION */}
          <div style={{ gridColumn: "1 / -1", background: "#F9F7F3", border: "1px solid #E8E4DD", borderRadius: 10, padding: 14, marginTop: 4 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "#2C2C2C", marginBottom: 10, fontFamily: "'DM Sans', sans-serif", display: "flex", alignItems: "center", gap: 6 }}>
              🔍 Item Condition
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <label style={labelStyle}>
                <span style={labelTextStyle}>Condition</span>
                <select
                  style={{
                    ...inputStyle,
                    borderColor: condLevel ? condLevel.color + "66" : "#DDD8D0",
                    color: condLevel ? condLevel.color : "#2C2C2C",
                    fontWeight: 600,
                  }}
                  value={item.condition}
                  onChange={(e) => onUpdate(index, { condition: e.target.value })}
                >
                  {CONDITION_LEVELS.map((cl) => (
                    <option key={cl.value} value={cl.value}>{cl.dot} {cl.label}</option>
                  ))}
                </select>
              </label>
              <label style={labelStyle}>
                <span style={labelTextStyle}>Price Impact</span>
                <div style={{
                  padding: "8px 12px", borderRadius: 8, background: "#fff",
                  border: "1px solid #DDD8D0", fontSize: 14,
                  fontFamily: "'DM Mono', monospace", fontWeight: 600,
                  color: condLevel?.factor === 1 ? "#27AE60" : condLevel?.factor >= 0.75 ? "#F2994A" : "#EB5757",
                }}>
                  {condLevel ? `${Math.round(condLevel.factor * 100)}% of base price` : "—"}
                  {condLevel && condLevel.factor < 1 && (
                    <span style={{ fontSize: 11, color: "#999", fontWeight: 400, marginLeft: 6 }}>
                      (−{Math.round((1 - condLevel.factor) * 100)}%)
                    </span>
                  )}
                </div>
              </label>
            </div>
            <label style={{ ...labelStyle, marginTop: 10 }}>
              <span style={labelTextStyle}>Damage Notes</span>
              <input
                style={{
                  ...inputStyle,
                  borderColor: isDamaged ? "#EB575744" : "#DDD8D0",
                  background: isDamaged ? "#FFF5F3" : "#fff",
                }}
                value={item.damageNotes}
                placeholder={isDamaged ? "Describe the damage (shown on quote)..." : "Optional — describe any wear or issues"}
                onChange={(e) => onUpdate(index, { damageNotes: e.target.value })}
              />
            </label>
            {isDamaged && (
              <div style={{
                marginTop: 10, padding: "8px 12px", borderRadius: 6,
                background: "#EB575710", border: "1px solid #EB575730",
                fontSize: 11, color: "#EB5757", fontFamily: "'DM Sans', sans-serif", fontWeight: 500,
              }}>
                ⚠️ {item.condition === "severe"
                  ? "This item is heavily damaged and may be a liability. Consider removing from staging inventory."
                  : "This item is marked as damaged. Price has been reduced. Consider repairing before next use."
                }
              </div>
            )}
          </div>

          <label style={{ ...labelStyle, gridColumn: "1 / -1" }}>
            <span style={labelTextStyle}>Price Override (leave blank for auto)</span>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input
                style={{ ...inputStyle, flex: 1 }} type="number" min={0} step={0.01}
                placeholder={`Auto: $${calcItemPrice({ ...item, baseRate: null }, settings).toFixed(2)}`}
                value={item.baseRate ?? ""}
                onChange={(e) => onUpdate(index, { baseRate: e.target.value === "" ? null : Number(e.target.value) })}
              />
              {item.baseRate !== null && (
                <button onClick={() => onUpdate(index, { baseRate: null })} style={{ background: "#EB5757", color: "#fff", border: "none", borderRadius: 6, padding: "8px 12px", fontSize: 11, cursor: "pointer", fontWeight: 600, fontFamily: "'DM Sans', sans-serif" }}>Reset</button>
              )}
            </div>
          </label>
          <label style={{ ...labelStyle, gridColumn: "1 / -1" }}>
            <span style={labelTextStyle}>Notes</span>
            <input style={inputStyle} value={item.notes} placeholder="e.g. Requires wall mounting, fragile, etc." onChange={(e) => onUpdate(index, { notes: e.target.value })} />
          </label>
          <div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "flex-end" }}>
            <button onClick={() => onRemove(index)} style={{ background: "none", border: "1px solid #E0DADA", borderRadius: 6, padding: "6px 14px", fontSize: 12, color: "#EB5757", cursor: "pointer", fontFamily: "'DM Sans', sans-serif", fontWeight: 500 }}>Remove Item</button>
          </div>
        </div>
      )}
    </div>
  );
}

// --- SETTINGS PANEL ---
function SettingsPanel({ settings, onChange }) {
  const SliderRow = ({ label, settingKey, min, max, step, unit, description }) => (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 4 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: "#2C2C2C", fontFamily: "'DM Sans', sans-serif" }}>{label}</span>
        <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 13, color: "#2D9CDB", fontWeight: 600 }}>
          {unit === "$" ? `$${settings[settingKey]}` : `${settings[settingKey]}${unit}`}
        </span>
      </div>
      {description && <div style={{ fontSize: 11, color: "#aaa", marginBottom: 6, fontFamily: "'DM Sans', sans-serif" }}>{description}</div>}
      <input type="range" min={min} max={max} step={step} value={settings[settingKey]} onChange={(e) => onChange({ [settingKey]: Number(e.target.value) })} style={{ width: "100%", accentColor: "#2D9CDB" }} />
    </div>
  );

  const Toggle = ({ label, settingKey, description }) => (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
      <div>
        <div style={{ fontSize: 13, fontWeight: 600, color: "#2C2C2C", fontFamily: "'DM Sans', sans-serif" }}>{label}</div>
        {description && <div style={{ fontSize: 11, color: "#aaa", fontFamily: "'DM Sans', sans-serif" }}>{description}</div>}
      </div>
      <div onClick={() => onChange({ [settingKey]: !settings[settingKey] })} style={{ width: 44, height: 24, borderRadius: 12, background: settings[settingKey] ? "#2D9CDB" : "#DDD", cursor: "pointer", position: "relative", transition: "background 0.2s", flexShrink: 0 }}>
        <div style={{ width: 18, height: 18, borderRadius: 9, background: "#fff", position: "absolute", top: 3, left: settings[settingKey] ? 23 : 3, transition: "left 0.2s", boxShadow: "0 1px 3px rgba(0,0,0,0.15)" }} />
      </div>
    </div>
  );

  return (
    <CollapsibleSection icon="⚙️" title="Pricing Formula Settings">
      <SliderRow label="Base Rental Rate" settingKey="baseRatePercent" min={1} max={30} step={0.5} unit="%" description="Monthly rental fee as a percentage of item value" />
      <SliderRow label="Wear Depreciation Curve" settingKey="wearCurve" min={0} max={20} step={0.5} unit="%" description="How aggressively price drops with use (logarithmic)" />
      <SliderRow label="Wear Floor" settingKey="wearFloor" min={0.3} max={1} step={0.05} unit="" description="Minimum multiplier — price never drops below this % of base" />
      <div style={{ marginTop: 8, marginBottom: 8, borderTop: "1px solid #E0DCDA", paddingTop: 12 }} />
      <Toggle label="Weight Surcharge" settingKey="weightEnabled" description="Heavier items cost more (moving labor)" />
      <Toggle label="Size Surcharge" settingKey="sizeEnabled" description="Larger items cost more (space & transport)" />
      <Toggle label="Condition Pricing" settingKey="conditionEnabled" description="Damaged items are priced lower automatically" />
      <div style={{ marginTop: 8, marginBottom: 8, borderTop: "1px solid #E0DCDA", paddingTop: 12 }} />
      <SliderRow label="Art Hanging Fee" settingKey="artHangingFee" min={0} max={75} step={5} unit="$" description="Flat fee added per art/picture item for installation" />
      <SliderRow label="Small Décor Flat Fee" settingKey="flatDecorFee" min={5} max={50} step={1} unit="$" description="Fixed price for small décor items regardless of value" />
    </CollapsibleSection>
  );
}

// --- DURATION PANEL ---
function DurationPanel({ duration, onChange }) {
  const multiplier = calcDurationMultiplier(duration);
  const isCustom = duration.months === -1;
  const effectiveMonths = isCustom ? (duration.customMonths || 1) : (duration.months || 1);
  const effectiveRate = Math.round((multiplier / effectiveMonths) * 100);
  const savings = effectiveMonths > 1 ? Math.round((1 - multiplier / effectiveMonths) * 100) : 0;

  return (
    <CollapsibleSection icon="📅" title="Staging Duration" badge={`×${multiplier.toFixed(2)}`} defaultOpen={true}>
      <div style={{ fontSize: 12, color: "#888", marginBottom: 14, fontFamily: "'DM Sans', sans-serif", lineHeight: 1.5 }}>
        Longer staging periods get a volume discount. A 3-month staging costs 2.5× (not 3×) the monthly rate.
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 16 }}>
        {DURATION_OPTIONS.map((opt) => {
          const active = duration.months === opt.value;
          return (
            <button key={opt.value} onClick={() => onChange({ months: opt.value })} style={{
              padding: "8px 16px", borderRadius: 8,
              border: active ? "2px solid #2C2C2C" : "1px solid #DDD8D0",
              background: active ? "#2C2C2C" : "#fff", color: active ? "#fff" : "#555",
              fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "'DM Sans', sans-serif",
            }}>
              {opt.label}
              {opt.multiplier !== null && <span style={{ fontSize: 10, marginLeft: 6, opacity: 0.7 }}>×{opt.multiplier}</span>}
            </button>
          );
        })}
      </div>
      {isCustom && (
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
          <label style={{ ...labelStyle, flex: 1 }}>
            <span style={labelTextStyle}>Custom Duration (months)</span>
            <input style={inputStyle} type="number" min={1} max={24} value={duration.customMonths} onChange={(e) => onChange({ customMonths: Math.max(1, Number(e.target.value)) })} />
          </label>
          <div style={{ textAlign: "center", paddingTop: 16 }}>
            <div style={{ fontSize: 11, color: "#888" }}>Multiplier</div>
            <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 20, fontWeight: 600, color: "#2D9CDB" }}>×{multiplier.toFixed(2)}</div>
          </div>
        </div>
      )}
      <div style={{ background: "#E8E4DD", borderRadius: 8, padding: 14 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: "#888", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 10, fontFamily: "'DM Sans', sans-serif" }}>Effective Monthly Rate</div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
          <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 22, fontWeight: 600, color: "#2C2C2C" }}>{effectiveRate}%</span>
          <span style={{ fontSize: 12, color: "#999" }}>
            of base rate per month
            {savings > 0 && <span style={{ color: "#7FB069", fontWeight: 600 }}> — saving {savings}%</span>}
          </span>
        </div>
      </div>
    </CollapsibleSection>
  );
}

// --- DELIVERY PANEL ---
function DeliveryPanel({ delivery, onChange }) {
  const autoFee = (() => {
    if (!delivery.enabled) return 0;
    const { distance, baseFee, perMileRate, trips } = delivery;
    return Math.round((baseFee + distance * perMileRate) * trips * 100) / 100;
  })();
  const fee = delivery.overrideFee ?? autoFee;

  return (
    <CollapsibleSection icon="🚚" title="Delivery & Pickup" badge={delivery.enabled ? `$${fee.toFixed(2)}` : "Off"} defaultOpen={true}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div>
          <div style={{ fontSize: 13, fontWeight: 600, color: "#2C2C2C", fontFamily: "'DM Sans', sans-serif" }}>Include Delivery & Pickup</div>
          <div style={{ fontSize: 11, color: "#aaa", fontFamily: "'DM Sans', sans-serif" }}>Add transport costs to the quote</div>
        </div>
        <div onClick={() => onChange({ enabled: !delivery.enabled })} style={{ width: 44, height: 24, borderRadius: 12, background: delivery.enabled ? "#2D9CDB" : "#DDD", cursor: "pointer", position: "relative", transition: "background 0.2s", flexShrink: 0 }}>
          <div style={{ width: 18, height: 18, borderRadius: 9, background: "#fff", position: "absolute", top: 3, left: delivery.enabled ? 23 : 3, transition: "left 0.2s", boxShadow: "0 1px 3px rgba(0,0,0,0.15)" }} />
        </div>
      </div>

      {delivery.enabled && (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
            <label style={labelStyle}>
              <span style={labelTextStyle}>Distance (miles one-way)</span>
              <input style={inputStyle} type="number" min={0} step={0.5} value={delivery.distance} onChange={(e) => onChange({ distance: Math.max(0, Number(e.target.value)) })} />
            </label>
            <label style={labelStyle}>
              <span style={labelTextStyle}>Number of Trips</span>
              <select style={inputStyle} value={delivery.trips} onChange={(e) => onChange({ trips: Number(e.target.value) })}>
                <option value={1}>1 — Delivery only</option>
                <option value={2}>2 — Delivery + Pickup</option>
                <option value={3}>3 — Delivery + Swap + Pickup</option>
                <option value={4}>4 — Multiple trips</option>
              </select>
            </label>
            <label style={labelStyle}>
              <span style={labelTextStyle}>Base Fee per Trip ($)</span>
              <input style={inputStyle} type="number" min={0} step={5} value={delivery.baseFee} onChange={(e) => onChange({ baseFee: Math.max(0, Number(e.target.value)) })} />
            </label>
            <label style={labelStyle}>
              <span style={labelTextStyle}>Per Mile Rate ($)</span>
              <input style={inputStyle} type="number" min={0} step={0.25} value={delivery.perMileRate} onChange={(e) => onChange({ perMileRate: Math.max(0, Number(e.target.value)) })} />
            </label>
          </div>
          <label style={{ ...labelStyle, marginBottom: 14 }}>
            <span style={labelTextStyle}>Fee Override (leave blank for auto-calc)</span>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input style={{ ...inputStyle, flex: 1 }} type="number" min={0} step={1} placeholder={`Auto: $${autoFee.toFixed(2)}`} value={delivery.overrideFee ?? ""} onChange={(e) => onChange({ overrideFee: e.target.value === "" ? null : Number(e.target.value) })} />
              {delivery.overrideFee !== null && (
                <button onClick={() => onChange({ overrideFee: null })} style={{ background: "#EB5757", color: "#fff", border: "none", borderRadius: 6, padding: "8px 12px", fontSize: 11, cursor: "pointer", fontWeight: 600, fontFamily: "'DM Sans', sans-serif" }}>Reset</button>
              )}
            </div>
          </label>
          <div style={{ background: "#E8E4DD", borderRadius: 8, padding: 14 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: "#888", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 10, fontFamily: "'DM Sans', sans-serif" }}>Delivery Fee Breakdown</div>
            {delivery.overrideFee !== null ? (
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                <span style={{ fontSize: 13, color: "#666" }}>Manual override</span>
                <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 18, fontWeight: 600, color: "#F2994A" }}>${delivery.overrideFee.toFixed(2)}</span>
              </div>
            ) : (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                  <span style={{ fontSize: 12, color: "#666" }}>Base fee: ${delivery.baseFee} × {delivery.trips} trip{delivery.trips > 1 ? "s" : ""}</span>
                  <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 13, fontWeight: 500, color: "#555" }}>${(delivery.baseFee * delivery.trips).toFixed(2)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                  <span style={{ fontSize: 12, color: "#666" }}>Mileage: {delivery.distance} mi × ${delivery.perMileRate}/mi × {delivery.trips} trip{delivery.trips > 1 ? "s" : ""}</span>
                  <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 13, fontWeight: 500, color: "#555" }}>${(delivery.distance * delivery.perMileRate * delivery.trips).toFixed(2)}</span>
                </div>
                <div style={{ borderTop: "1px solid #D4CFC6", paddingTop: 8, marginTop: 4, display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: "#2C2C2C" }}>Total delivery</span>
                  <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 18, fontWeight: 600, color: "#2D9CDB" }}>${autoFee.toFixed(2)}</span>
                </div>
              </>
            )}
          </div>
        </>
      )}
    </CollapsibleSection>
  );
}

// --- MAIN APP ---
export default function StagingPricer() {
  const [items, setItems] = useState(SAMPLE_ITEMS);
  const [settings, setSettings] = useState({
    baseRatePercent: 8, wearCurve: 5, wearFloor: 0.6,
    weightEnabled: true, sizeEnabled: true, conditionEnabled: true,
    artHangingFee: 25, flatDecorFee: 15,
  });
  const [duration, setDuration] = useState({ months: 2, customMonths: 7 });
  const [delivery, setDelivery] = useState({
    enabled: true, distance: 18, baseFee: 75, perMileRate: 2.5, trips: 2, overrideFee: null,
  });
  const [projectName, setProjectName] = useState("123 Maple Street — Living Room");
  const [showAddForm, setShowAddForm] = useState(false);
  const [newItem, setNewItem] = useState({
    name: "", category: "seating", value: 0, weight: "medium", size: "medium",
    timesUsed: 0, condition: "new", damageNotes: "", baseRate: null, notes: "",
  });
  const [filterCat, setFilterCat] = useState("all");
  const [csvImport, setCsvImport] = useState({ show: false, result: null, preview: null });
  const fileInputRef = useRef(null);

  const handleCSVFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target.result;
      const result = parseShopifyCSV(text);
      setCsvImport({ show: true, result, preview: result.items.slice(0, 5) });
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const confirmCSVImport = (mode) => {
    if (!csvImport.result) return;
    if (mode === "replace") {
      setItems(csvImport.result.items);
    } else {
      setItems(prev => [...prev, ...csvImport.result.items]);
    }
    setCsvImport({ show: false, result: null, preview: null });
  };

  const updateItem = (idx, patch) => setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  const removeItem = (idx) => setItems((prev) => prev.filter((_, i) => i !== idx));
  const addItem = () => {
    if (!newItem.name.trim()) return;
    setItems((prev) => [...prev, { ...newItem }]);
    setNewItem({ name: "", category: "seating", value: 0, weight: "medium", size: "medium", timesUsed: 0, condition: "new", damageNotes: "", baseRate: null, notes: "" });
    setShowAddForm(false);
  };

  const filteredItems = filterCat === "all" ? items : items.filter((i) => i.category === filterCat);
  const itemsSubtotal = items.reduce((sum, it) => sum + calcItemPrice(it, settings), 0);
  const durationMultiplier = calcDurationMultiplier(duration);
  const itemsWithDuration = Math.round(itemsSubtotal * durationMultiplier * 100) / 100;
  const deliveryFee = calcDeliveryFee(delivery);
  const grandTotal = itemsWithDuration + deliveryFee;
  const effectiveMonths = duration.months === -1 ? duration.customMonths : duration.months;
  const damagedCount = items.filter(i => i.condition === "damaged" || i.condition === "severe").length;

  const categoryTotals = Object.entries(CATEGORIES).map(([key, cat]) => {
    const catItems = items.filter((i) => i.category === key);
    const catTotal = catItems.reduce((s, it) => s + calcItemPrice(it, settings), 0);
    return { key, ...cat, count: catItems.length, total: catTotal };
  }).filter((c) => c.count > 0);

  return (
    <div style={{ minHeight: "100vh", background: "linear-gradient(180deg, #F8F6F1 0%, #EFECE4 100%)", fontFamily: "'DM Sans', sans-serif" }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Mono:wght@400;500&family=Playfair+Display:wght@700;800&display=swap" rel="stylesheet" />

      {/* Header */}
      <div style={{ background: "#2C2C2C", color: "#fff", padding: "28px 32px 24px", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: -40, right: -20, width: 200, height: 200, borderRadius: "50%", background: "radial-gradient(circle, rgba(212,165,116,0.15) 0%, transparent 70%)" }} />
        <div style={{ maxWidth: 800, margin: "0 auto", position: "relative" }}>
          <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 28, fontWeight: 800, letterSpacing: "-0.02em", marginBottom: 2 }}>StagePrice</div>
          <div style={{ fontSize: 13, color: "#A89F91", letterSpacing: "0.04em" }}>Staging Inventory Pricing Calculator</div>
        </div>
      </div>

      <div style={{ maxWidth: 800, margin: "0 auto", padding: "24px 16px 80px" }}>

        {/* Project Name */}
        <div style={{ marginBottom: 20 }}>
          <label style={labelTextStyle}>Project / Room Name</label>
          <input style={{ ...inputStyle, fontSize: 18, fontWeight: 600, padding: "12px 16px", marginTop: 6, background: "#fff" }} value={projectName} onChange={(e) => setProjectName(e.target.value)} />
        </div>

        <DurationPanel duration={duration} onChange={(patch) => setDuration((p) => ({ ...p, ...patch }))} />

        {/* Shopify CSV Import */}
        <CollapsibleSection icon="🛍️" title="Import from Shopify" badge={csvImport.result ? `${csvImport.result.items.length} found` : null}>
          <div style={{ fontSize: 12, color: "#888", marginBottom: 14, fontFamily: "'DM Sans', sans-serif", lineHeight: 1.6 }}>
            Export your products from Shopify (<strong>Settings → Products → Export</strong>) as a CSV, then upload it here. The importer will pull in item names, prices, weights, and SKUs, and auto-categorize them. You can adjust everything after import.
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            style={{ display: "none" }}
            onChange={handleCSVFile}
          />

          <button
            onClick={() => fileInputRef.current?.click()}
            style={{
              width: "100%", padding: "14px", borderRadius: 10,
              border: "2px dashed #95BF47", background: "#95BF4708",
              color: "#6B8E23", fontSize: 14, fontWeight: 700,
              cursor: "pointer", fontFamily: "'DM Sans', sans-serif",
              display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
              transition: "all 0.15s",
            }}
            onMouseOver={(e) => { e.currentTarget.style.background = "#95BF4715"; e.currentTarget.style.borderColor = "#6B8E23"; }}
            onMouseOut={(e) => { e.currentTarget.style.background = "#95BF4708"; e.currentTarget.style.borderColor = "#95BF47"; }}
          >
            <span style={{ fontSize: 18 }}>📂</span> Upload Shopify CSV
          </button>

          {/* Import Preview */}
          {csvImport.result && csvImport.show && (
            <div style={{ marginTop: 16 }}>
              {csvImport.result.errors.length > 0 && (
                <div style={{ background: "#FFF3F0", border: "1px solid #F5D5CC", borderRadius: 8, padding: 12, marginBottom: 12 }}>
                  {csvImport.result.errors.map((err, i) => (
                    <div key={i} style={{ fontSize: 12, color: "#EB5757", fontFamily: "'DM Sans', sans-serif" }}>⚠️ {err}</div>
                  ))}
                </div>
              )}

              {csvImport.result.items.length > 0 && (
                <>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#2C2C2C", marginBottom: 10, fontFamily: "'DM Sans', sans-serif" }}>
                    Found {csvImport.result.items.length} items — Preview:
                  </div>

                  <div style={{ background: "#fff", border: "1px solid #E8E4DD", borderRadius: 8, overflow: "hidden", marginBottom: 12 }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12, fontFamily: "'DM Sans', sans-serif" }}>
                      <thead>
                        <tr style={{ background: "#F5F3EF" }}>
                          <th style={{ padding: "8px 12px", textAlign: "left", fontWeight: 700, color: "#888", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.06em" }}>Name</th>
                          <th style={{ padding: "8px 12px", textAlign: "left", fontWeight: 700, color: "#888", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.06em" }}>Category</th>
                          <th style={{ padding: "8px 12px", textAlign: "right", fontWeight: 700, color: "#888", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.06em" }}>Value</th>
                          <th style={{ padding: "8px 12px", textAlign: "left", fontWeight: 700, color: "#888", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.06em" }}>Weight</th>
                        </tr>
                      </thead>
                      <tbody>
                        {csvImport.preview?.map((item, i) => {
                          const cat = CATEGORIES[item.category];
                          return (
                            <tr key={i} style={{ borderTop: "1px solid #F0ECE6" }}>
                              <td style={{ padding: "8px 12px", fontWeight: 500, color: "#2C2C2C" }}>{item.name}</td>
                              <td style={{ padding: "8px 12px", color: "#888" }}>{cat?.icon} {cat?.label}</td>
                              <td style={{ padding: "8px 12px", textAlign: "right", fontFamily: "'DM Mono', monospace", fontWeight: 500 }}>${item.value.toFixed(2)}</td>
                              <td style={{ padding: "8px 12px", color: "#888", textTransform: "capitalize" }}>{item.weight}</td>
                            </tr>
                          );
                        })}
                        {csvImport.result.items.length > 5 && (
                          <tr style={{ borderTop: "1px solid #F0ECE6" }}>
                            <td colSpan={4} style={{ padding: "8px 12px", color: "#aaa", fontStyle: "italic", textAlign: "center" }}>
                              ...and {csvImport.result.items.length - 5} more items
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  <div style={{ fontSize: 11, color: "#999", marginBottom: 12, fontFamily: "'DM Sans', sans-serif" }}>
                    Categories are auto-detected from item names. You can change them after import. All items default to "New" condition.
                  </div>

                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      onClick={() => confirmCSVImport("replace")}
                      style={{
                        flex: 1, padding: "10px", borderRadius: 8, border: "none",
                        background: "#2C2C2C", color: "#fff", fontSize: 13, fontWeight: 600,
                        cursor: "pointer", fontFamily: "'DM Sans', sans-serif",
                      }}
                    >
                      Replace All Items
                    </button>
                    <button
                      onClick={() => confirmCSVImport("append")}
                      style={{
                        flex: 1, padding: "10px", borderRadius: 8,
                        border: "1px solid #2C2C2C", background: "#fff",
                        color: "#2C2C2C", fontSize: 13, fontWeight: 600,
                        cursor: "pointer", fontFamily: "'DM Sans', sans-serif",
                      }}
                    >
                      Add to Existing
                    </button>
                    <button
                      onClick={() => setCsvImport({ show: false, result: null, preview: null })}
                      style={{
                        padding: "10px 16px", borderRadius: 8,
                        border: "1px solid #DDD", background: "#fff",
                        color: "#999", fontSize: 13, fontWeight: 600,
                        cursor: "pointer", fontFamily: "'DM Sans', sans-serif",
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </CollapsibleSection>
        <DeliveryPanel delivery={delivery} onChange={(patch) => setDelivery((p) => ({ ...p, ...patch }))} />
        <SettingsPanel settings={settings} onChange={(patch) => setSettings((p) => ({ ...p, ...patch }))} />

        {/* Damage alert banner */}
        {damagedCount > 0 && settings.conditionEnabled && (
          <div style={{
            background: "#FFF3F0", border: "1px solid #F5D5CC", borderRadius: 10,
            padding: "12px 16px", marginBottom: 16, display: "flex", alignItems: "center", gap: 10,
          }}>
            <span style={{ fontSize: 20 }}>⚠️</span>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#EB5757", fontFamily: "'DM Sans', sans-serif" }}>
                {damagedCount} damaged item{damagedCount > 1 ? "s" : ""} in this quote
              </div>
              <div style={{ fontSize: 11, color: "#C0392B", fontFamily: "'DM Sans', sans-serif" }}>
                Damaged items are priced lower. Review condition notes before sending quote to client.
              </div>
            </div>
          </div>
        )}

        {/* Category Filters */}
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 16 }}>
          <button onClick={() => setFilterCat("all")} style={{
            padding: "6px 14px", borderRadius: 20,
            border: filterCat === "all" ? "2px solid #2C2C2C" : "1px solid #DDD8D0",
            background: filterCat === "all" ? "#2C2C2C" : "#fff",
            color: filterCat === "all" ? "#fff" : "#666",
            fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "'DM Sans', sans-serif",
          }}>All ({items.length})</button>
          {Object.entries(CATEGORIES).map(([key, cat]) => {
            const count = items.filter((i) => i.category === key).length;
            if (count === 0) return null;
            return (
              <button key={key} onClick={() => setFilterCat(key)} style={{
                padding: "6px 14px", borderRadius: 20,
                border: filterCat === key ? `2px solid ${cat.color}` : "1px solid #DDD8D0",
                background: filterCat === key ? cat.color + "15" : "#fff",
                color: filterCat === key ? cat.color : "#666",
                fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "'DM Sans', sans-serif",
              }}>{cat.icon} {cat.label} ({count})</button>
            );
          })}
        </div>

        {/* Item List */}
        <div style={{ marginBottom: 16 }}>
          {filteredItems.map((item) => {
            const realIdx = items.indexOf(item);
            return <ItemCard key={realIdx} item={item} index={realIdx} settings={settings} onUpdate={updateItem} onRemove={removeItem} />;
          })}
        </div>

        {/* Add Item */}
        {!showAddForm ? (
          <button onClick={() => setShowAddForm(true)} style={{
            width: "100%", padding: "14px", borderRadius: 12, border: "2px dashed #D4CFC6",
            background: "transparent", color: "#999", fontSize: 14, fontWeight: 600,
            cursor: "pointer", fontFamily: "'DM Sans', sans-serif", marginBottom: 28,
          }}
            onMouseOver={(e) => { e.target.style.borderColor = "#2D9CDB"; e.target.style.color = "#2D9CDB"; }}
            onMouseOut={(e) => { e.target.style.borderColor = "#D4CFC6"; e.target.style.color = "#999"; }}
          >+ Add Item</button>
        ) : (
          <div style={{ background: "#fff", border: "2px solid #2D9CDB", borderRadius: 14, padding: 20, marginBottom: 28 }}>
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 14, color: "#2C2C2C" }}>Add New Item</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <label style={labelStyle}><span style={labelTextStyle}>Item Name</span><input style={inputStyle} value={newItem.name} onChange={(e) => setNewItem((p) => ({ ...p, name: e.target.value }))} placeholder="e.g. Velvet Accent Chair" /></label>
              <label style={labelStyle}><span style={labelTextStyle}>Category</span><select style={inputStyle} value={newItem.category} onChange={(e) => setNewItem((p) => ({ ...p, category: e.target.value }))}>{Object.entries(CATEGORIES).map(([k, v]) => (<option key={k} value={k}>{v.icon} {v.label}</option>))}</select></label>
              <label style={labelStyle}><span style={labelTextStyle}>Item Value ($)</span><input style={inputStyle} type="number" min={0} value={newItem.value} onChange={(e) => setNewItem((p) => ({ ...p, value: Number(e.target.value) }))} /></label>
              <label style={labelStyle}><span style={labelTextStyle}>Times Used</span><input style={inputStyle} type="number" min={0} value={newItem.timesUsed} onChange={(e) => setNewItem((p) => ({ ...p, timesUsed: Number(e.target.value) }))} /></label>
              <label style={labelStyle}><span style={labelTextStyle}>Weight</span><select style={inputStyle} value={newItem.weight} onChange={(e) => setNewItem((p) => ({ ...p, weight: e.target.value }))}>{WEIGHT_CLASSES.map((w) => <option key={w.value} value={w.value}>{w.label}</option>)}</select></label>
              <label style={labelStyle}><span style={labelTextStyle}>Condition</span><select style={inputStyle} value={newItem.condition} onChange={(e) => setNewItem((p) => ({ ...p, condition: e.target.value }))}>{CONDITION_LEVELS.map((cl) => <option key={cl.value} value={cl.value}>{cl.dot} {cl.label}</option>)}</select></label>
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 14, justifyContent: "flex-end" }}>
              <button onClick={() => setShowAddForm(false)} style={{ padding: "10px 20px", borderRadius: 8, border: "1px solid #DDD", background: "#fff", color: "#888", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "'DM Sans', sans-serif" }}>Cancel</button>
              <button onClick={addItem} style={{ padding: "10px 24px", borderRadius: 8, border: "none", background: "#2C2C2C", color: "#fff", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "'DM Sans', sans-serif" }}>Add Item</button>
            </div>
          </div>
        )}

        {/* ====== SUMMARY ====== */}
        <div style={{ background: "#2C2C2C", borderRadius: 16, padding: "24px 24px 20px", color: "#fff" }}>
          <div style={{ fontWeight: 700, fontSize: 13, color: "#A89F91", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 16 }}>
            Pricing Summary — {projectName}
          </div>

          {categoryTotals.map((c) => (
            <div key={c.key} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: "1px solid #3A3A3A" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ width: 8, height: 8, borderRadius: 4, background: c.color, flexShrink: 0 }} />
                <span style={{ fontSize: 14 }}>{c.icon} {c.label}<span style={{ color: "#777", fontSize: 12, marginLeft: 6 }}>({c.count} items)</span></span>
              </div>
              <span style={{ fontFamily: "'DM Mono', monospace", fontWeight: 600, fontSize: 14, color: "#56CCF2" }}>${c.total.toFixed(2)}</span>
            </div>
          ))}

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", padding: "12px 0 8px", borderBottom: "1px solid #3A3A3A" }}>
            <span style={{ fontSize: 13, color: "#999" }}>Items subtotal (1 month base)</span>
            <span style={{ fontFamily: "'DM Mono', monospace", fontWeight: 500, fontSize: 14, color: "#aaa" }}>${itemsSubtotal.toFixed(2)}</span>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", padding: "8px 0", borderBottom: "1px solid #3A3A3A" }}>
            <span style={{ fontSize: 13, color: "#999" }}>📅 Duration: {effectiveMonths} month{effectiveMonths !== 1 ? "s" : ""} (×{durationMultiplier.toFixed(2)})</span>
            <span style={{ fontFamily: "'DM Mono', monospace", fontWeight: 600, fontSize: 14, color: "#56CCF2" }}>${itemsWithDuration.toFixed(2)}</span>
          </div>

          {delivery.enabled && (
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", padding: "8px 0", borderBottom: "1px solid #3A3A3A" }}>
              <span style={{ fontSize: 13, color: "#999" }}>
                🚚 Delivery & pickup ({delivery.distance} mi, {delivery.trips} trip{delivery.trips > 1 ? "s" : ""})
                {delivery.overrideFee !== null && <span style={{ color: "#F2994A" }}> ✎</span>}
              </span>
              <span style={{ fontFamily: "'DM Mono', monospace", fontWeight: 600, fontSize: 14, color: delivery.overrideFee !== null ? "#F2994A" : "#56CCF2" }}>${deliveryFee.toFixed(2)}</span>
            </div>
          )}

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: 18, paddingTop: 14, borderTop: "2px solid #D4A574" }}>
            <span style={{ fontFamily: "'Playfair Display', serif", fontSize: 18, fontWeight: 700 }}>Grand Total</span>
            <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 28, fontWeight: 600, color: "#F2C94C", letterSpacing: "-0.02em" }}>${grandTotal.toFixed(2)}</span>
          </div>
          <div style={{ fontSize: 11, color: "#666", marginTop: 8 }}>
            {items.length} items · {effectiveMonths} month{effectiveMonths !== 1 ? "s" : ""} · {items.filter((i) => i.baseRate !== null).length} overrides
            {damagedCount > 0 && <span style={{ color: "#EB5757" }}> · {damagedCount} damaged</span>}
            {delivery.enabled && ` · ${delivery.distance} mi delivery`}
          </div>
        </div>
      </div>
    </div>
  );
}
