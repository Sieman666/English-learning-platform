import { NextRequest, NextResponse } from "next/server";

// Proxy TTS audio from Youdao (works in China) to avoid cross-origin/blocking issues
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const text = searchParams.get("text");
  if (!text || text.length > 200) {
    return NextResponse.json({ error: "Invalid text" }, { status: 400 });
  }

  // Try Youdao first (works in China, free)
  try {
    const resp = await fetch(
      `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(text)}&type=1`,
      { signal: AbortSignal.timeout(5000) }
    );
    if (resp.ok) {
      const buffer = await resp.arrayBuffer();
      return new NextResponse(buffer, {
        headers: {
          "Content-Type": "audio/mpeg",
          "Cache-Control": "public, max-age=86400",
        },
      });
    }
  } catch {
    // Try next source
  }

  // Fallback: Bing TTS
  try {
    const resp = await fetch(
      `https://cn.bing.com/tspeak?language=en-US&text=${encodeURIComponent(text)}&format=audio%2Fmpeg`,
      { signal: AbortSignal.timeout(5000) }
    );
    if (resp.ok) {
      const buffer = await resp.arrayBuffer();
      return new NextResponse(buffer, {
        headers: {
          "Content-Type": "audio/mpeg",
          "Cache-Control": "public, max-age=86400",
        },
      });
    }
  } catch {
    // Try next source
  }

  // Fallback: Google Translate TTS
  try {
    const resp = await fetch(
      `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en&q=${encodeURIComponent(text)}`,
      { signal: AbortSignal.timeout(5000) }
    );
    if (resp.ok) {
      const buffer = await resp.arrayBuffer();
      return new NextResponse(buffer, {
        headers: {
          "Content-Type": "audio/mpeg",
          "Cache-Control": "public, max-age=86400",
        },
      });
    }
  } catch {
    // All sources failed
  }

  return NextResponse.json({ error: "TTS unavailable" }, { status: 503 });
}
