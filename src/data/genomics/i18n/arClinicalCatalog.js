/**
 * Static Clinical Arabic Dictionary for 24Genomics Nutrition Engine
 * ─────────────────────────────────────────────────────────────────
 * Provides instant (0ms), medically reviewed Modern Standard Arabic
 * translations for fixed engine taxonomies: 17 families, 4 macro groups,
 * 116 master foods, 4 diets, rebound tiers, weekdays, and plate sequencing.
 */

export const AR_DIET_TITLES = {
  mediterranean: 'الحمية المتوسطية الدقيقة (مع زيت الزيتون البكر)',
  highProtein: 'حمية غنية بالبروتين لدعم الشبع والكتلة العضلية',
  high_protein: 'حمية غنية بالبروتين لدعم الشبع والكتلة العضلية',
  lowCarb: 'حمية منخفضة الكربوهيدرات وعالية الألياف',
  low_carb: 'حمية منخفضة الكربوهيدرات وعالية الألياف',
  lowCalorie: 'تقييد السعرات الحرارية المتوازن',
  low_calorie: 'تقييد السعرات الحرارية المتوازن',
  lowFat: 'حمية تقليدية منخفضة الدهون',
  low_fat: 'حمية تقليدية منخفضة الدهون',
};

export const AR_TIER_LABELS = {
  'Optimal Match': 'تطابق وراثي مثالي',
  'Strong Match': 'تطابق وراثي قوي',
  'Moderate Match': 'تطابق وراثي متوسط',
  'Lower Match': 'أقل فعالية وراثية',
  'High Effectiveness': 'فعالية وراثية عالية',
  'Moderate-High': 'فعالية متوسطة إلى عالية',
  'Low-Moderate': 'فعالية منخفضة إلى متوسطة',
  'Not Recommended': 'غير موصى بها وراثياً',
  Favorable: 'مواتٍ وراثياً',
  'Balanced / Moderate': 'متوازن / متوسط',
  'Attention Needed': 'يحتاج عناية',
  'High Priority': 'أولوية عالية',
  'Pending GSA-24 RAW': 'يتطلب ملف RAW GSA-24',
  Low: 'منخفض',
  Moderate: 'متوسط',
  Elevated: 'مرتفع نسبياً',
  High: 'مرتفع',
  'High Rebound Risk': 'خطر مرتفع لاستعادة الوزن',
  'Elevated Rebound Risk': 'خطر متزايد لاستعادة الوزن',
  'Moderate Rebound Risk': 'خطر متوسط لاستعادة الوزن',
  'Low Rebound Risk': 'خطر منخفض لاستعادة الوزن',
};

export const AR_MACRO_GROUPS = {
  ALL: 'جميع المجموعات الأربع (17 عائلة)',
  'CARBO+': 'المجموعة 1: الكربوهيدرات والألياف (5 عائلات)',
  'PROTEIN+': 'المجموعة 2: البروتينات والأسماك (5 عائلات)',
  'LIPID+': 'المجموعة 3: الدهون الصحية والبهارات (عائلتان)',
  EXTRAS: 'المجموعة 4: المكسرات والمشروبات (5 عائلات)',
};

export const AR_17_FAMILIES = {
  '3.1.1': 'الخضروات والأوراق الخضراء',
  '3.1.2': 'الفواكه والحمضيات',
  '3.1.3': 'الحبوب والخبز والأرز',
  '3.1.4': 'البقوليات',
  '3.1.5': 'الدرنات والجذور',
  '3.2.1': 'الحليب ومشتقات الألبان وبدائل A2',
  '3.2.2': 'البيض',
  '3.2.3': 'اللحوم والدواجن',
  '3.2.4': 'الأسماك البيضاء والدهنية',
  '3.2.5': 'المأكولات البحرية والمحار',
  '3.3.1': 'الزيوت والدهون الطبيعية',
  '3.3.2': 'التوابل والأعشاب والصلصات',
  '3.4.1': 'السكريات والعسل والمحليات',
  '3.4.2': 'المكسرات والبذور',
  '3.4.3': 'الكاكاو والوجبات الخفيفة',
  '3.4.4': 'الشاي والقهوة والترطيب',
  '3.4.5': 'المشروبات الكحولية',
};

