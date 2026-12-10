// Vercel Serverless Function: menerima pesanan dari web dan meneruskannya ke Telegram.
// TG_BOT_TOKEN dan TG_CHAT_ID diisi di Environment Variables Vercel.

const MAX_BASE64 = 4 * 1024 * 1024;

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Method not allowed" });

  const token = process.env.TG_BOT_TOKEN;
  const chatId = process.env.TG_CHAT_ID;
  if (!token || !chatId) return res.status(500).json({ ok: false, error: "Server belum diatur (TG_BOT_TOKEN / TG_CHAT_ID)" });

  try {
    const b = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    const nama = String(b.nama || "").trim().slice(0, 80);
    const gmail = String(b.gmail || "").trim().slice(0, 120);
    const wa = String(b.wa || "").trim().slice(0, 25);
    const paket = String(b.paket || "").trim().slice(0, 80);
    const harga = String(b.harga || "").trim().slice(0, 30);
    const foto = String(b.foto || "");

    if (!nama || !wa || !paket) return res.status(400).json({ ok: false, error: "Data belum lengkap" });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(gmail)) return res.status(400).json({ ok: false, error: "Gmail tidak valid" });

    const m = foto.match(/^data:image\/(jpeg|png|webp);base64,(.+)$/);
    if (!m || m[2].length > MAX_BASE64) return res.status(400).json({ ok: false, error: "Bukti transfer tidak valid atau terlalu besar" });

    const caption =
      "🏴‍☠️ PESANAN BARU — GEMOY STORE\n\n" +
      `Nama: ${nama}\n` +
      `Gmail: ${gmail}\n` +
      `WhatsApp: ${wa}\n` +
      `Paket: ${paket}${harga ? " — " + harga : ""}\n\n` +
      "Bukti transfer terlampir.";

    const form = new FormData();
    form.append("chat_id", chatId);
    form.append("caption", caption);
    form.append("photo", new Blob([Buffer.from(m[2], "base64")], { type: "image/" + m[1] }), "bukti." + (m[1] === "jpeg" ? "jpg" : m[1]));

    const tg = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, { method: "POST", body: form });
    const data = await tg.json();
    if (!data.ok) return res.status(502).json({ ok: false, error: "Telegram menolak pesan" });

    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(500).json({ ok: false, error: "Terjadi kesalahan di server" });
  }
                                                            }
