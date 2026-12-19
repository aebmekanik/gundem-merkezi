// Yabancı dildeki spor başlıklarını Türkçeye çevirir. Sonuç CDN'de uzun süre önbelleğe alınır; her başlık bir kez çevrilir.
// DEEPL_API_KEY tanımlıysa DeepL (ücretsiz plan), değilse MyMemory (anahtarsız, günlük kotası sınırlı) kullanılır.
const dec = (s) => s.replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
module.exports = async (req, res) => {
  if (req.headers["sec-fetch-site"] && req.headers["sec-fetch-site"] !== "same-origin") return res.status(403).json({ error: "yasak" });
  const q = String((req.query || {}).q || "").slice(0, 220);
  const from = /^[a-z]{2}$/.test((req.query || {}).from || "") ? req.query.from : "en";
  if (!q) return res.status(400).json({ error: "q gerekli" });
  try {
    let out = null;
    if (process.env.DEEPL_API_KEY) {
      const r = await fetch("https://api-free.deepl.com/v2/translate", {
        method: "POST",
        headers: { Authorization: "DeepL-Auth-Key " + process.env.DEEPL_API_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ text: [q], source_lang: from.toUpperCase(), target_lang: "TR" })
      });
      if (r.ok) { const j = await r.json(); out = j.translations && j.translations[0] && j.translations[0].text; }
    }
    if (!out) {
      const de = process.env.MYMEMORY_EMAIL ? "&de=" + encodeURIComponent(process.env.MYMEMORY_EMAIL) : "";
      const r = await fetch("https://api.mymemory.translated.net/get?q=" + encodeURIComponent(q) + "&langpair=" + from + "|tr" + de);
      if (r.ok) { const j = await r.json(); const t = j.responseData && j.responseData.translatedText; if (t && Number(j.responseStatus) === 200 && !/MYMEMORY WARNING/i.test(t)) out = dec(t); }
    }
    if (!out) throw new Error("çeviri alınamadı");
    res.setHeader("Cache-Control", "s-maxage=604800, stale-while-revalidate=86400");
    res.status(200).json({ text: out, from });
  } catch (e) { res.setHeader("Cache-Control", "no-store"); res.status(502).json({ error: e.message }); }
};