export const AR_DAYS_OF_WEEK = {
  1: { day: 1, label: 'الإثنين', short: 'إثنين' },
  2: { day: 2, label: 'الثلاثاء', short: 'ثلاثاء' },
  3: { day: 3, label: 'الأربعاء', short: 'أربعاء' },
  4: { day: 4, label: 'الخميس', short: 'خميس' },
  5: { day: 5, label: 'الجمعة', short: 'جمعة' },
  6: { day: 6, label: 'السبت', short: 'سبت' },
  7: { day: 7, label: 'الأحد', short: 'أحد' },
};

export const AR_DAY_NAME_MAP = {
  Monday: 'الإثنين',
  Tuesday: 'الثلاثاء',
  Wednesday: 'الأربعاء',
  Thursday: 'الخميس',
  Friday: 'الجمعة',
  Saturday: 'السبت',
  Sunday: 'الأحد',
};

export const AR_PLATE_STEPS = [
  {
    step: 1,
    titleAr: '1. الأوراق الخضراء والألياف أولاً (درع الجلوكوز)',
    examplesAr: 'الجرجير، السبانخ، الخيار، البروكلي، الفجل أو ملعقة خل التفاح قبل الوجبة.',
    rationaleAr: 'تبطئ الألياف امتصاص السكر في الأمعاء وتخفض ذروة الإنسولين بنسبة تصل إلى 45%.',
  },
  {
    step: 2,
    titleAr: '2. البروتين النقي والدهون الصحية ثانياً (إشارات الشبع)',
    examplesAr: 'السمك البري، البيض العضوي، الدجاج الحر، زيت الزيتون البكر، الأفوكادو أو جبن الماعز A2.',
    rationaleAr: 'تحفز هرمونات الشبع وتمنح استقراراً طويل الأمد للطاقة والتركيز.',
  },
  {
    step: 3,
    titleAr: '3. الكربوهيدرات المعقدة أخيراً وبحصص محسوبة',
    examplesAr: 'الكينوا، العدس، البطاطا الحلوة، التوت أو الأرز المبرد 24 ساعة في الثلاجة.',
    rationaleAr: 'تمنع ارتفاع السكر المفاجئ وتدعم الأداء البدني دون تخزين دهون حشوية.',
  },
];

