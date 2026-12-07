import {
  defineBlock,
  defineField,
  defineFieldPlugin,
  defineSchema,
  type Schema as InferSchema,
} from "@storyblok/schema";
import { z } from "zod";

// Read only by `storyblok schema push`; the app imports nothing but types from here.
const STORE_DOMAIN = process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN ?? "";

function shopifyOptions(selectOnly: "collection" | "product", limit: number) {
  return [
    { name: "limit", value: String(limit) },
    { name: "selectOnly", value: selectOnly },
    { name: "storeDomain", value: STORE_DOMAIN },
  ];
}

const shopifyPlugin = defineFieldPlugin({
  fieldType: "sb-shopify-v2",
  value: z.union([
    z.literal(""),
    z.object({
      items: z.array(
        z.object({
          handle: z.string().optional(),
          id: z.string(),
          name: z.string().optional(),
          type: z.string().optional(),
        }),
      ),
      plugin: z.string(),
    }),
  ]),
});

const pageBlock = defineBlock({
  description:
    "A page of the site at its own path: the home page (path home) beside the work grid, or a page like About or Printing.",
  display_name: "Page",
  fields: [
    defineField("title", { display_name: "Title", required: true, type: "text" }),
    defineField("description", {
      description: "For search engines and link previews.",
      display_name: "Description",
      max_length: 300,
      type: "textarea",
    }),
    defineField("body", {
      allow: ["intro", "text", "image", "quote", "featuredSeries", "featuredPrint"],
      display_name: "Body",
      type: "bloks",
    }),
  ],
  is_nestable: false,
  is_root: true,
  name: "page",
});

const seriesPageBlock = defineBlock({
  description: "The story of one series, shown on its collection page above the prints.",
  display_name: "Series page",
  fields: [
    defineField("collection", {
      display_name: "Series",
      field_type: "sb-shopify-v2",
      options: shopifyOptions("collection", 1),
      required: true,
      type: "custom",
    }),
    defineField("body", {
      allow: ["text", "image", "quote", "featuredPrint"],
      display_name: "Story",
      type: "bloks",
    }),
  ],
  is_nestable: false,
  is_root: true,
  name: "seriesPage",
});

const printPageBlock = defineBlock({
  description: "The story behind one print, shown on its product page below the buy options.",
  display_name: "Print page",
  fields: [
    defineField("product", {
      display_name: "Print",
      field_type: "sb-shopify-v2",
      options: shopifyOptions("product", 1),
      required: true,
      type: "custom",
    }),
    defineField("body", {
      allow: ["text", "image", "quote"],
      display_name: "Story",
      type: "bloks",
    }),
  ],
  is_nestable: false,
  is_root: true,
  name: "printPage",
});

const introBlock = defineBlock({
  description:
    "A short welcome with a heading, a paragraph or two and links, set beside the work grid on the home page.",
  display_name: "Intro",
  fields: [
    defineField("heading", {
      display_name: "Heading",
      max_length: 80,
      required: true,
      type: "text",
    }),
    defineField("text", { display_name: "Text", type: "richtext" }),
    defineField("links", {
      allow: ["linkItem"],
      display_name: "Links",
      maximum: 4,
      type: "bloks",
    }),
  ],
  name: "intro",
});

const linkItemBlock = defineBlock({
  description: "A text link to a page, a series or a print.",
  display_name: "Link",
  fields: [
    defineField("label", { display_name: "Label", max_length: 40, required: true, type: "text" }),
    defineField("link", {
      allow: ["page", "seriesPage", "printPage"],
      display_name: "Link",
      email_link_type: true,
      restrict_content_types: true,
      type: "multilink",
    }),
  ],
  name: "linkItem",
});

const textBlock = defineBlock({
  description: "A section of running text with an optional heading.",
  display_name: "Text",
  fields: [
    defineField("heading", { display_name: "Heading", max_length: 120, type: "text" }),
    defineField("text", { display_name: "Text", required: true, type: "richtext" }),
  ],
  name: "text",
});

const imageBlock = defineBlock({
  description: "One photograph with an optional caption, at full, wide or narrow width.",
  display_name: "Image",
  fields: [
    defineField("image", {
      display_name: "Image",
      filetypes: ["images"],
      required: true,
      type: "asset",
    }),
    defineField("caption", { display_name: "Caption", max_length: 200, type: "text" }),
    defineField("width", {
      default_value: "wide",
      display_name: "Width",
      options: [
        { name: "Full", value: "full" },
        { name: "Wide", value: "wide" },
        { name: "Narrow", value: "narrow" },
      ],
      type: "option",
    }),
  ],
  name: "image",
});

const quoteBlock = defineBlock({
  description: "A pull quote, from the photographer or about the work, with who said it.",
  display_name: "Quote",
  fields: [
    defineField("quote", {
      display_name: "Quote",
      max_length: 400,
      required: true,
      type: "textarea",
    }),
    defineField("attribution", { display_name: "Attribution", max_length: 120, type: "text" }),
  ],
  name: "quote",
});

const featuredSeriesBlock = defineBlock({
  description: "A row of series cards, linking to each series' collection page.",
  display_name: "Featured series",
  fields: [
    defineField("heading", { display_name: "Heading", max_length: 120, type: "text" }),
    defineField("collections", {
      display_name: "Series",
      field_type: "sb-shopify-v2",
      options: shopifyOptions("collection", 6),
      required: true,
      type: "custom",
    }),
  ],
  name: "featuredSeries",
});

const featuredPrintBlock = defineBlock({
  description: "One print from the shop, large, with a few lines about it and a link to buy it.",
  display_name: "Featured print",
  fields: [
    defineField("product", {
      display_name: "Print",
      field_type: "sb-shopify-v2",
      options: shopifyOptions("product", 1),
      required: true,
      type: "custom",
    }),
    defineField("text", { display_name: "Text", max_length: 400, type: "textarea" }),
  ],
  name: "featuredPrint",
});

export const schema = defineSchema({
  blocks: {
    featuredPrintBlock,
    featuredSeriesBlock,
    imageBlock,
    introBlock,
    linkItemBlock,
    pageBlock,
    printPageBlock,
    quoteBlock,
    seriesPageBlock,
    textBlock,
  },
  fieldPlugins: { shopifyPlugin },
});

export type Schema = InferSchema<typeof schema>;
