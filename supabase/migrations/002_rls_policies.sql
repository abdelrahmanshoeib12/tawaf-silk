-- TAWAF | طوف — Strict Row Level Security (RLS) Policies
-- Ensures public users can ONLY read published content and NEVER write or access admin data.

CREATE OR REPLACE FUNCTION is_tawaf_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM admin_profiles WHERE id = auth.uid()
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Enable RLS across all tables
ALTER TABLE governorates ENABLE ROW LEVEL SECURITY;
ALTER TABLE destination_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE destinations ENABLE ROW LEVEL SECURITY;
ALTER TABLE destination_translations ENABLE ROW LEVEL SECURITY;
ALTER TABLE destination_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE experiences ENABLE ROW LEVEL SECURITY;
ALTER TABLE destination_experiences ENABLE ROW LEVEL SECURITY;
ALTER TABLE article_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE article_translations ENABLE ROW LEVEL SECURITY;
ALTER TABLE trip_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE monitoring_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE monitoring_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE suggested_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE price_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Public Read Policies (Published Only)
CREATE POLICY "Public read governorates" ON governorates FOR SELECT USING (true);
CREATE POLICY "Public read destination categories" ON destination_categories FOR SELECT USING (true);
CREATE POLICY "Public read published destinations" ON destinations FOR SELECT USING (status = 'published' OR is_tawaf_admin());
CREATE POLICY "Public read published destination translations" ON destination_translations FOR SELECT USING (
  EXISTS (SELECT 1 FROM destinations d WHERE d.id = destination_id AND (d.status = 'published' OR is_tawaf_admin()))
);
CREATE POLICY "Public read published destination images" ON destination_images FOR SELECT USING (
  EXISTS (SELECT 1 FROM destinations d WHERE d.id = destination_id AND (d.status = 'published' OR is_tawaf_admin()))
);
CREATE POLICY "Public read experiences" ON experiences FOR SELECT USING (true);
CREATE POLICY "Public read published destination experiences" ON destination_experiences FOR SELECT USING (
  EXISTS (SELECT 1 FROM destinations d WHERE d.id = destination_id AND (d.status = 'published' OR is_tawaf_admin()))
);
CREATE POLICY "Public read article categories" ON article_categories FOR SELECT USING (true);
CREATE POLICY "Public read published articles" ON articles FOR SELECT USING (status = 'published' OR is_tawaf_admin());
CREATE POLICY "Public read published article translations" ON article_translations FOR SELECT USING (
  EXISTS (SELECT 1 FROM articles a WHERE a.id = article_id AND (a.status = 'published' OR is_tawaf_admin()))
);
CREATE POLICY "Public read published trips" ON trip_recommendations FOR SELECT USING (is_published = true OR is_tawaf_admin());
CREATE POLICY "Public read public site settings" ON site_settings FOR SELECT USING (
  key NOT IN ('admin_notification_email') OR is_tawaf_admin()
);
CREATE POLICY "Public read sources for published content" ON content_sources FOR SELECT USING (true);

-- Strict Admin-Only Write & Monitoring Policies
CREATE POLICY "Admin full access governorates" ON governorates FOR ALL USING (is_tawaf_admin()) WITH CHECK (is_tawaf_admin());
CREATE POLICY "Admin full access destination categories" ON destination_categories FOR ALL USING (is_tawaf_admin()) WITH CHECK (is_tawaf_admin());
CREATE POLICY "Admin full access destinations" ON destinations FOR ALL USING (is_tawaf_admin()) WITH CHECK (is_tawaf_admin());
CREATE POLICY "Admin full access destination translations" ON destination_translations FOR ALL USING (is_tawaf_admin()) WITH CHECK (is_tawaf_admin());
CREATE POLICY "Admin full access destination images" ON destination_images FOR ALL USING (is_tawaf_admin()) WITH CHECK (is_tawaf_admin());
CREATE POLICY "Admin full access experiences" ON experiences FOR ALL USING (is_tawaf_admin()) WITH CHECK (is_tawaf_admin());
CREATE POLICY "Admin full access destination experiences" ON destination_experiences FOR ALL USING (is_tawaf_admin()) WITH CHECK (is_tawaf_admin());
CREATE POLICY "Admin full access article categories" ON article_categories FOR ALL USING (is_tawaf_admin()) WITH CHECK (is_tawaf_admin());
CREATE POLICY "Admin full access articles" ON articles FOR ALL USING (is_tawaf_admin()) WITH CHECK (is_tawaf_admin());
CREATE POLICY "Admin full access article translations" ON article_translations FOR ALL USING (is_tawaf_admin()) WITH CHECK (is_tawaf_admin());
CREATE POLICY "Admin full access trip recommendations" ON trip_recommendations FOR ALL USING (is_tawaf_admin()) WITH CHECK (is_tawaf_admin());
CREATE POLICY "Admin full access site settings" ON site_settings FOR ALL USING (is_tawaf_admin()) WITH CHECK (is_tawaf_admin());
CREATE POLICY "Admin read own profile" ON admin_profiles FOR SELECT USING (id = auth.uid());
CREATE POLICY "Admin full access sources" ON content_sources FOR ALL USING (is_tawaf_admin()) WITH CHECK (is_tawaf_admin());
CREATE POLICY "Admin only monitoring tasks" ON monitoring_tasks FOR ALL USING (is_tawaf_admin()) WITH CHECK (is_tawaf_admin());
CREATE POLICY "Admin only monitoring results" ON monitoring_results FOR ALL USING (is_tawaf_admin()) WITH CHECK (is_tawaf_admin());
CREATE POLICY "Admin only suggested updates" ON suggested_updates FOR ALL USING (is_tawaf_admin()) WITH CHECK (is_tawaf_admin());
CREATE POLICY "Admin only price history" ON price_history FOR ALL USING (is_tawaf_admin()) WITH CHECK (is_tawaf_admin());
CREATE POLICY "Admin only notifications" ON notifications FOR ALL USING (is_tawaf_admin()) WITH CHECK (is_tawaf_admin());
