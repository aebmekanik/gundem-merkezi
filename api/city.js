// "Şehrim" sekmesi: şehir paketi tabanlı yerel haber, spor ve rehber verisi.
// 81 ilin hepsi çalışır: paketi olmayan şehirde haber/spor genel sorguyla, rehber ise nüfus + Vikipedi özetiyle açılır.
// Bir şehrin tam rehberi için PACKS içine Bursa'ya benzer bir paket eklemek yeterli.
// Kullanım: /api/city?city=Bursa&kind=news|sports|guide[&q=takım]   ·   /api/city?kind=whoami (IP'den yaklaşık şehir)
// Doğrudan RSS adreslerinin bir kısmı doğrulanmadı; çalışmayan akış yanıttaki "sources" listesinde hata olarak görünür,
// Google Haberler sorguları yedek olarak her zaman çalışır.
const { XMLParser } = require("fast-xml-parser");
const CITIES = require("../lib/cities.js");

const POP = {"Adana": 2283609, "Adıyaman": 617821, "Afyonkarahisar": 751808, "Ağrı": 491489, "Amasya": 342242, "Ankara": 5910320, "Antalya": 2777677, "Artvin": 167531, "Aydın": 1172107, "Balıkesir": 1284517, "Bilecik": 228995, "Bingöl": 282299, "Bitlis": 360423, "Bolu": 327173, "Burdur": 277226, "Bursa": 3263011, "Çanakkale": 573976, "Çankırı": 200549, "Çorum": 519590, "Denizli": 1060975, "Diyarbakır": 1852356, "Edirne": 422438, "Elazığ": 605678, "Erzincan": 239625, "Erzurum": 736877, "Eskişehir": 927956, "Gaziantep": 2222415, "Giresun": 455074, "Gümüşhane": 138807, "Hakkâri": 279681, "Hatay": 1577531, "Isparta": 445303, "Mersin": 1956428, "İstanbul": 15754053, "İzmir": 4504185, "Kars": 268991, "Kastamonu": 379934, "Kayseri": 1458991, "Kırklareli": 379595, "Kırşehir": 242777, "Kocaeli": 2161171, "Konya": 2343409, "Kütahya": 570478, "Malatya": 755854, "Manisa": 1477756, "Kahramanmaraş": 1146278, "Mardin": 903576, "Muğla": 1099547, "Muş": 389127, "Nevşehir": 320150, "Niğde": 374492, "Ordu": 768087, "Rize": 346947, "Sakarya": 1123693, "Samsun": 1392403, "Siirt": 332369, "Sinop": 225848, "Sivas": 631401, "Tekirdağ": 1208441, "Tokat": 614141, "Trabzon": 823323, "Tunceli": 85083, "Şanlıurfa": 2265800, "Uşak": 374405, "Van": 1112013, "Yozgat": 413208, "Zonguldak": 585203, "Aksaray": 441136, "Bayburt": 82836, "Karaman": 262355, "Kırıkkale": 282830, "Batman": 662626, "Şırnak": 573666, "Bartın": 206663, "Ardahan": 90392, "Iğdır": 205071, "Yalova": 311635, "Karabük": 249614, "Kilis": 157363, "Osmaniye": 564123, "Düzce": 415622}; // TÜİK ADNKS 31.12.2025

const GN = (q) => "https://news.google.com/rss/search?q=" + encodeURIComponent(q) + "&hl=tr&gl=TR&ceid=TR:tr";
const G = (q) => ({ name: "Google Haberler", url: GN(q), gn: true });

