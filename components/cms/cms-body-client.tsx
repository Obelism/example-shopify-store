"use client";

import {
  type StoryblokReactRichTextComponentMap,
  type StoryblokReactRichTextProps,
  StoryblokRichText,
  storyblokEditable,
  useStoryblokState,
} from "@storyblok/react";
import { cn } from "cn";
import Image, { type ImageLoader } from "next/image";

import { CollectionCard } from "@/components/collections/collection-card";
import { Price } from "@/components/product/price";
import { Link } from "@/components/ui/link";
import {
  assetDimensions,
  isStoryblokAsset,
  multilinkHref,
  shopifyId,
  shopifyIds,
  storyUrl,
} from "@/lib/cms";
import type { CmsBlock, CmsBodyBlock, CmsBodyEntry } from "@/lib/cms/types";
import type { CollectionWithThumbnail } from "@/lib/collections/types";
import type { ProductCard } from "@/lib/product/types";

import styles from "./cms-body-client.module.css";

interface CmsBodyClientProps {
  className?: string;
  collections: CollectionWithThumbnail[];
  entry: CmsBodyEntry;
  introHeading: "h1" | "h2";
  products: ProductCard[];
}

const BRIDGE_OPTIONS = { bridgeOptions: { resolveLinks: "url" as const } };

export function CmsBodyClient({
  className,
  collections,
  entry,
  introHeading,
  products,
}: CmsBodyClientProps) {
  const live = useStoryblokState(entry, BRIDGE_OPTIONS);
  const blocks: CmsBodyBlock[] = live.content.body ?? [];
  return (
    <div {...storyblokEditable(live.content)} className={cn(styles.body, className)}>
      {blocks.map((block) => (
        <BodyBlock
          key={block._uid}
          block={block}
          collections={collections}
          introHeading={introHeading}
          products={products}
        />
      ))}
    </div>
  );
}

interface BodyBlockProps {
  block: CmsBodyBlock;
  collections: CollectionWithThumbnail[];
  introHeading: "h1" | "h2";
  products: ProductCard[];
}

function BodyBlock({ block, collections, introHeading, products }: BodyBlockProps) {
  switch (block.component) {
    case "intro":
      return <IntroBlock block={block} heading={introHeading} />;
    case "text":
      return <TextBlock block={block} />;
    case "image":
      return <ImageBlockView block={block} />;
    case "quote":
      return <QuoteBlock block={block} />;
    case "featuredSeries":
      return <FeaturedSeriesBlock block={block} collections={collections} />;
    case "featuredPrint":
      return <FeaturedPrintBlock block={block} products={products} />;
    default:
      return null;
  }
}

function trackedBlock(block: { _editable?: string; _uid: string }) {
  return { ...storyblokEditable(block), "data-numbers-id": block._uid };
}

