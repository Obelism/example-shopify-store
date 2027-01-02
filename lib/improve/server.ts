import { ImproveServerSDK } from "@obelism/improve-sdk/server";
import type { ImproveConfiguration } from "@obelism/improve-sdk/types";
import { cacheLife, cacheTag } from "next/cache";

import { getObelismConfig } from "@/lib/obelism";

export async function getImproveConfig(): Promise<ImproveConfiguration | null> {
  "use cache: remote";
  cacheTag("improve");
  const config = getObelismConfig();
  if (!config) {
    cacheLife("max");
    return null;
  }
  const improve = new ImproveServerSDK({ ...config, token: process.env.OBELISM_API_TOKEN ?? "" });
  // An unreachable Improve shows every placement's default rather than failing the root layout.
  const datafile = (await improve.fetchConfig().catch(() => undefined)) ?? null;
  // The root layout reads this, so a short life here regenerates every page that often.
  if (datafile) cacheLife("max");
  else cacheLife("minutes");
  return datafile;
}
