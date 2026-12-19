// Altın ve gümüş: Gold-API.com spot fiyatı (USD / troy ons), anahtarsız ve ücretsiz. Veri gösterge niteliğindedir.
// Günlük değişim: Stooq günlük kapanış geçmişinden (ücretsiz CSV) bir önceki kapanışa göre hesaplanır; Stooq'a ulaşılamazsa değişim null döner.
// Gram TL değeri tarayıcıda, TCMB USD kuruyla hesaplanır. Ticari yayından önce sağlayıcıların şartları kontrol edilmelidir.
async function get(u, text) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), 8000);
  try { const r = await fetch(u, { signal: c.signal }); return r.ok ? await (text ? r.text() : r.json()) : null; }
  catch (e) { return null; } finally { clearTimeout(t); }
}
// Stooq CSV: Date,Open,High,Low,Close,Volume — bugünden önceki son kapanışı döndürür
async function prevClose(sym) {
  const csv = await get("https://stooq.com/q/d/l/?s=" + sym + "&i=d", true);
  if (!csv) return null;
  const today = new Date().toISOString().slice(0, 10);
  const rows = csv.trim().split("\n").slice(1).map((l) => l.split(","));
  for (let i = rows.length - 1; i >= 0; i--) {
    const c = parseFloat(rows[i][4]);
    if (rows[i][0] < today && c > 0) return c;
  }
  return null;
}
// Stooq yanıt vermezse yedek: dünkü ons fiyatı (fawazahmed0/currency-api).
async function yesterday(code) {
  const day = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  const j = await get("https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@" + day + "/v1/currencies/" + code + ".json");
  return (j && j[code] && j[code].usd) || null;
}
module.exports = async (req, res) => {
  const [g, s, pg, ps] = await Promise.all([get("https://api.gold-api.com/price/XAU"), get("https://api.gold-api.com/price/XAG"), prevClose("xauusd").then((v) => v || yesterday("xau")), prevClose("xagusd").then((v) => v || yesterday("xag"))]);
  if (!g || !s || !(g.price > 0) || !(s.price > 0)) return res.status(502).json({ error: "Gold-API.com'a ulaşılamadı" });
  const ch = (now, p) => (p ? ((now - p) / p) * 100 : null);
  res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=300");
  res.status(200).json({
    source: "Gold-API.com (spot, USD/ons); değişim: Stooq önceki kapanış",
    xau: { usd: g.price, change: ch(g.price, pg), updatedAt: g.updatedAt || null },
    xag: { usd: s.price, change: ch(s.price, ps), updatedAt: s.updatedAt || null }
  });
};
