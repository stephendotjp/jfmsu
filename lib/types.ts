export interface BadReview {
  text: string;
  rating: number;
  author: string;
  authorUrl: string;
  when: string;
}

export interface Location {
  name: string;
  address: string;
  rating: number;
  reviewCount: number;
  placeId: string;
  lat: number;
  lng: number;
  badReview?: BadReview;
}

export type SortMode = 'top' | 'reviewed' | 'risky';
