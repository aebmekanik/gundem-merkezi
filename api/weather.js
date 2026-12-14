// Veri: Open-Meteo (anahtarsız). Ücretsiz sürüm ticari olmayan kullanım içindir;
// ticari yayına geçmeden önce Open-Meteo'nun ücretli planına bakılmalıdır.
// Not: Şimdilik 20 şehir taranır, 81 ile tamamlanacak.
const CITIES = {
  "Adana": [37.0, 35.32], "Ağrı": [39.72, 43.05], "Ankara": [39.93, 32.86], "Antalya": [36.9, 30.7],
  "Bursa": [40.18, 29.06], "Diyarbakır": [37.91, 40.24], "Edirne": [41.68, 26.56], "Erzurum": [39.9, 41.27],
  "Gaziantep": [37.07, 37.38], "İstanbul": [41.01, 28.98], "İzmir": [38.42, 27.14], "Kars": [40.6, 43.1],
  "Kayseri": [38.73, 35.48], "Konya": [37.87, 32.48], "Muğla": [37.22, 28.36], "Sakarya": [40.78, 30.4],
  "Samsun": [41.29, 36.33], "Şanlıurfa": [37.16, 38.79], "Trabzon": [41.0, 39.72], "Van": [38.49, 43.38]
};

module.exports = async (req, res) => {
  const q = req.query || {};
  let pts;
  if (q.lat !== undefined && q.lon !== undefined) {
    const la = Number(q.lat), lo = Number(q.lon);
    if (!(Math.abs(la) <= 90 && Math.abs(lo) <= 180)) return res.status(400).json({ error: "geçersiz konum" });
    pts = [["Konum", [la, lo]]];
  } else if (q.city) {
    if (!CITIES[q.city]) return res.status(400).json({ error: "bilinmeyen şehir" });
    pts = [[q.city, CITIES[q.city]]];
  } else pts = Object.entries(CITIES);

  try {
    const url = "https://api.open-meteo.com/v1/forecast?latitude=" + pts.map((p) => p[1][0]).join(",") +
      "&longitude=" + pts.map((p) => p[1][1]).join(",") + "&current=temperature_2m,weather_code,is_day&timezone=auto";
    const r = await fetch(url);
    if (!r.ok) throw new Error("HTTP " + r.status);
    const j = await r.json();
    const arr = Array.isArray(j) ? j : [j];
    const cities = arr.map((x, i) => ({
      name: pts[i][0], temp: x.current.temperature_2m, code: x.current.weather_code, isDay: !!x.current.is_day
    }));
    const sorted = cities.slice().sort((a, b) => a.temp - b.temp);
    res.setHeader("Cache-Control", "s-maxage=600, stale-while-revalidate=300");
    res.status(200).json({ updated: new Date().toISOString(), source: "Open-Meteo", cities, coldest: sorted[0], hottest: sorted[sorted.length - 1] });
  } catch (e) {
    res.status(502).json({ error: e.message });
  }
};
