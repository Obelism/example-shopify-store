import { createHash } from "node:crypto";

import { type CacheProvider, ClientError, createApiClient } from "@storyblok/api-client";
import { cacheLife, cacheTag, io } from "next/cache";

import type { Schema } from "@/content/schema";

import { HOME_PATH, isCmsSlug, shopifyId } from "./index";
import { matchesHexDigest } from "./request";
import type { CmsClient, CmsQuery, CmsStory, ShopifyPluginValue } from "./types";

type Region = NonNullable<Parameters<typeof createApiClient>[0]["region"]>;

const REGIONS: readonly Region[] = ["ap", "ca", "cn", "eu", "us"];

function storyblokRegion(): Region {
  const value = process.env.STORYBLOK_REGION ?? "eu";
  const region = REGIONS.find((candidate) => candidate === value);
  if (!region) throw new Error(`STORYBLOK_REGION must be one of ${REGIONS.join(", ")}.`);
  return region;
}

type SearchParams = Record<string, string | string[] | undefined>;

// Next's cache is the only one, so `revalidateTag("cms")` serves what Storyblok has now.
const NO_CACHE: CacheProvider = {
  async flush() {},
  async get() {
    return undefined;
  },
  async set() {},
};

function createClient(accessToken: string, init?: RequestInit): CmsClient {
  return createApiClient({
    accessToken,
    cache: { provider: NO_CACHE },
    circularRelations: false,
    fetch: init ? (input, options) => fetch(input, { ...options, ...init }) : undefined,
    inlineLinks: true,
    region: storyblokRegion(),
    throwOnError: false,
  }).withTypes<Schema>();
}

// Required at dev, build and start by lib/config/server.ts; `next typegen` loads this without it.
const delivery = createClient(process.env.STORYBLOK_PUBLIC_TOKEN ?? "");

function ofType<TName extends "page" | "printPage" | "seriesPage">(
  story: { content: { component: string } } | undefined,
  name: TName,
): CmsStory<TName> | null {
  return story?.content.component === name ? (story as unknown as CmsStory<TName>) : null;
}

export const pageQuery =
  (path: string): CmsQuery<CmsStory<"page">> =>
  async (client, version) => {
    if (!isCmsSlug(path)) return null;
    const { data, error } = await client.stories.get(path, {
      query: { resolve_links: "url", version },
    });
    if (error instanceof ClientError && error.response.status === 404) return null;
    if (error) throw error;
    return ofType(data?.story, "page");
  };

function storyByShopifyId<TName extends "printPage" | "seriesPage">(
  contentType: TName,
  folder: string,
  field: (story: CmsStory<TName>) => ShopifyPluginValue | null | undefined,
  id: string,
): CmsQuery<CmsStory<TName>> {
  return async (client, version) => {
    const { data, error } = await client.stories.list({
      query: {
        content_type: contentType,
        per_page: 100,
        resolve_links: "url",
        starts_with: `${folder}/`,
        version,
      },
    });
    if (error) throw error;
    for (const candidate of data?.stories ?? []) {
      const story = ofType(candidate, contentType);
      if (story && shopifyId(field(story)) === id) return story;
    }
    return null;
  };
}

export const seriesPageQuery = (collectionId: string) =>
  storyByShopifyId("seriesPage", "collections", (story) => story.content.collection, collectionId);

export const printPageQuery = (productId: string) =>
  storyByShopifyId("printPage", "products", (story) => story.content.product, productId);

export async function getCmsPage(path: string): Promise<CmsStory<"page"> | null> {
  "use cache: remote";
  cacheLife("max");
  cacheTag("cms");
  return pageQuery(path)(delivery, "published");
}

export async function getSeriesPage(collectionId: string): Promise<CmsStory<"seriesPage"> | null> {
  "use cache: remote";
  cacheLife("max");
  cacheTag("cms");
  return seriesPageQuery(collectionId)(delivery, "published");
}

export async function getPrintPage(productId: string): Promise<CmsStory<"printPage"> | null> {
  "use cache: remote";
  cacheLife("max");
  cacheTag("cms");
  return printPageQuery(productId)(delivery, "published");
}

export async function getCmsPagePaths(): Promise<string[]> {
  "use cache: remote";
  cacheLife("max");
  cacheTag("cms");
  const { data, error } = await delivery.stories.list({
    query: { content_type: "page", excluding_fields: "body", per_page: 100, version: "published" },
  });
  if (error) throw error;
  return (data?.stories ?? []).flatMap((story) =>
    story.full_slug && story.full_slug !== HOME_PATH ? [story.full_slug] : [],
  );
}

const PREVIEW_TOKEN_MAX_AGE = 3600;
const PREVIEW_TOKEN_MAX_SKEW = 60;

function param(searchParams: SearchParams, key: string): string | undefined {
  const value = searchParams[key];
  return Array.isArray(value) ? value[0] : value;
}

// The Visual Editor signs its preview URLs with the space's preview token; `_storyblok` alone proves nothing.
function hasValidPreviewToken(searchParams: SearchParams): boolean {
  const spaceId = process.env.STORYBLOK_SPACE_ID;
  const previewToken = process.env.STORYBLOK_PREVIEW_TOKEN;
  if (!spaceId || !previewToken) return false;
  const space = param(searchParams, "_storyblok_tk[space_id]");
  const timestamp = param(searchParams, "_storyblok_tk[timestamp]");
  const token = param(searchParams, "_storyblok_tk[token]");
  if (space !== spaceId || !timestamp) return false;
  const issuedAt = Number(timestamp);
  const now = Date.now() / 1000;
  if (
    !Number.isInteger(issuedAt) ||
    issuedAt <= now - PREVIEW_TOKEN_MAX_AGE ||
    issuedAt > now + PREVIEW_TOKEN_MAX_SKEW
  )
    return false;
  const expected = createHash("sha1").update(`${spaceId}:${previewToken}:${timestamp}`).digest();
  return matchesHexDigest(token, expected);
}

export async function readDraft<TStory>(
  searchParams: SearchParams,
  query: CmsQuery<TStory>,
): Promise<{ entry: TStory | null } | null> {
  await io();
  if (!hasValidPreviewToken(searchParams)) return null;
  const client = createClient(process.env.STORYBLOK_PREVIEW_TOKEN ?? "", { cache: "no-store" });
  return { entry: await query(client, "draft") };
}
