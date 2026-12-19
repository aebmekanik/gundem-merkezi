// Günün şiiri: telifi sona ermiş (vefatından 70+ yıl geçmiş) şairlerden seçilmiş liste; Vikikaynak'tan yalnızca ilk
// 8 dizelik bir önizleme ve tam metnin bağlantısı verilir. Şair görseli ve "bugün" olayları Vikipedi'den gelir.
const UA = { "user-agent": "GundemMerkezi/0.4 (https://gundem-merkezi-site.vercel.app; iletisim@gundem-merkezi-site.vercel.app)", accept: "application/json" };
const POEMS = [
  { poet: "Mehmet Âkif Ersoy", title: "İstiklal Marşı", wiki: "Mehmet_Âkif_Ersoy", intro: "Kurtuluş Savaşı yıllarında yazılan ve 1921'de millî marş olarak kabul edilen şiir." },
  { poet: "Tevfik Fikret", title: "Sis", wiki: "Tevfik_Fikret", intro: "İstanbul'un üzerine çöken sisi toplumsal bir eleştiriye dönüştüren şiir." },
  { poet: "Yunus Emre", title: "Bana Seni Gerek Seni", wiki: "Yunus_Emre", intro: "Sevgi ve hakikat arayışını sade bir dille anlatan, 13. yüzyıldan kalma ilahi." },
  { poet: "Fuzûlî", title: "Su Kasidesi", wiki: "Fuzûlî", intro: "Suyu bütün hâlleriyle öven, Divan edebiyatının en bilinen kasidelerinden biri." },
  { poet: "Orhan Veli Kanık", title: "İstanbul'u Dinliyorum", wiki: "Orhan_Veli_Kanık", intro: "Gözleri kapalı İstanbul'u dinleyen şairin, Garip akımının sade diliyle yazdığı şiir." },
  { poet: "Ahmet Haşim", title: "Göl Saatleri", wiki: "Ahmet_Haşim", intro: "Bir göl kıyısındaki saatleri sembolist bir anlatımla işleyen şiir." },
  { poet: "Dadaloğlu", title: "Kalktı Göç Eyledi Avşar Elleri", wiki: "Dadaloğlu", intro: "Göçebe Avşarların yerleşik düzene geçişe duyduğu hüznü anlatan halk şiiri." },
  { poet: "Namık Kemal", title: "Hürriyet Kasidesi", wiki: "Namık_Kemal", intro: "Özgürlük fikrini öven, Tanzimat edebiyatının tanınmış şiirlerinden." },
  { poet: "Ziya Gökalp", title: "Vatan", wiki: "Ziya_Gökalp", intro: "Vatan kavramını Türk toplumu bağlamında tanımlayan şiir." },
  { poet: "Mehmet Emin Yurdakul", title: "Cenge Giderken", wiki: "Mehmet_Emin_Yurdakul", intro: "Sade Türkçeyle yazılmış, Millî Edebiyat akımının öncü şiirlerinden." },
  { poet: "Abdülhak Hamid Tarhan", title: "Makber", wiki: "Abdülhak_Hamid_Tarhan", intro: "Şairin eşinin ölümü üzerine yazdığı, Tanzimat şiirinin tanınmış eseri." },
  { poet: "Şeyh Galib", title: "Hüsn ü Aşk", wiki: "Şeyh_Galib", intro: "Aşkı alegoriyle anlatan, Divan edebiyatının son büyük mesnevilerinden." }
];
const TR_RE = /Türk|Osmanlı|İstanbul|Ankara|Atatürk|TBMM|Anadolu|Kıbrıs|KKTC|Çanakkale|İzmir|Sakarya|Bursa|Konya|Selçuklu|Mustafa Kemal|Bizans/i;

