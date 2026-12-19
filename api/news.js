const { XMLParser } = require("fast-xml-parser");

// ─────────────────────────────────────────────────────────────────────────────
// KAYNAKLAR
// 1) Google Haberler: Türkiye'de yayın yapan TÜM haber sitelerini kapsayan toplayıcı. Her kategori için ayrı
//    konu sorgusu çalışır; haberin gerçek yayıncısı (Hürriyet, NTV, yerel gazeteler, sektör siteleri…) "source" olarak gelir.
//    Böylece belirli kaynaklarla sınırlı kalınmaz.
// 2) Doğrudan RSS: büyük yayıncılar ve kategori uzmanı siteler. Çalışmayan adres sayfa altındaki durum listesinde
//    hata olarak görünür, diğerlerini etkilemez. Yeni kaynak eklemek için D(...) satırı eklemek yeterlidir.
// ─────────────────────────────────────────────────────────────────────────────
const GNQ = (q, hl = "tr", gl = "TR", ceid = "TR:tr") => "https://news.google.com/rss/search?q=" + encodeURIComponent(q) + "&hl=" + hl + "&gl=" + gl + "&ceid=" + ceid;
const GNT = (topic) => "https://news.google.com/rss/headlines/section/topic/" + topic + "?hl=tr&gl=TR&ceid=TR:tr";
const D = (name, url, cat, x) => Object.assign({ name, url, cat, on: true }, x);                       // doğrudan RSS
const G = (cat, tag, q, x) => Object.assign({ name: "Google Haberler", tag, gn: true, max: 30, url: GNQ(q), cat, on: true }, x); // Google arama
const T = (cat, tag, topic) => ({ name: "Google Haberler", tag, gn: true, max: 30, url: GNT(topic), cat, on: true });             // Google konu başlığı

