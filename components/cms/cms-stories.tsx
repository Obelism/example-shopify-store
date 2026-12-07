import { getPrintPage, getSeriesPage, printPageQuery, seriesPageQuery } from "@/lib/cms/server";

import { CmsBody } from "./cms-body";
import { CmsEntry } from "./cms-entry";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

interface SeriesStoryProps {
  collection: { handle: string; id: string };
  searchParams: SearchParams;
}

export async function SeriesStory({ collection, searchParams }: SeriesStoryProps) {
  const published = await getSeriesPage(collection.id);
  return (
    <CmsEntry
      published={published}
      query={seriesPageQuery(collection.id)}
      searchParams={searchParams}
    >
      {(entry) => <CmsBody entry={entry} />}
    </CmsEntry>
  );
}

interface PrintStoryProps {
  product: { handle: string; id: string };
  searchParams: SearchParams;
}

export async function PrintStory({ product, searchParams }: PrintStoryProps) {
  const published = await getPrintPage(product.id);
  return (
    <CmsEntry published={published} query={printPageQuery(product.id)} searchParams={searchParams}>
      {(entry) => <CmsBody entry={entry} />}
    </CmsEntry>
  );
}