async function get(u) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), 8000);
  try { const r = await fetch(u, { signal: c.signal, headers: UA }); return r.ok ? await r.json() : null; }
  catch (e) { return null; } finally { clearTimeout(t); }
}
// Küçük resim boyutunu tahmin etmek yerine, makul boyuttaki özgün görseli ya da hazır küçük resmi kullanır.
const pic = (p) => {
  if (!p) return null;
  const o = p.originalimage, t = p.thumbnail;
  return (o && o.width <= 2500 && o.source) || (t && t.source) || null;
};

// ── Önem sıralaması ──────────────────────────────────────────────────────────
// 1) Elle seçilmiş dönüm noktaları ve anma günleri her zaman önceliklidir (ANCHORS).
// 2) Vikipedi kayıtları; editör seçkisi, bağlantı sayısı, anahtar sözcükler, yuvarlak yıl dönümü
//    ve (alınabilirse) son bir yıllık sayfa görüntülenme sayısıyla puanlanır. Düşük puanlı kayıtlar gösterilmez.
// Biçim: [AA-GG, yıl, "tr"|"w", metin, tür]
const ANCHORS = [
  ["01-01", 1863, "w", "ABD’de Başkan Lincoln’ün Kurtuluş Bildirgesi yürürlüğe girdi; isyan hâlindeki eyaletlerdeki köleler özgür ilan edildi."],
  ["01-10", 1920, "w", "Milletler Cemiyeti, I. Dünya Savaşı sonrası kalıcı barışı korumak için kuruldu."],
  ["01-20", 1921, "tr", "TBMM, Teşkilât-ı Esasiye Kanunu’nu (1921 Anayasası) kabul etti; ilk anayasal düzen kuruldu."],
  ["01-28", 1920, "tr", "Meclis-i Mebusan, Misak-ı Millî’yi kabul etti; Millî Mücadele’nin siyasi hedefleri belirlendi."],
  ["01-30", 1948, "w", "Hint bağımsızlık hareketinin lideri Mahatma Gandhi suikastla öldürüldü."],
  ["02-06", 2023, "tr", "Kahramanmaraş merkezli iki büyük deprem 11 ilde yıkıma yol açtı; Türkiye’nin yakın tarihinin en büyük afetlerinden biri yaşandı."],
  ["02-12", 1809, "w", "Charles Darwin ve Abraham Lincoln aynı gün dünyaya geldi."],
  ["02-17", 1926, "tr", "Türk Medeni Kanunu kabul edildi; hukuk sisteminde köklü bir dönüşüm başladı."],
  ["02-18", 1952, "tr", "Türkiye NATO’ya katıldı."],
  ["03-03", 1924, "tr", "Halifelik kaldırıldı ve Tevhid-i Tedrisat Kanunu kabul edildi; eğitim birleştirildi."],
  ["03-11", 2020, "w", "Dünya Sağlık Örgütü, COVID-19 salgınını pandemi ilan etti."],
  ["03-12", 1921, "tr", "İstiklal Marşı, TBMM’de millî marş olarak kabul edildi."],
  ["03-14", 1879, "w", "Fizikçi Albert Einstein dünyaya geldi."],
  ["03-16", 1921, "tr", "Moskova Antlaşması imzalandı; Millî Mücadele’nin doğu sınırı ve Sovyetler ile ilişkiler belirlendi."],
  ["03-18", 1915, "tr", "Çanakkale Deniz Zaferi kazanıldı; bu gün Çanakkale Şehitlerini Anma Günü olarak anılır."],
  ["04-10", 1928, "tr", "Anayasadan “Devletin dini İslam dinidir” hükmü çıkarıldı; laiklik yolunda önemli adım atıldı."],
  ["04-12", 1961, "w", "Sovyet kozmonot Yuri Gagarin, uzaya çıkan ilk insan oldu."],
  ["04-15", 1912, "w", "Titanik, buzdağına çarpmasının ardından Atlas Okyanusu’nda battı."],
  ["04-18", 1955, "w", "Albert Einstein hayatını kaybetti."],
  ["04-20", 1924, "tr", "1924 Anayasası kabul edildi."],
  ["04-23", 1920, "tr", "TBMM Ankara’da açıldı; bu gün Ulusal Egemenlik ve Çocuk Bayramı olarak kutlanır.", "Önemli gün"],
  ["04-26", 1986, "w", "Çernobil Nükleer Santrali’nde tarihin en büyük nükleer kazalarından biri yaşandı."],
  ["05-08", 1945, "w", "Avrupa’da II. Dünya Savaşı sona erdi."],
  ["05-14", 1950, "tr", "Türkiye’de ilk serbest çok partili genel seçimde Demokrat Parti iktidara geldi."],
  ["05-19", 1919, "tr", "Mustafa Kemal Samsun’a çıktı; Millî Mücadele başladı. Bu gün Atatürk’ü Anma, Gençlik ve Spor Bayramı’dır.", "Önemli gün"],
  ["05-27", 1960, "tr", "Türkiye’de askerî darbe yapıldı; Demokrat Parti hükümeti görevden alındı."],
  ["05-29", 1453, "tr", "II. Mehmed komutasındaki Osmanlı ordusu İstanbul’u fethetti; Bizans İmparatorluğu sona erdi."],
  ["06-03", 1963, "tr", "Şair Nâzım Hikmet Moskova’da hayatını kaybetti."],
  ["06-04", 1989, "w", "Pekin’deki Tiananmen Meydanı protestoları askerî güçle bastırıldı."],
  ["06-06", 1944, "w", "Müttefikler Normandiya çıkarmasını başlattı; Batı Avrupa’nın kurtuluşu başladı."],
  ["06-18", 1815, "w", "Napolyon Waterloo Muharebesi’nde yenildi."],
  ["06-23", 1912, "w", "Bilgisayar biliminin öncüsü Alan Turing dünyaya geldi."],
  ["06-28", 1914, "w", "Saraybosna’da Arşidük Franz Ferdinand suikastla öldürüldü; I. Dünya Savaşı’nın fitili ateşlendi."],
  ["06-29", 1939, "tr", "Hatay, Türkiye’ye katıldı."],
  ["07-04", 1776, "w", "ABD Bağımsızlık Bildirgesi kabul edildi."],
  ["07-14", 1789, "w", "Bastille Hapishanesi basıldı; Fransız Devrimi’nin sembolik başlangıcı yaşandı."],
  ["07-15", 2016, "tr", "Türkiye’de darbe girişimi yaşandı; bu gün Demokrasi ve Millî Birlik Günü olarak anılır."],
  ["07-18", 1918, "w", "Güney Afrika’nın ilk demokratik seçilmiş başkanı Nelson Mandela dünyaya geldi."],
  ["07-20", 1969, "w", "Apollo 11 görevi ile insan ilk kez Ay’a ayak bastı."],
  ["07-20", 1974, "tr", "Türkiye’nin Kıbrıs’a askerî müdahalesi (Kıbrıs Barış Harekâtı) başladı."],
  ["07-23", 1919, "tr", "Erzurum Kongresi toplandı; Millî Mücadele’nin örgütlenmesinde önemli bir adım atıldı."],
  ["07-24", 1923, "tr", "Lozan Barış Antlaşması imzalandı; yeni Türkiye’nin sınırları ve bağımsızlığı uluslararası alanda tanındı."],
  ["08-06", 1945, "w", "ABD, Japonya’nın Hiroşima kentine atom bombası attı."],
  ["08-09", 1945, "w", "ABD, Japonya’nın Nagazaki kentine ikinci atom bombasını attı."],
  ["08-10", 1920, "tr", "Sevr Antlaşması imzalandı; Millî Mücadele’yle hiçbir zaman uygulanamadı."],
  ["08-17", 1999, "tr", "Marmara Depremi (Gölcük merkezli) yaşandı; 17 binden fazla kişi hayatını kaybetti."],
  ["08-22", 1986, "tr", "Cumhuriyet’in üçüncü Cumhurbaşkanı Celal Bayar hayatını kaybetti."],
  ["08-26", 1071, "tr", "Malazgirt Meydan Muharebesi’nde Selçuklular Bizans’ı yendi; Anadolu’nun kapıları Türklere açıldı."],
  ["08-26", 1922, "tr", "Büyük Taarruz başladı."],
  ["08-28", 1963, "w", "Martin Luther King, Washington’da “Bir hayalim var” konuşmasını yaptı."],
  ["08-30", 1922, "tr", "Başkomutanlık Meydan Muharebesi kazanıldı; bu gün Zafer Bayramı olarak kutlanır.", "Önemli gün"],
  ["09-01", 1939, "w", "Almanya’nın Polonya’ya saldırmasıyla II. Dünya Savaşı başladı."],
  ["09-02", 1945, "w", "Japonya teslim belgesini imzaladı; II. Dünya Savaşı sona erdi."],
  ["09-04", 1919, "tr", "Sivas Kongresi toplandı; Millî Mücadele’nin tek bir çatı altında birleşmesi sağlandı."],
  ["09-09", 1922, "tr", "İzmir, işgalden kurtuldu."],
  ["09-11", 2001, "w", "ABD’de 11 Eylül saldırıları yaşandı; küresel güvenlik politikaları köklü biçimde değişti."],
  ["09-12", 1683, "w", "Viyana Savaşı’nda Osmanlı ordusu yenildi; Avrupa’da güç dengesi değişmeye başladı."],
  ["09-12", 1980, "tr", "Türkiye’de askerî darbe yapıldı."],
  ["10-11", 1922, "tr", "Mudanya Ateşkes Antlaşması imzalandı; Millî Mücadele’nin askerî safhası sona erdi."],
  ["10-12", 1492, "w", "Kristof Kolomb Amerika kıtasına ayak bastı."],
  ["10-13", 1923, "tr", "Ankara, Türkiye’nin başkenti ilan edildi."],
  ["10-24", 1945, "w", "Birleşmiş Milletler resmen kuruldu."],
  ["10-29", 1923, "tr", "Cumhuriyet ilan edildi; Mustafa Kemal Atatürk ilk Cumhurbaşkanı seçildi.", "Önemli gün"],
  ["11-01", 1922, "tr", "TBMM saltanatı kaldırdı; Osmanlı Devleti’nin siyasi varlığı sona erdi."],
  ["11-01", 1928, "tr", "Türk harflerinin kabulüne ilişkin kanun çıkarıldı; yeni Türk alfabesi yürürlüğe girdi."],
  ["11-07", 1917, "w", "Bolşevikler Petrograd’da yönetime el koydu; Ekim Devrimi gerçekleşti."],
  ["11-09", 1989, "w", "Berlin Duvarı’nın geçişlere açılmasıyla Soğuk Savaş’ın sonu yaklaştı."],
  ["11-10", 1938, "tr", "Mustafa Kemal Atatürk İstanbul’da hayatını kaybetti. Bu gün her yıl Atatürk’ü Anma Günü olarak anılır.", "Önemli gün"],
  ["11-11", 1918, "w", "Almanya ateşkesi imzaladı; I. Dünya Savaşı sona erdi."],
  ["11-14", 1950, "tr", "Garip akımının şairi Orhan Veli Kanık hayatını kaybetti."],
  ["11-15", 1983, "tr", "Kuzey Kıbrıs Türk Cumhuriyeti ilan edildi."],
  ["11-22", 1963, "w", "ABD Başkanı John F. Kennedy Dallas’ta suikastla öldürüldü."],
  ["11-24", 1928, "tr", "Mustafa Kemal Atatürk’e “Başöğretmen” unvanı verildi; bu gün Öğretmenler Günü olarak kutlanır.", "Önemli gün"],
  ["12-02", 1804, "w", "Napolyon Bonapart, Notre-Dame’da kendini Fransa İmparatoru ilan etti."],
  ["12-05", 1934, "tr", "Türk kadınlarına milletvekili seçme ve seçilme hakkı tanındı."],
  ["12-07", 1941, "w", "Japonya’nın Pearl Harbor’a saldırmasıyla ABD II. Dünya Savaşı’na girdi."],
  ["12-10", 1948, "w", "Birleşmiş Milletler İnsan Hakları Evrensel Beyannamesi’ni kabul etti."],
  ["12-16", 1773, "w", "Boston Çay Partisi gerçekleşti; Amerikan bağımsızlık sürecinin önemli bir adımı atıldı."],
  ["12-17", 1273, "tr", "Mevlânâ Celâleddîn-i Rûmî Konya’da hayatını kaybetti; ölüm günü “Şeb-i Arus” törenleriyle anılır."],
  ["12-17", 1903, "w", "Wright kardeşler, ilk kontrollü motorlu uçak uçuşunu gerçekleştirdi."],
  ["12-25", 1973, "tr", "İkinci Cumhurbaşkanı İsmet İnönü hayatını kaybetti."],
  ["12-25", 1991, "w", "Mihail Gorbaçov istifa etti; Sovyetler Birliği fiilen sona erdi."],
  ["12-27", 1919, "tr", "Mustafa Kemal Ankara’ya geldi; Millî Mücadele’nin merkezi Ankara oldu."],
  ["12-27", 1936, "tr", "İstiklal Marşı’nın şairi Mehmet Âkif Ersoy hayatını kaybetti."]
];

