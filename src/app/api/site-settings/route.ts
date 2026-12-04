import { NextResponse } from "next/server";

import { getHomepageSettings } from "@/lib/homepage-store";
import { getSiteSettings } from "@/lib/site-content";

export const dynamic = "force-dynamic";

export async function GET() {
  const [site, homepage] = await Promise.all([
    getSiteSettings(),
    getHomepageSettings(),
  ]);

  return NextResponse.json(
    {
      ...site,
      announcementItems: homepage.announcementItems,
      coreComingSoon: homepage.coreComingSoon,
      coreComingSoonText: homepage.coreComingSoonText,
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
      },
    },
  );
}