export const AR_FOOD_NAMES = {
  'Wild Rocket / Arugula': 'الجرجير البري (روكا)',
  'Organic Baby Spinach & Swiss Chard': 'السبانخ العضوية الطازجة والسلق',
  'Fresh Green Asparagus': 'الهليون الأخضر الطازج',
  'Globe Artichokes': 'الخرشوف الطازج',
  'Broccoli, Cauliflower & Brussels Sprouts': 'البروكلي والقرنبيط وكرنب بروكسل',
  'Raw Grated Beetroot': 'الشمندر المبشور الطازج',
  'Persian / English Cucumbers & Radishes': 'الخيار والفجل الطازج',
  'Celery & Fresh Fennel Bulb': 'الكرفس والشمر الطازج',
  'Curly Kale, Watercress & Endive': 'الكرنب المجعد (كيل) والرشاد والهندباء',
  'Zucchini, Leeks & Okra': 'الكوسا والكراث والبامية',
  'Shiitake, Portobello & Button Mushrooms': 'فطر شيتاكي وبورتوبيلو الطازج',
  'Tomatoes, Bell Peppers & Eggplant': 'الطماطم والفلفل الرومي والباذنجان',
  'Boiled Carrots & Roasted Pumpkin (High Portion)': 'الجزر المسلوق واليقطين المشوي (بحصة معتدلة)',
  'Blueberries, Blackberries, Raspberries & Strawberries': 'التوت الأزرق والأسود والفراولة',
  'Fresh Lemon, Lime & Grapefruit': 'الليمون الطازج واللايم والجريب فروت',
  'Green Kiwi Fruit': 'الكيوي الأخضر',
  'Green Apple & Pear (Whole with Skin)': 'التفاح الأخضر والكمثرى بقشرها',
  'Fresh Pomegranate Seeds (Arils)': 'حبوب الرمان الطازج',
  'Peach, Apricot, Plum & Orange (Whole)': 'الخوخ والمشمش والبرقوق والبرتقال الكامل',
  'Ripe Banana, Mango, Pineapple, Watermelon & Grapes': 'الموز الناضج والمانجو والأناناس والبطيخ والعنب',
  'Dried Dates, Raisins, Figs & Canned Fruit in Syrup': 'التمر المجفف والزبيب والتين والفواكه المعلبة',
  'Orange Juice & Blended Fruit Smoothies': 'عصير البرتقال وعصائر الفاكهة المركزة',
  'Quinoa (Red, Black or White, Boiled)': 'الكينوا المسلوقة (حمراء أو بيضاء)',
  'Buckwheat Groats & 100% Buckwheat Crepes': 'الحنطة السوداء وكريب الحنطة النقية',
  'Whole Rolled / Steel-Cut Oats (Savory or with Eggs/Seeds)': 'الشوفان الكامل (محضر مالحاً مع البيض أو البذور)',
  'Basmati or Wild Rice (Cooked & Cooled 24h in Fridge)': 'أرز بسمتي أو بري (مطبوخ ومبرد 24 ساعة)',
  'Long-Fermented Rye or Spelt Sourdough Bread': 'خبز الجاودار أو الحنطة المخمر طويلاً (ساوردو)',
  'Freshly Cooked White Rice, White Pasta & Couscous': 'الأرز الأبيض الساخن والمعكرونة البيضاء والكسكس',
  'White Bread, Arabic Pita, Bagels & Fortified Flours': 'الخبز الأبيض والبيتا والدقيق المكرر',
  'Commercial Breakfast Cereals, Cornflakes & Sweet Granola': 'رقائق الفطور المحلاة والجرانولا التجارية',
  'Puy Green, Brown & Red Lentils': 'العدس الأخضر والبني والأحمر',
  'Steamed Edamame & Lupini Beans (Altramuces)': 'الإدامامي والترمس المملح',
  'Chickpeas & Homemade Hummus (with Tahini & EVOO)': 'الحمص البيتي بالطحينة وزيت الزيتون البكر',
  'Black Beans, White Navy Beans & Fava Beans': 'الفاصولياء السوداء والبيضاء والفول',
  'Fresh Green Peas': 'البازلاء الخضراء الطازجة',
  'Canned Baked Beans in Sweet Sauce & Ultra-Processed Soy Burgers': 'الفاصولياء المعلبة المحلاة وبرغر الصويا المصنع',
  'Konjac Root (Shirataki Noodles) & Jerusalem Artichoke (Topinambur)': 'نودلز الكونجاك (شيراتاكي) والخرشوف القدس',
  'Baked or Steamed Sweet Potato (Boniato)': 'البطاطا الحلوة المشوية أو المطهوة بالبخار',
  'Boiled Potato Cooled 24h in Fridge (Potato Salad with EVOO)': 'البطاطس المسلوقة والمبردة 24 ساعة مع زيت الزيتون',
  'Hot Mashed Potatoes & Cassava (Yuca)': 'البطاطس المهروسة الساخنة والكسافا',
  'French Fries & Bagged Potato Chips': 'البطاطس المقلية ورقائق الشيبس',
  'Fermented Goat or Sheep Kefir (A2 Casein) & Unsweetened Coconut Yogurt': 'لبن الكفير المخمر من الماعز/الغنم (A2) وزبادي جوز الهند غير المحلى',
  'Unsweetened Almond, Coconut or Hazelnut Milk (Zero Oil/Sugar)': 'حليب اللوز أو جوز الهند غير المحلى (خالي من الزيوت والسكريات)',
  'Authentic Sheep/Goat Feta, Halloumi & Manchego Curado': 'جبنة الفيتا والحلوم الأصلية من الماعز أو الغنم',
  '24-Month Aged Parmigiano Reggiano': 'جبن بارميزان معتق +24 شهراً (خالٍ تقريباً من اللاكتوز)',
  'Cow Milk, Fresh Ricotta, Mascarpone & Cream': 'حليب البقر الطازج والريكوتا والماسكاربوني والقشدة',
  'Flavored Sweet Yogurts, Condensed Milk & Ice Cream': 'الزبادي المنكه بالسكر والحليب المكثف والآيس كريم',
  'Pasture-Raised Organic Eggs (Poached, Soft-Boiled or Scrambled in EVOO)': 'البيض العضوي المرعى (مسلوق أو مطهو بزيت الزيتون)',
  'Quail Eggs & Egg Whites': 'بيض السمان وبياض البيض',
  'Eggs Deep-Fried in Sunflower / Corn Oil': 'البيض المقلي بزيوت البذور النباتية (دوار الشمس/الذرة)',
  'Organic Free-Range Chicken Breast & Thighs': 'صدور وأفخاذ الدجاج العضوي الحر',
  'Fresh Organic Turkey Breast': 'صدر الديك الرومي العضوي',
  'Lean Rabbit & Farm Quail': 'لحم الأرانب والسمان الطازج',
  'Grass-Fed Beef Tenderloin / Sirloin (1-2x/week)': 'فيليه اللحم البقري المغذى على العشب (1-2 مرة أسبوعياً)',
  'Lean Grass-Fed Lamb Chops / Skewers (1x/week)': 'ريش أو أسياخ لحم الضأن الخالية من الدهن (مرة أسبوعياً)',
  'Fatty Grain-Fed Ribeye, Pork Ribs & Bacon': 'اللحوم الدسمة كثيرة الدهون المشبعة واللحم المقدد',
  'Processed Sausages, Hot Dogs, Salami & Deli Cold Cuts with Nitrites': 'النقانق واللانشون والسلامي واللحوم المصنعة بالنتريت',
  'Wild Alaskan Salmon & Trout': 'السلمون البري والتروتة الغنية بأوميغا 3',
  'Wild Sardines, Anchovies & Mackerel (Fresh or in EVOO)': 'السردين والأنشوجة والماكريل البري بزيت الزيتون',
  'Wild Sea Bass, Sea Bream (Dorada), Hammour, Cod & Hake': 'القاروص والدنيس والهامور والقد البري',
  'Dover Sole, Turbot & Halibut': 'سمك موسى والتوربو والهلبوت',
  'Large Bluefin Tuna & Swordfish (Max 1x every 2 weeks)': 'التونة ذات الزعنفة الزرقاء وسمك أبو سيف (بحد أقصى مرة كل أسبوعين)',
  'Breaded / Battered Fried Fish & Canned Fish in Sunflower Oil': 'السمك المقلي المغطى بالبقسماط والمعلب بزيت دوار الشمس',
  'Mussels, Clams, Cockles & Oysters (Steamed with Lemon)': 'بلح البحر والمحار المطهو على البخار مع الليمون',
  'Grilled Octopus, Cuttlefish (Sepia) & Squid (Unbattered)': 'الأخطبوط والحبار المشوي بدون تغليف أو قلي',
  'Wild Prawns, Shrimp & Scallops (Sautéed in EVOO & Garlic)': 'الروبيان البري والإسكالوب بزيت الزيتون والثوم',
  'Battered Fried Calamari & Imitation Crab Sticks (Surimi)': 'الكاليماري المقلي وأصابع السلطعون المصنعة (سوريمي)',
  'Cold-Pressed Extra Virgin Olive Oil (EVOO)': 'زيت الزيتون البكر الممتاز المعصور على البارد',
  'Fresh Hass Avocado & Cold-Pressed Avocado Oil': 'الأفوكادو الطازج وزيت الأفوكادو المعصور على البارد',
  'Grass-Fed Clarified Butter (Ghee — 100% Lactose & Casein Free)': 'السمن الحيواني الصافي (خالي 100% من اللاكتوز والكازين)',
  'Extra Virgin Coconut Oil & Pure C8 MCT Oil': 'زيت جوز الهند البكر وزيت MCT C8 النقي',
  'Sunflower, Corn, Soybean, Canola & Rapeseed Oils': 'زيوت دوار الشمس والذرة والصويا والكانولا المكررة',
  'Margarine, Vegetable Shortening & Hydrogenated Palm Oil': 'السمن النباتي المهدرج والمارجرين وزيت النخيل المهدرج',
  'Turmeric + Black Pepper, Fresh Ginger & Rosemary': 'الكركم مع الفلفل الأسود والزنجبيل وإكليل الجبل',
  'True Ceylon Cinnamon, Cardamom, Cumin & Zaatar': 'القرفة السيلانية والهيل والكمون والزعتر',
  'Raw Unfiltered Apple Cider Vinegar (ACV) & Fresh Herbs (Parsley, Mint, Coriander)': 'خل التفاح العضوي غير المصفى والأعشاب الطازجة',
  'Fresh Garlic, Shallots & Chives': 'الثوم الطازج والكراث والثوم المعمر',
  'Dijon Mustard, Gluten-Free Tamari & Homemade EVOO Pesto': 'خردل ديجون وصلصة التاماري الخالية من الجلوتين والبيستو',
  'Commercial Mayonnaise (Seed Oil Base), Ketchup, BBQ & Sweet Teriyaki Sauces': 'المايونيز التجاري والكاتشب وصلصات الباربكيو المحلاة',
  '100% Pure Stevia Leaf Drops & Pure Monk Fruit Extract': 'مستخلص أوراق الستيفيا النقي 100% وفاكهة الراهب',
  'Raw Yemeni Sidr or Manuka Honey (Max 1/2 tsp pre-workout)': 'عسل السدر اليمني أو المانوكا الخام (نصف ملعقة قبل التمرين كحد أقصى)',
  'White Sugar, Brown Sugar, Cane Syrup, Agave & Maple Syrup': 'السكر الأبيض والبني وشراب الأغاف والقيقب',
  'Artificial Sweeteners: Sucralose, Aspartame, Acesulfame-K & Saccharin': 'المحليات الصناعية (سكرالوز، أسبارتام، أسيسلفام، سكارين)',
  'Raw Walnuts, Raw Mediterranean Almonds & Brazil Nuts (2/day)': 'الجوز النيء واللوز المتوسطي والجوز البرازيلي (حبتان يومياً)',
  'Raw Pumpkin Seeds (Pepitas) & Sunflower Seeds (Raw)': 'بذور اليقطين وبذور دوار الشمس النيئة',
  'Black Chia Seeds, Ground Flaxseeds & Hemp Hearts': 'بذور الشيا وبذور الكتان المطحونة وبذور القنب',
  'Raw 100% Sesame Tahini, Macadamias & Hazelnuts': 'طحينة السمسم النقية 100% والمكاديميا والبندق',
  'Raw Pistachios & Cashews (Max 1 small handful / 25g)': 'الفستق والكاجو النيء (حفنة صغيرة 25 غرام بحد أقصى)',
  'Nuts Fried in Seed Oils, Honey-Roasted Nuts & Commercial Peanut Butter': 'المكسرات المقلية أو المحمصة بالعسل وزبدة الفول السوداني التجارية',
  '85%–100% Pure Dark Chocolate (1-2 squares after lunch) & Raw Cacao Powder': 'شوكولاتة داكنة نقية 85%-100% (مربع أو اثنان بعد الغداء) والكاكاو الخام',
  'Kalamata & Green Olives in Brine, Capers & Fermented Pickles': 'زيتون كالاماتا والأخضر والكبر والمخللات المخمرة',
  'Roasted Nori Seaweed Sheets (in EVOO) & Dehydrated Veggie Crisps': 'أوراق الأعشاب البحرية (نوري) ورقائق الخضار المجففة',
  'Puffed Rice Cakes, Corn Cakes & Cinema Popcorn': 'كعك الأرز المنفوش والذرة وفشار السينما',
  'Milk Chocolate, Cookies, Croissants, Baklava & Protein Bars with Sucralose': 'شوكولاتة الحليب والبسكويت والكرواسون والبقلاوة وألواح البروتين الصناعية',
  'Mineral Water, Sparkling Water with Lemon/Mint & Electrolytes': 'المياه المعدنية والفوارة بالليمون والنعناع والإلكترولايت',
  'Japanese Matcha & Sencha Green Tea ( strictly before 12:00 PM)': 'شاي الماتشا والسينشا الأخضر (قبل 12:00 ظهراً حصراً)',
  'Chamomile, Lemon Balm (Melisa), Passionflower & Peppermint Infusions': 'شاي البابونج والمليسا والنعناع وزهرة الآلام المسائي',
  'Red Rooibos, Hibiscus (Karkadeh) & Ginger-Turmeric Herbal Teas': 'شاي الرويبوس الأحمر والكركديه والزنجبيل بالكركم',
  'Morning Organic Espresso / Arabic Coffee (Strictly 1 cup before 11:00 AM)': 'القهوة العربية أو الإسبريسو الصباحي (كوب واحد قبل 11:00 صباحاً حصراً)',
  'Afternoon Coffee (after 11 AM), Black Tea at Night & Energy Drinks': 'القهوة بعد 11 صباحاً والشاي الأسود ليلاً ومشروبات الطاقة',
  'Soft Drinks, Diet Colas (Aspartame) & Commercial Oat Milk Lattes': 'المشروبات الغازية والدايت ولاتيه الشوفان التجاري',
  'Dry Red Wine (Pinot Noir / Rioja — Max 1 glass on special occasions with food)': 'النبيذ الأحمر الجاف (كحد أقصى كأس واحد في المناسبات مع الطعام)',
  'Beer (Alcoholic & High-Maltose 0.0 Beer) & Sweet Cider': 'البيرة العادية والخالية من الكحول عالية المالتوز والسيدر الحلو',
  'Distilled Spirits (Vodka, Gin, Whisky, Rum) & Sweet Cocktails': 'المشروبات الروحية المقطرة والكوكتيلات المحلاة',
  'Watercress & Baby Bok Choy': 'الجرجير المائي وبوك تشوي الصغير',
  'Curly Kale & Fennel Bulb': 'الكرنب المجعد (كيل) والشمر',
  'Fresh Guava & Green Papaya (Digestive Enzymes)': 'الجوافة الطازجة والبابايا الخضراء (إنزيمات هاضمة)',
  'Instant Noodles & Refined Semolina': 'النودلز سريعة التحضير والسميد المكرر',
  'Red Kidney Beans & Pinto Beans (Soaked & Pressure-Cooked)': 'الفاصولياء الحمراء وفاصولياء بينتو (منقوعة ومطهوة بالضغط)',
  'Jerusalem Artichoke / Topinambur (Inulin-Rich Root)': 'قلقاس القدس / الطرطوفة الغنية بالإينولين',
  'Organic Duck Eggs (Rich in Vitamin B12 & Choline)': 'بيض البط العضوي (غني بفيتامين B12 والكولين)',
  'Wild Arabian Hamour / Grouper & Red Snapper (Baked/Grilled)': 'سمك الهامور العربي البري والحمرا المشوي',
  'Atlantic Sea Scallops & Razor Clams (Pan-Seared in EVOO)': 'الإسكالوب البحري والمحار المطهو بزيت الزيتون البكر',
  "Fresh Rosemary, Oregano, Sumac & Pure Za'atar (Salt-Free)": 'إكليل الجبل والأوريجانو والسماق والزعتر النقي',
  'Fresh Rosemary, Oregano, Sumac & Pure Za\\\'atar (Salt-Free)': 'إكليل الجبل والأوريجانو والسماق والزعتر النقي',
  'Pure Monk Fruit Extract (Luo Han Guo)': 'مستخلص فاكهة الراهب النقي 100%',
  'Lupini Beans / Altramuces in Brine (Savory Snack)': 'الترمس المملح الطبيعي (وجبة خفيفة صحية)',
};

