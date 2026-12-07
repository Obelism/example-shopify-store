import type { CmsBlock, ShopifyPluginValue } from "./types";

export const HOME_PATH = "home";

const CMS_SLUG = /^[a-z0-9-]+$/;

export function isCmsSlug(slug: string): boolean {
  return CMS_SLUG.test(slug);
}

export function isVisualEditorUrl(searchParams: URLSearchParams): boolean {
  return searchParams.has("_storyblok") || searchParams.has("_storyblok_tk[token]");
}

export function storyUrl(fullSlug: string, anchor?: string | null): string {
  const slug = fullSlug.replace(/^\/+|\/+$/g, "");
  const path = slug === HOME_PATH || slug === "" ? "/" : `/${slug}`;
  return anchor ? `${path}#${anchor}` : path;
}

type Multilink = NonNullable<CmsBlock<"linkItem">["link"]>;

export function multilinkHref(link: Multilink | null | undefined): string | null {
  if (!link) return null;
  switch (link.linktype) {
    case "story": {
      const story = link.story;
      const slug = story && "full_slug" in story ? story.full_slug : link.cached_url;
      return slug ? storyUrl(slug, link.anchor) : null;
    }
    case "url":
      return link.url || link.cached_url || null;
    case "email": {
      const email = link.email || link.url;
      return email ? `mailto:${email}` : null;
    }
    default:
      return null;
  }
}

const STORYBLOK_ASSET = /^https:\/\/a2?(-[a-z]{2})?\.storyblok\.com\/f\//;

export function isStoryblokAsset(filename: string): boolean {
  return STORYBLOK_ASSET.test(filename);
}

// Storyblok puts an image's original size in its path: /f/<space>/<width>x<height>/<hash>/<name>.
export function assetDimensions(filename: string): { height: number; width: number } | null {
  const match = /\/f\/\d+\/(\d+)x(\d+)\//.exec(filename);
  if (!match) return null;
  const width = Number(match[1]);
  const height = Number(match[2]);
  return width && height ? { height, width } : null;
}

export function shopifyIds(value: ShopifyPluginValue | null | undefined): string[] {
  if (!value || typeof value !== "object" || !Array.isArray(value.items)) return [];
  return value.items.flatMap((item) => (typeof item?.id === "string" ? [item.id] : []));
}

export function shopifyId(value: ShopifyPluginValue | null | undefined): string | undefined {
  return shopifyIds(value)[0];
}
