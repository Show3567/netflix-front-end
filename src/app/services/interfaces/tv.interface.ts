import { MovieDetail } from './movie-detail.interface';

export interface DiscoverTvReturn {
  page?: number;
  results?: TV[];
  total_pages?: number;
  total_results?: number;
}

export interface TvDetail extends MovieDetail {
  first_air_date?: string;
}

export interface TV {
  poster_path?: string | null;
  popularity?: number;
  id: number;
  backdrop_path?: string | null;
  vote_average?: number;
  overview?: string;
  first_air_date?: string;
  origin_country?: string[];
  genre_ids?: number[];
  original_language?: string;
  vote_count?: number;
  name?: string;
  original_name?: string;
}