const SOURCES = [
  // ── Google Haberler: genel gündem (Google'ın ilgi sıralaması "hot" ile top 5'e katkı verir)
  { name: "Google Haberler", tag: "Öne Çıkanlar", gn: true, max: 40, hot: true, url: "https://news.google.com/rss?hl=tr&gl=TR&ceid=TR:tr", on: true },
  T("Dünya", "Dünya", "WORLD"),
  T("Gündem", "Türkiye", "NATION"),
  T("Ekonomi", "İş Dünyası", "BUSINESS"),
  T("Teknoloji", "Teknoloji", "TECHNOLOGY"),
  T("Bilim", "Bilim", "SCIENCE"),
  T("Sağlık", "Sağlık", "HEALTH"),

  // ── Google Haberler: her kategori için konu sorgusu
  G("Gündem", "Gündem", "son dakika OR gündem when:1d"),
  G("Dünya", "Dünya", "uluslararası OR dış politika OR savaş OR NATO OR BM OR AB when:1d"),
  G("Siyaset", "Siyaset", "siyaset OR TBMM OR Meclis OR CHP OR AK Parti OR MHP OR DEM Parti OR seçim when:1d"),
  G("Ekonomi", "Ekonomi", "ekonomi OR enflasyon OR Merkez Bankası OR bütçe OR asgari ücret when:1d"),
  G("Ticaret", "Ticaret", "dış ticaret OR ihracat OR ithalat OR e-ticaret OR Ticaret Bakanlığı OR gümrük when:2d"),
  G("Borsa", "Borsa", "Borsa İstanbul OR BIST 100 OR hisse senedi OR halka arz when:1d"),
  G("Finans", "Finans", "bankacılık OR faiz OR kredi OR TCMB OR sigorta OR döviz OR altın fiyatı when:1d"),
  G("Enerji", "Enerji", "enerji OR elektrik OR doğal gaz OR petrol OR yenilenebilir enerji OR EPDK when:2d"),
  G("Tarım", "Tarım", "tarım OR çiftçi OR hasat OR hububat OR hayvancılık OR TMO OR gıda fiyatları when:2d"),
  G("Teknoloji", "Teknoloji", "yapay zeka OR yazılım OR siber güvenlik OR girişim OR akıllı telefon when:1d"),
  G("Bilim", "Bilim", "bilim insanları OR uzay OR keşif OR TÜBİTAK OR araştırma OR astronomi when:3d"),
  G("Sağlık", "Sağlık", "sağlık OR hastane OR hastalık OR Sağlık Bakanlığı OR aşı OR tedavi when:2d"),
  G("Eğitim", "Eğitim", "eğitim OR MEB OR YÖK OR üniversite OR okul OR öğretmen OR sınav when:2d"),
  G("Hukuk", "Hukuk", "mahkeme OR Yargıtay OR Anayasa Mahkemesi OR kanun teklifi OR iddianame OR avukat when:2d"),
  G("Turizm", "Turizm", "turizm OR otel OR turist OR havayolu OR tatil OR seyahat when:3d"),
  G("Kültür", "Kültür", "kültür OR müze OR festival OR arkeoloji OR kültürel miras when:3d"),
  G("Sanat", "Sanat", "sanat OR sergi OR tiyatro OR sinema OR konser OR sanatçı when:3d"),
  G("Edebiyat", "Edebiyat", "edebiyat OR kitap OR yazar OR şair OR roman OR kitap fuarı when:7d"),
  G("Çevre ve İklim", "Çevre", "iklim değişikliği OR çevre OR sıfır atık OR orman yangını OR kuraklık OR hava kirliliği when:3d"),
  G("Kripto Paralar", "Kripto", "kripto para OR bitcoin OR ethereum OR altcoin OR blockchain when:1d"),

  // ── Doğrudan RSS: genel yayıncılar (kategori başlıktan tahmin edilir)
  D("BBC Türkçe", "https://feeds.bbci.co.uk/turkce/rss.xml"),
  D("DW Türkçe", "https://rss.dw.com/xml/rss-tur-all"),
  D("Euronews Türkçe", "https://tr.euronews.com/rss"),
  D("Independent Türkçe", "https://www.indyturk.com/rss.xml"),
  D("T24", "https://t24.com.tr/rss"),
  D("Medyascope", "https://medyascope.tv/feed/"),
  D("Gazete Duvar", "https://www.gazeteduvar.com.tr/export/rss"),
  D("Bianet", "https://bianet.org/biamag.rss"),
  D("BirGün", "https://www.birgun.net/rss/home"),
  D("Evrensel", "https://www.evrensel.gen.tr/rss"),
  D("Diken", "https://www.diken.com.tr/feed/"),
  D("Cumhuriyet", "https://www.cumhuriyet.com.tr/rss"),
  D("Sözcü", "https://www.sozcu.com.tr/feeds-haberler"),
  D("Karar", "https://www.karar.com/rss"),
  D("Yeni Şafak", "https://www.yenisafak.com/rss"),
  D("Star", "https://www.star.com.tr/rss/rss.asp"),
  D("Akşam", "https://www.aksam.com.tr/rss"),
  D("Posta", "https://www.posta.com.tr/rss"),
  D("Hürriyet", "https://www.hurriyet.com.tr/rss/anasayfa"),
  D("Milliyet", "https://www.milliyet.com.tr/rss/rssnew/sondakikarss.xml"),
  D("Sabah", "https://www.sabah.com.tr/rss/anasayfa.xml"),
  D("Habertürk", "https://www.haberturk.com/rss"),
  D("NTV", "https://www.ntv.com.tr/son-dakika.rss"),
  D("CNN Türk", "https://www.cnnturk.com/feed/rss/all/news"),
  D("TRT Haber", "https://www.trthaber.com/sondakika_articles.rss"),
  D("Haber7", "https://www.haber7.com/rss"),

  // ── Doğrudan RSS: kategoriye özel akışlar
  D("Hürriyet", "https://www.hurriyet.com.tr/rss/gundem", "Gündem", { tag: "Gündem" }),
  D("Hürriyet", "https://www.hurriyet.com.tr/rss/dunya", "Dünya", { tag: "Dünya" }),
  D("Hürriyet", "https://www.hurriyet.com.tr/rss/ekonomi", "Ekonomi", { tag: "Ekonomi" }),
  D("Hürriyet", "https://www.hurriyet.com.tr/rss/teknoloji", "Teknoloji", { tag: "Teknoloji" }),
  D("Hürriyet", "https://www.hurriyet.com.tr/rss/saglik", "Sağlık", { tag: "Sağlık" }),
  D("Hürriyet", "https://www.hurriyet.com.tr/rss/egitim", "Eğitim", { tag: "Eğitim" }),
  D("Hürriyet", "https://www.hurriyet.com.tr/rss/kultur-sanat", "Kültür", { tag: "Kültür Sanat" }),
  D("Hürriyet", "https://www.hurriyet.com.tr/rss/seyahat", "Turizm", { tag: "Seyahat" }),
  D("Milliyet", "https://www.milliyet.com.tr/rss/rssnew/dunyarss.xml", "Dünya", { tag: "Dünya" }),
  D("Milliyet", "https://www.milliyet.com.tr/rss/rssnew/ekonomirss.xml", "Ekonomi", { tag: "Ekonomi" }),
  D("Milliyet", "https://www.milliyet.com.tr/rss/rssnew/siyasetrss.xml", "Siyaset", { tag: "Siyaset" }),
  D("Milliyet", "https://www.milliyet.com.tr/rss/rssnew/teknolojirss.xml", "Teknoloji", { tag: "Teknoloji" }),
  D("Sabah", "https://www.sabah.com.tr/rss/dunya.xml", "Dünya", { tag: "Dünya" }),
  D("Sabah", "https://www.sabah.com.tr/rss/ekonomi.xml", "Ekonomi", { tag: "Ekonomi" }),
  D("Sabah", "https://www.sabah.com.tr/rss/teknoloji.xml", "Teknoloji", { tag: "Teknoloji" }),
  D("Sabah", "https://www.sabah.com.tr/rss/saglik.xml", "Sağlık", { tag: "Sağlık" }),
  D("Habertürk", "https://www.haberturk.com/rss/ekonomi.xml", "Ekonomi", { tag: "Ekonomi" }),
  D("Habertürk", "https://www.haberturk.com/rss/dunya.xml", "Dünya", { tag: "Dünya" }),
  D("Habertürk", "https://www.haberturk.com/rss/teknoloji.xml", "Teknoloji", { tag: "Teknoloji" }),
  D("Habertürk", "https://www.haberturk.com/rss/saglik.xml", "Sağlık", { tag: "Sağlık" }),
  D("Habertürk", "https://www.haberturk.com/rss/egitim.xml", "Eğitim", { tag: "Eğitim" }),
  D("Habertürk", "https://www.haberturk.com/rss/kultur-sanat.xml", "Kültür", { tag: "Kültür Sanat" }),
  D("NTV", "https://www.ntv.com.tr/ekonomi.rss", "Ekonomi", { tag: "Ekonomi" }),
  D("NTV", "https://www.ntv.com.tr/dunya.rss", "Dünya", { tag: "Dünya" }),
  D("NTV", "https://www.ntv.com.tr/teknoloji.rss", "Teknoloji", { tag: "Teknoloji" }),
  D("NTV", "https://www.ntv.com.tr/saglik.rss", "Sağlık", { tag: "Sağlık" }),
  D("NTV", "https://www.ntv.com.tr/egitim.rss", "Eğitim", { tag: "Eğitim" }),
  D("NTV", "https://www.ntv.com.tr/sanat.rss", "Sanat", { tag: "Sanat" }),
  D("NTV", "https://www.ntv.com.tr/seyahat.rss", "Turizm", { tag: "Seyahat" }),
  D("CNN Türk", "https://www.cnnturk.com/feed/rss/dunya/news", "Dünya", { tag: "Dünya" }),
  D("CNN Türk", "https://www.cnnturk.com/feed/rss/ekonomi/news", "Ekonomi", { tag: "Ekonomi" }),
  D("CNN Türk", "https://www.cnnturk.com/feed/rss/bilim-teknoloji/news", "Teknoloji", { tag: "Bilim Teknoloji" }),
  D("CNN Türk", "https://www.cnnturk.com/feed/rss/saglik/news", "Sağlık", { tag: "Sağlık" }),
  D("CNN Türk", "https://www.cnnturk.com/feed/rss/kultur-sanat/news", "Kültür", { tag: "Kültür Sanat" }),
  D("TRT Haber", "https://www.trthaber.com/ekonomi_articles.rss", "Ekonomi", { tag: "Ekonomi" }),
  D("TRT Haber", "https://www.trthaber.com/dunya_articles.rss", "Dünya", { tag: "Dünya" }),
  D("TRT Haber", "https://www.trthaber.com/bilim_teknoloji_articles.rss", "Teknoloji", { tag: "Bilim Teknoloji" }),
  D("TRT Haber", "https://www.trthaber.com/saglik_articles.rss", "Sağlık", { tag: "Sağlık" }),
  D("TRT Haber", "https://www.trthaber.com/egitim_articles.rss", "Eğitim", { tag: "Eğitim" }),
  D("TRT Haber", "https://www.trthaber.com/kultur_sanat_articles.rss", "Kültür", { tag: "Kültür Sanat" }),

  // ── Ekonomi, finans, borsa
  D("Bloomberg HT", "https://www.bloomberght.com/rss", "Finans"),
  D("Ekonomim", "https://www.ekonomim.com/export/rss", "Ekonomi"),
  D("Dünya Gazetesi", "https://www.dunya.com/rss", "Ekonomi"),
  D("Para Analiz", "https://www.paraanaliz.com/feed/", "Finans"),
  D("Bigpara", "https://bigpara.hurriyet.com.tr/rss/", "Borsa"),
  D("Investing.com Türkiye", "https://tr.investing.com/rss/news.rss", "Finans"),
  D("Finans Gündem", "https://www.finansgundem.com/rss", "Finans"),

  // ── Kripto
  D("Cointelegraph Türkçe", "https://tr.cointelegraph.com/rss", "Kripto Paralar"),
  D("Coinkolik", "https://coinkolik.com/feed/", "Kripto Paralar"),
  D("Bitcoin Sistemi", "https://bitcoinsistemi.com/feed/", "Kripto Paralar"),
  D("Kriptokoin", "https://kriptokoin.com/feed/", "Kripto Paralar"),

  // ── Teknoloji, bilim
  D("Webrazzi", "https://webrazzi.com/feed/", "Teknoloji"),
  D("ShiftDelete.Net", "https://shiftdelete.net/feed", "Teknoloji"),
  D("DonanımHaber", "https://www.donanimhaber.com/rss/tum/", "Teknoloji"),
  D("Webtekno", "https://www.webtekno.com/rss.xml", "Teknoloji"),
  D("Log", "https://www.log.com.tr/feed/", "Teknoloji"),
  D("Technopat", "https://www.technopat.net/feed/", "Teknoloji"),
  D("Evrim Ağacı", "https://evrimagaci.org/rss.xml", "Bilim"),
  D("Popular Science Türkiye", "https://popsci.com.tr/feed/", "Bilim"),
  D("Bilim ve Gelecek", "https://bilimvegelecek.com.tr/index.php/feed", "Bilim"),

  // ── Enerji, çevre, kültür-sanat-edebiyat
  D("Enerji Günlüğü", "https://www.enerjigunlugu.net/rss", "Enerji"),
  D("Yeşil Gazete", "https://yesilgazete.org/feed/", "Çevre ve İklim"),
  D("Edebiyat Haber", "https://www.edebiyathaber.net/feed/", "Edebiyat"),
  D("Arkitera", "https://www.arkitera.com/feed/", "Sanat"),

  // ── Spor (kasıtlı olarak sınırlı tutuldu; sayfanın spor ağırlıklı olmaması için)
  D("Habertürk Spor", "https://www.haberturk.com/rss/spor.xml", "Spor"),
  D("Sözcü", "https://www.sozcu.com.tr/feeds-rss-category-futbol", "Spor", { tag: "Futbol", sub: 0 }),
  D("Sözcü", "https://www.sozcu.com.tr/feeds-rss-category-basketbol", "Spor", { tag: "Basketbol", sub: 1 }),
  D("Sözcü", "https://www.sozcu.com.tr/feeds-rss-category-voleybol", "Spor", { tag: "Voleybol", sub: 2 }),
  D("Sözcü", "https://www.sozcu.com.tr/feeds-rss-category-diger-sporlar", "Spor", { tag: "Diğer Sporlar" }),
  D("Sözcü", "https://www.sozcu.com.tr/feeds-rss-category-dunyadan-spor", "Spor", { tag: "Dünyadan Futbol", sub: 4 }),
  D("Euronews Spor", "https://tr.euronews.com/rss?level=theme&name=sport", "Spor"),
  D("BBC Sport (İngilizce)", "https://feeds.bbci.co.uk/sport/rss.xml", "Spor", { sub: 4, lang: "en" }),
  D("Sky Sports", "https://www.skysports.com/rss/12040", "Spor", { sub: 4, lang: "en" }),
  G("Spor", "Futbol", "futbol when:1d", { sub: 0, max: 25 }),
  G("Spor", "Basketbol", "basketbol when:2d", { sub: 1, max: 20 }),
  G("Spor", "Voleybol", "voleybol when:3d", { sub: 2, max: 20 }),
  G("Spor", "Milli Sporlar", "milli takım OR olimpiyat OR güreş OR atletizm OR halter OR judo when:3d", { sub: 3, max: 20 }),
  G("Spor", "Dünya Spor", "Şampiyonlar Ligi OR NBA OR Formula 1 OR tenis OR Premier Lig when:1d", { sub: 4, max: 20 }),

  // Kullanım şartları incelenene kadar kapalı
  { name: "Anadolu Ajansı", url: "https://www.aa.com.tr/tr/rss/default?cat=guncel", on: false }
];

