export interface SeedArticle {
  slug: string;
  category_slug: string;
  cover_image_url: string | null;
  cover_image_source: string | null;
  cover_image_license: string | null;
  published_at: string;
  updated_at: string;
  ar: {
    title: string;
    intro: string;
    body_markdown: string;
  };
  en: {
    title: string;
    intro: string;
    body_markdown: string;
  };
  sources: Array<{ source_name: string; source_url: string; verified_at: string }>;
}

export const SEED_ARTICLES: SeedArticle[] = [
  {
    slug: 'why-rural-tourism-in-egypt-matters',
    category_slug: 'rural-tourism-egypt',
    cover_image_url: '/images/destinations/hero-countryside-1.jpg',
    cover_image_source: 'https://commons.wikimedia.org/wiki/File:Lake_Moeris_003.JPG',
    cover_image_license: 'CC BY-SA 3.0',
    published_at: '2026-11-12',
    updated_at: '2026-12-10',
    ar: {
      title: 'لماذا السياحة الريفية في مصر؟ دليل لاكتشاف الوجه الأصيل للقرية المصرية',
      intro: 'بعيداً عن المسارات التقليدية المزدحمة، تحتضن القرى والواحات والمزارع المصرية تجربة إنسانية وبيئية غنية تجمع بين التراث الحي والطبيعة البكر.',
      body_markdown: `## ما هي السياحة الريفية؟\n\nالسياحة الريفية هي نمط سفر يركز على التفاعل المباشر مع المجتمعات القروية، الأنشطة الزراعية، الطبيعة المحلية، والحرف التقليدية، مع احترام إيقاع الحياة اليومية للسكان.\n\n## تنوع الأقاليم الريفية في مصر\n\nتمتد التجربة الريفية في مصر عبر أقاليم متباينة تماماً:\n- **واحة الفيوم وضفاف قارون**: مثل قرية تونس وشكشوك ووادي الريان.\n- **الواحات الغربية**: سيوة، البحرية، الفرافرة، الداخلة، والخارجة بتراثها المعماري الطيني والعيون الطبيعية.\n- **دلتا النيل**: قرى الصيد على بحيرة البرلس مثل الشخلوبة وورش الكليم في فوه والبيوت التراثية في رشيد.\n- **الصعيد والنوبة**: غرب سهيل وجزيرة هيسا وإيكو نوبيا والقرنة الجديدة.\n\n## كيف تزور القرية بمسؤولية؟\n\nاحرص دائماً على التحقق من المصادر الرسمية قبل الزيارة، واستئذان السكان عند التصوير، ودعم الحرفيين والمزارعين المحليين مباشرة.`
    },
    en: {
      title: 'Why Rural Tourism in Egypt Matters: Discovering Living Villages and Landscapes',
      intro: 'Beyond major urban monuments, Egypt’s villages, oases, and working farms preserve centuries of agricultural knowledge, earthen architecture, and community hospitality.',
      body_markdown: `## What Defines Rural Tourism?\n\nRural tourism centers on meaningful encounters with countryside life—visiting family orchards, observing traditional crafts, staying in locally built lodges, and learning directly from rural communities.\n\n## Geographic Diversity Across Egypt\n\nEgypt’s rural landscape spans distinct ecological zones:\n- **Fayoum Depression**: Pottery workshops in Tunis Village, Lake Qarun fishing communities in Shakshouk, and desert lakes at Wadi El-Rayan.\n- **Western Desert Oases**: Siwa, Bahariya, Farafra, Dakhla, and Kharga with kershef and mud-brick heritage.\n- **Nile Delta**: Boatbuilding on Lake Burullus in Shakhlouba, handloom weaving in Fuwwah, and Ottoman architecture in Rashid.\n- **Upper Egypt & Nubia**: Gharb Soheil, Bigeh Island, New Gourna, and historic riverside villages.\n\n## Responsible Visiting Guidelines\n\nAlways confirm access hours and pricing from official destination channels before traveling, ask permission before photographing residents, and minimize single-use plastics.`
    },
    sources: [
      { source_name: 'UN Tourism — Best Tourism Villages', source_url: 'https://www.untourism.int/tourism-villages/en/', verified_at: '2026-12-10' },
      { source_name: 'Egyptian Environmental Affairs Agency (EEAA)', source_url: 'https://www.eeaa.gov.eg/', verified_at: '2026-12-10' }
    ]
  },
  {
    slug: 'tunis-village-fayoum-pottery-guide',
    category_slug: 'destination-guides',
    cover_image_url: '/images/destinations/tunis-1.jpg',
    cover_image_source: 'https://commons.wikimedia.org/wiki/File:%D8%A7%D8%AD%D8%AF%D9%89_%D9%88%D8%B1%D8%B4_%D8%B5%D9%86%D8%A7%D8%B9%D8%A9_%D8%A7%D9%84%D8%AE%D8%B2%D9%81_%D8%A8%D9%82%D8%B1%D9%8A%D8%A9_%D8%AA%D9%88%D9%86%D8%B3_(_%D8%A7%D9%84%D9%81%D9%8A%D9%88%D9%85_).jpg',
    cover_image_license: 'CC BY-SA 4.0',
    published_at: '2026-11-18',
    updated_at: '2026-12-12',
    ar: {
      title: 'قرية تونس بالفيوم: من قرية ريفية هادئة إلى مركز عالمي للخزف والفخار',
      intro: 'تطل قرية تونس على بحيرة قارون وتجمع بين الورش الفنية المفتوحة والعمارة الطينية والهدوء الريفي على بُعد ساعتين من القاهرة.',
      body_markdown: `## حكاية الفخار في تونس\n\nارتبط اسم قرية تونس بمدرسة الخزف التي أسستها الخزافة السويسرية إيفيلين بوريه، والتي درّبت أجيالاً من شباب القرية على تشكيل الطمي المحلي وصناعة الخزف المزجج.\n\n## ماذا تفعل هناك؟\n\n- زيارة ورش الخزف المفتوحة وتجربة دولاب الفخار.\n- المشي بين المساحات الزراعية المطلة على بحيرة قارون.\n- الجمع بين زيارة القرية ومحمية وادي الريان أو محمية بحيرة قارون القريبة.\n\n## توقيت الزيارة\n\nأفضل الشهور تمتد من أكتوبر إلى أبريل حيث تكون درجات الحرارة مناسبة للتجول نهاراً.`
    },
    en: {
      title: 'Tunis Village, Fayoum: How Pottery Transformed a Lakeside Farming Community',
      intro: 'Overlooking Lake Qarun two hours southwest of Cairo, Tunis Village pairs working ceramic studios with mud-brick eco-lodges and bird-rich wetlands.',
      body_markdown: `## The Pottery Tradition\n\nTunis Village grew into Egypt’s best-known rural studio pottery hub following the arrival of Swiss ceramicist Evelyne Porret, whose school trained local artisans in wheel-throwing and kiln firing using local clays.\n\n## What Visitors Can Experience\n\n- Touring family-run ceramic workshops and observing glazing techniques.\n- Walking farm lanes overlooking Lake Qarun.\n- Pairing a village stay with nearby Wadi El-Rayan and Wadi El-Hitan.\n\n## Best Season\n\nOctober through April offers pleasant daytime temperatures for walking and outdoor workshops.`
    },
    sources: [
      { source_name: 'Fayoum Governorate Portal', source_url: 'http://www.fayoum.gov.eg/', verified_at: '2026-12-12' },
      { source_name: 'Fayoum Egypt Guide', source_url: 'https://www.fayoumegypt.com/tunis-village/', verified_at: '2026-12-12' }
    ]
  },
  {
    slug: 'siwa-oasis-architecture-and-springs',
    category_slug: 'oases-nature',
    cover_image_url: '/images/destinations/siwa-1.jpg',
    cover_image_source: 'https://commons.wikimedia.org/wiki/File:Panoramic_view_of_Siwa_oasis_from_the_top_of_shali_citadel.jpg',
    cover_image_license: 'CC BY-SA 4.0',
    published_at: '2026-11-22',
    updated_at: '2026-12-12',
    ar: {
      title: 'واحة سيوة: عمارة الكرشيف والعيون الطبيعية في قلب الصحراء الغربية',
      intro: 'تتميز واحة سيوة بلغة وثقافة أمازيغية فريدة وعمارة تقليدية مبنية بمزيج الملح والطين المعروف بالكرشيف.',
      body_markdown: `## عمارة الكرشيف وحصن شالي\n\nاستخدم السيويون مادة الكرشيف—وهي مزيج من الملح الصخري والطين—مع جذوع النخيل والزيتون لبناء حصن شالي والمنازل التقليدية التي تعزل الحرارة صيفاً وتحفظ الدفء شتاءً.\n\n## الطبيعة والمواقع التاريخية\n\n- البحيرات المالحة التي تمنح تجربة طفو طبيعية.\n- العيون الطبيعية مثل عين كليوباترا.\n- جبل الموتى ومعبد الوحي (آمون).\n\n## احترام الثقافة المحلية\n\nسيوة مجتمع محافظ؛ التزام الزوار بالملابس المحتشمة واحترام خصوصية العيون والمزارع جزء أساسي من آداب الزيارة.`
    },
    en: {
      title: 'Siwa Oasis: Kershef Salt-Mud Architecture and Desert Springs',
      intro: 'Set deep in Egypt’s Western Desert, Siwa Oasis preserves Amazigh language and building techniques shaped by salt lakes, olive groves, and ancient springs.',
      body_markdown: `## Kershef Building Heritage\n\nTraditional Siwan homes and the historic Shali Fortress were constructed from kershef—sun-dried blocks of salt-saturated clay—paired with palm and olive timber beams that naturally insulate against desert extremes.\n\n## Natural and Historic Highlights\n\n- Hypersaline pools across the eastern and western salt flats.\n- Natural mineral springs such as Cleopatra’s Bath.\n- The Mountain of the Dead and the Oracle Temple of Amun.\n\n## Cultural Etiquette\n\nSiwa is a close-knit traditional community; modest attire and mindful photography help preserve mutual respect.`
    },
    sources: [
      { source_name: 'Egypt State Information Service — Siwa', source_url: 'https://www.sis.gov.eg/', verified_at: '2026-12-12' }
    ]
  },
  {
    slug: 'egyptian-agritourism-farms-overview',
    category_slug: 'farms-agriculture',
    cover_image_url: null,
    cover_image_source: null,
    cover_image_license: null,
    published_at: '2026-11-28',
    updated_at: '2026-12-11',
    ar: {
      title: 'السياحة الزراعية في مصر: مزارع مفتوحة للزوار وتجارب القطف والإنتاج',
      intro: 'بدأت عدة مزارع مصرية في فتح أبوابها للزوار والعائلات والطلاب لتعريفهم بدورة الزراعة العضوية والحيوية وحياة المزرعة.',
      body_markdown: `## نماذج حقيقية من المزارع المصرية\n\n- **مزارع شجيع بالإسماعيلية**: رائدة في السياحة الزراعية منذ الثمانينيات، مع باقات نهارية معلنة وتجارب القطف والخبز الفلاحي.\n- **مزرعة سيكم بالشرقية**: مشروع زراعة حيوية منذ ١٩٧٧ ينظم جولات تعليمية بحجز مسبق.\n- **مزرعة لامار بالنوبارية**: تتيح زيارات تعليمية مجانية بحجز مسبق للتعرف على مزارع الألبان.\n- **مزرعة حبيبة بنويبع**: نموذج للزراعة العضوية في البيئة الساحلية الصحراوية.\n\n## أهمية الحجز المسبق\n\nأغلب المزارع العاملة تستقبل الزوار في مواعيد محددة أو بحجز مسبق لضمان سلامة المحاصيل والزوار.`
    },
    en: {
      title: 'Agritourism in Egypt: Working Farms Welcoming Families and Learners',
      intro: 'From Ismailia orchards to Sharqia biodynamic estates and Sinai coastal permaculture farms, Egyptian working farms increasingly host structured educational visits.',
      body_markdown: `## Verified Working Farm Models\n\n- **Shagie Farms (Ismailia)**: Pioneering rural farm day visits since 1985 with fruit picking and traditional bread baking.\n- **SEKEM (Sharqia)**: Established in 1977 as a biodynamic farming and educational community hosting pre-booked tours.\n- **Lamar Dairy Farm (Beheira)**: Offers free pre-booked educational visits.\n- **Habiba Organic Farm (South Sinai)**: Combines desert organic cultivation with coastal eco-stays.\n\n## Always Book Ahead\n\nUnlike open villages, working farms operate active production schedules and generally require advance coordination.`
    },
    sources: [
      { source_name: 'SEKEM Official', source_url: 'https://www.sekem.com/', verified_at: '2026-12-11' },
      { source_name: 'Lamar Farm Visit Policy', source_url: 'https://www.lamaregypt.com/en/farm-visit/policy', verified_at: '2026-12-11' }
    ]
  },
  {
    slug: 'egyptian-handicrafts-kilim-papyrus-pottery',
    category_slug: 'heritage-handicrafts',
    cover_image_url: '/images/destinations/tunis-2.jpg',
    cover_image_source: 'https://commons.wikimedia.org/wiki/File:Pottery_Hands_in_mud.jpg',
    cover_image_license: 'CC BY-SA 4.0',
    published_at: '2026-12-01',
    updated_at: '2026-12-12',
    ar: {
      title: 'خريطة الحرف اليدوية الريفية في مصر: من بردي القراموص إلى كليم فوه والحرانية',
      intro: 'تحتفظ عشرات القرى المصرية بحرف متوارثة تعتمد على خامات البيئة المحلية من طمي النيل والصوف الطبيعي ونبات البردي.',
      body_markdown: `## حرف متجذرة في قراها\n\n- **صناعة ورق البردي في القراموص (الشرقية)**: القرية التي أعادت إحياء زراعة نبات البردي وتصنيع أوراقه يدوياً.\n- **الكليم والسجاد اليدوي في فوه (كفر الشيخ) والحرانية وسقارة (الجيزة)**: أنوال خشبية وتصاميم منسوجة بالصوف الطبيعي والصبغات النباتية.\n- **الفخار والخزف في قرية تونس (الفيوم) والداخلة (الوادي الجديد)**.\n\n## دعم الحرفيين\n\nزيارة الورش مباشرة والتعرف على وقت وجهد التصنيع اليدوي يمنح الزائر فهماً أعمق لقيمة كل قطعة.`
    },
    en: {
      title: 'A Guide to Egypt’s Rural Handicraft Villages: Papyrus, Kilim, and Pottery',
      intro: 'Across Egypt’s governorates, specialized craft villages keep natural-dye tapestry weaving, handloom kilim, papyrus making, and earthen pottery alive.',
      body_markdown: `## Living Craft Traditions\n\n- **Papyrus Cultivation in Al-Qaramous (Sharqia)**: Farms and workshops crafting traditional papyrus sheets from locally grown reeds.\n- **Kilim & Tapestry in Fuwwah, Harraniya, and Saqqara**: Thousands of traditional looms and natural-dyed wool tapestries.\n- **Studio & Traditional Pottery in Tunis Village & Dakhla Oasis**: Clay shaping deeply linked to local soil and desert utility.\n\n## Visiting Workshops\n\nMany workshops welcome respectful daytime visits where artisans demonstrate looms, kilns, and natural dyeing.`
    },
    sources: [
      { source_name: 'Ramses Wissa Wassef Art Centre', source_url: 'https://www.wissawassef.com/', verified_at: '2026-12-12' }
    ]
  },
  {
    slug: 'nubian-villages-aswan-heritage',
    category_slug: 'destination-guides',
    cover_image_url: '/images/destinations/gharb-soheil-1.jpg',
    cover_image_source: 'https://commons.wikimedia.org/wiki/File:Nubian_House,_Nagaa_Suhayl_Gharb,_AG,_EGY_(48026553433).jpg',
    cover_image_license: 'CC0',
    published_at: '2026-12-03',
    updated_at: '2026-12-12',
    ar: {
      title: 'قرى النوبة في أسوان: غرب سهيل وجزيرة هيسا وإيكو نوبيا',
      intro: 'على ضفاف النيل وجزره الجرانيتية جنوب أسوان، تقدم القرى النوبية مزيجاً من العمارة الملونة والضيافة والطعام التقليدي.',
      body_markdown: `## قرى وجزر نوبية متميزة\n\n- **غرب سهيل**: قرية معروفة على البر الغربي للوصول إليها بالمركب أو السيارة، وتشتهر ببيوتها المقببة وأسواق التوابل والحرف اليدوية.\n- **جزيرة هيسا**: جزيرة جرانيتية هادئة بجوار معبد فيلة يعتمد الوصول إليها على المراكب.\n- **إيكو نوبيا (جزيرة بيجة)**: مشروع ترميم بيئي أعاد إحياء البيوت النوبية المهجورة كنزل مجتمعي مستدام.`
    },
    en: {
      title: 'Nubian Villages of Aswan: Gharb Soheil, Heesa Island, and Bigeh',
      intro: 'Along Aswan’s Nile cataracts and granite islands, Nubian settlements blend vaulted earth architecture, spice crafts, and river-centered hospitality.',
      body_markdown: `## Distinct Nubian Communities\n\n- **Gharb Soheil**: Reached by road or Nile felucca, famed for painted domes and handmade crafts.\n- **Heesa Island**: A tranquil granite island beside Philae Temple accessible by local boat.\n- **Eco Nubia (Bigeh Island)**: A community-led restoration turning abandoned Nubian houses into a sustainable ecolodge.`
    },
    sources: [
      { source_name: 'UN Tourism Best Tourism Villages — Gharb Soheil / Eco Nubia', source_url: 'https://www.untourism.int/', verified_at: '2026-12-12' }
    ]
  },
  {
    slug: 'best-times-to-visit-rural-egypt',
    category_slug: 'best-times',
    cover_image_url: '/images/destinations/farafra-1.jpg',
    cover_image_source: 'https://commons.wikimedia.org/wiki/File:White_Desert,_Al-Farafra-Al-Bahariya_road,_Egypt.jpg',
    cover_image_license: 'CC BY-SA 4.0',
    published_at: '2026-12-05',
    updated_at: '2026-12-12',
    ar: {
      title: 'أفضل الأوقات لزيارة الريف والواحات المصرية على مدار السنة',
      intro: 'يختلف المناخ بين الدلتا والساحل الشمالي والواحات الصحراوية وجنوب مصر؛ اختيار التوقيت المناسب يصنع فارقاً كبيراً في جودة التجربة.',
      body_markdown: `## الخريف والشتاء (أكتوبر – مارس)\n\nالموسم المثالي لزيارة الواحات (سيوة، البحرية، الفرافرة، الداخلة، الخارجة)، وكذلك أسوان والأقصر ووادي الجمال.\n\n## الربيع (مارس – مايو)\n\nأجواء معتدلة في الدلتا والفيوم والإسماعيلية وجنوب سيناء مع مواسم إزهار وحصاد عدد من المحاصيل.\n\n## الصيف (يونيو – سبتمبر)\n\nيُفضل التركيز خلاله على المناطق الساحلية مثل رشيد والشخلوبة أو المرتفعات الجبلية في سانت كاترين صباحاً وتجنب ذروة الحرارة الصحراوية.`
    },
    en: {
      title: 'Best Times to Visit Rural Egypt and the Desert Oases',
      intro: 'Seasonal weather varies sharply between the Nile Delta, Sinai highlands, and Western Desert depressions; planning by season makes every journey safer and richer.',
      body_markdown: `## Autumn & Winter (October – March)\n\nPrime season for Western Desert oases (Siwa, Bahariya, Farafra, Dakhla, Kharga), Upper Egypt villages, and Red Sea reserves.\n\n## Spring (March – May)\n\nIdeal for Delta orchards, Fayoum, Ismailia, and high-altitude trails in South Sinai.\n\n## Summer (June – September)\n\nBest suited to coastal Delta towns such as Rashid and Shakhlouba or early-morning mountain walks in Saint Catherine, avoiding desert midday heat.`
    },
    sources: [
      { source_name: 'Egyptian Meteorological Authority General Climate Guides', source_url: 'http://ema.gov.eg/', verified_at: '2026-12-12' }
    ]
  },
  {
    slug: 'rural-food-heritage-egypt',
    category_slug: 'rural-food',
    cover_image_url: '/images/destinations/shakhlouba-1.jpg',
    cover_image_source: 'https://commons.wikimedia.org/wiki/File:Fishing_Shelter_and_Trees_on_Shakhlouba_Island_at_Sunset,_Lake_Burullus.jpg',
    cover_image_license: 'CC BY-SA 4.0',
    published_at: '2026-12-07',
    updated_at: '2026-12-12',
    ar: {
      title: 'المطبخ الريفي المصري: تنوّع النكهات من الفطير المشلتت إلى المأكولات السيوّية والنوبية',
      intro: 'يعكس الطعام الريفي في كل محافظة طبيعة الأرض والمحاصيل والمياه، من أفران الطين في الدلتا والصعيد إلى أطباق الصيادين في البرلس وقارون.',
      body_markdown: `## أطباق مرتبطة بالمكان\n\n- **الدلتا والريف الوسطي**: الفطير المشلتت، الجبن القريش، والخبز البلدي المخبوز في الفرن الفلاحي.\n- **البحيرات الشمالية وقارون**: أسماك البحيرات الطازجة في الشخلوبة وشكشوك.\n- **الواحات**: البلح بأنواعه وزيت الزيتون السيوي وطواجن اللحم بالخضار.\n- **النوبة**: الخبز الشمسي والويكا والأسماك النيلية.`
    },
    en: {
      title: 'Rural Egyptian Food Heritage: Regional Flavors from Delta Ovens to Oasis Groves',
      intro: 'Local Egyptian rural cuisine directly mirrors regional harvests—from clay-oven flatbreads in Delta farms to dates, olive oil, and lake-fresh fish.',
      body_markdown: `## Flavors Shaped by Landscape\n\n- **Nile Delta & Countryside**: Clay-oven baladi bread, feteer meshaltet, and fresh farmhouse dairy.\n- **Lakes & Coasts**: Freshly caught lake fish in Shakhlouba and Shakshouk.\n- **Desert Oases**: Siwan olive oil, Medjool and Saidi dates, and slow-cooked clay-pot dishes.\n- **Nubia & Upper Egypt**: Sun bread, local spices, and Nile river cuisine.`
    },
    sources: [
      { source_name: 'TAWAF Verified Destination Field Notes', source_url: 'https://tawaf-eg.github.io/', verified_at: '2026-12-12' }
    ]
  },
  {
    slug: 'family-day-trips-from-cairo',
    category_slug: 'family-trips',
    cover_image_url: '/images/destinations/saqqara-village-1.jpg',
    cover_image_source: 'https://commons.wikimedia.org/wiki/File:A_picture_of_the_countryside_from_the_village_of_Saqqara_in_Giza_showing_the_step_pyramid_of_Djoser_in_1965.jpg',
    cover_image_license: 'CC BY-SA 4.0',
    published_at: '2026-12-09',
    updated_at: '2026-12-12',
    ar: {
      title: 'رحلات يوم واحد للعائلات من القاهرة: الريف والحرف والطبيعة القريبة',
      intro: 'لا تتطلب كل رحلة ريفية سفراً طويلاً؛ توفر محافظات الجيزة والفيوم والشرقية والإسماعيلية وجهات مناسبة ليوم واحد.',
      body_markdown: `## مقترحات ليوم واحد\n\n- **الحرانية وسقارة (الجيزة)**: ورش السجاد والكليم اليدوي في مركز رمسيس ويصا واصف واستكشاف الريف المحيط.\n- **قرية تونس وبحيرة قارون (الفيوم)**: ساعتان من القاهرة لتجربة الفخار والطبيعة.\n- **مزارع شجيع (الإسماعيلية)** أو **هيزل فارم (طريق مصر–إسكندرية الصحراوي)**: أنشطة زراعية مناسبة للأطفال مع ضرورة التأكد من الحجز المسبق.`
    },
    en: {
      title: 'Family-Friendly Rural Day Trips Within Two Hours of Cairo',
      intro: 'Families do not need multi-day expeditions to experience Egypt’s countryside—Giza, Fayoum, Sharqia, and Ismailia offer accessible educational day routes.',
      body_markdown: `## Day-Trip Ideas\n\n- **Al-Harraniya & Saqqara (Giza)**: Hand-woven tapestry studios and nearby agricultural lanes.\n- **Tunis Village & Lake Qarun (Fayoum)**: Pottery workshops and lakeside walks roughly two hours from Cairo.\n- **Working Farms (Ismailia & Giza Desert Road)**: Pre-booked family farming activities and orchard walks.`
    },
    sources: [
      { source_name: 'TAWAF Travel Guide Archive', source_url: 'https://tawaf-eg.github.io/', verified_at: '2026-12-12' }
    ]
  },
  {
    slug: 'responsible-rural-travel-tips',
    category_slug: 'travel-tips',
    cover_image_url: '/images/destinations/wadi-el-gemal-1.jpg',
    cover_image_source: 'https://commons.wikimedia.org/wiki/File:WadiElGimal1.jpg',
    cover_image_license: 'CC BY-SA 4.0',
    published_at: '2026-12-11',
    updated_at: '2026-12-14',
    ar: {
      title: 'نصائح أساسية قبل السفر إلى القرى والمحميات الطبيعية في مصر',
      intro: 'التخطيط الجيد واحترام القوانين البيئية والمجتمعية يضمنان رحلة آمنة وممتعة دون إضرار بالطبيعة أو السكان.',
      body_markdown: `## قائمة تحقق سريعة للمسافر\n\n1. **التصاريح المسبقة**: بعض المحميات الحدودية مثل وادي العلاقي تتطلب تصاريح رسمية مسبقة.\n2. **الأسعار ومواعيد العمل**: تحقق دائماً من الصفحة الرسمية للمكان قبل التحرك.\n3. **النقدية والاتصالات**: قد تكون شبكات الدفع الإلكتروني محدودة في القرى البعيدة والواحات.\n4. **عدم ترك أثر**: التزم بمسارات المشي المحددة في المحميات الطبيعية واحتفظ بمخلفاتك.`
    },
    en: {
      title: 'Essential Travel Tips Before Visiting Egypt’s Rural Villages and Reserves',
      intro: 'Checking permits, carrying cash in remote oases, and verifying official prices directly help ensure safe and respectful countryside exploration.',
      body_markdown: `## Practical Pre-Trip Checklist\n\n1. **Permits & Access Rules**: Protected border reserves like Wadi Allaqi require advance permits.\n2. **Verify Current Prices**: Always confirm hours and fees via the destination’s official channels.\n3. **Cash & Connectivity**: Card terminals and mobile data may be limited in distant oases.\n4. **Leave No Trace**: Stay on designated paths inside nature reserves and carry out all waste.`
    },
    sources: [
      { source_name: 'EEAA Protectorates Visitor Guidelines', source_url: 'https://www.eeaa.gov.eg/', verified_at: '2026-12-14' }
    ]
  }
];
