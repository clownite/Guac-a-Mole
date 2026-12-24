const cache = globalThis as unknown as { youtubeVideos?: Map<string, boolean> };

export async function youtubeVideoIsPublic(youtubeId: string): Promise<boolean> {
  if (!/^[A-Za-z0-9_-]{6,20}$/.test(youtubeId)) return false;
  cache.youtubeVideos ??= new Map();
  const cached = cache.youtubeVideos.get(youtubeId);
  if (cached) return true;

  const url = `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${youtubeId}`)}&format=json`;
  try {
    const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(5000) });
    if (!response.ok) return false;
    const body = (await response.json()) as { type?: unknown; provider_name?: unknown; author_name?: unknown };
    const ok = body.type === "video" && body.provider_name === "YouTube" && body.author_name === "Guach a Mole";
    if (ok) cache.youtubeVideos.set(youtubeId, true);
    return ok;
  } catch {
    return false;
  }
}
