const { XMLParser } = require("fast-xml-parser");

// Kaynak listesi. on:false olanlar, kullanım şartları incelenene kadar kapalıdır.
// RSS adreslerini sen değiştirebilirsin; çalışmayan kaynak sayfa altındaki durum listesinde hata olarak görünür.
const SOURCES = [
  { name: "BBC Türkçe", url: "https://feeds.bbci.co.uk/turkce/rss.xml", on: true },
  { name: "DW Türkçe", url: "https://rss.dw.com/xml/rss-tur-all", on: true },
  { name: "T24", url: "https://t24.com.tr/rss", on: true },
  { name: "Medyascope", url: "https://medyascope.tv/feed/", on: true },
  { name: "Euronews Türkçe", url: "https://tr.euronews.com/rss", on: true },
  { name: "Habertürk", url: "https://www.haberturk.com/rss", on: true },
  { name: "Anadolu Ajansı", url: "https://www.aa.com.tr/tr/rss/default?cat=guncel", on: false }
];

// Basit anahtar kelime ile konu tahmini (ileride geliştirilecek).
const CATS = [
  ["Borsa", /borsa|bist|hisse/i],
  ["Spor", /maç|futbol|basketbol|voleybol|süper lig|şampiyon|transfer|olimpiyat|galatasaray|fenerbahçe|beşiktaş|trabzonspor/i],
  ["Ekonomi", /dolar|enflasyon|faiz|ekonomi|merkez bankası|bütçe|zam\b|asgari ücret/i],
  ["Siyaset", /meclis|chp|akp|mhp|dem parti|seçim|cumhurbaşkanı|bakan\b|belediye/i],
  ["Dünya", /ukrayna|rusya|israil|gazze|abd\b|trump|avrupa|çin\b|iran|suriye|nato|ab\b/i],
  ["Sağlık", /sağlık|hastane|salgın|ilaç|kanser|aşı/i],
  ["Teknoloji", /yapay zeka|teknoloji|telefon|yazılım|siber|uzay/i],
  ["Kültür", /kitap|sinema|film|müze|tiyatro|festival|sergi|konser|edebiyat/i],
  ["Çevre ve İklim", /iklim|deprem|sel\b|orman|yangın|kuraklık/i]
];
const guess = (t) => { for (const [c, r] of CATS) if (r.test(t)) return c; return "Gündem"; };

const parser = new XMLParser({ ignoreAttributes: false, textNodeName: "#text" });
const txt = (x) => (x && typeof x === "object" ? x["#text"] || "" : String(x || ""));
const clean = (s) => txt(s).replace(/<[^>]*>/g, " ").replace(/&[a-z#0-9]+;/gi, " ").replace(/\s+/g, " ").trim();
const cut = (s, n) => (s.length <= n ? s : s.slice(0, n).replace(/\s+\S*$/, "") + "…");
const toks = (t) => new Set(t.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, "").split(" ").filter((w) => w.length > 3));
const jac = (a, b) => { let i = 0; a.forEach((w) => b.has(w) && i++); const u = a.size + b.size - i; return u ? i / u : 0; };

async function pull(s) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), 8000);
  try {
    const r = await fetch(s.url, { signal: c.signal, headers: { "user-agent": "GundemMerkezi/0.1 (RSS okuyucu)" } });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const x = parser.parse(await r.text());
    let raw = (x.rss && x.rss.channel && x.rss.channel.item) || (x.feed && x.feed.entry) || (x["rdf:RDF"] && x["rdf:RDF"].item) || [];
    if (!Array.isArray(raw)) raw = [raw];
    const items = [];
    for (const it of raw.slice(0, 25)) {
      const l = it.link && typeof it.link === "object" ? it.link["@_href"] || it.link["#text"] : it.link;
      const d = new Date(it.pubDate || it.published || it.updated || it["dc:date"]);
      const title = clean(it.title);
      if (!title || !/^https?:\/\//.test(l || "") || isNaN(d)) continue;
      items.push({
        title, link: l, source: s.name, category: guess(title),
        published: d.toISOString(),
        summary: cut(clean(it.description || it.summary || ""), 160),
        also: []
      });
    }
    return { name: s.name, ok: true, count: items.length, items };
  } catch (e) {
    return { name: s.name, ok: false, count: 0, error: e.name === "AbortError" ? "zaman aşımı" : e.message, items: [] };
  } finally { clearTimeout(t); }
}

module.exports = async (req, res) => {
  const results = await Promise.all(SOURCES.filter((s) => s.on).map(pull));
  const all = results.flatMap((r) => r.items).sort((a, b) => new Date(b.published) - new Date(a.published));
  const kept = [];
  for (const n of all) {
    n._t = toks(n.title);
    const m = kept.find((k) => k.source !== n.source && jac(k._t, n._t) >= 0.5);
    if (m) { if (m.also.indexOf(n.source) < 0) m.also.push(n.source); } else kept.push(n);
  }
  const now = Date.now();
  kept.forEach((n) => { n.score = n.also.length * 10 + Math.max(0, 10 - (now - new Date(n.published)) / 8.64e6); });
  const top = kept.slice().sort((a, b) => b.score - a.score).slice(0, 5);
  const strip = (n) => { const { _t, ...o } = n; return o; };
  res.setHeader("Cache-Control", "s-maxage=600, stale-while-revalidate=300");
  res.status(200).json({
    updated: new Date().toISOString(),
    items: kept.slice(0, 150).map(strip),
    top: top.map(strip),
    sources: results.map(({ items, ...r }) => r)
  });
};
