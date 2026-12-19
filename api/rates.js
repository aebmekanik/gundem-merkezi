// Veri: TCMB günlük döviz kurları (resmî, ücretsiz). Anlık değil, iş günleri yaklaşık 15:30'da yayımlanan gösterge kurdur.
// Değişim, bir önceki yayımlanan iş gününe göre hesaplanır.
// TCMB listesinde olmayan paralar (Ukrayna grivnası, İsrail şekeli, Suriye lirası, Lübnan lirası vb.) için
// open.er-api.com (ExchangeRate-API, ücretsiz, anahtarsız; kullanımda atıf gerekir) çapraz kuru kullanılır:
//   TL = TCMB USD satış ÷ (1 USD'nin o paradaki karşılığı). Bunlar gösterge niteliğindedir, değişim yüzdesi yoktur.
const { XMLParser } = require("fast-xml-parser");
const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_" });
const BASE = "https://www.tcmb.gov.tr/kurlar/";
const num = (x) => { const n = parseFloat(x); return isFinite(n) ? n : null; };

function read(xml) {
  const j = parser.parse(xml).Tarih_Date;
  const list = Array.isArray(j.Currency) ? j.Currency : [j.Currency];
  const rates = {};
  for (const c of list) {
    const v = num(c.ForexSelling) || num(c.BanknoteSelling);
    if (v) rates[c["@_Kod"]] = { name: c.Isim, tl: v / (num(c.Unit) || 1) };
  }
  return { date: j["@_Tarih"], rates };
}
async function get(url, json) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), 8000);
  try {
    const r = await fetch(url, { signal: c.signal });
    return r.ok ? await (json ? r.json() : r.text()) : null;
  } catch (e) { return null; } finally { clearTimeout(t); }
}
const p2 = (n) => String(n).padStart(2, "0");

module.exports = async (req, res) => {
  try {
    const [t, ex] = await Promise.all([get(BASE + "today.xml"), get("https://open.er-api.com/v6/latest/USD", true)]);
    if (!t) throw new Error("TCMB'ye ulaşılamadı");
    const today = read(t);
    const [dd, mm, yy] = today.date.split(".").map(Number);
    let prev = null;
    for (let i = 1; i <= 7 && !prev; i++) {
      const d = new Date(Date.UTC(yy, mm - 1, dd - i));
      const Y = d.getUTCFullYear(), M = p2(d.getUTCMonth() + 1), D = p2(d.getUTCDate());
      const x = await get(`${BASE}${Y}${M}/${D}${M}${Y}.xml`);
      if (x) { try { prev = read(x); } catch (e) {} }
    }
    const out = {};
    for (const [k, v] of Object.entries(today.rates)) {
      const p = prev && prev.rates[k] ? prev.rates[k].tl : null;
      out[k] = { name: v.name, tl: v.tl, change: p ? ((v.tl - p) / p) * 100 : null };
    }
    // TCMB'de bulunmayanlar: USD çapraz kuru
    const others = {};
    const usd = today.rates.USD && today.rates.USD.tl;
    if (ex && ex.result === "success" && ex.rates && usd) {
      for (const [k, r] of Object.entries(ex.rates)) {
        if (!out[k] && r > 0) others[k] = { tl: usd / r, change: null };
      }
    }
    res.setHeader("Cache-Control", "s-maxage=1800, stale-while-revalidate=600");
    res.status(200).json({
      source: "TCMB günlük kur (döviz satış)", date: today.date, prevDate: prev ? prev.date : null, rates: out,
      others, othersSource: Object.keys(others).length ? "open.er-api.com" : null
    });
  } catch (e) {
    res.status(502).json({ error: e.message });
  }
};