const PACKS = {
  "Bursa": {
    news: {
      direct: [{ name: "Bursa Hakimiyet", url: "https://www.bursahakimiyet.com.tr/rss" }],
      gn: ["Bursa haber when:2d", "Bursa (İHA OR DHA OR \"Anadolu Ajansı\") when:2d", "site:bursahakimiyet.com.tr when:3d", "Bursa Büyükşehir Belediyesi OR Nilüfer Belediyesi OR Osmangazi Belediyesi when:2d"]
    },
    sports: {
      clubs: ["Bursaspor", "Nilüfer Belediyespor", "Bursa Büyükşehir Belediyespor", "İnegölspor", "Yıldırımspor", "Gemlikspor", "Mudanyaspor", "Karacabey Belediyespor", "Mustafakemalpaşaspor", "Bursa amatör küme"],
      base: ["Bursa spor when:2d", "Bursaspor when:2d"],
      links: [{ t: "Bursaspor resmi sitesi", u: "https://www.bursaspor.org.tr" }, { t: "TFF (puan durumu ve fikstür)", u: "https://www.tff.org" }]
    },
    guide: {
      intro: "Elle hazırlanmış kısa tanıtım. Liste başlıca tarihi ve kültürel varlıkları kapsar, tescilli yapıların tamamı değildir. Güncel ziyaret saatleri ve ücretler için ilgili kurumun kendi sitesine bakın.",
      facts: ["Marmara Bölgesi’nde, plaka kodu 16; 17 ilçesi var.", "Osmanlı Devleti’nin ilk başkentlerinden biri; “Yeşil Bursa” olarak anılır.", "Otomotiv, tekstil ve ipek ticaretiyle bilinen büyük bir sanayi şehri.", "Bursa ve Cumalıkızık, UNESCO Dünya Mirası Listesi’nde yer alıyor.", "Ulaşım: Bursaray (metro), Uludağ teleferiği ve BUDO deniz otobüsüyle İstanbul bağlantısı."],
      here: [
        ["Camiler, külliyeler ve türbeler", [
          ["Ulu Cami", "Şehrin simgesi; çok kubbeli yapısı ve duvar hat yazılarıyla bilinir."],
          ["Yeşil Cami ve Yeşil Türbe", "Çelebi Mehmed dönemi, İznik çinileriyle süslü erken Osmanlı yapıları."],
          ["Muradiye Külliyesi", "II. Murad’ın külliyesi; bahçesinde Osmanlı şehzadelerinin türbeleri bulunur."],
          ["Yıldırım Külliyesi", "Yıldırım Bayezid’in cami, medrese, hamam ve türbeden oluşan külliyesi."],
          ["Orhan Gazi Külliyesi", "Osmanlı’nın erken dönemini temsil eden külliye ve cami."],
          ["Hüdavendigâr (Çekirge) Külliyesi", "I. Murad’ın Çekirge’deki külliyesi."],
          ["Emir Sultan Külliyesi", "Cami ve türbesiyle şehrin en çok ziyaret edilen manevi mekânlarından."],
          ["Osman Gazi ve Orhan Gazi Türbeleri", "Tophane’de, Osmanlı Devleti’nin ilk iki hükümdarının türbeleri."],
          ["Irgandı Köprüsü", "Nilüfer Çayı üzerinde, üzerinde küçük dükkânlar bulunan tarihi köprü."]
        ]],
        ["Hanlar, çarşılar ve hamamlar", [
          ["Koza Han", "İpek ticaretinin merkezi; avlusundaki mescidiyle ünlü, II. Bayezid dönemi hanı."],
          ["Emir Han, Geyve Han, Fidan Han, Pirinç Han, İpek Han", "Tarihi Hanlar Bölgesi’ni oluşturan, bugün de ticaretin sürdüğü hanlar."],
          ["Bursa Bedesteni ve Tarihi Kapalı Çarşı", "Kıymetli mal ticaretinin yapıldığı Osmanlı bedesteni ve çevresindeki çarşılar."],
          ["Çekirge Kaplıcaları", "Eski Kaplıca, Yeni Kaplıca ve Kükürtlü gibi yüzyıllardır kullanılan termal hamamlar."],
          ["Bursa Kalesi (Hisar) ve Surları", "Şehrin ilk çekirdeğini oluşturan, Tophane çevresindeki tarihi kale bölgesi."],
          ["Tophane Saat Kulesi", "Kale bölgesinin üzerinde, şehir manzarasıyla bilinen saat kulesi."]
        ]],
        ["Müzeler", [
          ["Bursa Kent Müzesi", "Şehrin tarihini ve kültürünü anlatan müze."],
          ["Bursa Arkeoloji Müzesi", "Bölgenin tarih öncesinden Bizans dönemine uzanan buluntuları."],
          ["Türk İslam Eserleri Müzesi", "Yeşil Külliye medresesinde; el yazması, seramik ve el sanatları."],
          ["Bursa Atatürk Evi", "Atatürk’ün Bursa’da kaldığı tarihi ev müze."],
          ["Karagöz Müzesi", "Karagöz ve Hacivat geleneğinin Bursa kökenli hikâyesini anlatır."],
          ["Panorama 1326 Bursa Fetih Müzesi", "Bursa’nın fethini panoramik anlatımla gösteren müze."],
          ["Merinos Tekstil Sanayi Müzesi", "Bursa’nın tekstil sanayi mirasını gösteren müze."]
        ]],
        ["Tarihi köyler, ilçeler ve doğal alanlar", [
          ["Cumalıkızık", "Osmanlı köy dokusunu koruyan, UNESCO listesindeki tarihi köy."],
          ["Gölyazı", "Uluabat Gölü kıyısında, yarımada üzerinde kurulu antik balıkçı yerleşimi."],
          ["Misi Köyü", "Nilüfer’de, taş evleri ve doğal dokusuyla bilinen tarihi köy."],
          ["Tirilye (Zeytinbağı)", "Mudanya’da, Rum mimarisi taş evlerle dolu eski sahil köyü."],
          ["Mudanya ve Mütareke Evi", "Mudanya Mütarekesi’nin imzalandığı tarihi ev ve eski liman kenti dokusu."],
          ["İznik", "Roma-Bizans surları, Ayasofya, Yeşil Cami, Hacı Özbek Camii ve çini geleneğiyle açık hava müzesi gibi bir ilçe."],
          ["Karacabey Harası", "Osmanlı döneminden süregelen tarihi at yetiştiriciliği merkezi."],
          ["Uludağ", "Kış sporları ve doğa yürüyüşü için Türkiye’nin en bilinen dağlarından biri."]
        ]]
      ],
      foods: [
        ["İskender kebap", "Pide üzerinde döner, tereyağı ve domates sosu; şehrin en ünlü yemeği."],
        ["İnegöl köfte", "Izgarada pişen, İnegöl’e özgü tarifle hazırlanan köfte."],
        ["Pideli köfte", "Köfte ve yoğurtlu domates soslu pide ile servis edilir."],
        ["Cantık", "Bursa’ya özgü, kıymalı ince hamur işi."],
        ["Tahinli pide", "Tahin ve şekerle hazırlanan, kahvaltı ve çay saatinin klasiği."],
        ["Kestane şekeri", "Bursa’nın en bilinen hediyelik lezzeti."],
        ["Kemalpaşa tatlısı", "Mustafakemalpaşa’dan gelen, şerbetli peynirli tatlı."],
        ["Bursa şeftalisi", "Yaz aylarında şehrin ve çevre ilçelerin meyve simgesi."]
      ]
    }
  }
};

