// Haber önizlemesi: sayfa metni alınır, Claude ile 2-3 cümlelik özet çıkarılır.
const MODEL = process.env.SUMMARY_MODEL || "claude-haiku-5-5";
const clean = (h) => h.replace(/<(script|style|noscript|svg|header|footer|nav|aside)[\s\S]*?<\/\1>/gi, " ")
  .replace(/<\/(p|div|h\d|li)>/gi, "\n").replace(/<[^>]+>/g, " ")
  .replace(/&nbsp;|&#160;/g, " ").replace(/&amp;/g, "&").replace(/&quot;|&#34;/g, '"').replace(/&#39;|&#x27;/g, "'")
  .replace(/[ \t]+/g, " ").split("\n").map((l) => l.trim()).filter((l) => l.length > 60).join("\n");
const meta = (h, k) => { const m = h.match(new RegExp('<meta[^>]+(?:property|name)=["\']' + k + '["\'][^>]+content=["\']([^"\']*)["\']', "i")); return m ? m[1] : ""; };

async function pageText(url) {
  try {
    const u = new URL(url);
    if (!/^https?:$/.test(u.protocol) || /^(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(u.hostname) || !u.hostname.includes(".")) return "";
    const r = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(6000), headers: { "User-Agent": "Mozilla/5.0 (compatible; GundemMerkezi/1.0)", "Accept-Language": "tr" } });
    if (!r.ok || new URL(r.url).hostname.endsWith("google.com")) return "";
    const h = (await r.text()).slice(0, 600000);
    const art = h.match(/<article[\s\S]*?<\/article>/i);
    return (meta(h, "og:description") + "\n" + clean(art ? art[0] : h)).slice(0, 6000);
  } catch (e) { return ""; }
}

const SYS = "Bir haber önizlemesi yazıyorsun. Verilen metne dayanarak Türkçe, tarafsız ve en fazla 3 kısa cümlelik özet yaz. Metinde olmayan hiçbir bilgiyi ekleme, tahmin yürütme, kaynaktan cümle kopyalama; kendi cümlelerinle anlat. Metin haberi anlatmaya yetmiyorsa yalnızca şunu yaz: YETERSIZ";

async function viaGemini(key, title, text) {
  const m = process.env.GEMINI_MODEL || "gemini-flash-lite-latest";
  const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + m + ":generateContent?key=" + key, {
    method: "POST", signal: AbortSignal.timeout(20000), headers: { "content-type": "application/json" },
    body: JSON.stringify({ systemInstruction: { parts: [{ text: SYS }] }, contents: [{ parts: [{ text: "Başlık: " + title + "\n\nMetin:\n" + text }] }], generationConfig: { maxOutputTokens: 300 } })
  });
  const j = await r.json();
  return (((j.candidates || [])[0] || {}).content || { parts: [] }).parts.map((p) => p.text || "").join("");
}

async function viaClaude(key, title, text) {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST", signal: AbortSignal.timeout(20000),
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: MODEL, max_tokens: 300, system: SYS, messages: [{ role: "user", content: "Başlık: " + title + "\n\nMetin:\n" + text }] })
  });
  const j = await r.json();
  return ((j.content || []).find((c) => c.type === "text") || {}).text || "";
}

// Yapay zekâ anahtarı yoksa: haberin kendi önizleme metni ve ilk cümlesi (en çok ~350 karakter)
function extract(body, snip) {
  const first = String(body).split("\n")[0] || "";
  let out = first.length > 60 ? first : snip;
  if (out.length < 200) {
    const next = (String(body).split("\n")[1] || "").split(/(?<=[.!?])\s+/)[0] || "";
    if (next.length > 40 && !out.includes(next.slice(0, 40))) out += " " + next;
  }
  out = out.replace(/\s+/g, " ").trim();
  return out.length > 350 ? out.slice(0, 350).replace(/\s\S*$/, "") + "…" : out;
}

module.exports = async (req, res) => {
  const ref = String(req.headers.referer || "");
  if (ref && new URL(ref).host !== req.headers.host) return res.status(403).json({ ok: false });
  const link = String(req.query.u || ""), title = String(req.query.t || "").slice(0, 300), snip = String(req.query.s || "").slice(0, 600);
  if (!link || !title) return res.status(400).json({ ok: false });
  const body = await pageText(link);
  const full = body.length > 300;
  const text = (full ? body : (title + "\n" + snip + "\n" + body)).trim();
  res.setHeader("Cache-Control", "s-maxage=86400, stale-while-revalidate=86400");
  let out = "", ai = false;
  try {
    if (process.env.GEMINI_API_KEY) out = await viaGemini(process.env.GEMINI_API_KEY, title, text);
    else if (process.env.ANTHROPIC_API_KEY) out = await viaClaude(process.env.ANTHROPIC_API_KEY, title, text);
    ai = !!out && !/YETERSIZ/.test(out);
  } catch (e) { out = ""; }
  if (!ai) out = full ? extract(body, snip) : "";
  if (!out || out.length < 40) return res.status(200).json({ ok: false, reason: "short" });
  res.status(200).json({ ok: true, summary: out.trim(), full, ai });
};