const AR_FOOD_BASE_INDEX = (() => {
  const map = new Map();
  for (const [k, v] of Object.entries(AR_FOOD_NAMES)) {
    const base = k.split(' (')[0].trim().toLowerCase();
    if (base && !map.has(base)) map.set(base, v.split(' (')[0].trim());
  }
  return map;
})();

export function translateFoodNameAr(nameEn = '') {
  if (!nameEn) return '';
  let raw = String(nameEn).replace(/\\'/g, "'").trim();

  // Strip grocery tier prefix tags like "[Superfood] " or "[Moderate] "
  let prefixAr = '';
  const tagMatch = raw.match(/^\[(Superfood|Moderate|Avoid|Green|Amber|Red)\]\s*/i);
  if (tagMatch) {
    const tag = tagMatch[1].toLowerCase();
    if (tag === 'moderate' || tag === 'amber') prefixAr = 'باعتدال: ';
    else if (tag === 'avoid' || tag === 'red') prefixAr = 'تجنب: ';
    raw = raw.slice(tagMatch[0].length).trim();
  }

  let translated = AR_FOOD_NAMES[raw];
  if (!translated) {
    const lowerBase = raw.split(' (')[0].trim().toLowerCase();
    translated = AR_FOOD_BASE_INDEX.get(lowerBase);
    if (!translated && lowerBase.length >= 6) {
      for (const [baseKey, val] of AR_FOOD_BASE_INDEX.entries()) {
        if (baseKey.startsWith(lowerBase) || lowerBase.startsWith(baseKey)) {
          translated = val;
          break;
        }
      }
    }
  }

  const finalName = translated || raw;
  return prefixAr ? `${prefixAr}${finalName}` : finalName;
}

export function translateGroceryCategoryAr(categoryEn = '') {
  const s = String(categoryEn || '');
  if (/CARBO/i.test(s)) return '1. الكربوهيدرات الذكية · الخضار والتوت والكينوا والعدس';
  if (/PROTEIN/i.test(s)) return '2. البروتينات النقية · الأسماك البرية والدواجن والبيض وألبان A2';
  if (/LIPID/i.test(s)) return '3. الدهون الصحية · زيت الزيتون والأفوكادو والسمن والتوابل';
  if (/EXTRA/i.test(s)) return '4. الإضافات الذكية · المكسرات والبذور والكاكاو والشاي والستيفيا';
  return s;
}

export function translateRiskLevelAr(riskLevel = '') {
  const u = String(riskLevel || '').toUpperCase();
  if (u.includes('SAFETY')) return 'تنبيه أمان';
  if (u.includes('HIGH')) return 'أولوية قصوى';
  if (u.includes('MODERATE')) return 'أولوية متوسطة';
  if (u.includes('ACTIONABLE')) return 'قابل للتحسين';
  if (u.includes('PROTECTIVE') || u.includes('OPTIMAL') || u.includes('LOW')) return 'مثالي';
  return riskLevel;
}

const AR_API_RULES = [
  [/probiotic/i, 'سلالات بروبيوتيك معتمدة (LGG + BB-12)'],
  [/methylfolate|5-mthf|folate/i, 'فولات ميثيلي نشط (L-5-MTHF)'],
  [/riboflavin|\bb2\b/i, 'ريبوفلافين (فيتامين B2)'],
  [/methylcobalamin|\bb12\b/i, 'ميثيل كوبالامين (فيتامين B12 النشط)'],
  [/pyridoxal|p-5-p|\bp5p\b|\bb6\b/i, 'بيريدوكسال-5-فوسفات (فيتامين B6 النشط)'],
  [/vitamin\s*d3|cholecalciferol/i, 'فيتامين D3 (كوليكالسيفيرول)'],
  [/vitamin\s*k2|mk-7/i, 'فيتامين K2 (MK-7)'],
  [/magnesium/i, 'مغنيسيوم بيسغليسينات عالي الامتصاص'],
  [/theanine/i, 'إل-ثيانين (L-Theanine)'],
  [/omega-?3|epa|dha/i, 'أوميغا-3 النقي (EPA + DHA)'],
  [/zinc/i, 'زنك بيسغليسينات'],
  [/vitamin\s*c|ascorb/i, 'فيتامين C الطبيعي'],
  [/coq10|ubiquinol/i, 'كوإنزيم Q10 (يوبيكوينول)'],
  [/curcumin|turmeric/i, 'كركمين عالي التوافر الحيوي'],
  [/berberine/i, 'بربرين نقي'],
  [/iron/i, 'حديد لطيف على المعدة'],
];

export function translateApiNameAr(apiEn = '') {
  const s = String(apiEn || '').trim();
  for (const [re, ar] of AR_API_RULES) {
    if (re.test(s)) return ar;
  }
  return s;
}

export function compactClinicalDoseAr(doseStr = '') {
  const s = String(doseStr || '').trim();
  if (!s) return '';
  const m = s.match(/(\d[\d.,\s-]*\s*(?:Billion\s*CFU|B\s*CFU|IU|µg|mcg|mg|g))/i);
  if (m) {
    return m[1].replace(/Billion\s*CFU/i, 'مليار CFU').replace(/\s+/g, ' ').trim();
  }
  return s.split('(')[0].trim();
}

export function translateDietTitleAr(dietId, fallbackTitle) {
  return AR_DIET_TITLES[dietId] || fallbackTitle || '';
}

export function translateTierLabelAr(label = '') {
  return AR_TIER_LABELS[label] || label;
}
