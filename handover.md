# JFMSU handover

Last updated: 2026-12-06

## What this is

A Next.js 16 site that ranks QB House barbershops per Japanese prefecture using Google Places ratings. Live at https://jfmsu.vercel.app, deployed by Vercel from `master`.

## State as of this handover

Changed on 2026-12-06:

- Footer link points to https://x.com/osaka_87.
- `/api/locations` caches each prefecture's results for 24 hours (`unstable_cache`, `CACHE_SECONDS` in `app/api/locations/route.ts`), so at most 47 paid Places calls a day. Failures are not cached.
- `/api/locations` only accepts the prefecture queries in `lib/prefectures.ts` (400 otherwise), no longer returns Google's error text, and returns an empty list for zero results instead of demo data.
- Switching prefecture quickly no longer shows stale results.
- Risk tiers are ranked across the whole prefecture, so they don't change when filtering by area. Rank 1 is always "safe zone".
- Area filter labels drop the prefecture prefix (`大阪市北区`, not `大阪府大阪市北区`).
- Mobile: sort tabs fit down to 320px, dropdowns use 16px text (no iOS zoom), larger Maps tap target.

## Google Cloud

- Project for this site: `jfmsu-516904` (display name `jfmsu`).
- Places API (New) is enabled; the "Maps Platform API Key" there is restricted to that API only.
- Hard quota: `SearchTextRequest per day` = 200. When it is hit the site shows demo data until the next day.
- A second, older project is also displayed as `jfmsu` (ID `igneous-primacy-425405-r7`). It is not the one configured above.

## Outstanding

1. **Switch to the new API key.** Copy the key from the `jfmsu-516904` Credentials page into `GOOGLE_MAPS_API_KEY` in `.env.local` and in Vercel (Production), then redeploy. Until then the site runs on the old key, which the 200/day quota does not cover.
2. **Delete the old key** once the live site works on the new one.

## Known limitations

- Only the first 20 Places results per prefecture are fetched, so large prefectures are incomplete.
- If the Places call fails, any prefecture shows the Osaka demo data with a "demo data" badge.
- `unstable_cache` is marked as replaced by `use cache` in Next 16; it still works.
- `app/opengraph-image.tsx` uses the deprecated Edge runtime.
- `lib/areaNames.ts` is unused.
