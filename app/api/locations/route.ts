import { NextRequest, NextResponse } from 'next/server';
import { unstable_cache } from 'next/cache';
import { MOCK_LOCATIONS } from '@/lib/mock';
import type { BadReview, Location } from '@/lib/types';
import { PREFECTURES } from '@/lib/prefectures';

const PLACES_URL = 'https://places.googleapis.com/v1/places:searchText';
const CACHE_SECONDS = 60 * 60 * 24;

async function searchPlaces(city: string, languageCode: string, fieldMask: string): Promise<Record<string, unknown>[]> {
  const res = await fetch(PLACES_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': process.env.GOOGLE_MAPS_API_KEY!,
      'X-Goog-FieldMask': fieldMask,
    },
    body: JSON.stringify({ textQuery: `QB House ${city}`, languageCode, maxResultCount: 20 }),
  });

  if (!res.ok) {
    throw new Error(`Places API error: ${res.status} ${await res.text()}`);
  }

  return (await res.json()).places ?? [];
}

interface GoogleReview {
  rating?: number;
  text?: { text?: string; languageCode?: string };
  publishTime?: string;
  relativePublishTimeDescription?: string;
  authorAttribution?: { displayName?: string; uri?: string };
}

// Google returns up to 5 "most relevant" reviews per place. Pick the newest one with 2 stars or fewer,
// preferring ones Google managed to translate into English (it doesn't translate every review).
const isEnglish = (r: GoogleReview) => r.text?.languageCode?.startsWith('en') ?? false;

function pickBadReview(reviews: GoogleReview[]): BadReview | undefined {
  const worst = reviews
    .filter((r) => typeof r.rating === 'number' && r.rating <= 2 && r.text?.text)
    .sort((a, b) =>
      Number(isEnglish(b)) - Number(isEnglish(a)) ||
      (b.publishTime ?? '').localeCompare(a.publishTime ?? '')
    )[0];
  if (!worst) return undefined;
  return {
    text: worst.text!.text!,
    rating: worst.rating!,
    author: worst.authorAttribution?.displayName ?? 'Google user',
    authorUrl: worst.authorAttribution?.uri ?? '',
    when: worst.relativePublishTimeDescription ?? '',
  };
}

// Reviews are fetched in a second, English-language call so Google translates them,
// while names and addresses stay Japanese. A failure here only costs the reviews.
async function fetchBadReviews(city: string): Promise<Map<string, BadReview>> {
  const byPlace = new Map<string, BadReview>();
  try {
    for (const p of await searchPlaces(city, 'en', 'places.id,places.reviews')) {
      const review = pickBadReview((p.reviews as GoogleReview[]) ?? []);
      if (review) byPlace.set(p.id as string, review);
    }
  } catch (err) {
    console.error('Reviews fetch failed:', err);
  }
  return byPlace;
}

// Throws on failure so that errors are never cached — only successful results are.
async function fetchPlaces(city: string): Promise<Location[]> {
  const [places, badReviews] = await Promise.all([
    searchPlaces(city, 'ja', 'places.displayName,places.formattedAddress,places.rating,places.userRatingCount,places.id,places.location'),
    fetchBadReviews(city),
  ]);

  return places
    .filter((p: Record<string, unknown>) => typeof p.rating === 'number')
    .map((p: Record<string, unknown>) => ({
      name: (p.displayName as { text?: string })?.text ?? 'QB House',
      address: (p.formattedAddress as string) ?? '',
      rating: p.rating as number,
      reviewCount: (p.userRatingCount as number) ?? 0,
      placeId: (p.id as string) ?? '',
      lat: (p.location as { latitude?: number })?.latitude ?? 0,
      lng: (p.location as { longitude?: number })?.longitude ?? 0,
      badReview: badReviews.get(p.id as string),
    }));
}

// One cache entry per prefecture, refreshed at most once a day — so at most
// 94 paid Places calls per day (2 per prefecture) no matter how much traffic the site gets.
const getCachedPlaces = unstable_cache(fetchPlaces, ['qb-house-places-v3'], { revalidate: CACHE_SECONDS });

export async function GET(req: NextRequest) {
  const city = req.nextUrl.searchParams.get('city') ?? 'Osaka';

  // Only allow the known prefecture queries — stops the key being used for arbitrary searches
  if (!PREFECTURES.some((p) => p.query === city)) {
    return NextResponse.json({ error: 'unknown prefecture' }, { status: 400 });
  }

  if (!process.env.GOOGLE_MAPS_API_KEY) {
    return NextResponse.json({ locations: MOCK_LOCATIONS, source: 'mock' });
  }

  try {
    return NextResponse.json({ locations: await getCachedPlaces(city), source: 'api' });
  } catch (err) {
    console.error('Places fetch failed:', err);
    return NextResponse.json({ locations: MOCK_LOCATIONS, source: 'mock' });
  }
}
