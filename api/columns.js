// Köşe yazıları: yalnızca manşet, yazar adı, kaynak ve orijinal bağlantı tutulur; yazı metni alınmaz.
// Son 48 saatteki yazılar gösterilir. Yeni gazete eklemek için SOURCES'a bir satır eklemek yeterli.
// Adreslerin bir kısmı doğrulanmadı; çalışmayan akış sayfadaki "Kaynaklarımız" penceresinde hata olarak görünür.
const { XMLParser } = require("fast-xml-parser");
const SOURCES = [
  { name: "Habertürk", url: "https://www.haberturk.com/rss/kategori/yazarlar.xml" },
  { name: "Sözcü", url: "https://www.sozcu.com.tr/feeds-rss-category-yazar" },
  { name: "Hürriyet", url: "https://www.hurriyet.com.tr/rss/yazarlar" },
  { name: "Milliyet", url: "https://www.milliyet.com.tr/rss/rssnew/yazarlarrss.xml" },
  { name: "Sabah", url: "https://www.sabah.com.tr/rss/yazarlar.xml" },
  { name: "Cumhuriyet", url: "https://www.cumhuriyet.com.tr/rss/yazarlar" },
  { name: "Yeni Şafak", url: "https://www.yenisafak.com/rss?xml=yazarlar", backup: "https://news.google.com/rss/search?q=site:yenisafak.com/yazarlar+when:2d&hl=tr&gl=TR&ceid=TR:tr" },
  { name: "Karar", url: "https://www.karar.com/rss/yazarlar" },
  { name: "Star", url: "https://www.star.com.tr/rss/yazarlar.xml" },
  { name: "Akşam", url: "https://www.aksam.com.tr/rss/yazarlar" },
  { name: "Posta", url: "https://www.posta.com.tr/rss/yazarlar" },
  { name: "Türkiye Gazetesi", url: "https://www.turkiyegazetesi.com.tr/rss/yazarlar" },
  { name: "Takvim", url: "https://www.takvim.com.tr/rss/yazarlar.xml" },
  { name: "T24", url: "https://t24.com.tr/rss/yazarlar" },
  { name: "BirGün", url: "https://www.birgun.net/rss/yazarlar" },
  { name: "Evrensel", url: "https://www.evrensel.gen.tr/rss/yazarlar" },
  { name: "Gazete Duvar", url: "https://www.gazeteduvar.com.tr/export/rss/yazarlar" },
  { name: "Dünya Gazetesi", url: "https://www.dunya.com/rss?kosekategori=yazarlar" },
  { name: "Diken", url: "https://www.diken.com.tr/kategori/kose-yazilari/feed/" }
];
const parser = new XMLParser({ ignoreAttributes: false, textNodeName: "#text" });
const txt = (x) => (x && typeof x === "object" ? x.name || x["#text"] || "" : String(x || ""));
const clean = (s) => txt(s).replace(/<[^>]*>/g, " ").replace(/&[a-z#0-9]+;/gi, " ").replace(/\s+/g, " ").trim();

// Gazetenin kendi akışı boş ya da hatalıysa yedek adres (Google Haberler) denenir.
async function pull(s) {
  const first = await read(s);
  if (first.count || !s.backup) return first;
  const second = await read({ name: s.name, url: s.backup });
  second.items.forEach((n) => { n.title = n.title.replace(/\s+-\s+Yeni Şafak$/i, ""); });
  return second.count ? second : first;
}

async function read(s) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), 7000);
  try {
    const r = await fetch(s.url, { signal: c.signal, headers: { "user-agent": "Mozilla/5.0 (compatible; GundemMerkezi/0.2; +https://gundem-merkezi-site.vercel.app)", accept: "application/rss+xml, application/xml, text/xml, */*" } });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const x = parser.parse(await r.text());
    let raw = (x.rss && x.rss.channel && x.rss.channel.item) || (x.feed && x.feed.entry) || [];
    if (!Array.isArray(raw)) raw = [raw];
    const items = [];
    for (const it of raw.slice(0, 40)) {
      const l = it.link && typeof it.link === "object" ? it.link["@_href"] || it.link["#text"] : it.link;
      const d = new Date(it.pubDate || it.published || it.updated || it["dc:date"]);
      const title = clean(it.title);
      if (!title || !/^https:\/\//.test(l || "") || isNaN(d) || d > Date.now() + 600000) continue;
      items.push({ title, link: l, source: s.name, author: clean(it["dc:creator"] || it.author || it["itunes:author"] || ""), published: d.toISOString() });
    }
    return { name: s.name, ok: true, count: items.length, items };
  } catch (e) {
    return { name: s.name, ok: false, count: 0, error: e.name === "AbortError" ? "zaman aşımı" : e.message, items: [] };
  } finally { clearTimeout(t); }
}

module.exports = async (req, res) => {
  const results = await Promise.all(SOURCES.map(pull));
  const since = Date.now() - 48 * 36e5;
  const seen = new Set();
  const items = results.flatMap((r) => r.items)
    .filter((n) => new Date(n.published) > since && !seen.has(n.link) && seen.add(n.link))
    .sort((a, b) => new Date(b.published) - new Date(a.published)).slice(0, 300);
  res.setHeader("Cache-Control", "s-maxage=600, stale-while-revalidate=300");
  res.status(200).json({ updated: new Date().toISOString(), items, sources: results.map(({ items, ...r }) => r) });
};