// Başlıktan konu tahmini: kaynağın kategorisi belli değilse kullanılır. Sıra önemlidir (özelden genele).
const CATS = [
  ["Kripto Paralar", /kripto|bitcoin|ethereum|altcoin|blockchain|binance|\bcoin\b/i],
  ["Borsa", /borsa|\bbist\b|hisse|endeks|halka arz|temettü/i],
  ["Spor", /maç|futbol|basketbol|voleybol|süper lig|şampiyonlar ligi|transfer|olimpiyat|galatasaray|fenerbahçe|beşiktaş|trabzonspor|hakem|teknik direktör|gol\b/i],
  ["Enerji", /enerji|elektrik|doğalgaz|doğal gaz|petrol|akaryakıt|brent|epdk|nükleer|santral|rüzgar|güneş enerjisi/i],
  ["Tarım", /tarım|çiftçi|hasat|buğday|hububat|fındık|zeytin|hayvancılık|süt üretici|\btmo\b|gübre|sulama|çay üretici/i],
  ["Finans", /banka|kredi|faiz|merkez bankası|tcmb|sigorta|döviz|dolar|\beuro\b|swap|bddk|\bspk\b|altın fiyat/i],
  ["Ticaret", /ihracat|ithalat|dış ticaret|e-ticaret|gümrük|ticaret bakan|esnaf|fuar|tüccar/i],
  ["Ekonomi", /enflasyon|ekonomi|bütçe|asgari ücret|\bzam\b|büyüme|işsizlik|vergi|tüik|emekli|maaş/i],
  ["Hukuk", /mahkeme|yargıtay|danıştay|anayasa mahkemesi|savcı|iddianame|\bdava|hakim|yargı|kanun teklifi|avukat|tutuklan|beraat|hapis/i],
  ["Eğitim", /eğitim|\bmeb\b|\byök\b|üniversite|okul|öğretmen|öğrenci|\blgs\b|\byks\b|sınav|karne/i],
  ["Sağlık", /sağlık|hastane|salgın|ilaç|kanser|aşı\b|doktor|tedavi|hastalık|grip|diyabet/i],
  ["Turizm", /turizm|otel|turist|tatil|havayolu|uçuş|tur operatör|plaj|kruvaziyer/i],
  ["Çevre ve İklim", /iklim|çevre|sıfır atık|orman|yangın|kuraklık|\bsel\b|deprem|fırtına|kirlilik|karbon|doğa\b|biyoçeşitlilik/i],
  ["Bilim", /bilim|uzay|\bnasa\b|astronom|keşif|araştırmacı|tübitak|fizik|kimya|gezegen|fosil|teleskop/i],
  ["Teknoloji", /yapay zeka|teknoloji|telefon|yazılım|siber|iphone|android|işlemci|robot|uygulama|internet/i],
  ["Edebiyat", /edebiyat|şair|yazar|roman|kitap|şiir|öykü|kitap fuarı/i],
  ["Sanat", /sanat|sergi|tiyatro|sinema|\bfilm\b|dizi\b|konser|müzik|ressam|heykel|opera|bale|albüm/i],
  ["Kültür", /kültür|müze|festival|miras|arkeoloji|tarihi|anıt/i],
  ["Siyaset", /meclis|\bchp\b|\bakp\b|ak parti|\bmhp\b|dem parti|seçim|cumhurbaşkanı|bakan\b|belediye|tbmm|milletvekili|erdoğan|özgür özel|bahçeli/i],
  ["Dünya", /ukrayna|rusya|israil|gazze|\babd\b|trump|avrupa|\bçin\b|iran|suriye|nato\b|\bab\b|putin|zelenski|filistin|lübnan|hamas|\bbm\b/i]
];
const guess = (t) => { for (const [c, r] of CATS) if (r.test(t)) return c; return "Gündem"; };