// Storyblok stores what editors type, so only site paths, anchors and web, mail or phone links render.
const SAFE_HREF = /^(\/(?![/\\])|#|https?:|mailto:|tel:)/i;

function safeHref(value: string | null | undefined) {
  return value && SAFE_HREF.test(value) ? value : null;
}

function richTextHref({ anchor, href, linktype }: StoryblokReactRichTextProps<"link">["attrs"]) {
  if (!href) return null;
  if (linktype === "story") return storyUrl(href, anchor);
  if (linktype === "email" && !href.startsWith("mailto:")) return `mailto:${href}`;
  return href;
}

function LinkMark({ attrs, children }: StoryblokReactRichTextProps<"link">) {
  const target = safeHref(richTextHref(attrs));
  if (!target) return <>{children}</>;
  return (
    <Link href={target} className={styles.linkMark}>
      {children}
    </Link>
  );
}

const RICH_TEXT_COMPONENTS: StoryblokReactRichTextComponentMap = { link: LinkMark };

interface ProseProps {
  document: CmsBlock<"text">["text"] | null | undefined;
}

function Prose({ document }: ProseProps) {
  return (
    <div className={styles.prose}>
      <StoryblokRichText components={RICH_TEXT_COMPONENTS} document={document} />
    </div>
  );
}

interface IntroBlockProps {
  block: CmsBlock<"intro">;
  heading: "h1" | "h2";
}

function IntroBlock({ block, heading: Heading }: IntroBlockProps) {
  const links = block.links ?? [];
  return (
    <section {...trackedBlock(block)} className={styles.intro}>
      {block.heading ? <Heading className={styles.introHeading}>{block.heading}</Heading> : null}
      <div className={styles.introText}>
        <Prose document={block.text} />
      </div>
      {links.length > 0 ? (
        <nav aria-label={block.heading ?? "Links"} className={styles.introLinks}>
          {links.map((item) => {
            const target = safeHref(multilinkHref(item.link));
            return target ? (
              <Link
                key={item._uid}
                {...trackedBlock(item)}
                className={styles.introLink}
                href={target}
              >
                {item.label}
              </Link>
            ) : null;
          })}
        </nav>
      ) : null}
    </section>
  );
}

interface TextBlockProps {
  block: CmsBlock<"text">;
}

function TextBlock({ block }: TextBlockProps) {
  return (
    <section {...trackedBlock(block)} className={styles.text}>
      {block.heading ? <h2 className={styles.heading}>{block.heading}</h2> : null}
      <Prose document={block.text} />
    </section>
  );
}

// Storyblok's Image Service resizes and re-encodes its own assets, so Next's optimizer is skipped for them.
const storyblokImageLoader: ImageLoader = ({ quality, src, width }) =>
  `${src}/m/${width}x0/filters:quality(${quality ?? 75})`;

const IMAGE_WIDTHS = { full: null, narrow: styles.narrow, wide: styles.wide } as const;

interface ImageBlockViewProps {
  block: CmsBlock<"image">;
}

function ImageBlockView({ block }: ImageBlockViewProps) {
  const { image } = block;
  const size =
    image?.filename && isStoryblokAsset(image.filename) ? assetDimensions(image.filename) : null;
  if (!image || !size) return null;
  return (
    <figure
      {...trackedBlock(block)}
      className={cn(styles.image, IMAGE_WIDTHS[block.width || "wide"])}
    >
      <Image
        alt={image.alt ?? ""}
        className={styles.media}
        height={size.height}
        loader={storyblokImageLoader}
        sizes="100vw"
        src={image.filename}
        width={size.width}
      />
      {block.caption ? <figcaption className={styles.caption}>{block.caption}</figcaption> : null}
    </figure>
  );
}

interface QuoteBlockProps {
  block: CmsBlock<"quote">;
}

function QuoteBlock({ block }: QuoteBlockProps) {
  return (
    <figure {...trackedBlock(block)} className={styles.quote}>
      <blockquote className={styles.quoteText}>{block.quote}</blockquote>
      {block.attribution ? (
        <figcaption className={styles.attribution}>{block.attribution}</figcaption>
      ) : null}
    </figure>
  );
}

interface FeaturedSeriesBlockProps {
  block: CmsBlock<"featuredSeries">;
  collections: CollectionWithThumbnail[];
}

function FeaturedSeriesBlock({ block, collections }: FeaturedSeriesBlockProps) {
  const picked = shopifyIds(block.collections).flatMap(
    (collectionId) => collections.find(({ id }) => id === collectionId) ?? [],
  );
  if (picked.length === 0) return null;
  return (
    <section {...trackedBlock(block)} className={styles.featuredSeries}>
      {block.heading ? <h2 className={styles.heading}>{block.heading}</h2> : null}
      <div className={styles.seriesGrid}>
        {picked.map((collection) => (
          <CollectionCard
            key={collection.handle}
            collection={collection}
            viewCollectionLabel="View this series"
          />
        ))}
      </div>
    </section>
  );
}

interface FeaturedPrintBlockProps {
  block: CmsBlock<"featuredPrint">;
  products: ProductCard[];
}

function FeaturedPrintBlock({ block, products }: FeaturedPrintBlockProps) {
  const productId = shopifyId(block.product);
  const product = products.find(({ id }) => id === productId);
  if (!product) return null;
  const image = product.featuredImage;
  return (
    <section {...trackedBlock(block)} className={styles.featuredPrint}>
      {image ? (
        <Image
          alt={image.altText || product.title}
          className={styles.media}
          height={image.height}
          sizes="100vw"
          src={image.url}
          width={image.width}
        />
      ) : null}
      <div className={styles.printDetails}>
        <h2 className={styles.printTitle}>{product.title}</h2>
        {block.text ? <p className={styles.printText}>{block.text}</p> : null}
        <p className={styles.printPrice}>
          From
          <Price
            amount={product.price.amount}
            currencyCode={product.price.currencyCode}
            className={styles.price}
          />
        </p>
        <Link className={styles.printLink} href={`/products/${product.handle}`}>
          View the print
        </Link>
      </div>
    </section>
  );
}