const parser = new XMLParser({ ignoreAttributes: false, textNodeName: "#text" });
const txt = (x) => (x && typeof x === "object" ? x["#text"] || x.name || "" : String(x || ""));
const clean = (s) => txt(s).replace(/<[^>]*>/g, " ").replace(/&[a-z#0-9]+;/gi, " ").replace(/\s+/g, " ").trim();
const UA = "Mozilla/5.0 (compatible; GundemMerkezi/0.4; +https://gundem-merkezi-site.vercel.app)";
const WUA = "GundemMerkezi/0.4 (https://gundem-merkezi-site.vercel.app; iletisim@gundem-merkezi-site.vercel.app) fetch";

async function pull(s) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), 7000);
  try {
    const r = await fetch(s.url, { signal: c.signal, headers: { "user-agent": UA, accept: "application/rss+xml, application/xml, text/xml, */*" } });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const x = parser.parse(await r.text());
    let raw = (x.rss && x.rss.channel && x.rss.channel.item) || (x.feed && x.feed.entry) || [];
    if (!Array.isArray(raw)) raw = [raw];
    const items = [];
    for (const it of raw.slice(0, 30)) {
      const l = it.link && typeof it.link === "object" ? it.link["@_href"] || it.link["#text"] : it.link;
      const d = new Date(it.pubDate || it.published || it.updated || it["dc:date"]);
      let title = clean(it.title);
      let source = s.name;
      if (s.gn) {
        const src = clean(it.source);
        if (src) { source = src; if (title.endsWith(" - " + src)) title = title.slice(0, -(src.length + 3)); }
      }
      if (!title || !/^https:\/\//.test(l || "") || isNaN(d) || d > Date.now() + 600000) continue;
      items.push({ title, link: l, source, published: d.toISOString() });
    }
    return { name: s.name, ok: true, count: items.length, items };
  } catch (e) {
    return { name: s.name, ok: false, count: 0, error: e.name === "AbortError" ? "zaman aşımı" : e.message, items: [] };
  } finally { clearTimeout(t); }
}

async function collect(feeds) {
  const results = await Promise.all(feeds.map(pull));
  const seenL = new Set(), seenT = new Set();
  const items = results.flatMap((r) => r.items)
    .sort((a, b) => new Date(b.published) - new Date(a.published))
    .filter((n) => { const k = n.title.toLowerCase().slice(0, 60); if (seenL.has(n.link) || seenT.has(k)) return false; seenL.add(n.link); seenT.add(k); return true; })
    .slice(0, 80);
  return { items, sources: results.map(({ items, ...r }) => r) };
}