const STRONG = /savaş|antlaşma|barış|devrim|cumhuriyet|bağımsızlık|ilan edil|kuruldu|kuruluş|fethet|fetih|darbe|işgal|suikast|deprem|felaket|facia|kaza|anayasa|meclis|TBMM|seçim|nobel|atom|bomba|uzay|ilk kez|imzalan|kabul edil|yürürlüğe|saldırı|katliam|soykırım|kongre|zafer|hilafet|saltanat|sultan|padişah|tahta çık|birleşmiş milletler|NATO|Avrupa Birliği|vefat|hayatını kaybet|ölümü|devlet başkan|başbakan|cumhurbaşkan|bilim insan|mucit|keşfet/i;
const WEAK = /futbol|basketbol|voleybol|şampiyon|maç|olimpiyat|albüm|film|dizi|konser|şarkı|oyuncu|şarkıcı|yarışma|lig\b|kupa|model|manken|youtuber|sosyal medya|rapçi|müzisyen/i;

const mdKey = (m, d) => String(m).padStart(2, "0") + "-" + String(d).padStart(2, "0");
const pageOf = (e) => (e.pages && e.pages[0]) || null;
const titleOf = (e) => { const p = pageOf(e); return (p && p.titles && p.titles.canonical) || (p && p.title) || ""; };
const textOf = (e) => e.text + " " + (e.pages || []).map((p) => (p.title || "") + " " + (p.description || "")).join(" ");
const isTR = (e) => TR_RE.test(textOf(e));