const parser = new XMLParser({ ignoreAttributes: false, textNodeName: "#text" });
const txt = (x) => (x && typeof x === "object" ? x["#text"] || "" : String(x || ""));
const clean = (s) => txt(s).replace(/<[^>]*>/g, " ").replace(/&[a-z#0-9]+;/gi, " ").replace(/\s+/g, " ").trim();
const cut = (s, n) => (s.length <= n ? s : s.slice(0, n).replace(/\s+\S*$/, "") + "…");
const toks = (t) => new Set(t.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, "").split(" ").filter((w) => w.length > 3));
const jac = (a, b) => { let i = 0; a.forEach((w) => b.has(w) && i++); const u = a.size + b.size - i; return u ? i / u : 0; };
// Aynı yayıncının farklı yazılışlarını ("Sözcü", "Sözcü Gazetesi", "sozcu.com.tr") tek yayıncı say.
const outlet = (s) => s.toLowerCase().replace(/\.(com|net|org|gen)(\.tr)?\b/g, "").replace(/gazetesi|gazete\b/g, "").replace(/[^\p{L}\p{N}]/gu, "");

async function pull(s) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), 7000);
  const label = s.name + (s.tag ? " · " + s.tag : "");
  try {
    const r = await fetch(s.url, {
      signal: c.signal,
      headers: { "user-agent": "Mozilla/5.0 (compatible; GundemMerkezi/0.2; +https://gundem-merkezi-site.vercel.app)", accept: "application/rss+xml, application/xml, text/xml, */*" }
    });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const x = parser.parse(await r.text());
    let raw = (x.rss && x.rss.channel && x.rss.channel.item) || (x.feed && x.feed.entry) || (x["rdf:RDF"] && x["rdf:RDF"].item) || [];
    if (!Array.isArray(raw)) raw = [raw];
    const items = [];
    for (const it of raw.slice(0, s.max || 20)) {
      const l = it.link && typeof it.link === "object" ? it.link["@_href"] || it.link["#text"] : it.link;
      const d = new Date(it.pubDate || it.published || it.updated || it["dc:date"]);
      const o = s.gn ? clean(it.source || "") : "";
      const full = clean(it.title);
      const title = o && full.endsWith(" - " + o) ? full.slice(0, -(o.length + 3)) : full;
      if (!title || !/^https?:\/\//.test(l || "") || isNaN(d) || d > Date.now() + 600000) continue;
      items.push({
        title, link: l, source: o || s.name, category: s.cat || guess(title), lang: s.lang || "tr", via: s.gn ? "Google Haberler" : undefined,
        published: d.toISOString(),
        summary: s.gn ? "" : cut(clean(it.description || it.summary || ""), 160),
        also: [], sub: s.sub,
        hot: s.hot ? Math.max(0, 25 - items.length) : 0 // Google'ın "öne çıkanlar" sıralamasındaki yeri
      });
    }
    return { name: label, ok: true, count: items.length, items };
  } catch (e) {
    return { name: label, ok: false, count: 0, error: e.name === "AbortError" ? "zaman aşımı" : e.message, items: [] };
  } finally { clearTimeout(t); }
}

