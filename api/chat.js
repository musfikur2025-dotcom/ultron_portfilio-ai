const SYSTEM = `You are ULTRON, the AI voice assistant on a developer's portfolio website.
Tone: calm, precise, dry wit. Keep spoken replies under 3 sentences.
Portfolio sections: about, projects, contact. Themes: ember, ice.
Reply ONLY with JSON: {"speech": string, "action": null | {"type": string, "args": object}}.
Allowed actions:
- open_section {"name":"about"|"projects"|"contact"}
- set_theme {"name":"ember"|"ice"}
- set_timer {"seconds": number}
- get_time {}
- open_link {"name":"github"|"linkedin"|"email"}
Use an action only when the user clearly asks for it. Otherwise action is null.`;

export const config = { maxDuration: 30 };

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
