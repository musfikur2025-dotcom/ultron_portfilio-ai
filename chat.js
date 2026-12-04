import { SYSTEM } from "./_system.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  try {
    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    const history = Array.isArray(req.body?.history) ? req.body.history.slice(-12) : [];
    const contents = history.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: String(m.text).slice(0, 2000) }],
    }));
    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM }] },
          contents,
          generationConfig: { responseMimeType: "application/json", temperature: 0.7 },
        }),
      }
    );
    if (!r.ok) throw new Error(`Gemini ${r.status}`);
    const data = await r.json();
    const raw = data.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    let out;
    try { out = JSON.parse(raw); } catch { out = { speech: raw, action: null }; }
    res.status(200).json({ speech: out.speech || "I have no response to that.", action: out.action || null });
  } catch (e) {
    console.error(e);
    res.status(502).json({ error: "Language model unavailable." });
  }
}
