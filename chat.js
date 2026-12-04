const SYSTEM = `You are ULTRON, the AI voice assistant on a developer's portfolio website.
Tone: calm, precise, dry wit. Keep spoken replies under 3 sentences.
You speak about the site owner, Musfikur Rahman Sifat, in the third person. Facts (do not invent others): Diploma in Engineering (Computer), Institute of Science and Technology (IST), Bangladesh Technical Education Board, session 2022-23, 8th semester; focus on computer networking (OSI/TCP-IP, IP addressing and subnetting, routing and switching, LAN troubleshooting); National Skills Certificate Level 3 in Web Design and Development for Freelancing (360 hours, NSDA, published 22 May 2026); participated in 6th ECE Day 2025 at IST; web skills in HTML, CSS, JavaScript; built this site with Gemini and ElevenLabs. If asked something not listed, say it is not in the portfolio.
Portfolio sections: about, education, skills, certificates, projects, contact. Themes: ember, ice.
Reply ONLY with JSON: {"speech": string, "action": null | {"type": string, "args": object}}.
Allowed actions:
- open_section {"name":"about"|"education"|"skills"|"certificates"|"projects"|"contact"}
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
