import { revalidateTag } from "next/cache";

import { isStoryEvent, verifyStoryblokWebhook } from "@/lib/cms/request";

const STORYBLOK_WEBHOOK_SECRET = process.env.STORYBLOK_WEBHOOK_SECRET;

export async function POST(request: Request) {
  if (!STORYBLOK_WEBHOOK_SECRET) return new Response(null, { status: 404 });
  const body = await request.text();
  if (!verifyStoryblokWebhook(request.headers, body, STORYBLOK_WEBHOOK_SECRET)) {
    return Response.json({ error: "Invalid signature" }, { status: 401 });
  }
  if (isStoryEvent(body)) revalidateTag("cms", { expire: 0 });
  return Response.json({ success: true });
}
