import { randomBytes } from "node:crypto";
import { formatCaptureDate } from "@/lib/card-piece";
import { CARDS } from "@/lib/data";
import { getPlayer } from "@/lib/game";
import { json, requirePlayer } from "@/lib/http";
import { sql } from "@/lib/db";
import { telegramUserFrom } from "@/lib/telegram";

const PUBLIC_ORIGIN = "https://guacha-league.apps.grok.bot";
const MAX_IMAGE_CHARS = 1_800_000;

function jpegFromBase64(value: string) {
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(value) || value.length > MAX_IMAGE_CHARS) return null;
  const image = Buffer.from(value, "base64");
  if (image.length < 32 || image.length > 1_200_000) return null;
  if (image[0] !== 0xff || image[1] !== 0xd8 || image[2] !== 0xff) return null;
  if (image[image.length - 2] !== 0xff || image[image.length - 1] !== 0xd9) return null;
  return image;
}

export async function POST(request: Request) {
  const auth = await requirePlayer(request, true);
  if (auth.error) return auth.error;

  const length = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(length) && length > 2_000_000) return json({ error: "Immagine della carta non valida" }, 400);

  let cardId = "";
  let imageText = "";
  let thumbText = "";
  try {
    const body = (await request.json()) as { cardId?: unknown; image?: unknown; thumb?: unknown };
    if (typeof body.cardId === "string") cardId = body.cardId.slice(0, 40);
    if (typeof body.image === "string") imageText = body.image;
    if (typeof body.thumb === "string") thumbText = body.thumb;
  } catch {
    return json({ error: "Richiesta non valida" }, 400);
  }

  const card = CARDS.find((item) => item.id === cardId);
  const player = await getPlayer(auth.player.id);
  if (!card || !player?.cards.includes(cardId)) return json({ error: "Questa carta non è tua" }, 400);

  const telegram = telegramUserFrom(request);
  const token = process.env.BOT_TOKEN?.trim() ?? "";
  const published = (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";
  if (!telegram || !token || !published) {
    return json({ error: "Apri Guacha League da Telegram per scegliere la chat" }, 400);
  }
  const linked = await sql<{ telegram_id: string | null }>(
    "select telegram_id from players where id = $1",
    [auth.player.id],
  );
  if (!linked[0]?.telegram_id || linked[0].telegram_id !== telegram.id) {
    return json({ error: "Collega Telegram per condividere la carta" }, 400);
  }

  const image = jpegFromBase64(imageText);
  const thumb = jpegFromBase64(thumbText);
  if (!image || !thumb) return json({ error: "Immagine della carta non valida" }, 400);

  const recent = await sql<{ n: string | number }>(
    "select count(*)::int as n from card_shares where player_id = $1 and created_at > now() - interval '1 hour'",
    [auth.player.id],
  );
  if (Number(recent[0]?.n ?? 0) >= 20) return json({ error: "Troppe condivisioni. Riprova tra poco." }, 429);

  await sql("delete from card_shares where created_at < now() - interval '1 day'");
  const id = randomBytes(24).toString("base64url");
  await sql(
    "insert into card_shares (id, player_id, card_id, image, thumb) values ($1, $2, $3, $4, $5)",
    [id, auth.player.id, cardId, image, thumb],
  );

  const capture = player.captures[cardId];
  const caption = capture
    ? `${card.title} · ATK ${card.atk} · DEF ${card.def} · #${capture.serial} · Catturata il ${formatCaptureDate(capture.capturedAt)}`
    : `${card.title} · ATK ${card.atk} · DEF ${card.def}`;
  const photoUrl = `${PUBLIC_ORIGIN}/api/share/${id}/card.jpg`;
  const thumbUrl = `${PUBLIC_ORIGIN}/api/share/${id}/thumb.jpg`;
  const userId = Number(telegram.id);
  if (!Number.isSafeInteger(userId)) {
    await sql("delete from card_shares where id = $1", [id]);
    return json({ error: "Account Telegram non valido" }, 400);
  }

  const response = await fetch(`https://api.telegram.org/bot${token}/savePreparedInlineMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      user_id: userId,
      result: {
        type: "photo",
        id: id.slice(0, 64),
        photo_url: photoUrl,
        thumbnail_url: thumbUrl,
        photo_width: 720,
        photo_height: 1080,
        title: card.title,
        description: caption,
        caption,
      },
      allow_user_chats: true,
      allow_group_chats: true,
      allow_channel_chats: true,
    }),
  });
  const body = (await response.json().catch(() => null)) as { ok?: boolean; result?: { id?: unknown } } | null;
  const messageId = typeof body?.result?.id === "string" ? body.result.id : "";
  if (!response.ok || !body?.ok || !messageId) {
    await sql("delete from card_shares where id = $1", [id]);
    return json({ error: "Telegram non ha preparato la carta. Riprova." }, 502);
  }
  return json({ messageId });
}
