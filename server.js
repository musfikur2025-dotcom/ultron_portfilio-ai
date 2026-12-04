import "dotenv/config";
import express from "express";
import rateLimit from "express-rate-limit";
import { Readable } from "node:stream";

const { GEMINI_API_KEY, ELEVENLABS_API_KEY, ELEVENLABS_VOICE_ID, PORT = 3000 } = process.env;
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const EL_MODEL = process.env.ELEVENLABS_MODEL || "eleven_flash_v2_5";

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

const app = express();
app.use(express.json({ limit: "50kb" }));
app.use(express.static("public"));
app.use("/api/", rateLimit({ windowMs: 60_000, limit: 30 }));

app.post("/api/chat", async (req, res) => {
  try {
    const history = Array.isArray(req.body.history) ? req.body.history.slice(-12) : [];
    const contents = history.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: String(m.text).slice(0, 2000) }],
    }));
    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": GEMINI_API_KEY },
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
    res.json({ speech: out.speech || "I have no response to that.", action: out.action || null });
  } catch (e) {
    console.error(e);
    res.status(502).json({ error: "Language model unavailable." });
  }
});

app.post("/api/tts", async (req, res) => {
  try {
    const text = String(req.body.text || "").slice(0, 600);
    if (!text) return res.status(400).end();
    const r = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${ELEVENLABS_VOICE_ID}/stream?output_format=mp3_44100_128`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "xi-api-key": ELEVENLABS_API_KEY },
        body: JSON.stringify({ text, model_id: EL_MODEL }),
      }
    );
    if (!r.ok) throw new Error(`ElevenLabs ${r.status}`);
    res.set("Content-Type", "audio/mpeg");
    Readable.fromWeb(r.body).pipe(res);
  } catch (e) {
    console.error(e);
    res.status(502).json({ error: "Voice synthesis unavailable." });
  }
});

app.listen(PORT, () => console.log(`Ultron AI online: http://localhost:${PORT}`));