module.exports = async (req, res) => {
  const results = await Promise.all(SOURCES.filter((s) => s.on).map(pull));
  const all = results.flatMap((r) => r.items).sort((a, b) => new Date(b.published) - new Date(a.published));

  // 1) Aynı bağlantıyı tekilleştir
  const seenL = new Map();
  const uniq = all.filter((n) => {
    const o = seenL.get(n.link);
    if (!o) { seenL.set(n.link, n); return true; }
    if (n.sub !== undefined && o.sub === undefined) o.sub = n.sub;
    if (n.category === "Spor") o.category = "Spor";
    o.hot = Math.max(o.hot || 0, n.hot || 0);
    return false;
  });

  // 2) Farklı yayıncılardaki aynı haberi tek habere topla (ters indeksle hızlı karşılaştırma).
  //    Haberi kaç ayrı yayıncının verdiği, "ilgi" puanının ana girdisidir.
  const kept = [], idx = new Map();
  for (const n of uniq) {
    n._t = toks(n.title);
    n._k = outlet(n.source);
    const cnt = new Map();
    n._t.forEach((w) => (idx.get(w) || []).forEach((i) => cnt.set(i, (cnt.get(i) || 0) + 1)));
    let m = null, same = false;
    for (const [i, c] of cnt) {
      if (c < 2) continue;
      const k = kept[i], j = jac(k._t, n._t);
      if (!k._o.has(n._k) && j >= 0.5) { m = k; break; }          // başka yayıncıda aynı haber → kapsama sayısı artar
      if (k._o.has(n._k) && j >= 0.8) { m = k; same = true; break; } // aynı yayıncının kopya başlığı → yok say
    }
    if (m && same) {
      m.hot = Math.max(m.hot || 0, n.hot || 0);
    } else if (m) {
      m._o.add(n._k);
      if (m.also.indexOf(n.source) < 0) m.also.push(n.source);
      m.hot = Math.max(m.hot || 0, n.hot || 0);
      if (n.sub !== undefined && m.sub === undefined) m.sub = n.sub;
    } else {
      n._o = new Set([n._k]);
      const i = kept.push(n) - 1;
      n._t.forEach((w) => { if (!idx.has(w)) idx.set(w, []); idx.get(w).push(i); });
    }
  }

  // 3) En çok ilgi çeken: KONUDAN BAĞIMSIZ, tüm haberler tek havuzda. Puan = farklı yayıncı sayısı + tazelik + Google öne çıkanlar bonusu.
  const now = Date.now();
  kept.forEach((n) => {
    const ageH = (now - new Date(n.published)) / 36e5;
    n.score = n._o.size * 10 + Math.max(0, 10 - ageH / 2.4) + (n.hot || 0) / 2.5;
    n.coverage = n._o.size;
  });
  const top = kept.filter((n) => now - new Date(n.published) < 36 * 36e5 && n.category !== undefined && n.lang === "tr")
    .sort((a, b) => b.score - a.score).slice(0, 5);

  // 4) Haber akışı: her kategoriden en yeni N haber, böylece hiçbir konu (özellikle spor) akışı doldurmaz.
  const byCat = new Map();
  kept.forEach((n) => { if (!byCat.has(n.category)) byCat.set(n.category, []); byCat.get(n.category).push(n); });
  const counts = {};
  const items = [];
  byCat.forEach((list, c) => { counts[c] = list.length; items.push(...list.slice(0, c === "Spor" ? 40 : 28)); });
  items.sort((a, b) => new Date(b.published) - new Date(a.published));
  const sport = (byCat.get("Spor") || []).slice(0, 160);

  const strip = (n) => { const { _t, _k, _o, ...o } = n; return o; };
  res.setHeader("Cache-Control", "s-maxage=600, stale-while-revalidate=300");
  res.status(200).json({
    updated: new Date().toISOString(),
    items: items.map(strip),
    sport: sport.map(strip),
    top: top.map(strip),
    counts,
    sources: results.map(({ items, ...r }) => r)
  });
};
