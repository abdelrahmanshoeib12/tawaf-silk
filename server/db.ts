import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { SEED_ARTICLES } from './seedArticles.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });
const DB_PATH = process.env.TAWAF_DB_PATH
  ? path.resolve(process.env.TAWAF_DB_PATH)
  : path.join(DATA_DIR, 'tawaf.db');
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS governorates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      name_ar TEXT NOT NULL,
      name_en TEXT NOT NULL,
      region_ar TEXT NOT NULL,
      region_en TEXT NOT NULL,
      center_lat REAL NOT NULL,
      center_lng REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS destination_categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      name_ar TEXT NOT NULL,
      name_en TEXT NOT NULL,
      description_ar TEXT,
      description_en TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS destinations (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      governorate_id INTEGER NOT NULL REFERENCES governorates(id),
      category_id INTEGER NOT NULL REFERENCES destination_categories(id),
      environment_type TEXT NOT NULL,
      cost_tier TEXT NOT NULL DEFAULT 'unannounced',
      price_verified INTEGER NOT NULL DEFAULT 0,
      latitude REAL,
      longitude REAL,
      coordinates_verified INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'draft',
      is_featured INTEGER NOT NULL DEFAULT 0,
      featured_order INTEGER NOT NULL DEFAULT 999,
      display_order INTEGER NOT NULL DEFAULT 999,
      official_website TEXT,
      facebook_url TEXT,
      instagram_url TEXT,
      phone TEXT,
      last_verified_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS destination_translations (
      id TEXT PRIMARY KEY,
      destination_id TEXT NOT NULL REFERENCES destinations(id) ON DELETE CASCADE,
      lang TEXT NOT NULL,
      name TEXT NOT NULL,
      location_label TEXT NOT NULL,
      short_intro TEXT NOT NULL,
      history_culture TEXT,
      facilities TEXT,
      best_season TEXT,
      price_display TEXT NOT NULL,
      price_details_json TEXT NOT NULL DEFAULT '[]',
      visitor_advice TEXT,
      directions TEXT,
      opening_hours TEXT,
      UNIQUE(destination_id, lang)
    );

    CREATE TABLE IF NOT EXISTS destination_images (
      id TEXT PRIMARY KEY,
      destination_id TEXT NOT NULL REFERENCES destinations(id) ON DELETE CASCADE,
      url TEXT NOT NULL,
      alt_ar TEXT NOT NULL,
      alt_en TEXT NOT NULL,
      author TEXT,
      license TEXT,
      source_url TEXT,
      is_cover INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS experiences (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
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
      destination_id TEXT NOT NULL REFERENCES destinations(id) ON DELETE CASCADE,
      experience_id INTEGER NOT NULL REFERENCES experiences(id) ON DELETE CASCADE,
      PRIMARY KEY (destination_id, experience_id)
    );

    CREATE TABLE IF NOT EXISTS article_categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      name_ar TEXT NOT NULL,
      name_en TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS articles (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      category_id INTEGER NOT NULL REFERENCES article_categories(id),
      cover_image_url TEXT,
      cover_image_source TEXT,
      cover_image_license TEXT,
      status TEXT NOT NULL DEFAULT 'draft',
      published_at TEXT,
      updated_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS article_translations (
      id TEXT PRIMARY KEY,
      article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
      lang TEXT NOT NULL,
      title TEXT NOT NULL,
      intro TEXT NOT NULL,
      body_markdown TEXT NOT NULL,
      UNIQUE(article_id, lang)
    );

    CREATE TABLE IF NOT EXISTS trip_recommendations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      title_ar TEXT NOT NULL,
      title_en TEXT NOT NULL,
      duration_ar TEXT NOT NULL,
      duration_en TEXT NOT NULL,
      summary_ar TEXT NOT NULL,
      summary_en TEXT NOT NULL,
      highlights_ar TEXT NOT NULL DEFAULT '[]',
      highlights_en TEXT NOT NULL DEFAULT '[]',
      destination_slugs TEXT NOT NULL DEFAULT '[]',
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_published INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS admin_profiles (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL DEFAULT 'Abdelrahman Shoaib',
      mfa_enabled INTEGER NOT NULL DEFAULT 0,
      totp_secret TEXT,
      recovery_codes_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS content_sources (
      id TEXT PRIMARY KEY,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      source_name TEXT NOT NULL,
      source_url TEXT NOT NULL,
      verified_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS monitoring_tasks (
      id TEXT PRIMARY KEY,
      destination_id TEXT NOT NULL REFERENCES destinations(id) ON DELETE CASCADE,
      monitor_type TEXT NOT NULL,
      target_url TEXT,
      cadence TEXT NOT NULL DEFAULT 'monthly',
      last_checked_at TEXT,
      last_status TEXT
    );

    CREATE TABLE IF NOT EXISTS monitoring_results (
      id TEXT PRIMARY KEY,
      task_id TEXT,
      destination_id TEXT REFERENCES destinations(id) ON DELETE CASCADE,
      provider_name TEXT NOT NULL,
      http_status INTEGER,
      outcome TEXT NOT NULL,
      notes TEXT,
      checked_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS suggested_updates (
      id TEXT PRIMARY KEY,
      destination_id TEXT NOT NULL REFERENCES destinations(id) ON DELETE CASCADE,
      field_name TEXT NOT NULL,
      old_value TEXT,
      suggested_value TEXT NOT NULL,
      source_url TEXT NOT NULL,
      verified_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      reviewed_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS price_history (
      id TEXT PRIMARY KEY,
      destination_id TEXT NOT NULL REFERENCES destinations(id) ON DELETE CASCADE,
      old_price TEXT,
      new_price TEXT NOT NULL,
      source_url TEXT,
      recorded_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      title_ar TEXT NOT NULL,
      title_en TEXT NOT NULL,
      message_ar TEXT NOT NULL,
      message_en TEXT NOT NULL,
      related_destination_id TEXT REFERENCES destinations(id) ON DELETE CASCADE,
      related_update_id TEXT REFERENCES suggested_updates(id) ON DELETE CASCADE,
      is_dismissed INTEGER NOT NULL DEFAULT 0,
      email_sent INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  seedInitialData();
}

function seedInitialData() {
  const govCount = (db.prepare('SELECT COUNT(*) as c FROM governorates').get() as { c: number }).c;
  if (govCount === 0) {
    const govs = [
      ['cairo', 'القاهرة', 'Cairo', 'القاهرة الكبرى', 'Greater Cairo', 30.0444, 31.2357],
      ['giza', 'الجيزة', 'Giza', 'القاهرة الكبرى', 'Greater Cairo', 29.9792, 31.1342],
      ['qalyubia', 'القليوبية', 'Qalyubia', 'الدلتا', 'Nile Delta', 30.1792, 31.2056],
      ['alexandria', 'الإسكندرية', 'Alexandria', 'الساحل الشمالي', 'Mediterranean Coast', 31.2001, 29.9187],
      ['beheira', 'البحيرة', 'Beheira', 'الدلتا', 'Nile Delta', 31.0409, 30.4700],
      ['matrouh', 'مطروح', 'Matrouh', 'الصحراء الغربية والساحل', 'Western Desert & Coast', 31.3543, 27.2373],
      ['damietta', 'دمياط', 'Damietta', 'الدلتا', 'Nile Delta', 31.4175, 31.8144],
      ['dakahlia', 'الدقهلية', 'Dakahlia', 'الدلتا', 'Nile Delta', 31.0409, 31.3785],
      ['kafr-el-sheikh', 'كفر الشيخ', 'Kafr El-Sheikh', 'الدلتا', 'Nile Delta', 31.1107, 30.9388],
      ['gharbia', 'الغربية', 'Gharbia', 'الدلتا', 'Nile Delta', 30.8754, 31.0335],
      ['monufia', 'المنوفية', 'Monufia', 'الدلتا', 'Nile Delta', 30.5972, 30.9876],
      ['sharqia', 'الشرقية', 'Sharqia', 'الدلتا', 'Nile Delta', 30.5877, 31.5020],
      ['port-said', 'بورسعيد', 'Port Said', 'قناة السويس', 'Suez Canal', 31.2653, 32.3019],
      ['ismailia', 'الإسماعيلية', 'Ismailia', 'قناة السويس', 'Suez Canal', 30.5965, 32.2715],
      ['suez', 'السويس', 'Suez', 'قناة السويس', 'Suez Canal', 29.9668, 32.5498],
      ['north-sinai', 'شمال سيناء', 'North Sinai', 'سيناء', 'Sinai', 31.1321, 33.8034],
      ['south-sinai', 'جنوب سيناء', 'South Sinai', 'سيناء', 'Sinai', 28.5392, 33.9750],
      ['fayoum', 'الفيوم', 'Fayoum', 'شمال الصعيد', 'Northern Upper Egypt', 29.3084, 30.8428],
      ['beni-suef', 'بني سويف', 'Beni Suef', 'شمال الصعيد', 'Northern Upper Egypt', 29.0661, 31.0994],
      ['minya', 'المنيا', 'Minya', 'شمال الصعيد', 'Northern Upper Egypt', 28.1099, 30.7503],
      ['asyut', 'أسيوط', 'Asyut', 'وسط الصعيد', 'Central Upper Egypt', 27.1809, 31.1837],
      ['sohag', 'سوهاج', 'Sohag', 'جنوب الصعيد', 'Southern Upper Egypt', 26.5591, 31.6957],
      ['qena', 'قنا', 'Qena', 'جنوب الصعيد', 'Southern Upper Egypt', 26.1551, 32.7160],
      ['luxor', 'الأقصر', 'Luxor', 'جنوب الصعيد', 'Southern Upper Egypt', 25.6872, 32.6396],
      ['aswan', 'أسوان', 'Aswan', 'جنوب الصعيد', 'Southern Upper Egypt', 24.0889, 32.8998],
      ['red-sea', 'البحر الأحمر', 'Red Sea', 'البحر الأحمر', 'Red Sea Coast', 26.0691, 34.2738],
      ['new-valley', 'الوادي الجديد', 'New Valley', 'الصحراء الغربية', 'Western Desert', 25.4474, 30.5460],
    ];
    const stmt = db.prepare('INSERT INTO governorates (slug, name_ar, name_en, region_ar, region_en, center_lat, center_lng) VALUES (?, ?, ?, ?, ?, ?, ?)');
    for (const g of govs) stmt.run(...g);
  }

  const catCount = (db.prepare('SELECT COUNT(*) as c FROM destination_categories').get() as { c: number }).c;
  if (catCount === 0) {
    const cats = [
      ['rural-villages', 'قرى ريفية', 'Rural Villages', 'قرى مصرية أصيلة وتجمعات نوبية وأمازيغية', 'Authentic Egyptian, Nubian, and Amazigh rural villages', 1],
      ['agricultural-farms', 'مزارع وتجارب زراعية', 'Agricultural Farms', 'مزارع عضوية وحيوية وبساتين مفتوحة للزوار', 'Organic, biodynamic, and working visitor farms', 2],
      ['oases', 'واحات', 'Oases', 'الواحات المصرية بالصحراء الغربية وعيونها الطبيعية', 'Western Desert oases and natural springs', 3],
      ['nature-reserves', 'محميات طبيعية', 'Nature Reserves', 'محميات طبيعية ووديان وكهوف بيئية موثّقة', 'Protected parks, desert valleys, and ecological caves', 4],
      ['rural-accommodation', 'بيوت ونزل ريفية', 'Rural Houses & Eco-Lodges', 'إقامة ريفية وبيئية مبنية بخامات محلية', 'Locally crafted rural lodges and eco-stays', 5],
      ['lakes', 'بحيرات ومناطق صيد', 'Lakes & Fishing Communities', 'بحيرات طبيعية وقرى صيد تقليدية', 'Natural lakes and traditional fishing islands', 6],
      ['handicrafts', 'حرف يدوية وأسواق', 'Handicrafts & Local Markets', 'قرى الفخار والسجاد اليدوي والبردي', 'Pottery, handloom weaving, and papyrus villages', 7],
      ['cultural-heritage', 'تجارب ثقافية وتراثية', 'Cultural & Heritage Sites', 'عمارة تراثية ومواقع تاريخية في قلب الريف', 'Historic towns, monasteries, and rural heritage', 8],
      ['desert-destinations', 'وجهات صحراوية', 'Desert Destinations', 'مناطق صحراوية وتشكيلات طبيعية', 'Desert landscapes and geological heritage', 9],
      ['rural-food', 'مطاعم وطعام ريفي', 'Rural Food Experiences', 'مزارع ومطاعم تقدم أطباقاً ريفية محلية', 'Farm-to-table and authentic rural dining', 10],
    ];
    const stmt = db.prepare('INSERT INTO destination_categories (slug, name_ar, name_en, description_ar, description_en, sort_order) VALUES (?, ?, ?, ?, ?, ?)');
    for (const c of cats) stmt.run(...c);
  }

  const expCount = (db.prepare('SELECT COUNT(*) as c FROM experiences').get() as { c: number }).c;
  if (expCount === 0) {
    const exps = [
      ['farm-life', 'حياة المزرعة والأنشطة الزراعية', 'Farm Life & Agricultural Activities', 'المشاركة في الجولات الزراعية والتعرف على الزراعة العضوية والحيوية ومنتجات الألبان.', 'Guided farm walks, biodynamic cultivation, and dairy production learning.', 'طوال العام (أفضلها أكتوبر – مايو)', 'Year-round (best Oct–May)', 1],
      ['crop-picking', 'قطف المحاصيل الموسمية', 'Seasonal Crop Picking', 'تجربة جمع الفاكهة والزيتون والتمور في موسم الحصاد بالمزارع المرخصة.', 'Harvesting seasonal citrus, olives, mangoes, and dates on participating farms.', 'موسمي حسب المحصول', 'Seasonal by harvest', 2],
      ['rural-food', 'الطعام الريفي والخبز الفلاحي', 'Rural Culinary Heritage', 'تذوق الأطباق المنزلية والخبز المخبوز في الأفران التقليدية والمأكولات النوبية والبدوية.', 'Home-style rural meals, clay-oven bread baking, Nubian and Bedouin cooking.', 'طوال العام', 'Year-round', 3],
      ['handicrafts', 'الحرف اليدوية والفخار والنسيج', 'Traditional Handicrafts', 'زيارة ورش الخزف في تونس، الكليم في فوه والحرانية، وصناعة ورق البردي في القراموص.', 'Pottery wheels in Tunis, kilim looms in Fuwwah & Harraniya, and papyrus in Al-Qaramous.', 'طوال العام', 'Year-round', 4],
      ['bedouin-heritage', 'التجارب البدوية والضيافة الجبلية', 'Bedouin & Desert Heritage', 'مشاركة مجتمعات العبابدة وسيناء مسارات المشي والتقاليد الحياتية في الوديان والجبال.', 'Mountain trails and traditional hospitality with Sinai and Ababda Bedouin communities.', 'أكتوبر – أبريل', 'October – April', 5],
      ['camping-stargazing', 'التخييم ورصد النجوم', 'Desert Camping & Stargazing', 'الاستمتاع بالسماء الصافية في الصحراء البيضاء وسانت كاترين والواحات البعيدة.', 'Dark-sky stargazing across the White Desert, Saint Catherine, and outer oases.', 'أكتوبر – أبريل', 'October – April', 6],
      ['oasis-springs', 'استكشاف الواحات والعيون الطبيعية', 'Oasis & Natural Springs Exploration', 'زيارة العيون الكبريتية والمعدنية وبساتين النخيل وعمارة الطين والكرشيف.', 'Natural thermal and mineral springs, palm groves, and traditional earth architecture.', 'أكتوبر – مارس', 'October – March', 7],
      ['lakes-birdwatching', 'البحيرات والصيد ومراقبة الطيور', 'Lakes, Fishing & Birdwatching', 'جولات القوارب الخشبية في بحيرة البرلس وبحيرة قارون ومتابعة الطيور المهاجرة.', 'Wooden boat rides and migratory bird observation on Lakes Burullus and Qarun.', 'نوفمبر – مارس', 'November – March', 8],
      ['heritage-architecture', 'العمارة التراثية والتاريخية', 'Heritage Architecture & Living History', 'استكشاف القرى الطينية في القرنة الجديدة والقصر الإسلامية وبيوت رشيد العثمانية.', 'Hassan Fathy’s New Gourna, Islamic mud-brick Al-Qasr, and Ottoman Rosetta houses.', 'أكتوبر – أبريل', 'October – April', 9],
      ['family-nature', 'تجارب عائلية في الطبيعة', 'Family Nature Experiences', 'برامج تعليمية آمنة للأطفال والعائلات في المزارع المفتوحة والحدائق الريفية.', 'Educational farm activities and nature trails tailored for families and school visits.', 'أكتوبر – مايو', 'October – May', 10],
    ];
    const stmt = db.prepare('INSERT INTO experiences (slug, name_ar, name_en, description_ar, description_en, season_ar, season_en, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    for (const e of exps) stmt.run(...e);
  }

  const destCount = (db.prepare('SELECT COUNT(*) as c FROM destinations').get() as { c: number }).c;
  if (destCount === 0) {
    const rawPath = path.resolve(process.cwd(), 'server/data/destinations.json');
    const items = JSON.parse(fs.readFileSync(rawPath, 'utf8'));

    const govMap = new Map<string, number>();
    for (const r of db.prepare('SELECT id, slug FROM governorates').all() as Array<{ id: number; slug: string }>) {
      govMap.set(r.slug, r.id);
    }
    const catMap = new Map<string, number>();
    for (const r of db.prepare('SELECT id, slug FROM destination_categories').all() as Array<{ id: number; slug: string }>) {
      catMap.set(r.slug, r.id);
    }
    const expMap = new Map<string, number>();
    for (const r of db.prepare('SELECT id, slug FROM experiences').all() as Array<{ id: string; id2?: number; slug: string } & { id: number }>) {
      expMap.set(r.slug, r.id);
    }

    const insertDest = db.prepare(`
      INSERT INTO destinations (
        id, slug, governorate_id, category_id, environment_type, cost_tier, price_verified,
        latitude, longitude, coordinates_verified, status, is_featured, featured_order, display_order,
        official_website, facebook_url, instagram_url, phone, last_verified_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertTrans = db.prepare(`
      INSERT INTO destination_translations (
        id, destination_id, lang, name, location_label, short_intro, history_culture,
        facilities, best_season, price_display, price_details_json, visitor_advice, directions, opening_hours
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertImg = db.prepare(`
      INSERT INTO destination_images (id, destination_id, url, alt_ar, alt_en, author, license, source_url, is_cover, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertSource = db.prepare(`
      INSERT INTO content_sources (id, entity_type, entity_id, source_name, source_url, verified_at)
      VALUES (?, 'destination', ?, ?, ?, ?)
    `);
    const insertDestExp = db.prepare(`INSERT OR IGNORE INTO destination_experiences (destination_id, experience_id) VALUES (?, ?)`);
    const insertMonitorTask = db.prepare(`
      INSERT INTO monitoring_tasks (id, destination_id, monitor_type, target_url, cadence, last_checked_at, last_status)
      VALUES (?, ?, ?, ?, 'monthly', ?, 'initialized')
    `);

    for (const item of items) {
      const id = crypto.randomUUID();
      const govId = govMap.get(item.governorate_slug) || govMap.get('fayoum')!;
      const catId = catMap.get(item.category_slug) || catMap.get('rural-villages')!;

      insertDest.run(
        id, item.slug, govId, catId, item.environment_type, item.cost_tier, item.price_verified ? 1 : 0,
        item.latitude, item.longitude, item.coordinates_verified ? 1 : 0, item.status,
        item.is_featured ? 1 : 0, item.featured_order, item.display_order,
        item.official_website, item.facebook_url, item.instagram_url, item.phone, item.last_verified_at
      );

      for (const lang of ['ar', 'en'] as const) {
        const t = item.translations[lang];
        insertTrans.run(
          crypto.randomUUID(), id, lang, t.name, t.location_label, t.short_intro,
          t.history_culture, t.facilities, t.best_season, t.price_display,
          JSON.stringify(t.price_details || []), t.visitor_advice, t.directions, t.opening_hours
        );
      }

      item.images.forEach((img: any, idx: number) => {
        insertImg.run(
          crypto.randomUUID(), id, img.url, img.alt_ar, img.alt_en,
          img.author, img.license, img.source_url, img.is_cover ? 1 : 0, idx
        );
      });

      for (const src of item.sources) {
        insertSource.run(crypto.randomUUID(), id, src.source_name, src.source_url, src.verified_at);
      }

      // Map verified experience tags conservatively & accurately
      const tags: string[] = item.experiences_tags || [];
      const matchedExpSlugs = new Set<string>();
      for (const tag of tags) {
        if (/زراعة|حلب|ألبان|إنتاج|نخيل|عسل|موالح/.test(tag)) matchedExpSlugs.add('farm-life');
        if (/قطف/.test(tag)) matchedExpSlugs.add('crop-picking');
        if (/طعام|جمبري/.test(tag)) matchedExpSlugs.add('rural-food');
        if (/فخار|حرف|بردي|سجاد|كليم|حرير/.test(tag)) matchedExpSlugs.add('handicrafts');
        if (/بدو/.test(tag)) matchedExpSlugs.add('bedouin-heritage');
        if (/تخييم|نجوم|سفاري/.test(tag)) matchedExpSlugs.add('camping-stargazing');
        if (/واحة|عيون/.test(tag)) matchedExpSlugs.add('oasis-springs');
        if (/بحيرة|صيد/.test(tag)) matchedExpSlugs.add('lakes-birdwatching');
        if (/عمارة|آثار|معبد|دير|مقابر|مساجد/.test(tag)) matchedExpSlugs.add('heritage-architecture');
        if (/أطفال|عائلة|جولة|تعليم/.test(tag)) matchedExpSlugs.add('family-nature');
      }
      for (const expSlug of matchedExpSlugs) {
        const expId = expMap.get(expSlug);
        if (expId) insertDestExp.run(id, expId);
      }

      // Register monitoring task for primary URL if available
      const monitorUrl = item.official_website || item.facebook_url || item.sources?.[0]?.source_url || null;
      if (monitorUrl) {
        insertMonitorTask.run(crypto.randomUUID(), id, item.price_verified ? 'price' : 'info', monitorUrl, '2026-12-14');
      }
    }
  }

  // Seed Article Categories & Articles
  const artCatCount = (db.prepare('SELECT COUNT(*) as c FROM article_categories').get() as { c: number }).c;
  if (artCatCount === 0) {
    const acats = [
      ['rural-tourism-egypt', 'السياحة الريفية في مصر', 'Rural Tourism in Egypt', 1],
      ['destination-guides', 'أدلة الوجهات', 'Destination Guides', 2],
      ['oases-nature', 'الواحات والطبيعة', 'Oases & Nature', 3],
      ['farms-agriculture', 'المزارع والتجارب الزراعية', 'Farms & Agricultural Experiences', 4],
      ['heritage-handicrafts', 'التراث والحرف اليدوية', 'Egyptian Heritage & Handicrafts', 5],
      ['rural-food', 'الأكل الريفي', 'Rural Food', 6],
      ['travel-tips', 'نصائح السفر', 'Travel Tips', 7],
      ['family-trips', 'رحلات عائلية', 'Family Trips', 8],
      ['best-times', 'أفضل أوقات الزيارة', 'Best Times to Visit', 9],
    ];
    const stmt = db.prepare('INSERT INTO article_categories (slug, name_ar, name_en, sort_order) VALUES (?, ?, ?, ?)');
    for (const c of acats) stmt.run(...c);
  }

  const artCount = (db.prepare('SELECT COUNT(*) as c FROM articles').get() as { c: number }).c;
  if (artCount === 0) {
    const catMap = new Map<string, number>();
    for (const r of db.prepare('SELECT id, slug FROM article_categories').all() as Array<{ id: number; slug: string }>) {
      catMap.set(r.slug, r.id);
    }
    const insertArt = db.prepare(`
      INSERT INTO articles (id, slug, category_id, cover_image_url, cover_image_source, cover_image_license, status, published_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, 'published', ?, ?)
    `);
    const insertArtTrans = db.prepare(`
      INSERT INTO article_translations (id, article_id, lang, title, intro, body_markdown)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const insertSrc = db.prepare(`
      INSERT INTO content_sources (id, entity_type, entity_id, source_name, source_url, verified_at)
      VALUES (?, 'article', ?, ?, ?, ?)
    `);

    for (const a of SEED_ARTICLES) {
      const id = crypto.randomUUID();
      const catId = catMap.get(a.category_slug) || 1;
      insertArt.run(id, a.slug, catId, a.cover_image_url, a.cover_image_source, a.cover_image_license, a.published_at, a.updated_at);
      insertArtTrans.run(crypto.randomUUID(), id, 'ar', a.ar.title, a.ar.intro, a.ar.body_markdown);
      insertArtTrans.run(crypto.randomUUID(), id, 'en', a.en.title, a.en.intro, a.en.body_markdown);
      for (const s of a.sources) {
        insertSrc.run(crypto.randomUUID(), id, s.source_name, s.source_url, s.verified_at);
      }
    }
  }

  // Seed Trip Recommendations (Purely informational, non-bookable)
  const tripCount = (db.prepare('SELECT COUNT(*) as c FROM trip_recommendations').get() as { c: number }).c;
  if (tripCount === 0) {
    const trips = [
      [
        'fayoum-day-trip',
        'رحلة يوم واحد في الفيوم',
        'A Day Trip in Fayoum',
        'يوم واحد',
        'Full Day',
        'مسار هادئ يبدأ بورش الفخار في قرية تونس ثم السير بمحاذاة بحيرة قارون أو زيارة قرية شكشوك.',
        'A calm countryside itinerary combining Tunis Village pottery studios, Lake Qarun views, and lakeside Shakshouk.',
        JSON.stringify(['تجربة ورش الخزف في قرية تونس', 'تأمل بحيرة قارون وقت الغروب', 'استراحة ريفية في محيط المزارع']),
        JSON.stringify(['Visit working pottery studios in Tunis Village', 'Lakeside views along Lake Qarun', 'Walk olive and farm lanes']),
        JSON.stringify(['tunis', 'kom-dikka', 'shakshouk']),
        1
      ],
      [
        'siwa-weekend',
        'عطلة نهاية أسبوع في واحة سيوة',
        'A Weekend in Siwa Oasis',
        '٣ أيام / ليلتان',
        '3 Days / 2 Nights',
        'استكشاف قلعة شالي المبنية بالكرشيف، والعيون الطبيعية، وبساتين النخيل والزيتون.',
        'Explore historic Shali Fortress, natural mineral springs, salt flats, and kershef-built ecolodges.',
        JSON.stringify(['قلعة شالي التاريخية', 'العيون الطبيعية وبساتين النخيل', 'التعرف على التراث الأمازيغي السيوي']),
        JSON.stringify(['Explore historic Shali Fortress', 'Visit natural oasis springs and date groves', 'Experience Amazigh heritage and architecture']),
        JSON.stringify(['siwa', 'taziry', 'al-gara']),
        2
      ],
      [
        'ismailia-agritourism',
        'تجربة زراعية في الإسماعيلية والشرقية',
        'Agricultural Experience in Ismailia & Sharqia',
        'يوم واحد',
        'Full Day',
        'جولة في البساتين والمزارع التعليمية للتعرف على الزراعة الحيوية وقطف الفاكهة الموسمية بحجز مسبق.',
        'Educational farm day discovering seasonal fruit orchards, biodynamic cultivation, and rural bread making.',
        JSON.stringify(['قطف الفاكهة الموسمية في مزارع شجيع', 'جولة في ورش البردي بالقراموص أو سيكم', 'طعام ريفي من إنتاج المزرعة']),
        JSON.stringify(['Seasonal fruit picking at Shagie Farms', 'Optional stop at SEKEM or Al-Qaramous papyrus village', 'Farm-fresh rural lunch']),
        JSON.stringify(['shagie', 'sekem', 'qaramous']),
        3
      ],
      [
        'giza-crafts-family',
        'جولة عائلية للحرف والتراث بالجيزة',
        'Family Heritage & Crafts in Giza',
        'نصف يوم – يوم كامل',
        'Half to Full Day',
        'رحلة مناسبة للعائلات والطلاب بين أنوال السجاد الطبيعي في الحرانية وسقارة.',
        'Family-friendly cultural route exploring natural-dyed tapestry weaving in Harraniya and carpet schools in Saqqara.',
        JSON.stringify(['زيارة مركز رمسيس ويصا واصف بالحرانية', 'مدرسة السجاد اليدوي في سقارة', 'مسارات ريفية قريبة من القاهرة']),
        JSON.stringify(['Tour Ramses Wissa Wassef Art Centre in Harraniya', 'Observe hand-knotted carpets in Saqqara Village', 'Easy half-day distance from Cairo']),
        JSON.stringify(['harrania', 'saqqara-village', 'hazel']),
        4
      ],
      [
        'aswan-nubian-heritage',
        'تجربة التراث النوبي على ضفاف النيل',
        'Nubian Heritage Along the Nile',
        'يومان',
        '2 Days',
        'التعرف على البيوت النوبية والجزيرة الجرانيتية في غرب سهيل وهيسا وبيجة.',
        'Discover painted Nubian domes, granite island hospitality, and community conservation in Aswan.',
        JSON.stringify(['جولة في غرب سهيل بالمراكب النيلية', 'استكشاف جزيرة هيسا الهادئة', 'نموذج الترميم البيئي في إيكو نوبيا']),
        JSON.stringify(['Boat trip to Gharb Soheil', 'Quiet walks on Heesa Island', 'Community-restored Eco Nubia on Bigeh Island']),
        JSON.stringify(['gharb-soheil', 'heesa', 'eco-nubia']),
        5
      ]
    ];
    const stmt = db.prepare(`
      INSERT INTO trip_recommendations (
        slug, title_ar, title_en, duration_ar, duration_en, summary_ar, summary_en,
        highlights_ar, highlights_en, destination_slugs, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const t of trips) stmt.run(...t);
  }

  // Seed Centralized Site Settings
  const settingsCount = (db.prepare('SELECT COUNT(*) as c FROM site_settings').get() as { c: number }).c;
  if (settingsCount === 0) {
    const defaults: Record<string, unknown> = {
      brand: {
        name_ar: 'طوف',
        name_en: 'TAWAF',
        tagline_ar: 'اكتشف سحر الريف المصري',
        tagline_en: 'Discover Rural Egypt',
        logo_url: '/favicon.svg',
        developer_credit: 'Designed & Developed by Abdelrahman Shoaib'
      },
      release_mode: 'beta',
      hero: {
        headline_ar: 'اكتشف سحر الريف المصري',
        headline_en: 'Discover the Soul of Rural Egypt',
        description_ar: 'منصة توعوية موثّقة لاكتشاف القرى المصرية والمزارع والواحات والمحميات الطبيعية عبر جميع المحافظات، بمصادر منشورة وبيانات دقيقة.',
        description_en: 'A verified discovery guide to Egypt’s rural villages, working farms, desert oases, and nature reserves across all 27 governorates.',
        cta_ar: 'استكشف الوجهات',
        cta_en: 'Explore Destinations',
        image_url: '/images/destinations/hero-countryside-1.jpg',
        image_credit_ar: 'بحيرة قارون وريف الفيوم — ويكيميديا كومنز (CC BY-SA)',
        image_credit_en: 'Lake Qarun & Fayoum Countryside — Wikimedia Commons (CC BY-SA)'
      },
      about: {
        title_ar: 'عن منصة طوف',
        title_en: 'About TAWAF',
        concept_ar: 'طوف منصة رقمية معرفية غير ربحية تهدف إلى إتاحة دليل عربي وإنجليزي موثوق للسياحة الريفية والبيئية والتراثية في مصر، دون حجز إلكتروني أو وساطة تجارية، بل عبر توثيق المعلومات والمصادر الأصلية لكل وجهة.',
        concept_en: 'TAWAF is a bilingual discovery platform dedicated to documenting authentic rural, ecological, and heritage destinations across Egypt. It provides verified information and original sources rather than commercial booking.',
        mission_ar: 'تمكين الأسر المصرية والشباب والباحثين والزوار من التعرف على جمال القرى المصرية والمزارع والواحات والمحميات الطبيعية مع الالتزام الكامل بدقة المعلومة ونسبتها إلى مصادرها.',
        mission_en: 'Empowering families, youth, students, and travelers to explore Egyptian villages, farms, oases, and nature reserves with transparent source attribution.',
        vision_ar: 'أن تصبح طوف المرجع الأول الموثّق للسياحة الريفية المستدامة في مصر عبر جميع المحافظات السبع والعشرين.',
        vision_en: 'To serve as Egypt’s trusted reference for sustainable rural tourism across all 27 governorates.'
      },
      contact: {
        email: '',
        facebook_url: '',
        instagram_url: '',
        youtube_url: '',
        note_ar: 'طوف منصة معلوماتية فقط. يُرجى مراجعة الصفحات الرسمية لكل وجهة عند الاستفسار عن المواعيد أو الأسعار.',
        note_en: 'TAWAF is an informational discovery platform only. Please contact individual destinations via their verified official links for hours or visits.'
      },
      notifications_config: {
        admin_notification_email: '',
        email_enabled: false
      },
      homepage_sections: {
        why_rural_title_ar: 'لماذا السياحة الريفية في مصر؟',
        why_rural_title_en: 'Why Rural Egypt?',
        why_rural_body_ar: 'الريف المصري ليس مجرد مساحات خضراء؛ بل هو شبكة حية من القرى النوبية والأمازيغية، مزارع النخيل والزيتون، بحيرات الصيد، وورش الخزف والنسيج التي تحفظ تاريخاً ممتداً.',
        why_rural_body_en: 'Rural Egypt spans Nubian and Amazigh villages, olive and date palm groves, traditional fishing lakes, and studio craft workshops preserving living heritage.',
        heritage_title_ar: 'التراث المصري والحرف اليدوية',
        heritage_title_en: 'Egyptian Heritage & Handicrafts',
        heritage_body_ar: 'من صناعة الخزف في قرية تونس إلى أنوال الكليم في فوه والحرانية وورق البردي في القراموص، تظل الحرف الريفية قلب الثقافة المصرية.',
        heritage_body_en: 'From pottery wheels in Tunis Village to handloom kilim in Fuwwah and Harraniya and papyrus crafting in Al-Qaramous, rural artisans sustain centuries-old skills.'
      }
    };

    const stmt = db.prepare('INSERT INTO site_settings (key, value_json) VALUES (?, ?)');
    for (const [k, v] of Object.entries(defaults)) {
      stmt.run(k, JSON.stringify(v));
    }
  }
}

export function getPublicSettings(): Record<string, any> {
  const rows = db.prepare("SELECT key, value_json FROM site_settings WHERE key != 'notifications_config'").all() as Array<{ key: string; value_json: string }>;
  const out: Record<string, any> = {};
  for (const r of rows) {
    try { out[r.key] = JSON.parse(r.value_json); } catch { out[r.key] = null; }
  }
  return out;
}

export function getAllSettingsAdmin(): Record<string, any> {
  const rows = db.prepare('SELECT key, value_json FROM site_settings').all() as Array<{ key: string; value_json: string }>;
  const out: Record<string, any> = {};
  for (const r of rows) {
    try { out[r.key] = JSON.parse(r.value_json); } catch { out[r.key] = null; }
  }
  return out;
}
