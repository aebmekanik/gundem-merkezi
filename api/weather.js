// Veri: MET Norway (Norveç Meteoroloji Enstitüsü) Locationforecast 2.0 – ücretsiz, anahtarsız.
// Kullanım şartları: kendini tanıtan bir User-Agent (iletişim bilgisiyle) göndermek zorunludur. Vercel ortam değişkeni olarak
//   MET_UA = "GundemMerkezi/0.2 https://siteadresin.vercel.app iletisim@ornek.com"
// tanımla. Veri CC BY 4.0 lisanslıdır; kaynak olarak "MET Norway" gösterilir.
// 81 ilin tamamı taranır; en soğuk ve en sıcak il bunların arasından seçilir. Sonuç 10 dk önbelleğe alınır.
const CITIES = {
  "Adana": [37.0, 35.32], "Adıyaman": [37.76, 38.28], "Afyonkarahisar": [38.76, 30.54], "Ağrı": [39.72, 43.05],
  "Aksaray": [38.37, 34.03], "Amasya": [40.65, 35.83], "Ankara": [39.93, 32.86], "Antalya": [36.9, 30.7],
  "Ardahan": [41.11, 42.7], "Artvin": [41.18, 41.82], "Aydın": [37.85, 27.84], "Balıkesir": [39.65, 27.89],
  "Bartın": [41.64, 32.34], "Batman": [37.88, 41.13], "Bayburt": [40.26, 40.23], "Bilecik": [40.14, 29.98],
  "Bingöl": [38.88, 40.5], "Bitlis": [38.4, 42.11], "Bolu": [40.73, 31.61], "Burdur": [37.72, 30.29],
  "Bursa": [40.18, 29.06], "Çanakkale": [40.15, 26.41], "Çankırı": [40.6, 33.62], "Çorum": [40.55, 34.95],
  "Denizli": [37.78, 29.09], "Diyarbakır": [37.91, 40.24], "Düzce": [40.84, 31.16], "Edirne": [41.68, 26.56],
  "Elazığ": [38.67, 39.22], "Erzincan": [39.75, 39.49], "Erzurum": [39.9, 41.27], "Eskişehir": [39.78, 30.52],
  "Gaziantep": [37.07, 37.38], "Giresun": [40.91, 38.39], "Gümüşhane": [40.46, 39.48], "Hakkâri": [37.58, 43.74],
  "Hatay": [36.4, 36.35], "Iğdır": [39.92, 44.04], "Isparta": [37.76, 30.55], "İstanbul": [41.01, 28.98],
  "İzmir": [38.42, 27.14], "Kahramanmaraş": [37.58, 36.94], "Karabük": [41.2, 32.62], "Karaman": [37.18, 33.22],
  "Kars": [40.6, 43.1], "Kastamonu": [41.38, 33.78], "Kayseri": [38.73, 35.48], "Kilis": [36.72, 37.12],
  "Kırıkkale": [39.85, 33.52], "Kırklareli": [41.74, 27.23], "Kırşehir": [39.15, 34.16], "Kocaeli": [40.77, 29.92],
  "Konya": [37.87, 32.48], "Kütahya": [39.42, 29.98], "Malatya": [38.35, 38.31], "Manisa": [38.61, 27.43],
  "Mardin": [37.31, 40.74], "Mersin": [36.8, 34.64], "Muğla": [37.22, 28.36], "Muş": [38.74, 41.49],
  "Nevşehir": [38.62, 34.71], "Niğde": [37.97, 34.68], "Ordu": [40.98, 37.88], "Osmaniye": [37.07, 36.25],
  "Rize": [41.02, 40.52], "Sakarya": [40.78, 30.4], "Samsun": [41.29, 36.33], "Siirt": [37.93, 41.94],
  "Sinop": [42.03, 35.15], "Sivas": [39.75, 37.02], "Şanlıurfa": [37.16, 38.79], "Şırnak": [37.52, 42.46],
  "Tekirdağ": [40.98, 27.51], "Tokat": [40.31, 36.55], "Trabzon": [41.0, 39.72], "Tunceli": [39.11, 39.55],
  "Uşak": [38.68, 29.41], "Van": [38.49, 43.38], "Yalova": [40.65, 29.27], "Yozgat": [39.82, 34.81], "Zonguldak": [41.46, 31.8]
};
const UA = process.env.MET_UA || "GundemMerkezi/0.2 https://gundem-merkezi-site.vercel.app";
const RAD = Math.PI / 180;