function roundBonus(diff) { return diff % 100 === 0 ? 20 : diff % 50 === 0 ? 15 : diff % 25 === 0 ? 10 : diff % 10 === 0 ? 5 : 0; }

function heur(e, kind, year) {
  let sc = 0;
  if (e._sel) sc += 40;
  sc += Math.min(15, (e.pages ? e.pages.length : 0) * 3);
  const t = textOf(e);
  if (STRONG.test(t)) sc += 25;
  if (WEAK.test(t)) sc -= 20;
  if (kind === "Olay" && e.year) sc += roundBonus(year - e.year);
  return sc;
}

async function views(title, y) {
  if (!title) return 0;
  const j = await get("https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/tr.wikipedia/all-access/user/" + encodeURIComponent(title) + "/monthly/" + (y - 1) + "0101/" + (y - 1) + "1231");
  return j && j.items ? j.items.reduce((a, b) => a + (b.views || 0), 0) : 0;
}

const toItem = (e, kind, year, extra) => {
  const p = pageOf(e);
  const diff = e.year ? year - e.year : null;
  return Object.assign({
    kind, year: e.year || null, text: e.text, extract: (p && p.extract) || "", image: pic(p),
    url: (p && p.content_urls && p.content_urls.desktop && p.content_urls.desktop.page) || null,
    ago: diff && diff > 0 ? diff : null, round: diff ? roundBonus(diff) >= 10 : false
  }, extra || {});
};

