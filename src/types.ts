export type Lang = 'ar' | 'en';
export type Theme = 'light' | 'dark';

export interface Governorate {
  id: number;
  slug: string;
  name_ar: string;
  name_en: string;
  region_ar: string;
  region_en: string;
  center_lat: number;
  center_lng: number;
  destination_count?: number;
  published_count?: number;
  total_count?: number;
}

export interface Category {
  id: number;
  slug: string;
  name_ar: string;
  name_en: string;
  description_ar?: string;
  description_en?: string;
  sort_order: number;
}

export interface DestinationTranslation {
  id?: string;
  destination_id?: string;
  lang: Lang;
  name: string;
  location_label: string;
  short_intro: string;
  history_culture: string;
  facilities: string;
  best_season: string;
  price_display: string;
  price_details: Array<{ label: string; value: string }>;
  visitor_advice: string;
  directions: string;
  opening_hours: string;
}

export interface DestinationImage {
  id: string;
  destination_id: string;
  url: string;
  alt_ar: string;
  alt_en: string;
  author: string | null;
  license: string | null;
  source_url: string | null;
  is_cover: boolean;
  sort_order: number;
}

export interface ContentSource {
  id?: string;
  entity_type?: 'destination' | 'article';
  entity_id?: string;
  source_name: string;
  source_url: string;
  verified_at: string;
}

export interface ExperienceItem {
  id: number;
  slug: string;
  name_ar: string;
  name_en: string;
  description_ar: string;
  description_en: string;
  season_ar?: string;
  season_en?: string;
  destinations?: Destination[];
}

export interface Destination {
  id: string;
  slug: string;
  governorate_id: number;
  category_id: number;
  gov_slug: string;
  gov_name_ar: string;
  gov_name_en: string;
  gov_region_ar?: string;
  gov_region_en?: string;
  cat_slug: string;
  cat_name_ar: string;
  cat_name_en: string;
  environment_type: 'nature' | 'heritage' | 'adventure' | 'relaxation';
  cost_tier: 'free' | 'low' | 'medium' | 'high' | 'unannounced';
  price_verified: boolean;
  latitude: number | null;
  longitude: number | null;
  coordinates_verified: boolean;
  status: 'draft' | 'review' | 'published' | 'hidden';
  is_featured: boolean;
  featured_order: number;
  display_order: number;
  official_website: string | null;
  facebook_url: string | null;
  instagram_url: string | null;
  phone: string | null;
  last_verified_at: string | null;
  translations: {
    ar?: DestinationTranslation;
    en?: DestinationTranslation;
  };
  images: DestinationImage[];
  sources: ContentSource[];
  experiences: Array<{ id: number; slug: string; name_ar: string; name_en: string }>;
}

export interface ArticleTranslation {
  id?: string;
  article_id?: string;
  lang: Lang;
  title: string;
  intro: string;
  body_markdown: string;
}

export interface Article {
  id: string;
  slug: string;
  category_id: number;
  cat_slug: string;
  cat_name_ar: string;
  cat_name_en: string;
  cover_image_url: string | null;
  cover_image_source: string | null;
  cover_image_license: string | null;
  status: 'draft' | 'review' | 'published' | 'hidden';
  published_at: string | null;
  updated_at: string | null;
  translations: {
    ar?: ArticleTranslation;
    en?: ArticleTranslation;
  };
  sources: ContentSource[];
}

export interface TripRecommendation {
  id: number;
  slug: string;
  title_ar: string;
  title_en: string;
  duration_ar: string;
  duration_en: string;
  summary_ar: string;
  summary_en: string;
  highlights_ar: string[];
  highlights_en: string[];
  destination_slugs: string[];
}

export interface SiteSettings {
  brand: {
    name_ar: string;
    name_en: string;
    tagline_ar: string;
    tagline_en: string;
    logo_url: string;
    developer_credit: string;
  };
  release_mode: 'beta' | 'official';
  hero: {
    headline_ar: string;
    headline_en: string;
    description_ar: string;
    description_en: string;
    cta_ar: string;
    cta_en: string;
    image_url: string;
    image_credit_ar?: string;
    image_credit_en?: string;
  };
  about: {
    title_ar: string;
    title_en: string;
    concept_ar: string;
    concept_en: string;
    mission_ar: string;
    mission_en: string;
    vision_ar: string;
    vision_en: string;
  };
  contact: {
    email: string;
    facebook_url: string;
    instagram_url: string;
    youtube_url: string;
    note_ar: string;
    note_en: string;
  };
  homepage_sections: {
    why_rural_title_ar: string;
    why_rural_title_en: string;
    why_rural_body_ar: string;
    why_rural_body_en: string;
    heritage_title_ar: string;
    heritage_title_en: string;
    heritage_body_ar: string;
    heritage_body_en: string;
  };
  notifications_config?: {
    admin_notification_email: string;
    email_enabled: boolean;
  };
}
