export const config = { maxDuration: 15 };

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  const { name, email, message } = req.body || {};
  const ok = (s, n) => typeof s === "string" && s.trim().length > 0 && s.length <= n;
  if (!ok(name, 100) || !ok(message, 2000) || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email || "")) {
    return res.status(400).json({ error: "Name, valid email and message are required." });
  }
  const { RESEND_API_KEY, CONTACT_TO } = process.env;
  if (!RESEND_API_KEY || !CONTACT_TO) return res.status(503).json({ error: "Contact email is not configured." });
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: "Ultron Portfolio <onboarding@resend.dev>",
        to: [CONTACT_TO],
        reply_to: email,
        subject: `Portfolio message from ${name.slice(0, 80)}`,
        text: `From: ${name} <${email}>\n\n${message}`,
      }),
    });
    if (!r.ok) throw new Error(`Resend ${r.status}`);
    res.status(200).json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(502).json({ error: "Message could not be sent." });
  }
}