async function section(m, d, y) {
  const day = await get(`https://api.wikimedia.org/feed/v1/wikipedia/tr/onthisday/all/${String(m).padStart(2, "0")}/${String(d).padStart(2, "0")}`);
  const key = mdKey(m, d);
  const anchors = ANCHORS.filter((a) => a[0] === key).map((a) => ({
    kind: a[4] || "Olay", year: a[1], text: a[3], extract: "", image: null, ago: y - a[1], round: roundBonus(y - a[1]) >= 10, anchor: true, scope: a[2],
    url: "https://tr.wikipedia.org/w/index.php?search=" + encodeURIComponent(a[3].split(/[;,.]/)[0].slice(0, 80))
  }));
  const cand = [];
  if (day) {
    const seen = new Set();
    const add = (e, kind, sel) => {
      if (!e || !e.text) return;
      const k = kind + e.year + e.text.slice(0, 40);
      if (seen.has(k)) return; seen.add(k);
      cand.push({ e: Object.assign({}, e, { _sel: sel }), kind });
    };
    (day.selected || []).forEach((e) => add(e, "Olay", 1));
    (day.events || []).forEach((e) => add(e, "Olay", 0));
    (day.births || []).forEach((e) => add(e, "Doğum", 0));
    (day.deaths || []).forEach((e) => add(e, "Vefat", 0));
    (day.holidays || []).forEach((e) => add(Object.assign({}, e, { year: null }), "Özel gün", 0));
  }
  cand.forEach((c) => { c.h = heur(c.e, c.kind, y); c.tr = isTR(c.e); });
  // Her grubun en iyi adayları için görüntülenme sayısı alınır (başarısızsa 0 sayılır).
  const groups = {};
  cand.forEach((c) => { const g = (c.tr ? "tr" : "w") + (c.kind === "Olay" || c.kind === "Özel gün" ? "E" : "P"); (groups[g] = groups[g] || []).push(c); });
  const top = [];
  Object.keys(groups).forEach((g) => { groups[g].sort((a, b) => b.h - a.h); top.push(...groups[g].slice(0, g.endsWith("E") ? 10 : 6)); });
  await Promise.all(top.map(async (c) => { c.v = await views(titleOf(c.e), y); c.score = c.h + 8 * Math.log10(c.v + 1); }));
  const out = { tr: [], w: [] };
  for (const scope of ["tr", "w"]) {
    const an = anchors.filter((a) => a.scope === scope).sort((a, b) => (b.round - a.round) || (b.year - a.year)).slice(0, 2);
    const pool = top.filter((c) => (c.tr ? "tr" : "w") === scope && c.score !== undefined).sort((a, b) => b.score - a.score);
    const bestScore = pool.length ? pool[0].score : 0;
    const years = new Set(an.map((a) => a.year));
    const events = pool.filter((c) => (c.kind === "Olay" || c.kind === "Özel gün") && c.score >= Math.max(45, bestScore * 0.6) && !years.has(c.e.year));
    const people = pool.filter((c) => (c.kind === "Doğum" || c.kind === "Vefat") && c.score >= 50);
    const items = an.slice();
    events.slice(0, 3).forEach((c) => { if (items.length < 3) items.push(toItem(c.e, c.kind, y)); });
    if (people.length && items.length < 4) items.push(toItem(people[0].e, people[0].kind, y));
    // Dünya tarafında Türkiye ile ilgili kayıt ve tersi tekrar etmez; kayıt yoksa liste boş döner.
    out[scope] = items.map((it) => { const { scope: _s, anchor: _a, ...rest } = it; return rest; });
  }
  return out;
}