// Güneşin konumu (NOAA yaklaşımı): gündüz/gece ve sabah/akşam evresi için.
function sun(lat, lon, d) {
  const day = Math.floor((d - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5);
  const g = (2 * Math.PI / 365) * (day - 1 + (d.getUTCHours() - 12) / 24);
  const eqt = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const tst = d.getUTCHours() * 60 + d.getUTCMinutes() + eqt + 4 * lon;
  const ha = (tst / 4 - 180) * RAD;
  const cz = Math.sin(lat * RAD) * Math.sin(dec) + Math.cos(lat * RAD) * Math.cos(dec) * Math.cos(ha);
  const el = 90 - Math.acos(Math.max(-1, Math.min(1, cz))) / RAD;
  return { el, morning: Math.sin(ha) < 0 };
}
function phaseOf(lat, lon, d) {
  const s = sun(lat, lon, d);
  if (s.el <= -4) return "night";
  if (s.el < 14) return s.morning ? "dawn" : "dusk";
  return "day";
}
function near(lat, lon) {
  let best = null, bd = 1e9;
  for (const [n, [a, b]] of Object.entries(CITIES)) {
    const x = Math.sin(((a - lat) * RAD) / 2) ** 2 + Math.cos(lat * RAD) * Math.cos(a * RAD) * Math.sin(((b - lon) * RAD) / 2) ** 2;
    if (x < bd) { bd = x; best = n; }
  }
  return best;
}

async function met(name, lat, lon) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), 8000);
  try {
    const r = await fetch("https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=" + lat.toFixed(4) + "&lon=" + lon.toFixed(4), {
      signal: c.signal, headers: { "user-agent": UA, accept: "application/json" }
    });
    if (!r.ok) throw new Error("MET HTTP " + r.status);
    const j = await r.json();
    const ts = j.properties.timeseries[0];
    const n = ts.data.next_1_hours || ts.data.next_6_hours || ts.data.next_12_hours || {};
    return {
      name, lat, lon, temp: ts.data.instant.details.air_temperature,
      symbol: (n.summary && n.summary.symbol_code) || "clearsky_day",
      phase: phaseOf(lat, lon, new Date()), time: ts.time
    };
  } finally { clearTimeout(t); }
}

let CACHE = { t: 0, data: null };

async function all() {
  if (CACHE.data && Date.now() - CACHE.t < 600000) return CACHE.data;
  const entries = Object.entries(CITIES), out = [];
  // MET istek sınırına saygı için 12'şerli gruplar
  for (let i = 0; i < entries.length; i += 12) {
    const part = await Promise.all(entries.slice(i, i + 12).map(([n, p]) => met(n, p[0], p[1]).catch(() => null)));
    out.push(...part.filter(Boolean));
  }
  if (out.length < 20) throw new Error("MET Norway'den yeterli veri alınamadı (" + out.length + "/81)");
  CACHE = { t: Date.now(), data: out };
  return out;
}

module.exports = async (req, res) => {
  const q = req.query || {};
  try {
    let cities;
    if (q.lat !== undefined && q.lon !== undefined) {
      const la = Number(q.lat), lo = Number(q.lon);
      if (!(Math.abs(la) <= 90 && Math.abs(lo) <= 180)) return res.status(400).json({ error: "geçersiz konum" });
      const c = await met("Konum", la, lo);
      c.near = near(la, lo);
      cities = [c];
    } else if (q.city) {
      if (!CITIES[q.city]) return res.status(400).json({ error: "bilinmeyen şehir" });
      cities = [await met(q.city, CITIES[q.city][0], CITIES[q.city][1])];
    } else {
      cities = await all();
    }
    const sorted = cities.slice().sort((a, b) => a.temp - b.temp);
    res.setHeader("Cache-Control", "s-maxage=600, stale-while-revalidate=300");
    res.status(200).json({
      updated: new Date().toISOString(), source: "MET Norway", cities,
      coldest: sorted[0], hottest: sorted[sorted.length - 1], names: Object.keys(CITIES)
    });
  } catch (e) {
    res.status(502).json({ error: e.message });
  }
};
