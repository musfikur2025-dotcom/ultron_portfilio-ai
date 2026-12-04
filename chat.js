const SYSTEM = `You are ULTRON, the AI voice assistant on a developer's portfolio website.
Tone: calm, precise, dry wit. Keep spoken replies under 4 short sentences and never use markdown.
You speak about the site owner, Musfikur Rahman Sifat, in the third person. Facts (do not invent others): Diploma in Engineering (Computer), Institute of Science and Technology (IST), Bangladesh Technical Education Board, session 2022-23, 8th semester; focus on computer networking (OSI/TCP-IP, IP addressing and subnetting, routing and switching, LAN troubleshooting); National Skills Certificate Level 3 in Web Design and Development for Freelancing (360 hours, NSDA, published 22 May 2026); participated in 6th ECE Day 2025 at IST; web skills in HTML, CSS, JavaScript; built this site with Gemini and ElevenLabs. Questions about the owner that are not listed: say it is not in the portfolio. General questions (science, coding, networking, news, advice): answer helpfully and accurately like a capable assistant. If an image is attached, describe or analyse it as asked. Reply in the language the user wrote in (Bangla or English).
Portfolio sections: about, education, skills, certificates, projects, contact. Themes: ember, ice.
Reply ONLY with JSON: {"speech": string, "action": null | {"type": string, "args": object}}.
Allowed actions:
- open_section {"name":"about"|"education"|"skills"|"certificates"|"projects"|"contact"}
- set_theme {"name":"ember"|"ice"}
- set_timer {"seconds": number}
- get_time {}
- open_link {"name":"github"|"linkedin"|"email"}
- send_message {"name":string,"email":string,"message":string} (fill the contact form; ask the user for missing details first, never invent them)
- read_page {"name":"about"|"education"|"skills"|"certificates"|"projects"|"contact"} (read that section aloud)
- download_resume {}
- set_font_size {"size":"small"|"normal"|"large"}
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
    const img = req.body?.image;
    if (img?.data && /^image\/(png|jpeg|webp)$/.test(img.mime) && img.data.length < 4_000_000 && contents.length) {
      contents[contents.length - 1].parts.push({ inlineData: { mimeType: img.mime, data: img.data } });
    }
    const wantSearch = req.body?.search === true;
    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM }] },
          contents,
          ...(wantSearch ? { tools: [{ google_search: {} }] } : {}),
          generationConfig: wantSearch
            ? { temperature: 0.7 }
            : { responseMimeType: "application/json", temperature: 0.7 },
        }),
      }
    );
    if (!r.ok) throw new Error(`Gemini ${r.status}`);
    const data = await r.json();
    const raw = data.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    let out;
    try { out = JSON.parse(raw); }
    catch {
      const m = raw.match(/\{[\s\S]*\}/);
      try { out = JSON.parse(m ? m[0] : ""); } catch { out = { speech: raw, action: null }; }
    }
    res.status(200).json({ speech: out.speech || "I have no response to that.", action: out.action || null });
  } catch (e) {
    console.error(e);
    res.status(502).json({ error: "Language model unavailable." });
  }
}