// Paketi olmayan şehirler için Vikipedi özeti (CC BY-SA). Alınamazsa null döner, rehber yine açılır.
async function wiki(city) {
  for (const title of [city + " (il)", city]) {
    const c = new AbortController();
    const t = setTimeout(() => c.abort(), 6000);
    try {
      const r = await fetch("https://tr.wikipedia.org/api/rest_v1/page/summary/" + encodeURIComponent(title.replace(/ /g, "_")), { signal: c.signal, headers: { "user-agent": WUA, "api-user-agent": WUA, accept: "application/json" } });
      if (!r.ok) continue;
      const j = await r.json();
      if (j.type !== "standard" || !j.extract) continue;
      const url = j.content_urls && j.content_urls.desktop && j.content_urls.desktop.page;
      return { extract: j.extract.length > 700 ? j.extract.slice(0, 700).replace(/\s+\S*$/, "") + "…" : j.extract, url: /^https:\/\//.test(url || "") ? url : null };
    } catch (e) { /* sıradaki başlığı dene */ } finally { clearTimeout(t); }
  }
  return null;
}

module.exports = async (req, res) => {
  const q = req.query || {};
  const kind = q.kind || "news";
  try {
    if (kind === "whoami") {
      // Konum izni istemeden, bağlantının IP adresinden yaklaşık il bulunur (Vercel'in coğrafi başlıkları).
      let c = "";
      try { c = decodeURIComponent(req.headers["x-vercel-ip-city"] || ""); } catch (e) { c = ""; }
      const reg = String(req.headers["x-vercel-ip-country-region"] || ""), ctry = String(req.headers["x-vercel-ip-country"] || "");
      const fold = (x) => String(x || "").toLocaleLowerCase("tr").replace(/[^a-zçğıöşü]/g, "");
      let province = null;
      if ((ctry === "TR" || !ctry) && /^\d{1,2}$/.test(reg) && +reg >= 1 && +reg <= 81) province = CITIES.ORDER[+reg - 1];
      if (!province) province = CITIES.ORDER.find((n) => fold(n) === fold(c)) || null;
      const lat = parseFloat(req.headers["x-vercel-ip-latitude"]), lon = parseFloat(req.headers["x-vercel-ip-longitude"]);
      res.setHeader("Cache-Control", "private, no-store");
      return res.status(200).json({ city: c, province, lat: isNaN(lat) ? null : lat, lon: isNaN(lon) ? null : lon, country: ctry });
    }
    const city = String(q.city || "");
    if (!/^[\p{L} .'-]{2,30}$/u.test(city)) return res.status(400).json({ error: "geçersiz şehir" });
    const pack = PACKS[city] || null;

    if (kind === "guide") {
      res.setHeader("Cache-Control", "s-maxage=86400, stale-while-revalidate=3600");
      let guide = pack ? pack.guide : null;
      const base = CITIES[city];
      if (!guide && base) {
        const facts = ["Plaka kodu " + String(base.plate).padStart(2, "0") + "."];
        guide = {
          intro: "Temel tanıtım: başlıca tarihi ve kültürel yerler ile yöresel lezzetler. Liste tüm varlıkları kapsamaz; ziyaret saatleri ve ücretler için ilgili kurumların sitelerine bakın." + (base.quake ? " Şubat 2023 depremlerinden etkilenen şehirlerde bazı tarihi yapılar hasarlı ya da ziyarete kapalı olabilir." : ""),
          facts, here: base.places.length ? [["Tarihi ve kültürel yerler", base.places]] : [], foods: base.foods
        };
      }
      const w = guide && guide.here && guide.here.length && pack ? null : await wiki(city);
      return res.status(200).json({ city, hasPack: !!pack, population: POP[city] || null, populationInfo: "TÜİK ADNKS, 31 Aralık 2025", guide, wiki: w });
    }
    res.setHeader("Cache-Control", "s-maxage=60, stale-while-revalidate=120");

    const f = String(q.q || "");
    let feeds, filters = [];
    if (kind === "news") {
      feeds = pack ? pack.news.direct.concat(pack.news.gn.map(G)) : [G("\"" + city + "\" haber when:2d"), G("\"" + city + "\" (İHA OR DHA OR \"Anadolu Ajansı\") when:2d")];
    } else if (kind === "sports") {
      filters = pack ? pack.sports.clubs : [city + "spor", city + " Belediyespor"];
      feeds = f && filters.includes(f) ? [G("\"" + f + "\" when:7d")] : pack ? pack.sports.base.map(G) : [G("\"" + city + "\" spor when:3d"), G("\"" + city + "spor\" when:7d")];
    } else return res.status(400).json({ error: "bilinmeyen tür" });

    const out = await collect(feeds);
    res.status(200).json({ updated: new Date().toISOString(), city, hasPack: !!pack, filters, links: pack && kind === "sports" ? pack.sports.links : [], ...out });
  } catch (e) {
    res.status(502).json({ error: e.message });
  }
};
