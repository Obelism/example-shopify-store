import { createHmac, timingSafeEqual } from "node:crypto";

import type { NextRequest } from "next/server";

export function isDraftRequest(request: NextRequest): boolean {
  const { searchParams } = request.nextUrl;
  return searchParams.has("_storyblok") || searchParams.has("_storyblok_tk[token]");
}

export function verifyStoryblokWebhook(headers: Headers, body: string, secret: string): boolean {
  const signature = headers.get("webhook-signature");
  if (!signature || !/^[\da-f]{40}$/i.test(signature)) return false;
  const expected = createHmac("sha1", secret).update(body).digest();
  return timingSafeEqual(Buffer.from(signature, "hex"), expected);
}

export function isStoryEvent(body: string): boolean {
  try {
    const payload: unknown = JSON.parse(body);
    return typeof payload === "object" && payload !== null && "story_id" in payload;
  } catch {
    return false;
  }
}