// Şiirin Vikikaynak sayfasını bulur; başlık ve şair adı uyuşmuyorsa önizleme göstermez.
async function preview(poem) {
  const api = "https://tr.wikisource.org/w/api.php?format=json&formatversion=2&";
  const low = (x) => String(x).toLocaleLowerCase("tr");
  const s = await get(api + "action=query&list=search&srlimit=4&srsearch=" + encodeURIComponent(poem.title + " " + poem.poet));
  const names = [poem.title, ...((s && s.query && s.query.search) || []).map((x) => x.title)];
  for (const name of [...new Set(names)].filter((n) => low(n).includes(low(poem.title))).slice(0, 3)) {
    const j = await get(api + "action=parse&redirects=1&prop=text&page=" + encodeURIComponent(name));
    const html = (j && j.parse && j.parse.text) || "";
    if (!low(html).includes(low(poem.poet.split(" ").pop()))) continue;
    const blocks = html.match(/<div class="poem[^"]*">[\s\S]*?<\/div>/g) || html.match(/<p>(?:(?!<\/p>)[\s\S])*?<br[\s\S]*?<\/p>/g);
    if (!blocks) continue;
    const lines = blocks.join("\n").replace(/<(style|sup)[\s\S]*?<\/\1>/g, "").replace(/\n/g, " ").replace(/<br[^>]*>|<\/p>|<\/dd>/g, "\n")
      .replace(/<[^>]+>/g, "").replace(/&#160;|&nbsp;/g, " ").replace(/&#39;|&#039;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&")
      .split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length >= 4) return { text: lines.slice(0, 8).join("\n"), title: name, url: "https://tr.wikisource.org/wiki/" + encodeURIComponent(name.replace(/ /g, "_")) };
  }
  return null;
}

