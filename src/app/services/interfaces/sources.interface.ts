export interface Rating {
  source: string;
  value: string;
}
export interface Ratings {
  imdbId: string | null;
  ratings: Rating[];
}

export interface Provider {
  name: string;
  logo_path: string;
}
export interface WatchProviders {
  country: string;
  link: string | null;
  stream: Provider[];
  rent: Provider[];
  buy: Provider[];
}

export interface Episode {
  number: number | null;
  name: string;
  airdate: string;
  runtime: number | null;
  summary: string;
}
export interface Season {
  season: number;
  episodes: Episode[];
}
export interface Episodes {
  url: string | null;
  seasons: Season[];
}

export interface YoutubeVideo {
  key: string;
  name: string;
  channel: string;
  thumbnail: string;
  publishedAt: string;
}
export interface VideoPage {
  videos: YoutubeVideo[];
  hasMore: boolean;
}
export interface VideoRow {
  title: string;
  search?: string; // finds more of the same
  videos: YoutubeVideo[];
}
