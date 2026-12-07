/**
 * ================================================================================================
 * 👑 استمبة منيو المطاعم الذكية | Smart Restaurant Menu Template
 * ملف الإعدادات والبيانات الرئيسي: config.js
 * ================================================================================================
 * 
 * 💡 كيفية استخدام هذا الملف لتخصيص المنيو لأي مطعم جديد:
 * ------------------------------------------------------------------------------------------------
 * 1. لتغيير بيانات المطعم: عدّل قسم (restaurant) بالأسفل (الاسم، الشعار، أرقام الهاتف، الواتساب).
 * 2. لتغيير العملة: عدّل (currency) مثلاً إلى: "ج.م" أو "ر.س" أو "د.إ" أو "$".
 * 3. لتغيير مواعيد العمل: عدّل قسم (schedule).
 * 4. لإضافة قسم جديد (Category): أضف عنصراً جديداً في مصفوفة (categories).
 * 5. لإضافة وجبة/صنف جديد: أضف عنصراً جديداً في مصفوفة (menuItems).
 * 6. لتعطيل صنف نفدت كميته: اجعل (isAvailable: false).
 * ================================================================================================
 */

const RESTAURANT_CONFIG = {
  // ==========================================================================
  // 1. البيانات الأساسية للمطعم (Restaurant Basic Information)
  // ==========================================================================
  restaurant: {
    // اسم المطعم باللغتين العربية والإنجليزية
    name: "زنجر كينج",
    nameEn: "Zinger King",

    // الشعار والوصف المختصر (يظهر تحت الاسم في أعلى الصفحة)
    tagline: "ZINGER KING • أصل القرمشة والزنجر 👑",

    // نبذة عن المطعم (تظهر في تذييل الصفحة Footer)
    description: "مطعم زنجر كينج - روّاد القرمشة الذهبية وساندوتشات الزنجر الحارة والباردة، نقدم لكم يومياً دجاج طازج بأعلى معايير الجودة وتتبيلات ملوكية خاصة.",

    // العملة المستخدمة في المنيو (مثال: "ج.م"، "ر.س"، "د.إ"، "د.ك"، "$")
    currency: "ج.م",
    currencyFull: "جنيه مصري",

    // شعار / لوجو المطعم:
    // - إذا كان لديك صورة: ضع type: "image" و مسار الصورة في imageUrl (مثال: "images/logo.png")
    // - إذا أردت أيقونة SVG متوهجة: ضع type: "svg"
    logo: {
      type: "image", // خيارات: "image" أو "svg"
      imageUrl: "images/logo.png", // مسار أو رابط صورة الشعار
      fallbackSvg: `<svg class="flame-svg" viewBox="0 0 24 24" fill="currentColor" width="36" height="36" style="width: 36px; height: 36px; display: block;"><path d="M5 16L3 5L8.5 10L12 4L15.5 10L21 5L19 16H5ZM19 19C19 19.55 18.55 20 18 20H6C5.45 20 5 19.55 5 19V17H19V19Z"/></svg>`
    },

    // شريط الإعلان العلوي (Top Announcement Bar)
    announcement: {
      enabled: true,
      openText: "المطعم مفتوح الآن لاستقبال طلباتكم 🟢",
      closedText: "المطعم مغلق الآن 🔴 (نستقبلكم يومياً من 11 ص إلى 3 ص)"
    },

    // مواعيد وساعات العمل الرسمية
    schedule: {
      displayHours: "يومياً من 11:00 ص حتى 3:00 ص",
      openHour: 11,       // ساعة الفتح بتوقيت 24 ساعة (11 تعني 11:00 صباحاً)
      closeHour: 3,       // ساعة الإغلاق (3 تعني 3:00 فجراً بعد منتصف الليل)
      isOvernight: true   // اجعلها true إذا كان المطعم يغلق بعد منتصف الليل (فجراً)
    },

    // معلومات الاتصال والتواصل الاجتماعي
    contact: {
      // رقم الواتساب المخصص لاستقبال الطلبات (بالصيغة الدولية بدون + وبدون أصفار إضافية)
      // مثال لمصر: 201030104997 | مثال للسعودية: 9665xxxxxxxx
      whatsappOrderNumber: "201030104997",
      whatsappDisplay: "01030104997", // الرقم كما يظهر للعملاء

      // رابط صفحة الفيسبوك الرسمية (اتركه فارغاً "" إذا لم يكن متوفراً)
      facebookUrl: "https://www.facebook.com/share/1C2rnMrFho/",

      // رابط إنستجرام (اختياري)
      instagramUrl: "",

      // أرقام الهواتف والخطوط الساخنة للاتصال المباشر
      phoneNumbers: [
        { label: "الخط الساخن 1", number: "01122268081", icon: "fa-solid fa-phone" },
        { label: "الخط الساخن 2", number: "01122268180", icon: "fa-solid fa-phone" },
        { label: "الخط الساخن 3", number: "01122268070", icon: "fa-solid fa-phone" }
      ]
    },

    // نصوص أسفل الصفحة (Footer)
    footer: {
      copyright: "© 2026 مطعم زنجر كينج (Zinger King). جميع الحقوق محفوظة.",
      credits: "صُممت القائمة بتجربة مستخدم عصرية وسريعة ⚡"
    }
  },

  // ==========================================================================
  // 2. وسائل وطرق الدفع المتاحة (Payment Methods)
  // ==========================================================================
  // يمكنك إضافة أو حذف أو تعديل طرق الدفع بحسب رغبة المطعم
  paymentMethods: [
    {
      id: "instapay",
      name: "انستا باي (InstaPay)",
      icon: "fa-solid fa-bolt",
      badgeClass: "instapay-badge"
    },
    {
      id: "vodafone",
      name: "فودافون كاش",
      icon: "fa-solid fa-mobile-screen-button",
      badgeClass: "vodafone-badge"
    },
    {
      id: "cash",
      name: "نقداً عند الاستلام",
      icon: "fa-solid fa-money-bill-wave",
      badgeClass: "cash-badge"
    }
  ],

  // ==========================================================================
  // 3. خيارات استلام الطلب والتوصيل (Order Delivery & Pickup Options)
  // ==========================================================================
  orderOptions: {
    allowDelivery: true, // هل يقدم المطعم خدمة التوصيل (دليفري)؟
    allowPickup: true,   // هل يقدم المطعم استلام من الفرع (تيك أواي)؟
    defaultType: "delivery", // الاختيار الافتراضي: "delivery" أو "pickup"
    pickupTimes: [
      "خلال 15-20 دقيقة",
      "خلال 20-30 دقيقة",
      "خلال 30-45 دقيقة",
      "خلال ساعة"
    ]
  },

  // ==========================================================================
  // 4. فلاتر التصفية السريعة (Quick Dietary / Feature Filters)
  // ==========================================================================
  // الفلاتر التي تظهر تحت شريط البحث لتسهيل وصول العميل للأصناف
  quickFilters: [
    { id: "all", name: "الكل", icon: "" },
    { id: "bestseller", name: "الأكثر طلباً ⭐", icon: "fa-solid fa-star" },
    { id: "spicy", name: "حار نار 🌶️", icon: "fa-solid fa-pepper-hot" },
    { id: "family", name: "عائلية 👨‍👩‍👧‍👦", icon: "fa-solid fa-users" },
    { id: "new", name: "جديد ✨", icon: "fa-solid fa-sparkles" }
  ],

  // ==========================================================================
  // 5. أقسام وتصنيفات المنيو (Menu Categories)
  // ==========================================================================
  // كل تصنيف يجب أن يحتوي على:
  // - id: معرّف فريد بالإنجليزية بدون مسافات (مثال: "burger", "pizza", "drinks")
  // - name: الاسم الظاهر بالعربية
  // - image: رابط صورة مصغرة للتصنيف (تظهر في الزر وفي رأس القسم)
  // - icon: أيقونة FontAwesome (اختيارية)
  categories: [
    {
      id: "all",
      name: "جميع الأصناف",
      image: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=200&q=80",
      icon: "fa-solid fa-layer-group"
    },
    {
      id: "zinger",
      name: "ساندوتشات الزنجر",
      image: "https://images.unsplash.com/photo-1625813506062-0aeb1d7a094b?auto=format&fit=crop&w=200&q=80",
      icon: "fa-solid fa-burger"
    },
    {
      id: "meals",
      name: "وجبات الفرايد تشيكن",
      image: "https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=200&q=80",
      icon: "fa-solid fa-drumstick-bite"
    },
    {
      id: "appetizers",
      name: "الريزو والمقبلات",
      image: "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=200&q=80",
      icon: "fa-solid fa-bowl-food"
    },
    {
      id: "drinks",
      name: "المشروبات والصودا",
      image: "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=200&q=80",
      icon: "fa-solid fa-glass-water"
    },
    {
      id: "desserts",
      name: "الحلويات",
      image: "https://images.unsplash.com/photo-1606890737304-57a1ca8a5b62?auto=format&fit=crop&w=200&q=80",
      icon: "fa-solid fa-ice-cream"
    }
  ],

  // ==========================================================================
  // 6. قائمة الأصناف والوجبات (Menu Products / Items)
  // ==========================================================================
  // حقول كل وجبة / صنف:
  // - id: معرّف فريد للصنف
  // - name: اسم الصنف بالعربية
  // - nameEn: اسم الصنف بالإنجليزية (يظهر في نافذة التفاصيل)
  // - category: معرّف القسم التابع له (يجب أن يطابق أحد معرّفات categories أعلاه)
  // - price: السعر رقماً
  // - image: رابط أو مسار صورة الوجبة
  // - description: وصف الوجبة والمكونات (يظهر عند الضغط على الصنف)
  // - calories: السعرات الحرارية التقريبية (أو رقم 0 إذا لم ترغب بعرضها)
  // - prepTime: وقت التجهيز (مثال: "10-12 دقيقة")
  // - tags: مصفوفة وسوم لتصفية الصنف، خيارات: ["bestseller", "spicy", "family", "new"]
  // - isAvailable: حالة توفر الصنف (true = متوفر | false = نفدت الكمية)
  menuItems: [
    // ------------------------------------------------------------------------
    // 🍔 1. ساندوتشات الزنجر (Zinger Sandwiches)
    // ------------------------------------------------------------------------
    {
      id: "z1",
      name: "سوبر زنجر كينج الحار",
      nameEn: "Super Zinger King",
      category: "zinger",
      price: 95,
      hasSizes: true,
      sizes: [
        { name: "ساندوتش سنجل (فردي)", price: 95, calories: 780 },
        { name: "كومبو (بطاطس وكانز بيبسي)", price: 135, calories: 1090 },
        { name: "سوبر دبل (قطعتان زنجر)", price: 165, calories: 1380 }
      ],
      calories: 780,
      prepTime: "10-12 دقيقة",
      image: "https://images.unsplash.com/photo-1625813506062-0aeb1d7a094b?auto=format&fit=crop&w=800&q=80",
      description: "قطعتان من صدور الدجاج المقرمشة بتتبيلة الزنجر الحارة الملكية، جبنة شيدر سائلة، كول سلو فريش، خس مقرمش، وصوص مايتي كينج في خبز بريوش فاخر.",
      tags: ["bestseller", "spicy"],
      isAvailable: true
    },
    {
      id: "z2",
      name: "ساندوتش زنجر رانش كرانش",
      nameEn: "Zinger Ranch Crunch",
      category: "zinger",
      price: 105,
      calories: 740,
      prepTime: "10-12 دقيقة",
      image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80",
      description: "فيليه دجاج كريسبي مقرمش مع شرائح الرومي المدخن، صوص الرانش الغني، خيار مخلل، وجبنة شيدر ذائبة وخس طازج.",
      tags: ["bestseller"],
      isAvailable: true
    },
    {
      id: "z3",
      name: "تاور زنجر العملاق",
      nameEn: "Giant Tower Zinger",
      category: "zinger",
      price: 120,
      calories: 890,
      prepTime: "12-15 دقيقة",
      image: "https://images.unsplash.com/photo-1586190848861-99aa4a171e90?auto=format&fit=crop&w=800&q=80",
      description: "برج الزنجر الأسطوري: صدر دجاج زنجر مقرمش + قرص بطاطس هاش براون ذهبي مقرمش + شريحتا شيدر مع صوص المايونيز والفلفل الأسود.",
      tags: ["new"],
      isAvailable: true
    },
    {
      id: "z4",
      name: "كلاسيك زنجر ساندوتش",
      nameEn: "Classic Zinger Sandwich",
      category: "zinger",
      price: 75,
      calories: 620,
      prepTime: "8-10 دقائق",
      image: "https://images.unsplash.com/photo-1572802419224-296b0aeee0d9?auto=format&fit=crop&w=800&q=80",
      description: "الساندوتش الكلاسيكي المفضل: صدر دجاج زنجر متبل ومقلي بعناية حتى القرمشة الذهبية، مايونيز، خس طازج في خبز السمسم المحمص.",
      tags: ["bestseller"],
      isAvailable: true
    },
    {
      id: "z5",
      name: "تشيزي زنجر لافا",
      nameEn: "Cheesy Zinger Lava",
      category: "zinger",
      price: 115,
      calories: 860,
      prepTime: "12 دقيقة",
      image: "https://images.unsplash.com/photo-1553979459-d2229ba7433b?auto=format&fit=crop&w=800&q=80",
      description: "غرقان بصوص الجبنة الشيدر والموزاريلا السايحة مع قطعة زنجر كرانشي عملاقة وهالبينو حار وبصل مكرمل.",
      tags: ["spicy", "new"],
      isAvailable: true
    },
    {
      id: "z6",
      name: "سموكي باربكيو زنجر",
      nameEn: "Smoky BBQ Zinger",
      category: "zinger",
      price: 110,
      calories: 790,
      prepTime: "10 دقائق",
      image: "https://images.unsplash.com/photo-1520072959219-c595dc870360?auto=format&fit=crop&w=800&q=80",
      description: "قطعة زنجر كريسبي مع صوص الباربكيو المدخن، حلقات بصل مقرمشة، شرائح بيف بيكون وجبنة شيدر أمريكية.",
      tags: [],
      isAvailable: true
    },

    // ------------------------------------------------------------------------
    // 🍗 2. وجبات الفرايد تشيكن والكومبو (Fried Chicken Meals)
    // ------------------------------------------------------------------------
    {
      id: "m1",
      name: "وجبة زنجر كينج بوكس",
      nameEn: "Zinger King Broast Box",
      category: "meals",
      price: 165,
      hasSizes: true,
      sizes: [
        { name: "بوكس 3 قطع (فردي)", price: 165, calories: 980 },
        { name: "بوكس 5 قطع (كبير)", price: 245, calories: 1450 },
        { name: "بوكس 9 قطع عائلي", price: 395, calories: 2850 }
      ],
      calories: 980,
      prepTime: "12-15 دقيقة",
      image: "https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=800&q=80",
      description: "قطع دجاج بروستد ذهبي مقرمش (عادي أو سبايسي) + بطاطس مقلية ذهبية + أرز ريزو كينج + كول سلو فريش + صوص ثومية وخبز طازج.",
      tags: ["bestseller"],
      isAvailable: true
    },
    {
      id: "m2",
      name: "وجبة الدجاج العائلية الملكية (9 قطع)",
      nameEn: "Royal Family Feast 9 Pcs",
      category: "meals",
      price: 395,
      calories: 2850,
      prepTime: "18-22 دقيقة",
      image: "https://images.unsplash.com/photo-1569058242253-92a9c755a0ec?auto=format&fit=crop&w=800&q=80",
      description: "9 قطع دجاج مقرمش طازج متبل بالخلطة السرية + بطاطس عائلية لارج + 3 كول سلو كبير + 4 صوصات متنوعة + لتر بيبسي و4 خبز بريوش.",
      tags: ["family", "bestseller"],
      isAvailable: true
    },
    {
      id: "m3",
      name: "وجبة الدبل كينج بوكس (2 قطعة)",
      nameEn: "Double King Box 2 Pcs",
      category: "meals",
      price: 130,
      calories: 780,
      prepTime: "10-12 دقيقة",
      image: "https://images.unsplash.com/photo-1513639776629-7b61b0ac49cb?auto=format&fit=crop&w=800&q=80",
      description: "قطعتان من صدور وأوراك الدجاج المقرمش بتتبيلة زنجر اللذيذة + بطاطس مقلية + سلطة كول سلو صغيرة + صوص زنجر وخبز.",
      tags: [],
      isAvailable: true
    },
    {
      id: "m4",
      name: "وجبة كرسبي تشيكن ستربس (5 قطع)",
      nameEn: "Crispy Chicken Strips 5 Pcs",
      category: "meals",
      price: 145,
      calories: 720,
      prepTime: "10 دقائق",
      image: "https://images.unsplash.com/photo-1562967914-608f82629710?auto=format&fit=crop&w=800&q=80",
      description: "5 أصابع من صدور الدجاج الفيليه المقرمشة بدون عظم مع البطاطس المقلية، أرز ريزو صغير، صوص العسل والخردل وصوص الشيدر.",
      tags: ["bestseller"],
      isAvailable: true
    },
    {
      id: "m5",
      name: "وجبة الميجا العائلية العملاقة (15 قطعة)",
      nameEn: "Mega Family Feast 15 Pcs",
      category: "meals",
      price: 590,
      calories: 4200,
      prepTime: "25 دقيقة",
      image: "https://images.unsplash.com/photo-1527477321005-4d45d724b8c4?auto=format&fit=crop&w=800&q=80",
      description: "وليمة عائلية تكفي 5-6 أفراد: 15 قطعة دجاج كرانشي + 2 باكت بطاطس لارج + 5 أطباق أرز ريزو + 5 سلطات كول سلو + 2 لتر كوكاكولا و6 خبز.",
      tags: ["family", "new"],
      isAvailable: true
    },

    // ------------------------------------------------------------------------
    // 🍟 3. الريزو والمقبلات والبطاطس (Appetizers & Sides)
    // ------------------------------------------------------------------------
    {
      id: "a1",
      name: "أرز ريزو بقطع الزنجر المقرمش",
      nameEn: "Zinger Rizo Rice",
      category: "appetizers",
      price: 60,
      calories: 520,
      prepTime: "5-7 دقائق",
      image: "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=800&q=80",
      description: "أرز أصفر متبل ببهارات كينج الخاصة، مغطى بقطع دجاج الزنجر الحار والمقرمش مع صوص الريزو الشهير الحلو والحار (سويت أند تشيلي).",
      tags: ["bestseller", "spicy"],
      isAvailable: true
    },
    {
      id: "a2",
      name: "أرز ريزو سادة كينج",
      nameEn: "King Plain Rizo",
      category: "appetizers",
      price: 35,
      calories: 340,
      prepTime: "3 دقائق",
      image: "https://images.unsplash.com/photo-1536304929831-ee1ca9d44906?auto=format&fit=crop&w=800&q=80",
      description: "طبق أرز ريزو بنكهة التوابل الشرقية الغنية وصوص الباربكيو الخفيف.",
      tags: [],
      isAvailable: true
    },
    {
      id: "a3",
      name: "بطاطس تشيزي لافا بالهالبينو",
      nameEn: "Cheesy Jalapeno Lava Fries",
      category: "appetizers",
      price: 55,
      calories: 610,
      prepTime: "5 دقائق",
      image: "https://images.unsplash.com/photo-1585109649139-366815a0d713?auto=format&fit=crop&w=800&q=80",
      description: "بطاطس ذهبية مقلية مغطاة بصوص الجبنة الشيدر الساخنة الذائبة وقطع فلفل هالبينو مخلل حار ورشة بهارات زنجر.",
      tags: ["spicy"],
      isAvailable: true
    },
    {
      id: "a4",
      name: "بطاطس فارم فرايز مقلية ذهبية",
      nameEn: "Crispy French Fries",
      category: "appetizers",
      price: 30,
      calories: 380,
      prepTime: "4 دقائق",
      image: "https://images.unsplash.com/photo-1576107232684-1279f3908594?auto=format&fit=crop&w=800&q=80",
      description: "أصابع بطاطس مقلية مقرمشة من الخارج وهشة ولذيذة من الداخل متبلة بملح خفيف.",
      tags: [],
      isAvailable: true
    },
    {
      id: "a5",
      name: "سلطة كول سلو طازجة",
      nameEn: "Fresh Coleslaw Salad",
      category: "appetizers",
      price: 25,
      calories: 190,
      prepTime: "فوري",
      image: "https://images.unsplash.com/photo-1625944230945-1744a4603953?auto=format&fit=crop&w=800&q=80",
      description: "كرنب وجزر مبشور طازج ومخلوط بالدريسنج الكريمي الغني بالعسل والمايونيز البارد والمنعش.",
      tags: ["bestseller"],
      isAvailable: true
    },

    // ------------------------------------------------------------------------
    // 🥤 4. المشروبات والصودا (Drinks & Beverages)
    // ------------------------------------------------------------------------
    {
      id: "d1",
      name: "بيبسي كولا مثلج (علبة كانز)",
      nameEn: "Pepsi Cola Can 330ml",
      category: "drinks",
      price: 20,
      calories: 140,
      prepTime: "فوري",
      image: "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=800&q=80",
      description: "مشروب بيبسي صودا غازي منعش يقدم بارداً ومثلجاً لمرافقة وجبات الزنجر المقرمشة.",
      tags: [],
      isAvailable: true
    },
    {
      id: "d2",
      name: "سفن أب ليمون منعش (كانز)",
      nameEn: "7Up Lemon Can 330ml",
      category: "drinks",
      price: 20,
      calories: 130,
      prepTime: "فوري",
      image: "https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=800&q=80",
      description: "مشروب صودا شفاف بطعم الليمون الطبيعي المنعش، خالي من الكافيين ويقدم مثلجاً.",
      tags: [],
      isAvailable: true
    },
    {
      id: "d3",
      name: "مياه معدنية طبيعية نقية",
      nameEn: "Natural Mineral Water",
      category: "drinks",
      price: 10,
      calories: 0,
      prepTime: "فوري",
      image: "https://images.unsplash.com/photo-1548839140-29a749e1bc4e?auto=format&fit=crop&w=800&q=80",
      description: "زجاجة مياه معدنية نقية سعة 600 مل باردة ومنعشة.",
      tags: [],
      isAvailable: true
    },

    // ------------------------------------------------------------------------
    // 🍰 5. الحلويات (Desserts)
    // ------------------------------------------------------------------------
    {
      id: "ds1",
      name: "مولتن كيك الشوكولاتة الذائبة",
      nameEn: "Molten Chocolate Lava Cake",
      category: "desserts",
      price: 65,
      calories: 590,
      prepTime: "5 دقائق",
      image: "https://images.unsplash.com/photo-1606890737304-57a1ca8a5b62?auto=format&fit=crop&w=800&q=80",
      description: "كيكة شوكولاتة دافئة بحشوة الشوكولاتة الذائبة التي تتدفق فور فتحها، تقدم ساخنة وشهية.",
      tags: ["bestseller"],
      isAvailable: true
    },
    {
      id: "ds2",
      name: "كوكيز الشوكولاتة الساخنة",
      nameEn: "Warm Chocolate Chip Cookie",
      category: "desserts",
      price: 35,
      calories: 440,
      prepTime: "5 دقائق",
      image: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=800&q=80",
      description: "قطعة كوكيز طازجة بحبيبات الشوكولاتة، مخبوزة حتى القوام المثالي المقرمش من الأطراف والهش من الداخل.",
      tags: [],
      isAvailable: true
    }
  ],

  // ==========================================================================
  // 7. إعدادات المظهر والـ Theme (Themes & Styling)
  // ==========================================================================
  theme: {
    activeThemeId: "royal-zinger",
    primaryColor: "#ff5722",
    secondaryColor: "#ff8a00",
    bgBody: "#0f0f14",
    bgSurface: "#171720",
    bgCard: "#1f1f2a",
    textColor: "#f3f4f6",
    borderRadius: "14px",
    isLight: false
  }
};

// إتاحة الكائن عالمياً في النافذة (Window Object) لدعم كافة المتصفحات والبيئات
if (typeof window !== "undefined") {
  window.RESTAURANT_CONFIG = RESTAURANT_CONFIG;
}
