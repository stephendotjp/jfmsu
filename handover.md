# JFMSU handover

Last updated: 2026-12-06

## What this is

A Next.js 16 site that ranks QB House barbershops per Japanese prefecture using Google Places ratings. Live at https://jfmsu.vercel.app, deployed by Vercel from `master`.

## State as of this handover

Changed on 2026-12-06:

- Footer link points to https://x.com/osaka_87.
- `/api/locations` caches each prefecture's results for 24 hours (`unstable_cache`, `CACHE_SECONDS` in `app/api/locations/route.ts`), so at most 94 paid Places calls a day (two per prefecture). Failures are not cached.
- `/api/locations` only accepts the prefecture queries in `lib/prefectures.ts` (400 otherwise), no longer returns Google's error text, and returns an empty list for zero results instead of demo data.
- Switching prefecture quickly no longer shows stale results.
- Risk tiers are ranked across the whole prefecture, so they don't change when filtering by area. Rank 1 is always "safe zone".
- Area filter labels drop the prefecture prefix (`大阪市北区`, not `大阪府大阪市北区`).
- Each card shows the newest Google review of 2 stars or fewer, when one exists among the five reviews Google returns per shop. Reviews come from a second, English-language Places call so Google translates them; shop names and addresses stay Japanese. Google does not translate every review, so an English one is preferred and an untranslated one is shown only when there is no English bad review. Reviewer name and link are shown as Google requires.
- The meme image starts fading in when the first card below "safe zone" scrolls into view, reaching full opacity at 80% of the page.
- The meme face is shown bottom left on phones (under 768px wide) and bottom right on larger screens (80px up to 1024px wide, 150px beyond) and disappears when clicked or tapped, until the page is reloaded.
- The bar on each card is one solid colour matching the risk pill; its length shows where the shop sits between the worst (short) and best (full) score in the prefecture.
- Page titles and OG text use the uncensored site name again.
- Mobile: sort tabs fit down to 320px, dropdowns use 16px text (no iOS zoom), larger Maps tap target.

## Google Cloud

- Project for this site: `jfmsu-516904` (display name `jfmsu`).
- Places API (New) is enabled; the "Maps Platform API Key" there is restricted to that API only.
- Hard quota: `SearchTextRequest per day` = 200. When it is hit the site shows demo data until the next day.
- A second, older project is also displayed as `jfmsu` (ID `igneous-primacy-425405-r7`). It is not the one configured above.

## Outstanding

1. **Delete the old API key.** The site now uses the key from `jfmsu-516904` locally and on Vercel (Production and Development). The previous key lives in another Google Cloud project and is no longer needed.

## Known limitations

- Only the first 20 Places results per prefecture are fetched, so large prefectures are incomplete.
- If the Places call fails, any prefecture shows the Osaka demo data with a "demo data" badge.
- `unstable_cache` is marked as replaced by `use cache` in Next 16; it still works.
- `app/opengraph-image.tsx` uses the deprecated Edge runtime.
- `lib/areaNames.ts` is unused.
