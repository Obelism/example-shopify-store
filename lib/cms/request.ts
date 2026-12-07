import { createHmac, timingSafeEqual } from "node:crypto";

import type { NextRequest } from "next/server";

import { isVisualEditorUrl } from "./index";

export function isDraftRequest(request: NextRequest): boolean {
  return isVisualEditorUrl(request.nextUrl.searchParams);
}

export function matchesHexDigest(candidate: string | null | undefined, expected: Buffer): boolean {
  if (!candidate || candidate.length !== expected.length * 2 || !/^[\da-f]+$/i.test(candidate))
    return false;
  return timingSafeEqual(Buffer.from(candidate, "hex"), expected);
}

export function verifyStoryblokWebhook(headers: Headers, body: string, secret: string): boolean {
  const expected = createHmac("sha1", secret).update(body).digest();
  return matchesHexDigest(headers.get("webhook-signature"), expected);
}
