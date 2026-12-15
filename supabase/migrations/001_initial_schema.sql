-- TAWAF | طوف — Initial Normalized PostgreSQL Schema for Supabase
-- Run this migration first in Supabase SQL Editor or via Supabase CLI

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Governorates (All 27 Governorates of Egypt)
CREATE TABLE IF NOT EXISTS governorates (
  id SERIAL PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  region_ar TEXT NOT NULL,
  region_en TEXT NOT NULL,
  center_lat DOUBLE PRECISION NOT NULL,
  center_lng DOUBLE PRECISION NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Destination Categories
CREATE TABLE IF NOT EXISTS destination_categories (
  id SERIAL PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  description_ar TEXT,
  description_en TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Destinations (Core Entity)
CREATE TABLE IF NOT EXISTS destinations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  governorate_id INTEGER NOT NULL REFERENCES governorates(id) ON DELETE RESTRICT,
  category_id INTEGER NOT NULL REFERENCES destination_categories(id) ON DELETE RESTRICT,
  environment_type TEXT NOT NULL CHECK (environment_type IN ('nature', 'heritage', 'adventure', 'relaxation')),
  cost_tier TEXT NOT NULL DEFAULT 'unannounced' CHECK (cost_tier IN ('free', 'low', 'medium', 'high', 'unannounced')),
  price_verified BOOLEAN NOT NULL DEFAULT FALSE,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  coordinates_verified BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'review', 'published', 'hidden')),
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  featured_order INTEGER NOT NULL DEFAULT 999,
  display_order INTEGER NOT NULL DEFAULT 999,
  official_website TEXT,
  facebook_url TEXT,
  instagram_url TEXT,
  phone TEXT,
  last_verified_at DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_destinations_status ON destinations(status);
CREATE INDEX idx_destinations_gov ON destinations(governorate_id);
CREATE INDEX idx_destinations_cat ON destinations(category_id);
CREATE INDEX idx_destinations_featured ON destinations(is_featured, featured_order);

-- 4. Destination Translations (Bilingual AR / EN + extensible)
CREATE TABLE IF NOT EXISTS destination_translations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  destination_id UUID NOT NULL REFERENCES destinations(id) ON DELETE CASCADE,
  lang TEXT NOT NULL CHECK (lang IN ('ar', 'en')),
  name TEXT NOT NULL,
  location_label TEXT NOT NULL,
  short_intro TEXT NOT NULL,
  history_culture TEXT,
  facilities TEXT,
  best_season TEXT,
  price_display TEXT NOT NULL,
  price_details_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  visitor_advice TEXT,
  directions TEXT,
  opening_hours TEXT,
  UNIQUE(destination_id, lang)
);

-- 5. Destination Images (With Mandatory Source & License Attribution)
CREATE TABLE IF NOT EXISTS destination_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  destination_id UUID NOT NULL REFERENCES destinations(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  alt_ar TEXT NOT NULL,
  alt_en TEXT NOT NULL,
  author TEXT,
  license TEXT,
  source_url TEXT,
  is_cover BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_dest_images_dest ON destination_images(destination_id, sort_order);

-- 6. Rural Experiences
CREATE TABLE IF NOT EXISTS experiences (
  id SERIAL PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  description_ar TEXT NOT NULL,
  description_en TEXT NOT NULL,
  season_ar TEXT,
  season_en TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS destination_experiences (
  destination_id UUID NOT NULL REFERENCES destinations(id) ON DELETE CASCADE,
  experience_id INTEGER NOT NULL REFERENCES experiences(id) ON DELETE CASCADE,
  PRIMARY KEY (destination_id, experience_id)
);

-- 7. Article Categories & Articles
CREATE TABLE IF NOT EXISTS article_categories (
  id SERIAL PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  category_id INTEGER NOT NULL REFERENCES article_categories(id) ON DELETE RESTRICT,
  cover_image_url TEXT,
  cover_image_source TEXT,
  cover_image_license TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'review', 'published', 'hidden')),
  published_at DATE,
  updated_at DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS article_translations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  article_id UUID NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  lang TEXT NOT NULL CHECK (lang IN ('ar', 'en')),
  title TEXT NOT NULL,
  intro TEXT NOT NULL,
  body_markdown TEXT NOT NULL,
  UNIQUE(article_id, lang)
);

-- 8. Curated Trip Recommendations (Informational Only, Non-Bookable)
CREATE TABLE IF NOT EXISTS trip_recommendations (
  id SERIAL PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title_ar TEXT NOT NULL,
  title_en TEXT NOT NULL,
  duration_ar TEXT NOT NULL,
  duration_en TEXT NOT NULL,
  summary_ar TEXT NOT NULL,
  summary_en TEXT NOT NULL,
  highlights_ar JSONB NOT NULL DEFAULT '[]'::jsonb,
  highlights_en JSONB NOT NULL DEFAULT '[]'::jsonb,
  destination_slugs JSONB NOT NULL DEFAULT '[]'::jsonb,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT TRUE
);

-- 9. Centralized Site Settings & Release Mode
CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value_json JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Single Admin Profile & MFA Metadata
CREATE TABLE IF NOT EXISTS admin_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL DEFAULT 'Administrator',
  mfa_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Sources Registry
CREATE TABLE IF NOT EXISTS content_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type TEXT NOT NULL CHECK (entity_type IN ('destination', 'article')),
  entity_id UUID NOT NULL,
  source_name TEXT NOT NULL,
  source_url TEXT NOT NULL,
  verified_at DATE NOT NULL
);

-- 12. Monitoring, Suggested Updates, Price History & Admin Notifications
CREATE TABLE IF NOT EXISTS monitoring_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  destination_id UUID NOT NULL REFERENCES destinations(id) ON DELETE CASCADE,
  monitor_type TEXT NOT NULL CHECK (monitor_type IN ('price', 'info', 'links')),
  target_url TEXT,
  cadence TEXT NOT NULL DEFAULT 'monthly',
  last_checked_at TIMESTAMPTZ,
  last_status TEXT
);

CREATE TABLE IF NOT EXISTS monitoring_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID REFERENCES monitoring_tasks(id) ON DELETE SET NULL,
  destination_id UUID REFERENCES destinations(id) ON DELETE CASCADE,
  provider_name TEXT NOT NULL,
  http_status INTEGER,
  outcome TEXT NOT NULL,
  notes TEXT,
  checked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS suggested_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  destination_id UUID NOT NULL REFERENCES destinations(id) ON DELETE CASCADE,
  field_name TEXT NOT NULL,
  old_value TEXT,
  suggested_value TEXT NOT NULL,
  source_url TEXT NOT NULL,
  verified_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'dismissed')),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS price_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  destination_id UUID NOT NULL REFERENCES destinations(id) ON DELETE CASCADE,
  old_price TEXT,
  new_price TEXT NOT NULL,
  source_url TEXT,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL CHECK (category IN ('price_change', 'info_change', 'link_check', 'system')),
  title_ar TEXT NOT NULL,
  title_en TEXT NOT NULL,
  message_ar TEXT NOT NULL,
  message_en TEXT NOT NULL,
  related_destination_id UUID REFERENCES destinations(id) ON DELETE CASCADE,
  related_update_id UUID REFERENCES suggested_updates(id) ON DELETE CASCADE,
  is_dismissed BOOLEAN NOT NULL DEFAULT FALSE,
  email_sent BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
