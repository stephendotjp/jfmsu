import { NextRequest, NextResponse } from 'next/server';
import { unstable_cache } from 'next/cache';
import { MOCK_LOCATIONS } from '@/lib/mock';
import type { Location } from '@/lib/types';
import { PREFECTURES } from '@/lib/prefectures';

const PLACES_URL = 'https://places.googleapis.com/v1/places:searchText';
const CACHE_SECONDS = 60 * 60 * 24;

// Throws on failure so that errors are never cached — only successful results are.
async function fetchPlaces(city: string): Promise<Location[]> {
  const res = await fetch(PLACES_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': process.env.GOOGLE_MAPS_API_KEY!,
      'X-Goog-FieldMask': 'places.displayName,places.formattedAddress,places.rating,places.userRatingCount,places.id,places.location',
    },
    body: JSON.stringify({ textQuery: `QB House ${city}`, languageCode: 'ja', maxResultCount: 20 }),
  });

  if (!res.ok) {
    throw new Error(`Places API error: ${res.status} ${await res.text()}`);
  }

  const data = await res.json();
  return (data.places ?? [])
    .filter((p: Record<string, unknown>) => typeof p.rating === 'number')
    .map((p: Record<string, unknown>) => ({
      name: (p.displayName as { text?: string })?.text ?? 'QB House',
      address: (p.formattedAddress as string) ?? '',
      rating: p.rating as number,
      reviewCount: (p.userRatingCount as number) ?? 0,
      placeId: (p.id as string) ?? '',
      lat: (p.location as { latitude?: number })?.latitude ?? 0,
      lng: (p.location as { longitude?: number })?.longitude ?? 0,
    }));
}

// One cache entry per prefecture, refreshed at most once a day — so at most
// 47 paid Places calls per day no matter how much traffic the site gets.
const getCachedPlaces = unstable_cache(fetchPlaces, ['qb-house-places'], { revalidate: CACHE_SECONDS });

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
