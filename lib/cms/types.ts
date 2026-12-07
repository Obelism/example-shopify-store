import type { ContentApiClient, Story, WithInlinedContent } from "@storyblok/api-client";

import type { Schema } from "@/content/schema";

type CmsBlockName = Schema["blocks"]["name"];

type ResolvedLinks = "url";

export type CmsClient = ContentApiClient<
  Schema["blocks"],
  Schema["fieldPlugins"],
  false,
  false,
  true
>;

export type CmsBlock<TName extends CmsBlockName> = WithInlinedContent<
  Extract<Schema["blocks"], { name: TName }>,
  Schema["blocks"],
  { fieldPlugins: Schema["fieldPlugins"]; links: ResolvedLinks }
>;

export type CmsStory<TName extends CmsBlockName> = Omit<Story, "content"> & {
  content: CmsBlock<TName>;
};

export type CmsVersion = "draft" | "published";

export type CmsQuery<TStory> = (client: CmsClient, version: CmsVersion) => Promise<TStory | null>;

export type CmsBodyBlock = CmsBlock<
  "featuredPrint" | "featuredSeries" | "image" | "intro" | "quote" | "text"
>;

export type CmsBodyEntry = CmsStory<"page"> | CmsStory<"printPage"> | CmsStory<"seriesPage">;

export type ShopifyPluginValue = Schema["fieldPlugins"]["sb-shopify-v2"];