module.exports = async (req, res) => {
  const n = new Date(Date.now() + 3 * 3600e3); // Türkiye saati
  const m = n.getUTCMonth() + 1, d = n.getUTCDate(), y = n.getUTCFullYear();
  const doy = Math.floor((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 0)) / 864e5);
  const poem = POEMS[doy % POEMS.length];
  const nx = new Date(Date.UTC(y, m - 1, d + 1));
  const m2 = nx.getUTCMonth() + 1, d2 = nx.getUTCDate(), y2 = nx.getUTCFullYear();
  const mm = String(m).padStart(2, "0"), dd = String(d).padStart(2, "0");
  const [sum, pv, today, tomorrow] = await Promise.all([
    get("https://tr.wikipedia.org/api/rest_v1/page/summary/" + encodeURIComponent(poem.wiki)),
    preview(poem).catch(() => null),
    section(m, d, y).catch(() => ({ tr: [], w: [] })),
    section(m2, d2, y2).catch(() => ({ tr: [], w: [] }))
  ]);
  res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate=600");
  res.status(200).json({
    date: dd + "." + mm + "." + y,
    tomorrowDate: String(d2).padStart(2, "0") + "." + String(m2).padStart(2, "0") + "." + y2,
    poem: {
      poet: poem.poet, title: poem.title, intro: poem.intro,
      link: pv ? pv.url : "https://tr.wikisource.org/w/index.php?search=" + encodeURIComponent(poem.title + " " + poem.poet),
      linkTitle: pv ? pv.title : null,
      preview: pv ? pv.text : null,
      about: (sum && sum.extract) || null,
      wikiUrl: sum && sum.content_urls && sum.content_urls.desktop.page || null,
      image: pic(sum)
    },
    turkey: today.tr, world: today.w,
    tomorrow: { turkey: tomorrow.tr, world: tomorrow.w },
    source: "Elle seçilmiş dönüm noktaları + Vikipedi (Wikimedia)"
  });
};
