
export const config = { maxDuration: 30 };

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  try {
    const text = String(req.body?.text || "").slice(0, 600);
    if (!text) return res.status(400).end();
    const r = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${process.env.ELEVENLABS_VOICE_ID}?output_format=mp3_44100_128`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "xi-api-key": process.env.ELEVENLABS_API_KEY },
        body: JSON.stringify({ text, model_id: process.env.ELEVENLABS_MODEL || "eleven_flash_v2_5" }),
      }
    );
    if (!r.ok) throw new Error(`ElevenLabs ${r.status}`);
    res.setHeader("Content-Type", "audio/mpeg");
    res.status(200).send(Buffer.from(await r.arrayBuffer()));
  } catch (e) {
    console.error(e);
    res.status(502).json({ error: "Voice synthesis unavailable." });
  }
}
