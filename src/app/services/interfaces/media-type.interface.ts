/* Also the name TMDB uses in its paths: movie/{id}, tv/{id} */
export type MediaType = 'movie' | 'tv';

/* The page each type lives on */
export const MEDIA_ROUTE: Record<MediaType, string> = {
  movie: '/movies',
  tv: '/tv',
};

/* What a list page shows; "all" mixes movies and TV shows */
export type ListType = MediaType | 'all';

export const LIST_ROUTE: Record<ListType, string> = {
  all: '/browse',
  ...MEDIA_ROUTE,
};
