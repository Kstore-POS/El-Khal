/**
 * ================================================================================================
 * 👑 استمبة منيو المطاعم الذكية | Smart Restaurant Menu Template
 * ملف التحكم التفاعلي الرئيسي: app.js
 * ================================================================================================
 * يقرأ هذا الملف كافة البيانات من (config.js) ويقوم بتوليد واجهة المنيو بالكامل ديناميكياً:
 * - الهيدر والشعار واسم المطعم ومواعيد العمل وأزرار التواصل.
 * - نافذة أرقام الهواتف والخط الساخن.
 * - شريط الفلاتر السريعة.
 * - شبكة أزرار التصنيفات مع الصور والعدادات التلقائية.
 * - بطاقات الأصناف المستطيلة المدمجة مع دعم حالة التوفر (متوفر / نفدت الكمية).
 * - تفاصيل تذييل الصفحة (Footer) وطرق الدفع المعتمدة وحقوق النشر.
 * - سلة الطلبات التفاعلية والتصدير الفوري للطلب عبر واتساب بالعملة المحددة.
 * ================================================================================================
 */

// ==========================================================================
// 1. استدعاء ملف الإعدادات والبيانات (Load Configuration)
// يدعم القراءة المباشرة من التخزين المحلي (localStorage) للوحة التحكم أو ملف config.js
// ==========================================================================
function loadActiveConfig() {
  try {
    const localSaved = localStorage.getItem("restaurant_custom_config");
    if (localSaved) {
      const parsed = JSON.parse(localSaved);
      if (parsed && parsed.restaurant && parsed.menuItems) {
        return parsed;
      }
    }
  } catch (e) {
    console.warn("تعذر قراءة الإعدادات المخصصة من localStorage:", e);
  }
  return (typeof window !== "undefined" && window.RESTAURANT_CONFIG) 
    ? window.RESTAURANT_CONFIG 
    : (typeof RESTAURANT_CONFIG !== "undefined" ? RESTAURANT_CONFIG : null);
}

let CONFIG = null;
let RESTAURANT = null;
let SCHEDULE_CONFIG = null;
let CURRENCY = "ج.م";
let CURRENCY_FULL = "جنيه مصري";
let menuData = [];
let CATEGORIES = [];
let categoryNames = {};

function refreshConfigState() {
  CONFIG = loadActiveConfig();

  // التأكد من توفر البيانات الأساسية أو تطبيق قيم افتراضية محايدة آمنة بدون بيانات مطعم سابق
  RESTAURANT = (CONFIG && CONFIG.restaurant) ? CONFIG.restaurant : {
    name: "اسم المطعم",
    nameEn: "Restaurant Name",
    tagline: "أشهى المأكولات والوجبات الطازجة 👑",
    description: "أهلاً بكم في مطعمنا، يسعدنا تقديم أفضل وأشهى الوجبات.",
    currency: "ج.م",
    currencyFull: "جنيه مصري",
    logo: { type: "svg", fallbackSvg: `<svg viewBox="0 0 24 24" fill="currentColor" width="36" height="36"><path d="M5 16L3 5L8.5 10L12 4L15.5 10L21 5L19 16H5ZM19 19C19 19.55 18.55 20 18 20H6C5.45 20 5 19.55 5 19V17H19V19Z"/></svg>` },
    announcement: { enabled: true, openText: "المطعم مفتوح الآن لاستقبال طلباتكم 🟢", closedText: "المطعم مغلق الآن 🔴" },
    schedule: { displayHours: "يومياً من 11:00 ص حتى 3:00 ص", openHour: 11, closeHour: 3, isOvernight: true },
    contact: { whatsappOrderNumber: "", whatsappDisplay: "", facebookUrl: "", instagramUrl: "", phoneNumbers: [] },
    footer: { copyright: `© ${new Date().getFullYear()} جميع الحقوق محفوظة.`, credits: "منيو تفاعلي ذكي ⚡" }
  };

  if (!RESTAURANT.contact) RESTAURANT.contact = { whatsappOrderNumber: "", whatsappDisplay: "", phoneNumbers: [] };
  if (!RESTAURANT.schedule) RESTAURANT.schedule = { displayHours: "", openHour: 11, closeHour: 3, isOvernight: true };
  if (!RESTAURANT.logo) RESTAURANT.logo = { type: "svg" };

  SCHEDULE_CONFIG = RESTAURANT.schedule;
  CURRENCY = RESTAURANT.currency || "ج.م";
  CURRENCY_FULL = RESTAURANT.currencyFull || "جنيه مصري";
  menuData = (CONFIG && Array.isArray(CONFIG.menuItems)) ? CONFIG.menuItems : [];
  CATEGORIES = (CONFIG && Array.isArray(CONFIG.categories) && CONFIG.categories.length > 0) ? CONFIG.categories : [
    { id: "all", name: "جميع الأصناف", image: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=200&q=80" }
  ];

  // إنشاء خريطة أسماء الأقسام بالعربية ديناميكياً
  categoryNames = {};
  CATEGORIES.forEach(cat => {
    categoryNames[cat.id] = cat.name;
  });
}

refreshConfigState();

// ==========================================================================
// 2. حالة التطبيق اللحظية (Application State)
// ==========================================================================
const state = {
  currentCategory: "all",
  searchQuery: "",
  activeDietFilter: "all",
  sortBy: "default",
  cart: [],
  orderType: (CONFIG && CONFIG.orderOptions && CONFIG.orderOptions.defaultType) ? CONFIG.orderOptions.defaultType : "delivery",
  paymentMethod: (CONFIG && CONFIG.paymentMethods && CONFIG.paymentMethods.length > 0) ? CONFIG.paymentMethods[0].name : "نقداً عند الاستلام",
  pickupTime: (CONFIG && CONFIG.orderOptions && CONFIG.orderOptions.pickupTimes && CONFIG.orderOptions.pickupTimes.length > 0) ? CONFIG.orderOptions.pickupTimes[0] : "خلال 20-30 دقيقة"
};

// حاوية عناصر واجهة المستخدم (DOM References)
const DOM = {};

function initDOM() {
  DOM.header = document.getElementById("siteHeader");
  DOM.productsGrid = document.getElementById("productsGrid");
  DOM.emptyState = document.getElementById("emptyState");
  DOM.resultsCountBadge = document.getElementById("resultsCountBadge");
  DOM.currentSectionTitle = document.getElementById("currentSectionTitle");
  DOM.categoryTabs = document.querySelectorAll(".category-tab");
  DOM.dietPills = document.querySelectorAll(".diet-filter-pill");
  DOM.searchInput = document.getElementById("menuSearchInput");
  DOM.clearSearchBtn = document.getElementById("clearSearchBtn");
  DOM.searchFocusBtn = document.getElementById("searchFocusBtn");
  DOM.priceSortSelect = document.getElementById("priceSortSelect");
  DOM.resetSearchBtn = document.getElementById("resetSearchBtn");
  
  DOM.statusIndicator = document.getElementById("restaurantStatusIndicator");
  DOM.statusDot = document.getElementById("statusDot");
  DOM.statusText = document.getElementById("statusText");
  DOM.footerStatusText = document.getElementById("footerStatusText");
  
  DOM.cartTriggerBtn = document.getElementById("cartTriggerBtn");
  DOM.floatingCartBtn = document.getElementById("floatingCartBtn");
  DOM.cartDrawer = document.getElementById("cartDrawer");
  DOM.cartDrawerBackdrop = document.getElementById("cartDrawerBackdrop");
  DOM.cartCloseBtn = document.getElementById("cartCloseBtn");
  DOM.cartCountBadge = document.getElementById("cartCountBadge");
  DOM.cartTotalPreview = document.getElementById("cartTotalPreview");
  DOM.drawerItemsCount = document.getElementById("drawerItemsCount");
  DOM.cartItemsList = document.getElementById("cartItemsList");
  DOM.drawerSubtotal = document.getElementById("drawerSubtotal");
  DOM.drawerGrandTotal = document.getElementById("drawerGrandTotal");
  DOM.checkoutWhatsappBtn = document.getElementById("checkoutWhatsappBtn");
  DOM.clearCartBtn = document.getElementById("clearCartBtn");

  DOM.orderTypeBtns = document.querySelectorAll(".order-type-btn");
  DOM.deliveryAddressBlock = document.getElementById("deliveryAddressBlock");
  DOM.pickupTimeBlock = document.getElementById("pickupTimeBlock");
  DOM.orderAddressInput = document.getElementById("orderAddressInput");
  DOM.orderPickupTimeInput = document.getElementById("orderPickupTimeInput");
  DOM.pickupChips = document.querySelectorAll(".pickup-chip");
  DOM.paymentMethodBtns = document.querySelectorAll(".payment-method-btn");
  DOM.orderCustomerNameInput = document.getElementById("orderCustomerNameInput");
  
  DOM.quickViewModal = document.getElementById("quickViewModal");
  DOM.modalCloseBtn = document.getElementById("modalCloseBtn");
  DOM.modalContentBody = document.getElementById("modalContentBody");

  DOM.callPopupBtn = document.getElementById("callPopupBtn");
  DOM.phoneModal = document.getElementById("phoneModal");
  DOM.phoneModalCloseBtn = document.getElementById("phoneModalCloseBtn");

  DOM.toastContainer = document.getElementById("toastContainer");
  DOM.scrollTopBtn = document.getElementById("scrollTopBtn");
}

// ==========================================================================
// 3. التوليد الديناميكي لكافة أقسام الصفحة من ملف البيانات (Dynamic Rendering)
// ==========================================================================

// إنشاء أيقونة SVG ديناميكية متناسقة مع ألوان هوية المطعم كأيقونة احتياطية للـ Favicon
function buildBrandedFaviconDataUri() {
  const primary = (CONFIG && CONFIG.theme && CONFIG.theme.primaryColor) ? CONFIG.theme.primaryColor : "#ff5722";
  const secondary = (CONFIG && CONFIG.theme && CONFIG.theme.secondaryColor) ? CONFIG.theme.secondaryColor : primary;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${primary}"/><stop offset="100%" stop-color="${secondary}"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#g)"/><path fill="#ffffff" d="M16 42L12 20L23 30L32 16L41 30L52 20L48 42H16ZM48 48C48 49.65 46.65 51 45 51H19C17.35 51 16 49.65 16 48V45H48V48Z"/></svg>`;
  return "data:image/svg+xml," + encodeURIComponent(svg);
}

// تعيين أو إنشاء وسم Meta في <head>
function upsertMetaTag(attrName, attrVal, contentVal) {
  let el = document.querySelector(`meta[${attrName}="${attrVal}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attrName, attrVal);
    document.head.appendChild(el);
  }
  el.setAttribute("content", contentVal || "");
}

// مزامنة تلقائية كاملة لوسوم الصفحة (<title>, description, og:*, twitter:*, favicon) من بيانات المطعم الحالية
function syncPageMetadata() {
  if (!RESTAURANT) return;

  const rName = RESTAURANT.name || "المنيو الرقمي";
  const rNameEn = RESTAURANT.nameEn || "";
  const rTagline = RESTAURANT.tagline || "قائمة الطعام";
  const fullTitle = `${rName}${rNameEn ? ` | ${rNameEn}` : ""} - ${rTagline}`;
  const description = RESTAURANT.description || `${rName} - ${rTagline}`;

  // اختيار أفضل صورة للمشاركة (شعار المطعم إذا كان صورة، وإلا صورة أول صنف متاح)
  let shareImage = "";
  if (RESTAURANT.logo && RESTAURANT.logo.type === "image" && RESTAURANT.logo.imageUrl) {
    shareImage = RESTAURANT.logo.imageUrl;
  } else if (Array.isArray(menuData) && menuData.length > 0) {
    const firstWithImg = menuData.find(item => item && item.image);
    if (firstWithImg) shareImage = firstWithImg.image;
  }

  // 1. تحديث <title>
  document.title = fullTitle;

  // 2. تحديث <meta name="description">
  upsertMetaTag("name", "description", description);

  // 3. تحديث وسوم Open Graph (og:title, og:description, og:image, og:site_name)
  upsertMetaTag("property", "og:type", "website");
  upsertMetaTag("property", "og:site_name", rName);
  upsertMetaTag("property", "og:title", fullTitle);
  upsertMetaTag("property", "og:description", description);
  upsertMetaTag("property", "og:image", shareImage);

  // 4. تحديث وسوم Twitter Card
  upsertMetaTag("name", "twitter:card", "summary_large_image");
  upsertMetaTag("name", "twitter:title", fullTitle);
  upsertMetaTag("name", "twitter:description", description);
  upsertMetaTag("name", "twitter:image", shareImage);

  // 5. تحديث أيقونة الموقع (Favicon & Apple Touch Icon)
  const faviconHref = (RESTAURANT.logo && RESTAURANT.logo.type === "image" && RESTAURANT.logo.imageUrl)
    ? RESTAURANT.logo.imageUrl
    : buildBrandedFaviconDataUri();

  let favLink = document.getElementById("dynamicFavicon") || document.querySelector('link[rel="icon"], link[rel="shortcut icon"]');
  if (!favLink) {
    favLink = document.createElement("link");
    favLink.id = "dynamicFavicon";
    favLink.rel = "icon";
    document.head.appendChild(favLink);
  }
  if (faviconHref.startsWith("data:image/svg+xml")) {
    favLink.type = "image/svg+xml";
  } else {
    favLink.removeAttribute("type");
  }
  favLink.href = faviconHref;

  let appleLink = document.getElementById("dynamicAppleIcon") || document.querySelector('link[rel="apple-touch-icon"]');
  if (!appleLink) {
    appleLink = document.createElement("link");
    appleLink.id = "dynamicAppleIcon";
    appleLink.rel = "apple-touch-icon";
    document.head.appendChild(appleLink);
  }
  appleLink.href = faviconHref;
}

// توليد الهيدر والشعار وهوية المطعم
function renderBrandAndHeader() {
  // مزامنة عنوان الصفحة ووسوم الميتا ووسوم المشاركة والأيقونة تلقائياً
  syncPageMetadata();

  // تحديث الشعار
  const logoBox = document.getElementById("logoContainer");
  if (logoBox) {
    if (RESTAURANT.logo && RESTAURANT.logo.type === "image" && RESTAURANT.logo.imageUrl) {
      logoBox.innerHTML = `
        <img 
          src="${RESTAURANT.logo.imageUrl}" 
          alt="${RESTAURANT.name}" 
          style="width: 100%; height: 100%; object-fit: cover; border-radius: inherit;" 
          onerror="this.outerHTML='<svg class=\\'flame-svg\\' viewBox=\\'0 0 24 24\\' fill=\\'currentColor\\' width=\\'36\\' height=\\'36\\'><path d=\\'M5 16L3 5L8.5 10L12 4L15.5 10L21 5L19 16H5ZM19 19C19 19.55 18.55 20 18 20H6C5.45 20 5 19.55 5 19V17H19V19Z\\'/></svg>';"
        >
      `;
    } else if (RESTAURANT.logo && RESTAURANT.logo.fallbackSvg) {
      logoBox.innerHTML = RESTAURANT.logo.fallbackSvg;
    } else {
      logoBox.innerHTML = `<svg class="flame-svg" viewBox="0 0 24 24" fill="currentColor" width="36" height="36"><path d="M5 16L3 5L8.5 10L12 4L15.5 10L21 5L19 16H5ZM19 19C19 19.55 18.55 20 18 20H6C5.45 20 5 19.55 5 19V17H19V19Z"/></svg>`;
    }
  }

  // اسم المطعم والشعار
  const nameEl = document.getElementById("heroRestaurantName");
  if (nameEl) nameEl.textContent = RESTAURANT.name;

  const taglineEl = document.getElementById("heroRestaurantTagline");
  if (taglineEl) taglineEl.textContent = RESTAURANT.tagline;

  const cartTitle = document.getElementById("cartDrawerTitle");
  if (cartTitle) cartTitle.textContent = `سلة طلباتك - ${RESTAURANT.name}`;

  // تحديث نص البحث التوضيحي باسم المطعم الحالي
  const searchEl = document.getElementById("menuSearchInput");
  if (searchEl && RESTAURANT.name) {
    searchEl.placeholder = `ابحث في منيو ${RESTAURANT.name}...`;
  }

  // ساعات العمل
  const hoursEl = document.getElementById("heroWorkingHoursText");
  if (hoursEl) hoursEl.textContent = `ساعات العمل: ${SCHEDULE_CONFIG.displayHours}`;

  // أزرار التواصل السريع أعلى الصفحة
  const actionsContainer = document.getElementById("heroActionsContainer");
  if (actionsContainer) {
    let actionsHtml = `
      <button class="hero-action-pill call-pill" onclick="togglePhoneModal(true)" aria-label="أرقام الهاتف والاتصال">
        <i class="fa-solid fa-phone"></i>
        <span>اتصل بنا</span>
      </button>
      <a href="https://wa.me/${RESTAURANT.contact.whatsappOrderNumber}" target="_blank" class="hero-action-pill wa-pill" aria-label="واتساب">
        <i class="fa-brands fa-whatsapp text-whatsapp"></i>
        <span dir="ltr">${RESTAURANT.contact.whatsappDisplay}</span>
      </a>
    `;

    if (RESTAURANT.contact.facebookUrl) {
      actionsHtml += `
        <a href="${RESTAURANT.contact.facebookUrl}" target="_blank" class="hero-action-pill fb-pill" aria-label="فيسبوك">
          <i class="fa-brands fa-facebook-f text-fb"></i>
          <span>فيسبوك</span>
        </a>
      `;
    }

    if (RESTAURANT.contact.instagramUrl) {
      actionsHtml += `
        <a href="${RESTAURANT.contact.instagramUrl}" target="_blank" class="hero-action-pill" style="background:rgba(225,48,108,0.15); border-color:rgba(225,48,108,0.35); color:#f43f5e;" aria-label="إنستجرام">
          <i class="fa-brands fa-instagram"></i>
          <span>إنستجرام</span>
        </a>
      `;
    }

    actionsContainer.innerHTML = actionsHtml;
  }
}

// توليد أرقام الاتصال بنافذة المودال المنبثقة
function renderPhoneModal() {
  const titleEl = document.getElementById("phoneModalTitle");
  if (titleEl) titleEl.textContent = `اتصل بمطعم ${RESTAURANT.name}`;

  const numbersList = document.getElementById("phoneNumbersList");
  if (numbersList) {
    let listHtml = "";

    if (RESTAURANT.contact.phoneNumbers && RESTAURANT.contact.phoneNumbers.length > 0) {
      RESTAURANT.contact.phoneNumbers.forEach(p => {
        listHtml += `
          <a href="tel:${p.number}" class="phone-item-btn">
            <span class="phone-label"><i class="${p.icon || 'fa-solid fa-phone'}"></i> ${p.label}:</span>
            <span class="phone-val" dir="ltr">${p.number}</span>
          </a>
        `;
      });
    }

    listHtml += `
      <a href="https://wa.me/${RESTAURANT.contact.whatsappOrderNumber}" target="_blank" class="phone-item-btn whatsapp-item">
        <span class="phone-label"><i class="fa-brands fa-whatsapp"></i> طلبات واتساب:</span>
        <span class="phone-val" dir="ltr">${RESTAURANT.contact.whatsappDisplay}</span>
      </a>
    `;

    numbersList.innerHTML = listHtml;
  }
}

// توليد أشرطة الفلاتر السريعة
function renderQuickFilters() {
  const container = document.getElementById("quickFiltersRow");
  if (container && CONFIG && CONFIG.quickFilters) {
    container.innerHTML = CONFIG.quickFilters.map((f, idx) => `
      <button 
        class="diet-filter-pill ${idx === 0 ? 'active' : ''}" 
        data-filter="${f.id}" 
        onclick="selectFilter('${f.id}')"
      >
        ${f.icon ? `<i class="${f.icon}"></i> ` : ''}${f.name}
      </button>
    `).join("");
  }
}

// توليد شبكة أزرار التصنيفات الكاملة
function renderCategoriesNav() {
  const track = document.getElementById("categoriesTrack");
  if (track) {
    track.innerHTML = CATEGORIES.map((cat, idx) => {
      const count = cat.id === "all" 
        ? menuData.length 
        : menuData.filter(item => item.category === cat.id).length;

      return `
        <button 
          class="category-tab ${idx === 0 ? 'active' : ''}" 
          data-category="${cat.id}" 
          onclick="selectCategory('${cat.id}')" 
          aria-label="عرض ${cat.name}"
        >
          <img src="${cat.image}" alt="${cat.name}" class="cat-tab-thumb" loading="lazy">
          <span class="tab-title">${cat.name}</span>
          <span class="tab-count" id="count-${cat.id}">${count}</span>
        </button>
      `;
    }).join("");
  }
}

// توليد خيارات سلة الطلبات (أوقات الاستلام وطرق الدفع)
function renderCartDrawerOptions() {
  // أوقات الاستلام
  const timesBox = document.getElementById("quickPickupTimes");
  if (timesBox && CONFIG && CONFIG.orderOptions && CONFIG.orderOptions.pickupTimes) {
    timesBox.innerHTML = CONFIG.orderOptions.pickupTimes.map((time, idx) => `
      <button type="button" class="pickup-chip ${idx === 0 ? 'active' : ''}" data-time="${time}">${time}</button>
    `).join("");
  }

  // طرق الدفع
  const paymentBox = document.getElementById("paymentMethodToggle");
  if (paymentBox && CONFIG && CONFIG.paymentMethods) {
    paymentBox.innerHTML = CONFIG.paymentMethods.map((pm, idx) => `
      <button type="button" class="payment-method-btn ${idx === 0 ? 'active' : ''}" data-payment="${pm.name}">
        <i class="${pm.icon}"></i> ${pm.name}
      </button>
    `).join("");
  }

  // نص زر الواتساب بالسلة
  const checkoutBtnText = document.querySelector("#checkoutWhatsappBtn span");
  if (checkoutBtnText) {
    checkoutBtnText.textContent = `إرسال الطلب عبر واتساب (${RESTAURANT.contact.whatsappDisplay})`;
  }
}

// توليد تذييل الصفحة (Footer)
function renderFooter() {
  // الشعار واسم المطعم في الفوتر
  const footerLogo = document.getElementById("footerLogo");
  if (footerLogo) {
    const footerLogoVisual = (RESTAURANT.logo && RESTAURANT.logo.type === "image" && RESTAURANT.logo.imageUrl)
      ? `<img src="${RESTAURANT.logo.imageUrl}" alt="${RESTAURANT.name}" style="width:100%; height:100%; object-fit:cover; border-radius:inherit;" onerror="this.outerHTML='<i class=\\'fa-solid fa-crown text-accent\\'></i>';">`
      : (RESTAURANT.logo.fallbackSvg || '<i class="fa-solid fa-crown text-accent"></i>');
    footerLogo.innerHTML = `
      <div class="logo-icon-wrap small" style="width: 36px; height: 36px; min-width: 36px; max-width: 36px; display: inline-flex; align-items: center; justify-content: center; overflow: hidden;">
        ${footerLogoVisual}
      </div>
      <h4>${RESTAURANT.name} ${RESTAURANT.nameEn ? `(${RESTAURANT.nameEn})` : ''}</h4>
    `;
  }

  // نبذة عن المطعم
  const aboutEl = document.getElementById("footerAboutText");
  if (aboutEl) aboutEl.textContent = RESTAURANT.description;

  // روابط السوشيال ميديا
  const socialBox = document.getElementById("footerSocialLinks");
  if (socialBox) {
    let socialHtml = "";
    if (RESTAURANT.contact.facebookUrl) {
      socialHtml += `
        <a href="${RESTAURANT.contact.facebookUrl}" target="_blank" class="social-btn fb-social-btn" aria-label="فيسبوك">
          <i class="fa-brands fa-facebook-f"></i>
        </a>
      `;
    }
    socialHtml += `
      <a href="https://wa.me/${RESTAURANT.contact.whatsappOrderNumber}" target="_blank" class="social-btn wa-social-btn" aria-label="واتساب">
        <i class="fa-brands fa-whatsapp"></i>
      </a>
    `;
    if (RESTAURANT.contact.instagramUrl) {
      socialHtml += `
        <a href="${RESTAURANT.contact.instagramUrl}" target="_blank" class="social-btn" style="color:#f43f5e;" aria-label="إنستجرام">
          <i class="fa-brands fa-instagram"></i>
        </a>
      `;
    }
    socialBox.innerHTML = socialHtml;
  }

  // ساعات العمل
  const hoursText = document.getElementById("footerDisplayHoursText");
  if (hoursText) hoursText.textContent = SCHEDULE_CONFIG.displayHours;

  // أرقام الهواتف والتواصل بالفوتر
  const phoneLinks = document.getElementById("footerPhoneLinks");
  if (phoneLinks) {
    let pListHtml = `
      <li>
        <i class="fa-brands fa-whatsapp text-whatsapp"></i> واتساب الطلبات: 
        <a href="https://wa.me/${RESTAURANT.contact.whatsappOrderNumber}" target="_blank" dir="ltr" class="highlight-contact">${RESTAURANT.contact.whatsappDisplay}</a>
      </li>
    `;

    if (RESTAURANT.contact.phoneNumbers && RESTAURANT.contact.phoneNumbers.length > 0) {
      RESTAURANT.contact.phoneNumbers.forEach(p => {
        pListHtml += `
          <li>
            <i class="${p.icon || 'fa-solid fa-phone'}"></i> ${p.label}: 
            <a href="tel:${p.number}" dir="ltr">${p.number}</a>
          </li>
        `;
      });
    }

    if (RESTAURANT.contact.facebookUrl) {
      pListHtml += `
        <li>
          <i class="fa-brands fa-facebook text-fb"></i> فيسبوك: 
          <a href="${RESTAURANT.contact.facebookUrl}" target="_blank">الصفحة الرسمية</a>
        </li>
      `;
    }

    phoneLinks.innerHTML = pListHtml;
  }

  // وسائل الدفع المعتمدة
  const paymentsBox = document.getElementById("footerPaymentMethods");
  if (paymentsBox && CONFIG && CONFIG.paymentMethods) {
    paymentsBox.innerHTML = CONFIG.paymentMethods.map(pm => `
      <span class="pay-badge ${pm.badgeClass || ''}">
        <i class="${pm.icon}"></i> ${pm.name}
      </span>
    `).join("");
  }

  // حقوق النشر والكريدت
  const copyrightEl = document.getElementById("footerCopyright");
  if (copyrightEl && RESTAURANT.footer) copyrightEl.textContent = RESTAURANT.footer.copyright;

  const creditsEl = document.getElementById("footerCredits");
  if (creditsEl && RESTAURANT.footer) creditsEl.textContent = RESTAURANT.footer.credits;
}

// توليد كافة أجزاء الاستمبة ديناميكياً
function renderTemplateFromConfig() {
  renderBrandAndHeader();
  renderPhoneModal();
  renderQuickFilters();
  renderCategoriesNav();
  renderCartDrawerOptions();
  renderFooter();
}

// ==========================================================================
// 4. منطق ساعات العمل وحالة المطعم (Schedule & Working Hours)
// ==========================================================================
function isRestaurantCurrentlyOpen() {
  const now = new Date();
  const hour = now.getHours(); // 0 إلى 23

  if (SCHEDULE_CONFIG.isOvernight) {
    return (hour >= SCHEDULE_CONFIG.openHour || hour < SCHEDULE_CONFIG.closeHour);
  } else {
    return (hour >= SCHEDULE_CONFIG.openHour && hour < SCHEDULE_CONFIG.closeHour);
  }
}

function updateRestaurantStatus() {
  const isOpen = isRestaurantCurrentlyOpen();
  const openText = RESTAURANT.announcement ? RESTAURANT.announcement.openText : "المطعم مفتوح الآن 🟢";
  const closedText = RESTAURANT.announcement ? RESTAURANT.announcement.closedText : "المطعم مغلق الآن 🔴";

  if (isOpen) {
    if (DOM.statusIndicator) DOM.statusIndicator.classList.remove("closed");
    if (DOM.statusDot) DOM.statusDot.classList.remove("closed");
    if (DOM.statusText) DOM.statusText.textContent = openText;
    if (DOM.footerStatusText) {
      DOM.footerStatusText.className = "footer-status-pill open";
      DOM.footerStatusText.textContent = `مفتوح الآن 🟢 (${SCHEDULE_CONFIG.displayHours})`;
    }
  } else {
    if (DOM.statusIndicator) DOM.statusIndicator.classList.add("closed");
    if (DOM.statusDot) DOM.statusDot.classList.add("closed");
    if (DOM.statusText) DOM.statusText.textContent = closedText;
    if (DOM.footerStatusText) {
      DOM.footerStatusText.className = "footer-status-pill closed";
      DOM.footerStatusText.textContent = `مغلق الآن 🔴 (${SCHEDULE_CONFIG.displayHours})`;
    }
  }
}

// تحديث عدادات الأصناف في شريط الفئات
function updateCategoryCounts() {
  const countAll = document.getElementById("count-all");
  if (countAll) countAll.textContent = menuData.length;

  CATEGORIES.forEach(cat => {
    if (cat.id !== "all") {
      const el = document.getElementById(`count-${cat.id}`);
      if (el) {
        el.textContent = menuData.filter(item => item.category === cat.id).length;
      }
    }
  });
}

// ==========================================================================
// 5. التصفية والفرز وعرض البطاقات (Filtering & Rendering)
// ==========================================================================
function getFilteredAndSortedProducts() {
  let list = [...menuData];

  // 1. تصفية الفئة
  if (state.currentCategory !== "all") {
    list = list.filter(item => item.category === state.currentCategory);
  }

  // 2. تصفية الفلاتر السريعة
  if (state.activeDietFilter !== "all") {
    list = list.filter(item => item.tags && item.tags.includes(state.activeDietFilter));
  }

  // 3. تصفية البحث بالاسم أو الوصف
  if (state.searchQuery.trim() !== "") {
    const q = state.searchQuery.toLowerCase().trim();
    list = list.filter(item => 
      (item.name && item.name.toLowerCase().includes(q)) ||
      (item.nameEn && item.nameEn.toLowerCase().includes(q)) ||
      (item.description && item.description.toLowerCase().includes(q))
    );
  }

  // 4. الفرز والترتيب
  switch (state.sortBy) {
    case "price-asc":
      list.sort((a, b) => a.price - b.price);
      break;
    case "price-desc":
      list.sort((a, b) => b.price - a.price);
      break;
    case "name":
      list.sort((a, b) => a.name.localeCompare(b.name, "ar"));
      break;
    default:
      break;
  }

  return list;
}

// رسم بطاقات الأصناف وتجميع الفئات
function renderProducts() {
  const allFiltered = getFilteredAndSortedProducts();
  const grid = DOM.productsGrid || document.getElementById("productsGrid");
  if (!grid) return;
  grid.innerHTML = "";

  const emptyState = DOM.emptyState || document.getElementById("emptyState");
  const countBadge = DOM.resultsCountBadge || document.getElementById("resultsCountBadge");

  if (allFiltered.length === 0) {
    if (emptyState) emptyState.style.display = "block";
    if (countBadge) countBadge.textContent = "0 صنف";
    return;
  } else {
    if (emptyState) emptyState.style.display = "none";
    if (countBadge) countBadge.textContent = `${allFiltered.length} صنف`;
  }

  const fragment = document.createDocumentFragment();

  // فحص حالة العرض: إذا كانت الفئة الحالية هي "all" يتم عرض جميع الفئات مجمعة
  if (state.currentCategory === "all") {
    const subCategories = CATEGORIES.filter(c => c.id !== "all");
    const renderedIds = new Set();

    subCategories.forEach(cat => {
      const catProducts = allFiltered.filter(p => p.category === cat.id);
      if (catProducts.length > 0) {
        const section = document.createElement("section");
        section.className = "category-group-section";
        section.id = `cat-section-${cat.id}`;

        const banner = document.createElement("div");
        banner.className = "category-section-banner";
        banner.innerHTML = `
          <div class="cat-banner-info">
            <img src="${cat.image}" alt="${cat.name}" class="cat-banner-img" loading="lazy">
            <h3 class="cat-banner-title">${cat.name}</h3>
          </div>
          <span class="cat-banner-count">${catProducts.length} ${catProducts.length === 1 ? 'صنف' : 'أصناف'}</span>
        `;
        section.appendChild(banner);

        const list = document.createElement("div");
        list.className = "category-products-list";
        catProducts.forEach(item => {
          renderedIds.add(item.id);
          list.appendChild(createProductCard(item));
        });
        section.appendChild(list);

        fragment.appendChild(section);
      }
    });

    // عرض أي أصناف إضافية غير مصنفة أو تابعة للقسم العام لضمان عدم اختفاء أي صنف أبداً
    const uncategorized = allFiltered.filter(p => !renderedIds.has(p.id));
    if (uncategorized.length > 0) {
      const section = document.createElement("section");
      section.className = "category-group-section";
      section.id = "cat-section-uncategorized";

      const banner = document.createElement("div");
      banner.className = "category-section-banner";
      banner.innerHTML = `
        <div class="cat-banner-info">
          <img src="https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=200&q=80" alt="أصناف متنوعة" class="cat-banner-img" loading="lazy">
          <h3 class="cat-banner-title">أصناف متنوعة</h3>
        </div>
        <span class="cat-banner-count">${uncategorized.length} ${uncategorized.length === 1 ? 'صنف' : 'أصناف'}</span>
      `;
      section.appendChild(banner);

      const list = document.createElement("div");
      list.className = "category-products-list";
      uncategorized.forEach(item => {
        list.appendChild(createProductCard(item));
      });
      section.appendChild(list);

      fragment.appendChild(section);
    }
  } else {
    // عرض فئة محددة فقط
    const cat = CATEGORIES.find(c => c.id === state.currentCategory) || {
      id: state.currentCategory,
      name: categoryNames[state.currentCategory] || "أصناف مختارة",
      image: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=200&q=80"
    };

    const section = document.createElement("section");
    section.className = "category-group-section";

    const banner = document.createElement("div");
    banner.className = "category-section-banner";
    banner.innerHTML = `
      <div class="cat-banner-info">
        <img src="${cat.image}" alt="${cat.name}" class="cat-banner-img" loading="lazy">
        <h3 class="cat-banner-title">${cat.name}</h3>
      </div>
      <span class="cat-banner-count">${allFiltered.length} ${allFiltered.length === 1 ? 'صنف' : 'أصناف'}</span>
    `;
    section.appendChild(banner);

    const list = document.createElement("div");
    list.className = "category-products-list";
    allFiltered.forEach(item => {
      list.appendChild(createProductCard(item));
    });
    section.appendChild(list);

    fragment.appendChild(section);
  }

  grid.appendChild(fragment);
}

// ==========================================================================
// أدوات مساعدة عامة (v3.1): الهروب الآمن للنصوص + البحث المرن بالمعرّف + التسعير بالوزن
// ==========================================================================
// (إصلاح v3.1) كانت escapeHtml غير معرّفة مما يُسقط openDirectSizeModal بخطأ صامت
// فلا يحدث شيء عند الضغط على الأصناف متعددة الأحجام.
function escapeHtml(str) {
  return String(str == null ? "" : str)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
window.escapeHtml = escapeHtml;

// بحث مرن عن الصنف (يتجاهل اختلاف نوع المعرّف رقم/نص)
function findMenuItem(productId) {
  if (!Array.isArray(menuData)) return null;
  return menuData.find(p => String(p.id) === String(productId)) || null;
}

function getItemSizes(item) {
  if (!item || !Array.isArray(item.sizes)) return [];
  return item.sizes
    .map(s => ({
      name: String((s && (s.name || s.label || s.size)) || "").trim(),
      price: Number(s && s.price) || 0,
      originalPrice: Number(s && s.originalPrice) || 0
    }))
    .filter(s => s.name);
}

function getDiscountInfo(price, originalPrice) {
  const p = Number(price) || 0;
  const oldP = Number(originalPrice) || 0;
  if (oldP > p && p > 0) {
    const pct = Math.round(((oldP - p) / oldP) * 100);
    return { hasDiscount: true, oldPrice: oldP, newPrice: p, pct };
  }
  return { hasDiscount: false, oldPrice: 0, newPrice: p, pct: 0 };
}

function getItemAddons(item) {
  if (!item || !Array.isArray(item.addons)) return [];
  return item.addons
    .map(a => ({ name: String((a && a.name) || "").trim(), price: Math.max(0, Number(a && a.price) || 0) }))
    .filter(a => a.name);
}

function renderAddonsHtml(addons, prefix) {
  if (!addons || !addons.length) return "";
  return `<label class="direct-size-label" style="margin-top:0.5rem;"><i class="fa-solid fa-puzzle-piece text-accent"></i> إضافات اختيارية:</label>` +
    addons.map((ad, idx) => `
      <label class="addon-check-row">
        <span style="display:flex; align-items:center; gap:0.5rem;">
          <input type="checkbox" class="${prefix}-addon-cb" data-idx="${idx}" data-name="${escapeHtml(ad.name)}" data-price="${ad.price}" onchange="if(typeof refreshWeightModalUI==='function' && '${prefix}'==='weight') refreshWeightModalUI(false); if(typeof refreshQuickViewTotal==='function' && '${prefix}'==='qv') refreshQuickViewTotal();">
          <span>${escapeHtml(ad.name)}</span>
        </span>
        <span class="addon-check-price">+${ad.price.toFixed(0)} ${CURRENCY}</span>
      </label>`).join("");
}

function readSelectedAddons(prefix) {
  const list = [];
  document.querySelectorAll(`.${prefix}-addon-cb:checked`).forEach(cb => {
    list.push({ name: cb.dataset.name, price: Number(cb.dataset.price) || 0 });
  });
  return list;
}

function itemHasSizes(item) {
  return !!(item && item.hasSizes && getItemSizes(item).length > 0);
}

function isWeightItem(item) {
  return !!(item && item.pricingType === "weight" && Number(item.pricePerKg || item.price) > 0);
}

function getItemPricePerKg(item) {
  return Number(item.pricePerKg || item.price) || 0;
}

function getItemWeightPresets(item) {
  let presets = Array.isArray(item.weightPresets) ? item.weightPresets.map(Number).filter(n => n > 0) : [];
  if (!presets.length) presets = [0.25, 0.5, 0.75, 1];
  return Array.from(new Set(presets)).sort((a, b) => a - b);
}

function formatWeightLabel(kg) {
  kg = Number(kg) || 0;
  const map = { 0.125: "ثمن كيلو", 0.25: "ربع كيلو", 0.5: "نص كيلو", 0.75: "تلت أرباع كيلو", 1: "كيلو", 1.5: "كيلو ونص", 2: "2 كيلو" };
  const key = Math.round(kg * 1000) / 1000;
  if (map[key]) return map[key];
  if (kg < 1) return `${Math.round(kg * 1000)} جرام`;
  return `${(Math.round(kg * 1000) / 1000).toString()} كيلو`;
}
window.formatWeightLabel = formatWeightLabel;

// دالة إنشاء بطاقة الصنف المستطيلة المدمجة للموبايل
function createProductCard(item) {
  const isAvailable = item.isAvailable !== false;
  const isWeight = isWeightItem(item);
  const hasSizes = !isWeight && itemHasSizes(item);
  const sizesList = hasSizes ? getItemSizes(item) : [];
  const minSizeObj = hasSizes ? sizesList.reduce((a, b) => (b.price < a.price ? b : a), sizesList[0]) : null;
  const minPrice = isWeight ? getItemPricePerKg(item) : (hasSizes ? minSizeObj.price : Number(item.price) || 0);
  const disc = isWeight
    ? getDiscountInfo(minPrice, item.originalPrice)
    : (hasSizes ? getDiscountInfo(minSizeObj.price, minSizeObj.originalPrice) : getDiscountInfo(minPrice, item.originalPrice));
  const safeId = String(item.id).replace(/'/g, "\\'");

  const card = document.createElement("article");
  card.className = `product-card-rect ${!isAvailable ? 'is-sold-out' : ''} ${isWeight ? 'is-weight-item' : ''}`;
  card.setAttribute("data-id", item.id);
  
  // إذا كان الصنف متعدد الأحجام، الضغط على الكارت يفتح فوراً محدد الأحجام والكمية المباشر
  if (isWeight) {
    card.setAttribute("onclick", `openWeightModal('${safeId}')`);
  } else if (hasSizes) {
    card.setAttribute("onclick", `openDirectSizeModal('${safeId}')`);
  } else {
    card.setAttribute("onclick", `openQuickView('${safeId}')`);
  }

  let badgesHtml = "";
  if (!isAvailable) {
    badgesHtml += `<span class="badge-tag sold-out"><i class="fa-solid fa-ban"></i> نفدت الكمية</span>`;
  }
  if (isWeight) {
    badgesHtml += `<span class="badge-has-sizes badge-by-weight"><i class="fa-solid fa-scale-balanced"></i> بالوزن</span>`;
  } else if (hasSizes) {
    badgesHtml += `<span class="badge-has-sizes"><i class="fa-solid fa-layer-group"></i> ${getItemSizes(item).length} أحجام</span>`;
  }
  if (disc.hasDiscount) {
    badgesHtml += `<span class="badge-tag badge-discount-tag"><i class="fa-solid fa-percent"></i> خصم ${disc.pct}%</span>`;
  }
  if (item.tags && item.tags.includes("bestseller")) {
    badgesHtml += `<span class="badge-tag bestseller"><i class="fa-solid fa-star"></i> الأكثر طلباً</span>`;
  }
  if (item.tags && item.tags.includes("spicy")) {
    badgesHtml += `<span class="badge-tag spicy"><i class="fa-solid fa-pepper-hot"></i> حار</span>`;
  }
  if (item.tags && item.tags.includes("family")) {
    badgesHtml += `<span class="badge-tag family"><i class="fa-solid fa-users"></i> عائلي</span>`;
  }
  if (item.tags && item.tags.includes("new")) {
    badgesHtml += `<span class="badge-tag new"><i class="fa-solid fa-sparkles"></i> جديد</span>`;
  }

  let addBtnHtml = "";
  if (!isAvailable) {
    addBtnHtml = `<button class="card-rect-add-btn sold-out" disabled onclick="event.stopPropagation();" aria-label="نفدت الكمية">
         <i class="fa-solid fa-ban"></i>
         <span>نفد</span>
       </button>`;
  } else if (isWeight) {
    addBtnHtml = `<button type="button" class="card-rect-add-btn" onclick="event.stopPropagation(); openWeightModal('${safeId}');" aria-label="اختر وزن ${escapeHtml(item.name)}">
         <i class="fa-solid fa-scale-balanced"></i>
         <span>الوزن</span>
       </button>`;
  } else if (hasSizes) {
    addBtnHtml = `<button type="button" class="card-rect-add-btn" onclick="event.stopPropagation(); openDirectSizeModal('${safeId}');" aria-label="اختر حجم ${escapeHtml(item.name)}">
         <i class="fa-solid fa-plus"></i>
         <span>إضافة</span>
       </button>`;
  } else {
    addBtnHtml = `<button type="button" class="card-rect-add-btn" onclick="event.stopPropagation(); addToCart('${safeId}', null, 1, event);" aria-label="إضافة ${escapeHtml(item.name)} للطلب">
         <i class="fa-solid fa-plus"></i>
         <span>إضافة</span>
       </button>`;
  }

  const oldPriceHtml = disc.hasDiscount ? `<span class="price-old-strike">${disc.oldPrice.toFixed(0)}</span>` : "";
  const priceHtml = isWeight
    ? `<div class="card-rect-price-col">
         <span class="price-from-txt">سعر الكيلو</span>
         <div class="card-rect-price-row" style="margin-top:0;">
           <span class="price-val">${minPrice.toFixed(0)}</span>
           <span class="price-cur">${CURRENCY} / كجم</span>
           ${oldPriceHtml}
         </div>
       </div>`
    : hasSizes
    ? `<div class="card-rect-price-col">
         <span class="price-from-txt">يبدأ من</span>
         <div class="card-rect-price-row" style="margin-top:0;">
           <span class="price-val">${minPrice.toFixed(0)}</span>
           <span class="price-cur">${CURRENCY}</span>
           ${oldPriceHtml}
         </div>
       </div>`
    : `<div class="card-rect-price-row">
         <span class="price-val">${minPrice.toFixed(0)}</span>
         <span class="price-cur">${CURRENCY}</span>
         ${oldPriceHtml}
         <span class="card-rect-click-hint">اضغط للمكونات 👈</span>
       </div>`;

  card.innerHTML = `
    <!-- الجانب الأيمن: صورة الصنف المربعة المصغرة -->
    <div class="card-rect-media">
      <img 
        src="${item.image}" 
        alt="${item.name}" 
        class="card-rect-img" 
        loading="lazy" 
        onerror="handleMenuImgError(this, '${String(item.image || '').replace(/'/g, "\\'")}')"
      >
      <span class="card-rect-info-hint" title="انقر لعرض المكونات"><i class="fa-solid fa-info"></i></span>
    </div>

    <!-- الوسط: الاسم والشارات والسعر بالعملة المحددة -->
    <div class="card-rect-content">
      <div class="card-rect-header">
        <h4 class="card-rect-title">${item.name}</h4>
        ${badgesHtml ? `<div class="card-rect-badges">${badgesHtml}</div>` : ''}
      </div>
      ${priceHtml}
    </div>

    <!-- الجانب الأيسر: زر الإضافة السريع للسلة -->
    <div class="card-rect-footer">
      ${addBtnHtml}
    </div>
  `;

  return card;
}

// ==========================================================================
// 6. دوال التفاعل مع التصنيفات والفلاتر (Category & Filter Selection)
// ==========================================================================
function selectCategory(catId) {
  state.currentCategory = catId;
  const tabs = document.querySelectorAll(".category-tab");
  tabs.forEach(t => {
    t.classList.toggle("active", t.getAttribute("data-category") === catId);
  });
  const titleEl = DOM.currentSectionTitle || document.getElementById("currentSectionTitle");
  if (titleEl) {
    titleEl.textContent = categoryNames[catId] || "قائمة الأصناف";
  }
  renderProducts();
}
window.selectCategory = selectCategory;

function selectFilter(filterName) {
  state.activeDietFilter = filterName;
  const pills = document.querySelectorAll(".diet-filter-pill");
  pills.forEach(p => {
    p.classList.toggle("active", p.getAttribute("data-filter") === filterName);
  });
  renderProducts();
}
window.selectFilter = selectFilter;

// ==========================================================================
// 7. إدارة سلة الطلبات (Cart Management)
// ==========================================================================
function addToCart(productId, sizeObj = null, quantity = 1, event = null) {
  if (event && event.stopPropagation) event.stopPropagation();

  const item = findMenuItem(productId);
  if (!item) return;
  productId = item.id;

  if (item.isAvailable === false) {
    showToast("عذراً، هذا الصنف نفدت كميته حالياً ⚠️", "info");
    return;
  }

  // صنف بالوزن بدون تحديد وزن: نفتح نافذة اختيار الوزن
  if (isWeightItem(item) && !(sizeObj && sizeObj.weightKg)) {
    openWeightModal(productId);
    return;
  }

  // إذا كان الصنف متعدد الأحجام ولم يتم تحديد الحجم، نفتح فوراً نافذة الأحجام والكمية المباشرة
  if (!isWeightItem(item) && itemHasSizes(item) && !sizeObj) {
    openDirectSizeModal(productId);
    return;
  }

  const weightKg = sizeObj && sizeObj.weightKg ? Number(sizeObj.weightKg) : 0;
  const addons = sizeObj && Array.isArray(sizeObj.addons) ? sizeObj.addons : [];
  const itemNote = sizeObj && sizeObj.itemNote ? String(sizeObj.itemNote).trim() : "";
  const addonsExtra = addons.reduce((s, a) => s + (Number(a.price) || 0), 0);
  const sizeName = weightKg ? formatWeightLabel(weightKg) : (sizeObj ? (sizeObj.name || "") : "");
  const basePrice = weightKg
    ? Math.round(getItemPricePerKg(item) * weightKg * 100) / 100
    : (sizeObj && sizeObj.name ? Number(sizeObj.price) : Number(item.price));
  const itemPrice = Math.round((basePrice + addonsExtra) * 100) / 100;
  const addonsKey = addons.map(a => a.name).sort().join(",");
  const baseKey = weightKg
    ? `${productId}__w${Math.round(weightKg * 1000)}`
    : (sizeName ? `${productId}__${sizeName}` : String(productId));
  const cartKey = (addonsKey || itemNote) ? `${baseKey}__${addonsKey}__${itemNote}` : baseKey;
  const qtyToAdd = Math.max(1, parseInt(quantity) || 1);

  const existing = state.cart.find(c => (c.cartKey === cartKey));
  if (existing) {
    existing.quantity += qtyToAdd;
  } else {
    state.cart.push({
      cartKey: cartKey,
      id: item.id,
      name: item.name,
      sizeName: sizeName,
      weightKg: weightKg || undefined,
      pricePerKg: weightKg ? getItemPricePerKg(item) : undefined,
      addons: addons.length ? addons : undefined,
      itemNote: itemNote || undefined,
      price: itemPrice,
      image: item.image,
      quantity: qtyToAdd
    });
  }

  saveCartToStorage();
  updateCartUI();

  const floatingBtn = DOM.floatingCartBtn || document.getElementById("floatingCartBtn");
  if (floatingBtn) {
    floatingBtn.classList.add("cart-bump");
    setTimeout(() => floatingBtn.classList.remove("cart-bump"), 350);
  }

  const sizeTxt = sizeName ? ` (${sizeName})` : "";
  const qtyTxt = qtyToAdd > 1 ? ` [الكمية: ${qtyToAdd}]` : "";
  showToast(`تمت إضافة "${item.name}${sizeTxt}${qtyTxt}" إلى السلة بنجاح 🛍️`);
}

function updateCartItemQty(cartKey, change) {
  const index = state.cart.findIndex(c => (c.cartKey === cartKey || c.id === cartKey));
  if (index === -1) return;

  state.cart[index].quantity += change;

  if (state.cart[index].quantity <= 0) {
    state.cart.splice(index, 1);
  }

  saveCartToStorage();
  updateCartUI();
}

function removeCartItem(cartKey) {
  state.cart = state.cart.filter(c => !(c.cartKey === cartKey || c.id === cartKey));
  saveCartToStorage();
  updateCartUI();
  showToast("تم حذف الصنف من السلة", "info");
}

function clearCart() {
  if (state.cart.length === 0) return;
  state.cart = [];
  saveCartToStorage();
  updateCartUI();
  showToast("تم إفراغ سلة الطلبات");
}

function updateCartUI() {
  const totalCount = state.cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = state.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  const cartBadge = DOM.cartCountBadge || document.getElementById("cartCountBadge");
  const itemsCount = DOM.drawerItemsCount || document.getElementById("drawerItemsCount");
  const preview = DOM.cartTotalPreview || document.getElementById("cartTotalPreview");
  const subtotalEl = DOM.drawerSubtotal || document.getElementById("drawerSubtotal");
  const grandTotalEl = DOM.drawerGrandTotal || document.getElementById("drawerGrandTotal");
  const checkoutForm = document.getElementById("cartCheckoutForm");
  const itemsList = DOM.cartItemsList || document.getElementById("cartItemsList");
  const checkoutBtn = DOM.checkoutWhatsappBtn || document.getElementById("checkoutWhatsappBtn");

  if (cartBadge) cartBadge.textContent = totalCount;
  if (itemsCount) itemsCount.textContent = `(${totalCount})`;
  if (preview) preview.textContent = `${subtotal.toFixed(2)} ${CURRENCY}`;
  if (subtotalEl) subtotalEl.textContent = `${subtotal.toFixed(2)} ${CURRENCY}`;
  if (grandTotalEl) grandTotalEl.textContent = `${subtotal.toFixed(2)} ${CURRENCY}`;

  if (state.cart.length === 0) {
    if (checkoutForm) checkoutForm.style.display = "none";
    if (itemsList) {
      itemsList.innerHTML = `
        <div class="cart-empty-msg">
          <i class="fa-solid fa-basket-shopping"></i>
          <p>سلة طلباتك فارغة حالياً</p>
          <small style="display:block; margin-top:0.4rem; color:var(--text-muted);">تصفح المنيو وأضف أشهى الوجبات المفضلة!</small>
        </div>
      `;
    }
    if (checkoutBtn) {
      checkoutBtn.disabled = true;
      checkoutBtn.style.opacity = "0.5";
      checkoutBtn.style.cursor = "not-allowed";
    }
  } else {
    if (checkoutForm) checkoutForm.style.display = "block";
    if (checkoutBtn) {
      checkoutBtn.disabled = false;
      checkoutBtn.style.opacity = "1";
      checkoutBtn.style.cursor = "pointer";
    }

    if (itemsList) {
      itemsList.innerHTML = state.cart.map(item => `
        <div class="cart-item-card">
          <img src="${item.image}" alt="${item.name}" class="cart-item-thumb">
          <div class="cart-item-info">
            <h5 class="cart-item-name">${item.name}</h5>
            ${item.sizeName ? `<span class="cart-item-size-badge"><i class="fa-solid ${item.weightKg ? 'fa-scale-balanced' : 'fa-tag'}"></i> ${item.sizeName}${item.weightKg ? ` (${Number(item.pricePerKg || 0).toFixed(0)} ${CURRENCY}/كجم)` : ''}</span>` : ''}
            ${item.addons && item.addons.length ? `<div class="cart-item-addons">+ ${item.addons.map(a => `${escapeHtml(a.name)} (${a.price})`).join("، ")}</div>` : ''}
            ${item.itemNote ? `<div class="cart-item-note"><i class="fa-regular fa-note-sticky"></i> ${escapeHtml(item.itemNote)}</div>` : ''}
            <span class="cart-item-price">${(item.price * item.quantity).toFixed(2)} ${CURRENCY}</span>
          </div>
          <div class="cart-qty-ctrls">
            <button class="qty-btn" onclick="updateCartItemQty('${item.cartKey || item.id}', -1)" aria-label="تقليل الكمية">
              <i class="fa-solid fa-minus"></i>
            </button>
            <span class="qty-num">${item.quantity}</span>
            <button class="qty-btn" onclick="updateCartItemQty('${item.cartKey || item.id}', 1)" aria-label="زيادة الكمية">
              <i class="fa-solid fa-plus"></i>
            </button>
          </div>
          <button class="cart-item-delete" onclick="removeCartItem('${item.cartKey || item.id}')" aria-label="حذف الصنف">
            <i class="fa-solid fa-trash-can"></i>
          </button>
        </div>
      `).join("");
    }
  }
}

// حفظ واسترجاع السلة محلياً
function saveCartToStorage() {
  try {
    localStorage.setItem("restaurant_template_cart", JSON.stringify(state.cart));
  } catch (e) {}
}

function loadCartFromStorage() {
  try {
    const saved = localStorage.getItem("restaurant_template_cart");
    if (saved) {
      state.cart = JSON.parse(saved);
      updateCartUI();
    }
  } catch (e) {
    state.cart = [];
  }
}

// فتح وإغلاق درج السلة
function toggleCartDrawer(open = true) {
  const drawer = DOM.cartDrawer || document.getElementById("cartDrawer");
  const backdrop = DOM.cartDrawerBackdrop || document.getElementById("cartDrawerBackdrop");

  if (open) {
    if (drawer) drawer.classList.add("active");
    if (backdrop) backdrop.classList.add("active");
    document.body.style.overflow = "hidden";
  } else {
    if (drawer) drawer.classList.remove("active");
    if (backdrop) backdrop.classList.remove("active");
    document.body.style.overflow = "";
  }
}

// ==========================================================================
// 8. إرسال الطلب عبر واتساب (WhatsApp Checkout)
// ==========================================================================
function handleWhatsappCheckout() {
  if (state.cart.length === 0) {
    showToast("سلة طلباتك فارغة! أضف وجباتك المفضلة أولاً 🍔", "info");
    return;
  }

  // 1. التحقق من العنوان في حالة الدليفري
  let address = "";
  if (state.orderType === "delivery") {
    address = DOM.orderAddressInput ? DOM.orderAddressInput.value.trim() : "";
    if (!address) {
      if (DOM.orderAddressInput) {
        DOM.orderAddressInput.classList.add("has-error");
        DOM.orderAddressInput.focus();
      }
      showToast("⚠️ برجاء كتابة عنوان التوصيل بالتفصيل لإرسال الطلب", "info");
      return;
    }
  }

  // 2. التحقق من ميعاد الاستلام في حالة الاستلام من المطعم
  let pickupTime = "";
  if (state.orderType === "pickup") {
    pickupTime = (DOM.orderPickupTimeInput && DOM.orderPickupTimeInput.value.trim()) 
      ? DOM.orderPickupTimeInput.value.trim() 
      : (state.pickupTime || "خلال 20-30 دقيقة");
  }

  // 3. اسم العميل، رقم الهاتف، وملاحظة الفاتورة + حفظ بيانات العميل محلياً
  const customerName = DOM.orderCustomerNameInput ? DOM.orderCustomerNameInput.value.trim() : "";
  const phoneEl = document.getElementById("orderCustomerPhoneInput");
  const customerPhone = phoneEl ? phoneEl.value.trim() : "";
  const invoiceNoteEl = document.getElementById("orderInvoiceNoteInput");
  const invoiceNote = invoiceNoteEl ? invoiceNoteEl.value.trim() : "";
  saveCustomerProfile();

  // 4. توقيت إنشاء الطلب
  const now = new Date();
  const dateStr = now.toLocaleDateString("ar-EG", { year: "numeric", month: "long", day: "numeric" });
  const timeStr = now.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit", hour12: true });
  const orderTimeFormatted = `${dateStr} (${timeStr})`;

  const total = state.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  
  // بناء نص رسالة واتساب المنسقة
  let msg = `👑 *طلب جديد من منيو مطعم ${RESTAURANT.name} (${RESTAURANT.nameEn || ''})*\n`;
  msg += `━━━━━━━━━━━━━━━━━━━\n`;
  msg += `🕒 *توقيت إنشاء الطلب:* ${orderTimeFormatted}\n`;
  if (customerName) {
    msg += `👤 *اسم العميل:* ${customerName}\n`;
  }
  if (customerPhone) {
    msg += `📱 *رقم الهاتف:* ${customerPhone}\n`;
  }
  
  if (state.orderType === "delivery") {
    msg += `🛵 *نوع الطلب:* دليفري (توصيل للمنزل)\n`;
    msg += `📍 *عنوان التوصيل:* ${address}\n`;
  } else {
    msg += `🛍️ *نوع الطلب:* استلام من الفرع (تيك أواي)\n`;
    msg += `⏰ *ميعاد الاستلام المتوقع:* ${pickupTime}\n`;
  }

  msg += `💳 *طريقة الدفع:* ${state.paymentMethod}\n`;
  msg += `━━━━━━━━━━━━━━━━━━━\n`;
  msg += `📋 *تفاصيل الوجبات والطلبات:*\n`;
  
  state.cart.forEach((item, idx) => {
    const sizePart = item.weightKg
      ? ` [الوزن: ${item.sizeName} - ${Number(item.weightKg).toFixed(3).replace(/\.?0+$/, '')} كجم × ${Number(item.pricePerKg || 0).toFixed(0)} ${CURRENCY}/كجم]`
      : (item.sizeName ? ` [الحجم: ${item.sizeName}]` : '');
    const addonsPart = item.addons && item.addons.length ? ` + (${item.addons.map(a => a.name).join("، ")})` : '';
    const notePart = item.itemNote ? ` [ملاحظة: ${item.itemNote}]` : '';
    msg += `${idx + 1}. ${item.name}${sizePart}${addonsPart}${notePart} (${item.quantity}×) = ${(item.price * item.quantity).toFixed(2)} ${CURRENCY}\n`;
  });

  if (invoiceNote) {
    msg += `━━━━━━━━━━━━━━━━━━━\n`;
    msg += `📝 *ملاحظة على الفاتورة:* ${invoiceNote}\n`;
  }

  msg += `━━━━━━━━━━━━━━━━━━━\n`;
  msg += `💰 *المبلغ الإجمالي:* ${total.toFixed(2)} ${CURRENCY_FULL} (${CURRENCY})\n\n`;
  msg += `✨ *برجاء تأكيد استلام الطلب وبدء التجهيز. شكراً لاختياركم ${RESTAURANT.name}!*`;

  // حفظ الطلب في سجل الطلبات المحلي للمتابعة من العميل والإدارة (v3.2)
  saveOrderToLocalHistory({
    id: "ORD-" + Date.now().toString(36).toUpperCase(),
    createdAt: new Date().toISOString(),
    createdAtDisplay: orderTimeFormatted,
    customerName: customerName || "عميل",
    customerPhone,
    address,
    orderType: state.orderType,
    pickupTime,
    paymentMethod: state.paymentMethod,
    invoiceNote,
    items: state.cart.map(c => ({ name: c.name, sizeName: c.sizeName || "", weightKg: c.weightKg, addons: c.addons, itemNote: c.itemNote, quantity: c.quantity, price: c.price })),
    total: Math.round(total * 100) / 100,
    status: "pending",
    rejectionReason: ""
  });

  const phone = RESTAURANT.contact.whatsappOrderNumber;
  const url = `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
  
  showToast(`تم تجهيز تفاصيل طلبك وجارٍ فتح واتساب (${RESTAURANT.contact.whatsappDisplay}) 🚀`);
  window.open(url, "_blank");
}

// ==========================================================================
// 9. نافذة تفاصيل المنتج (Quick View Modal)
// ==========================================================================
let currentQuickViewSizeIdx = 0;

function selectQuickViewSize(idx, productId) {
  currentQuickViewSizeIdx = idx;
  const item = findMenuItem(productId);
  const sizes = getItemSizes(item);
  if (!item || !sizes[idx]) return;

  const grid = document.getElementById("modalSizesGrid");
  if (grid) {
    grid.querySelectorAll(".size-option-btn").forEach((btn, i) => {
      btn.classList.toggle("active", i === idx);
    });
  }

  const priceEl = document.getElementById("modalFoodPriceVal");
  if (priceEl) {
    priceEl.textContent = Number(sizes[idx].price).toFixed(2);
  }
}
window.selectQuickViewSize = selectQuickViewSize;

function addCurrentQuickViewToCart(productId) {
  const item = findMenuItem(productId);
  if (!item) return;

  let sizeObj = {};
  if (itemHasSizes(item)) {
    const sizes = getItemSizes(item);
    sizeObj = { ...(sizes[currentQuickViewSizeIdx] || sizes[0]) };
  }
  const addons = readSelectedAddons("qv");
  const itemNote = (document.getElementById("quickViewItemNote")?.value || "").trim();
  sizeObj.addons = addons;
  sizeObj.itemNote = itemNote;

  addToCart(productId, sizeObj);
  closeQuickView();
}
window.addCurrentQuickViewToCart = addCurrentQuickViewToCart;

// ==========================================================================
// 8.1 نافذة الاختيار الفوري والمباشر للأحجام والكمية (Direct 1-Click Fast Size Modal)
// ==========================================================================
let currentDirectSizeProductId = null;
let currentDirectSizeQty = 1;

function openDirectSizeModal(productId) {
  const item = findMenuItem(productId);
  if (!item) return;
  productId = item.id;

  if (item.isAvailable === false) {
    showToast("عذراً، هذا الصنف نفدت كميته حالياً ⚠️", "info");
    return;
  }

  if (isWeightItem(item)) {
    openWeightModal(productId);
    return;
  }

  // إذا لم يكن له أحجام، يُضاف فوراً للسلة
  if (!itemHasSizes(item)) {
    addToCart(productId, null, 1);
    return;
  }

  currentDirectSizeProductId = productId;
  currentDirectSizeQty = 1;

  const modal = document.getElementById("directSizeModal");
  const titleEl = document.getElementById("directSizeProductName");
  const descEl = document.getElementById("directSizeProductDesc");
  const grid = document.getElementById("directSizeOptionsGrid");
  const qtyValEl = document.getElementById("directSizeQtyVal");

  if (titleEl) titleEl.textContent = item.name;
  if (descEl) descEl.textContent = item.description || "اختر الحجم المطلوب ليتم اعتماده وإضافته مباشرة إلى طلبك ⚡";
  if (qtyValEl) qtyValEl.textContent = "1";

  if (grid) {
    grid.innerHTML = getItemSizes(item).map((sz, idx) => {
      const sd = getDiscountInfo(sz.price, sz.originalPrice);
      return `
      <button type="button" class="direct-size-choice-btn" onclick="event.stopPropagation(); onDirectSizeClick(${idx})">
        <div class="sz-info-col">
          <span class="sz-name">${escapeHtml(sz.name)}</span>
          <span class="sz-badge"><i class="fa-solid fa-cart-plus"></i> إضافة فورية للطلب</span>
        </div>
        <div class="sz-price-col">
          <span class="sz-price-num">${Number(sz.price).toFixed(0)}</span>
          <span class="sz-price-curr">${CURRENCY}</span>
          ${sd.hasDiscount ? `<span class="price-old-strike">${sd.oldPrice.toFixed(0)}</span>` : ""}
        </div>
      </button>`;
    }).join("");
  }

  const addonsBox = document.getElementById("directSizeAddonsBox");
  const addons = getItemAddons(item);
  if (addonsBox) {
    addonsBox.innerHTML = renderAddonsHtml(addons, "ds");
    addonsBox.style.display = addons.length ? "flex" : "none";
  }
  const noteEl = document.getElementById("directSizeItemNote");
  if (noteEl) noteEl.value = "";

  if (modal) {
    modal.classList.add("active");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }
}

function changeDirectSizeQty(delta) {
  currentDirectSizeQty = Math.max(1, currentDirectSizeQty + delta);
  const qtyValEl = document.getElementById("directSizeQtyVal");
  if (qtyValEl) qtyValEl.textContent = currentDirectSizeQty;
}

function onDirectSizeClick(sizeIdx) {
  if (currentDirectSizeProductId === null) return;
  const item = findMenuItem(currentDirectSizeProductId);
  const sizes = getItemSizes(item);
  if (!item || !sizes[sizeIdx]) return;

  const selectedSize = sizes[sizeIdx];
  const qty = currentDirectSizeQty || 1;
  const addons = readSelectedAddons("ds");
  const itemNote = (document.getElementById("directSizeItemNote")?.value || "").trim();

  // موافقة واختيار فوري مباشر: يضيف الصنف فوراً ويغلق النافذة دون أي خطوات إضافية!
  addToCart(item.id, { ...selectedSize, addons, itemNote }, qty);
  closeDirectSizeModal();
}

function closeDirectSizeModal() {
  const modal = document.getElementById("directSizeModal");
  if (modal) { modal.classList.remove("active"); modal.setAttribute("aria-hidden", "true"); }
  document.body.style.overflow = "";
  currentDirectSizeProductId = null;
  currentDirectSizeQty = 1;
}

window.openDirectSizeModal = openDirectSizeModal;
window.changeDirectSizeQty = changeDirectSizeQty;
window.onDirectSizeClick = onDirectSizeClick;
window.closeDirectSizeModal = closeDirectSizeModal;

// ==========================================================================
// 8.2 نافذة اختيار الوزن للأصناف المسعّرة بالكيلو (Weight Picker Modal) - v3.1
// ==========================================================================
let currentWeightProductId = null;
let currentWeightKg = 0;
let currentWeightQty = 1;

function ensureWeightModalDom() {
  let modal = document.getElementById("weightPickerModal");
  if (modal) return modal;
  modal = document.createElement("div");
  modal.className = "modal-backdrop direct-size-modal-backdrop weight-modal-backdrop";
  modal.id = "weightPickerModal";
  modal.setAttribute("aria-hidden", "true");
  modal.onclick = () => closeWeightModal();
  modal.innerHTML = `
    <div class="direct-size-dialog weight-dialog" onclick="event.stopPropagation()">
      <div class="direct-size-header">
        <div class="direct-size-title-group">
          <span class="direct-size-tag"><i class="fa-solid fa-scale-balanced"></i> البيع بالوزن</span>
          <h3 class="direct-size-product-name" id="weightProductName">الصنف</h3>
          <p class="direct-size-product-desc" id="weightProductUnitPrice"></p>
        </div>
        <button type="button" class="direct-size-close-btn" onclick="closeWeightModal()" aria-label="إغلاق النافذة"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="direct-size-body">
        <label class="direct-size-label"><i class="fa-solid fa-hand-pointer text-accent"></i> اختر وزناً جاهزاً:</label>
        <div class="weight-presets-grid" id="weightPresetsGrid"></div>
        <label class="direct-size-label" style="margin-top:0.8rem;"><i class="fa-solid fa-keyboard text-accent"></i> أو اكتب الوزن يدوياً:</label>
        <div class="weight-manual-row">
          <button type="button" class="stepper-btn" onclick="stepWeight(-1)" aria-label="إنقاص الوزن"><i class="fa-solid fa-minus"></i></button>
          <input type="number" inputmode="decimal" min="0" step="any" id="weightManualInput" class="weight-manual-input" oninput="onWeightManualInput()">
          <select id="weightManualUnit" class="weight-manual-unit" onchange="onWeightManualInput()">
            <option value="kg">كيلو</option>
            <option value="g">جرام</option>
          </select>
          <button type="button" class="stepper-btn" onclick="stepWeight(1)" aria-label="زيادة الوزن"><i class="fa-solid fa-plus"></i></button>
        </div>
        <div class="direct-size-quantity-box" style="margin-top:0.8rem;">
          <span class="direct-size-qty-label"><i class="fa-solid fa-cubes-stacked text-accent"></i> عدد العبوات:</span>
          <div class="direct-size-qty-stepper">
            <button type="button" class="stepper-btn" onclick="changeWeightQty(-1)" aria-label="تقليل"><i class="fa-solid fa-minus"></i></button>
            <span class="stepper-val" id="weightQtyVal">1</span>
            <button type="button" class="stepper-btn" onclick="changeWeightQty(1)" aria-label="زيادة"><i class="fa-solid fa-plus"></i></button>
          </div>
        </div>
        <div id="weightAddonsBox" class="item-addons-box" style="display:none;"></div>
        <div class="item-note-box" style="margin-top:0.65rem;">
          <label class="direct-size-label" for="weightItemNote"><i class="fa-solid fa-pen-to-square text-accent"></i> ملاحظة خاصة بالصنف (اختياري):</label>
          <input type="text" id="weightItemNote" class="order-form-input" placeholder="مثال: تقطيع رفيع، بدون شطة...">
        </div>
        <div class="weight-total-box">
          <span id="weightSummaryTxt">—</span>
          <strong id="weightTotalVal">0</strong>
        </div>
        <button type="button" class="modal-add-cart-btn weight-confirm-btn" id="weightConfirmBtn" onclick="confirmWeightToCart()">
          <i class="fa-solid fa-cart-plus"></i> إضافة للسلة
        </button>
      </div>
    </div>`;
  document.body.appendChild(modal);
  return modal;
}

function openWeightModal(productId) {
  const item = findMenuItem(productId);
  if (!item) return;
  if (item.isAvailable === false) {
    showToast("عذراً، هذا الصنف نفدت كميته حالياً ⚠️", "info");
    return;
  }
  if (!isWeightItem(item)) { openDirectSizeModal(item.id); return; }

  const modal = ensureWeightModalDom();
  currentWeightProductId = item.id;
  currentWeightQty = 1;
  currentWeightKg = Number(item.defaultWeight) > 0 ? Number(item.defaultWeight) : getItemWeightPresets(item)[0];

  document.getElementById("weightProductName").textContent = item.name;
  document.getElementById("weightProductUnitPrice").textContent = `سعر الكيلو: ${getItemPricePerKg(item).toFixed(0)} ${CURRENCY}`;
  document.getElementById("weightQtyVal").textContent = "1";
  document.getElementById("weightManualUnit").value = "kg";

  const grid = document.getElementById("weightPresetsGrid");
  grid.innerHTML = getItemWeightPresets(item).map(kg => `
    <button type="button" class="weight-preset-btn" data-kg="${kg}" onclick="event.stopPropagation(); selectWeightPreset(${kg})">
      <span class="wp-name">${formatWeightLabel(kg)}</span>
      <span class="wp-price">${(getItemPricePerKg(item) * kg).toFixed(0)} ${CURRENCY}</span>
    </button>`).join("");

  const wAddonsBox = document.getElementById("weightAddonsBox");
  const wAddons = getItemAddons(item);
  if (wAddonsBox) {
    wAddonsBox.innerHTML = renderAddonsHtml(wAddons, "weight");
    wAddonsBox.style.display = wAddons.length ? "flex" : "none";
  }
  const wNoteEl = document.getElementById("weightItemNote");
  if (wNoteEl) wNoteEl.value = "";

  refreshWeightModalUI(true);
  modal.classList.add("active");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function refreshWeightModalUI(syncInput) {
  const item = findMenuItem(currentWeightProductId);
  if (!item) return;
  if (syncInput) {
    const unit = document.getElementById("weightManualUnit").value;
    document.getElementById("weightManualInput").value = unit === "g"
      ? Math.round(currentWeightKg * 1000)
      : Math.round(currentWeightKg * 1000) / 1000;
  }
  document.querySelectorAll("#weightPresetsGrid .weight-preset-btn").forEach(btn => {
    btn.classList.toggle("active", Math.abs(Number(btn.dataset.kg) - currentWeightKg) < 0.0005);
  });
  const addonsExtra = readSelectedAddons("weight").reduce((s, a) => s + a.price, 0);
  const total = ((getItemPricePerKg(item) * currentWeightKg) + addonsExtra) * currentWeightQty;
  document.getElementById("weightSummaryTxt").textContent = currentWeightKg > 0
    ? `${formatWeightLabel(currentWeightKg)}${currentWeightQty > 1 ? ` × ${currentWeightQty}` : ''} — الإجمالي:`
    : "أدخل وزناً صحيحاً";
  document.getElementById("weightTotalVal").textContent = `${total.toFixed(2)} ${CURRENCY}`;
  const btn = document.getElementById("weightConfirmBtn");
  if (btn) btn.disabled = !(currentWeightKg > 0);
}

function selectWeightPreset(kg) {
  currentWeightKg = Number(kg) || 0;
  refreshWeightModalUI(true);
}

function onWeightManualInput() {
  const val = parseFloat(String(document.getElementById("weightManualInput").value).replace(",", "."));
  const unit = document.getElementById("weightManualUnit").value;
  currentWeightKg = val > 0 ? (unit === "g" ? val / 1000 : val) : 0;
  refreshWeightModalUI(false);
}

function stepWeight(dir) {
  const item = findMenuItem(currentWeightProductId);
  if (!item) return;
  const step = Number(item.weightStep) > 0 ? Number(item.weightStep) : 0.25;
  currentWeightKg = Math.max(step, Math.round((currentWeightKg + dir * step) * 1000) / 1000);
  refreshWeightModalUI(true);
}

function changeWeightQty(delta) {
  currentWeightQty = Math.max(1, currentWeightQty + delta);
  document.getElementById("weightQtyVal").textContent = currentWeightQty;
  refreshWeightModalUI(false);
}

function confirmWeightToCart() {
  if (currentWeightProductId === null || !(currentWeightKg > 0)) {
    showToast("برجاء اختيار أو كتابة وزن صحيح ⚖️", "info");
    return;
  }
  const addons = readSelectedAddons("weight");
  const itemNote = (document.getElementById("weightItemNote")?.value || "").trim();
  addToCart(currentWeightProductId, { weightKg: Math.round(currentWeightKg * 1000) / 1000, addons, itemNote }, currentWeightQty);
  closeWeightModal();
}

function closeWeightModal() {
  const modal = document.getElementById("weightPickerModal");
  if (modal) { modal.classList.remove("active"); modal.setAttribute("aria-hidden", "true"); }
  document.body.style.overflow = "";
  currentWeightProductId = null;
}

window.openWeightModal = openWeightModal;
window.selectWeightPreset = selectWeightPreset;
window.onWeightManualInput = onWeightManualInput;
window.stepWeight = stepWeight;
window.changeWeightQty = changeWeightQty;
window.confirmWeightToCart = confirmWeightToCart;
window.closeWeightModal = closeWeightModal;

function openQuickView(productId, autoFocusSizes = false) {
  const item = findMenuItem(productId);
  if (!item || !DOM.modalContentBody) return;

  if (isWeightItem(item)) {
    openWeightModal(item.id);
    return;
  }

  currentQuickViewSizeIdx = 0;
  const isAvailable = item.isAvailable !== false;
  const sizes = getItemSizes(item);
  const hasSizes = itemHasSizes(item);
  const initialPrice = hasSizes ? Number(sizes[0].price) : Number(item.price);
  const safeId = String(item.id).replace(/'/g, "\\'");

  let tagsHtml = "";
  if (!isAvailable) {
    tagsHtml += `<span class="badge-tag sold-out"><i class="fa-solid fa-ban"></i> غير متوفر حالياً</span>`;
  }
  if (hasSizes) {
    tagsHtml += `<span class="badge-has-sizes"><i class="fa-solid fa-layer-group"></i> ${sizes.length} أحجام متاحة</span>`;
  }
  if (item.tags && item.tags.includes("bestseller")) tagsHtml += `<span class="badge-tag bestseller"><i class="fa-solid fa-star"></i> الأكثر طلباً</span>`;
  if (item.tags && item.tags.includes("spicy")) tagsHtml += `<span class="badge-tag spicy"><i class="fa-solid fa-pepper-hot"></i> حار نار</span>`;
  if (item.tags && item.tags.includes("family")) tagsHtml += `<span class="badge-tag family"><i class="fa-solid fa-users"></i> وجبة عائلية</span>`;
  if (item.tags && item.tags.includes("new")) tagsHtml += `<span class="badge-tag new"><i class="fa-solid fa-sparkles"></i> جديد</span>`;

  // قسم اختيار الأحجام
  let sizesSelectorHtml = "";
  if (hasSizes) {
    sizesSelectorHtml = `
      <div class="modal-sizes-box">
        <label class="modal-sizes-label"><i class="fa-solid fa-arrows-split-up-and-left"></i> اختر الحجم المطلوب:</label>
        <div class="modal-sizes-grid" id="modalSizesGrid">
          ${sizes.map((sz, sIdx) => `
            <button type="button" class="size-option-btn ${sIdx === 0 ? 'active' : ''}" onclick="selectQuickViewSize(${sIdx}, '${safeId}')">
              <span class="opt-name">${escapeHtml(sz.name)}</span>
              <span class="opt-price">${Number(sz.price).toFixed(0)} ${CURRENCY}</span>
            </button>
          `).join("")}
        </div>
      </div>
    `;
  }

  const actionButton = isAvailable
    ? `<button class="modal-add-cart-btn" onclick="addCurrentQuickViewToCart('${safeId}')">
         <i class="fa-solid fa-plus"></i> أضف هذا الصنف للطلب
       </button>`
    : `<button class="modal-add-cart-btn" disabled style="background:#4b5563; cursor:not-allowed;">
         <i class="fa-solid fa-ban"></i> عذراً، هذا الصنف نفدت كميته حالياً
       </button>`;

  DOM.modalContentBody.innerHTML = `
    <img 
      src="${item.image}" 
      alt="${item.name}" 
      class="modal-food-img" 
      onerror="this.src='data:image/svg+xml;utf8,<svg xmlns=\\'http://www.w3.org/2000/svg\\' width=\\'400\\' height=\\'250\\'><rect fill=\\'%231f1f2a\\' width=\\'400\\' height=\\'250\\'/><text fill=\\'%23ff5722\\' font-size=\\'36\\' x=\\'50%\\' y=\\'55%\\' text-anchor=\\'middle\\'>🍽️</text></svg>';"
    >
    <div class="modal-details">
      <div class="modal-header-row">
        <div>
          <h3 class="modal-food-title">${item.name}</h3>
          ${item.nameEn ? `<span class="meal-en-name" style="font-size:0.85rem;">${item.nameEn}</span>` : ''}
        </div>
        <div class="modal-food-price">
          <span id="modalFoodPriceVal">${initialPrice.toFixed(2)}</span> 
          <span class="currency">${CURRENCY}</span>
        </div>
      </div>
      
      <div class="modal-tags">${tagsHtml}</div>

      ${sizesSelectorHtml}

      ${getItemAddons(item).length ? `<div class="item-addons-box">${renderAddonsHtml(getItemAddons(item), "qv")}</div>` : ""}
      <div class="item-note-box" style="margin-top:0.65rem;">
        <label class="modal-sizes-label" for="quickViewItemNote"><i class="fa-solid fa-pen-to-square"></i> ملاحظة خاصة بالصنف (اختياري):</label>
        <input type="text" id="quickViewItemNote" class="order-form-input" placeholder="مثال: بدون بصل، تسوية زيادة، صوص جانبي...">
      </div>

      <h5 class="modal-desc-heading">المكونات وتفاصيل الوجبة:</h5>
      <p class="modal-food-desc">${item.description || 'وجبة طازجة وشهية محضرة بأعلى معايير الجودة والتتبيلة الخاصة.'}</p>

      <div class="modal-nutrition-grid">
        <div class="nutri-item">
          <div class="nutri-label"><i class="fa-solid fa-fire text-accent"></i> السعرات</div>
          <div class="nutri-val">${item.calories ? `${item.calories} kcal` : 'متوازنة'}</div>
        </div>
        <div class="nutri-item">
          <div class="nutri-label"><i class="fa-regular fa-clock text-accent"></i> مدة التجهيز</div>
          <div class="nutri-val">${item.prepTime || '10-15 دقيقة'}</div>
        </div>
        <div class="nutri-item">
          <div class="nutri-label"><i class="fa-solid fa-award text-accent"></i> الجودة</div>
          <div class="nutri-val">طازج يومياً</div>
        </div>
      </div>

      <div class="modal-actions-bar">
        ${actionButton}
      </div>
    </div>
  `;

  const modal = DOM.quickViewModal || document.getElementById("quickViewModal");
  if (modal) {
    modal.classList.add("active");
    document.body.style.overflow = "hidden";
  }
}

function closeQuickView() {
  const modal = DOM.quickViewModal || document.getElementById("quickViewModal");
  if (modal) {
    modal.classList.remove("active");
    document.body.style.overflow = "";
  }
}

// نافذة اختيار رقم الاتصال المباشر
function togglePhoneModal(open = true) {
  const modal = DOM.phoneModal || document.getElementById("phoneModal");
  if (!modal) return;
  if (open) {
    modal.classList.add("active");
    document.body.style.overflow = "hidden";
  } else {
    modal.classList.remove("active");
    document.body.style.overflow = "";
  }
}

// رسائل التنبيه العائمة (Toast)
function showToast(message, type = "success") {
  const container = DOM.toastContainer || document.getElementById("toastContainer");
  if (!container) return;

  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  
  const icon = type === "success" 
    ? '<i class="fa-solid fa-circle-check" style="color:var(--accent-green)"></i>' 
    : '<i class="fa-solid fa-circle-info" style="color:var(--primary)"></i>';

  toast.innerHTML = `${icon} <span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add("toast-remove");
    setTimeout(() => toast.remove(), 300);
  }, 2500);
}

// ==========================================================================
// 10. إعداد مستمعي الأحداث (Event Listeners)
// ==========================================================================
function setupEventListeners() {
  // 1. التبديل بين الفئات
  const catTabs = DOM.categoryTabs || document.querySelectorAll(".category-tab");
  if (catTabs && catTabs.length > 0) {
    catTabs.forEach(tab => {
      tab.addEventListener("click", () => {
        const cat = tab.getAttribute("data-category");
        selectCategory(cat);
      });
    });
  }

  // 2. الفلاتر السريعة
  const dietPills = DOM.dietPills || document.querySelectorAll(".diet-filter-pill");
  if (dietPills && dietPills.length > 0) {
    dietPills.forEach(pill => {
      pill.addEventListener("click", () => {
        const filter = pill.getAttribute("data-filter");
        selectFilter(filter);
      });
    });
  }

  // 3. البحث الفوري
  if (DOM.searchInput) {
    DOM.searchInput.addEventListener("input", (e) => {
      state.searchQuery = e.target.value;
      if (DOM.clearSearchBtn) DOM.clearSearchBtn.style.display = state.searchQuery ? "flex" : "none";
      renderProducts();
    });
  }

  if (DOM.clearSearchBtn) {
    DOM.clearSearchBtn.addEventListener("click", () => {
      if (DOM.searchInput) DOM.searchInput.value = "";
      state.searchQuery = "";
      DOM.clearSearchBtn.style.display = "none";
      renderProducts();
      if (DOM.searchInput) DOM.searchInput.focus();
    });
  }

  if (DOM.searchFocusBtn) {
    DOM.searchFocusBtn.addEventListener("click", () => {
      if (DOM.searchInput) {
        DOM.searchInput.focus();
        DOM.searchInput.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });
  }

  // 4. الفرز حسب السعر والاسم
  if (DOM.priceSortSelect) {
    DOM.priceSortSelect.addEventListener("change", (e) => {
      state.sortBy = e.target.value;
      renderProducts();
    });
  }

  // 5. زر إعادة ضبط البحث
  if (DOM.resetSearchBtn) {
    DOM.resetSearchBtn.addEventListener("click", () => {
      state.searchQuery = "";
      state.currentCategory = "all";
      state.activeDietFilter = "all";
      state.sortBy = "default";
      if (DOM.searchInput) DOM.searchInput.value = "";
      if (DOM.clearSearchBtn) DOM.clearSearchBtn.style.display = "none";
      if (DOM.priceSortSelect) DOM.priceSortSelect.value = "default";

      document.querySelectorAll(".category-tab").forEach(t => {
        t.classList.toggle("active", t.getAttribute("data-category") === "all");
      });
      document.querySelectorAll(".diet-filter-pill").forEach(p => {
        p.classList.toggle("active", p.getAttribute("data-filter") === "all");
      });

      renderProducts();
    });
  }

  // 6. أحداث سلة الطلبات
  const floatingBtn = DOM.floatingCartBtn || document.getElementById("floatingCartBtn");
  if (floatingBtn) {
    floatingBtn.addEventListener("click", () => toggleCartDrawer(true));
  }

  const cartTrigger = DOM.cartTriggerBtn || document.getElementById("cartTriggerBtn");
  if (cartTrigger) {
    cartTrigger.addEventListener("click", () => toggleCartDrawer(true));
  }

  const cartClose = DOM.cartCloseBtn || document.getElementById("cartCloseBtn");
  if (cartClose) {
    cartClose.addEventListener("click", () => toggleCartDrawer(false));
  }

  const cartBackdrop = DOM.cartDrawerBackdrop || document.getElementById("cartDrawerBackdrop");
  if (cartBackdrop) {
    cartBackdrop.addEventListener("click", () => toggleCartDrawer(false));
  }

  const clearCartBtn = DOM.clearCartBtn || document.getElementById("clearCartBtn");
  if (clearCartBtn) {
    clearCartBtn.addEventListener("click", clearCart);
  }

  const checkoutBtn = DOM.checkoutWhatsappBtn || document.getElementById("checkoutWhatsappBtn");
  if (checkoutBtn) {
    checkoutBtn.addEventListener("click", handleWhatsappCheckout);
  }

  // أحداث نوع الطلب (دليفري أو استلام)
  const orderTypeBtns = document.querySelectorAll(".order-type-btn");
  if (orderTypeBtns.length > 0) {
    orderTypeBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        orderTypeBtns.forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        state.orderType = btn.getAttribute("data-type");

        const deliveryBlock = DOM.deliveryAddressBlock || document.getElementById("deliveryAddressBlock");
        const pickupBlock = DOM.pickupTimeBlock || document.getElementById("pickupTimeBlock");

        if (state.orderType === "delivery") {
          if (deliveryBlock) deliveryBlock.style.display = "block";
          if (pickupBlock) pickupBlock.style.display = "none";
        } else {
          if (deliveryBlock) deliveryBlock.style.display = "none";
          if (pickupBlock) pickupBlock.style.display = "block";
        }
      });
    });
  }

  // أزرار أوقات الاستلام السريعة
  const pickupChips = document.querySelectorAll(".pickup-chip");
  if (pickupChips.length > 0) {
    pickupChips.forEach(chip => {
      chip.addEventListener("click", () => {
        pickupChips.forEach(c => c.classList.remove("active"));
        chip.classList.add("active");
        const timeVal = chip.getAttribute("data-time");
        state.pickupTime = timeVal;
        const pickupInput = DOM.orderPickupTimeInput || document.getElementById("orderPickupTimeInput");
        if (pickupInput) pickupInput.value = timeVal;
      });
    });
  }

  if (DOM.orderPickupTimeInput) {
    DOM.orderPickupTimeInput.addEventListener("input", (e) => {
      state.pickupTime = e.target.value;
    });
  }

  // أزرار طرق الدفع — تفويض أحداث موثوق (v3.2) يعمل حتى بعد إعادة بناء القائمة من config.js
  document.addEventListener("click", (e) => {
    const btn = e.target && e.target.closest ? e.target.closest(".payment-method-btn") : null;
    if (!btn) return;
    e.preventDefault();
    const container = btn.closest("#paymentMethodToggle") || document;
    container.querySelectorAll(".payment-method-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    state.paymentMethod = btn.getAttribute("data-payment") || btn.textContent.trim();
    saveCustomerProfile();
  });

  // حفظ بيانات العميل المتكررة تلقائياً عند الكتابة (v3.2)
  ["orderCustomerNameInput", "orderCustomerPhoneInput", "orderAddressInput"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("input", saveCustomerProfile);
  });
  loadCustomerProfile();

  if (DOM.orderAddressInput) {
    DOM.orderAddressInput.addEventListener("input", () => {
      DOM.orderAddressInput.classList.remove("has-error");
    });
  }

  // 7. أحداث نافذة الاتصال الهاتفي
  if (DOM.callPopupBtn) {
    DOM.callPopupBtn.addEventListener("click", () => togglePhoneModal(true));
  }
  if (DOM.phoneModalCloseBtn) {
    DOM.phoneModalCloseBtn.addEventListener("click", () => togglePhoneModal(false));
  }
  if (DOM.phoneModal) {
    DOM.phoneModal.addEventListener("click", (e) => {
      if (e.target === DOM.phoneModal) togglePhoneModal(false);
    });
  }

  // 8. أحداث نافذة تفاصيل الوجبة
  if (DOM.modalCloseBtn) {
    DOM.modalCloseBtn.addEventListener("click", closeQuickView);
  }
  if (DOM.quickViewModal) {
    DOM.quickViewModal.addEventListener("click", (e) => {
      if (e.target === DOM.quickViewModal) closeQuickView();
    });
  }

  // 9. زر الصعود للأعلى
  window.addEventListener("scroll", () => {
    const scrollPos = window.scrollY;
    if (DOM.scrollTopBtn) {
      if (scrollPos > 400) {
        DOM.scrollTopBtn.classList.add("visible");
      } else {
        DOM.scrollTopBtn.classList.remove("visible");
      }
    }
  });

  if (DOM.scrollTopBtn) {
    DOM.scrollTopBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  // إغلاق النوافذ عند الضغط على Escape
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (typeof closeDirectSizeModal === "function") closeDirectSizeModal();
      if (typeof closeWeightModal === "function") closeWeightModal();
      closeQuickView();
      toggleCartDrawer(false);
      togglePhoneModal(false);
    }
  });
}

// دالة دعم عرض الصور المحلية المحفوظة بمسار pic/<folder>/<file> من القرص أو من ذاكرة المتصفح المؤقتة
const MENU_IMG_FALLBACK_SVG = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='100' height='100'><rect fill='%231f1f2a' width='100' height='100'/><text fill='%23ff5722' font-size='28' x='50%' y='56%' text-anchor='middle'>🍽️</text></svg>";

function lookupLocalPicCache(rawPath) {
  if (!rawPath) return "";
  try {
    const cacheRaw = localStorage.getItem("bederpos_local_pic_cache");
    if (cacheRaw) {
      const cache = JSON.parse(cacheRaw);
      if (cache && cache[rawPath]) return cache[rawPath];
    }
  } catch (e) {}
  try {
    const histRaw = localStorage.getItem("bederpos_image_history");
    if (histRaw) {
      const hist = JSON.parse(histRaw);
      if (Array.isArray(hist)) {
        const hit = hist.find(h => h && (h.url === rawPath || h.path === rawPath) && h.previewDataUrl);
        if (hit) return hit.previewDataUrl;
      }
    }
  } catch (e) {}
  return "";
}

function handleMenuImgError(imgEl, rawPath) {
  if (!imgEl) return;
  imgEl.onerror = null;
  const cached = lookupLocalPicCache(rawPath || imgEl.getAttribute("src") || "");
  if (cached) {
    imgEl.src = cached;
    return;
  }
  imgEl.src = MENU_IMG_FALLBACK_SVG;
}

// ==========================================================================
// 11. تصدير الدوال التفاعلية عالمياً (Global Exports)
// ==========================================================================
window.handleMenuImgError = handleMenuImgError;
window.selectCategory = selectCategory;
window.selectFilter = selectFilter;
window.toggleCartDrawer = toggleCartDrawer;
window.togglePhoneModal = togglePhoneModal;
window.addToCart = addToCart;
window.updateCartItemQty = updateCartItemQty;
window.removeCartItem = removeCartItem;
window.clearCart = clearCart;
window.openQuickView = openQuickView;
window.closeQuickView = closeQuickView;
window.handleWhatsappCheckout = handleWhatsappCheckout;

// دوال مساعدة لحساب تدرجات وتباين الألوان ديناميكياً لأي ثيم (نهاري أو ليلي)
function parseHexToRgb(hex) {
  if (!hex || typeof hex !== "string") return null;
  let clean = hex.trim().replace(/^#/, "");
  if (clean.length === 3) {
    clean = clean.split("").map((c) => c + c).join("");
  }
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16)
  };
}

function rgbToHex(r, g, b) {
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return "#" + [clamp(r), clamp(g), clamp(b)].map((v) => v.toString(16).padStart(2, "0")).join("");
}

function mixHexColors(hexA, hexB, weightB = 0.5) {
  const a = parseHexToRgb(hexA);
  const b = parseHexToRgb(hexB);
  if (!a) return hexB || "#0f0f14";
  if (!b) return hexA;
  const w = Math.max(0, Math.min(1, weightB));
  return rgbToHex(
    a.r * (1 - w) + b.r * w,
    a.g * (1 - w) + b.g * w,
    a.b * (1 - w) + b.b * w
  );
}

function hexToRgbaString(hex, alpha = 1) {
  const rgb = parseHexToRgb(hex);
  if (!rgb) return `rgba(255, 87, 34, ${alpha})`;
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
}

// تطبيق الألوان والتصميم من الإعدادات ديناميكياً وتوحيد كافة متغيرات الوضع النهاري والليلي
function applyThemeFromConfig() {
  if (!CONFIG || !CONFIG.theme) return;

  const root = document.documentElement;
  const t = CONFIG.theme;
  const isLight = Boolean(t.isLight);

  const primary = t.primaryColor || "#ff5722";
  const secondary = t.secondaryColor || primary;
  const bgBody = t.bgBody || (isLight ? "#f8fafc" : "#0f0f14");
  const bgSurface = t.bgSurface || (isLight ? "#ffffff" : mixHexColors(bgBody, "#ffffff", 0.05));
  const bgCard = t.bgCard || (isLight ? "#ffffff" : mixHexColors(bgBody, "#ffffff", 0.09));
  const textColor = t.textColor || (isLight ? "#0f172a" : "#f3f4f6");

  // 1. الألوان الأساسية والتدرجات والتوهج
  root.style.setProperty("--primary", primary);
  root.style.setProperty("--secondary", secondary);
  root.style.setProperty("--primary-glow", hexToRgbaString(primary, isLight ? 0.28 : 0.36));
  root.style.setProperty("--primary-soft", hexToRgbaString(primary, isLight ? 0.12 : 0.18));
  root.style.setProperty("--border-focus", hexToRgbaString(primary, 0.55));
  root.style.setProperty("--grad-primary", `linear-gradient(135deg, ${primary} 0%, ${secondary} 100%)`);

  // 2. الخلفيات والأسطح الموحدة حسب الوضع (نهاري فاتح / ليلي داكن)
  root.style.setProperty("--bg-body", bgBody);
  root.style.setProperty("--bg-surface", bgSurface);
  root.style.setProperty("--bg-card", bgCard);

  if (isLight) {
    // وضع نهاري فاتح موحد بالكامل — خالٍ تماماً من أي أجزاء داكنة أو سوداء
    const bgOuter = mixHexColors(bgBody, primary, 0.06);
    const bgCardHover = mixHexColors(bgCard, primary, 0.04);
    const heroTop = mixHexColors(bgBody, primary, 0.12);
    const announceStart = mixHexColors(bgBody, primary, 0.09);
    const announceEnd = mixHexColors(bgBody, secondary, 0.09);
    const bannerEnd = mixHexColors(bgBody, primary, 0.07);
    const footerTop = mixHexColors(bgBody, primary, 0.05);
    const footerBottom = mixHexColors(bgBody, primary, 0.11);
    const badgeText = mixHexColors(primary, "#0f172a", 0.22); // تباين عالٍ جداً للأرقام على الخلفية الفاتحة
    const textSecondary = mixHexColors(textColor, "#475569", 0.42);
    const textMuted = mixHexColors(textColor, "#64748b", 0.58);

    root.style.setProperty("--bg-outer", bgOuter);
    root.style.setProperty("--bg-card-hover", bgCardHover);
    root.style.setProperty("--bg-announcement", `linear-gradient(90deg, ${announceStart} 0%, ${bgSurface} 50%, ${announceEnd} 100%)`);
    root.style.setProperty("--bg-hero", `linear-gradient(180deg, ${heroTop} 0%, ${bgBody} 100%)`);
    root.style.setProperty("--bg-sticky-nav", hexToRgbaString(bgBody, 0.96));
    root.style.setProperty("--bg-banner", `linear-gradient(135deg, ${bgSurface} 0%, ${bannerEnd} 100%)`);
    root.style.setProperty("--bg-footer", `linear-gradient(180deg, ${footerTop} 0%, ${footerBottom} 100%)`);
    root.style.setProperty("--bg-footer-card", bgSurface);
    root.style.setProperty("--bg-pill", bgSurface);
    root.style.setProperty("--bg-pill-hover", mixHexColors(bgSurface, primary, 0.09));
    root.style.setProperty("--bg-input", bgSurface);

    // عدّادات الأصناف عالية التباين في الوضع النهاري
    root.style.setProperty("--bg-count-badge", hexToRgbaString(primary, 0.14));
    root.style.setProperty("--text-count-badge", badgeText);
    root.style.setProperty("--border-count-badge", hexToRgbaString(primary, 0.36));

    // النصوص والحدود في الوضع النهاري
    root.style.setProperty("--text-heading", textColor);
    root.style.setProperty("--text-primary", textColor);
    root.style.setProperty("--text-secondary", textSecondary);
    root.style.setProperty("--text-muted", textMuted);
    root.style.setProperty("--border-subtle", hexToRgbaString(primary, 0.18));
    root.style.setProperty("--border-strong", hexToRgbaString(primary, 0.30));

    document.body.classList.add("light-theme-mode");
  } else {
    // وضع ليلي داكن فاخر ومتناسق الألوان
    const bgOuter = mixHexColors(bgBody, "#000000", 0.38);
    const bgCardHover = mixHexColors(bgCard, "#ffffff", 0.06);
    const heroTop = mixHexColors(bgSurface, primary, 0.16);
    const announceMid = mixHexColors(bgSurface, primary, 0.14);
    const footerBottom = mixHexColors(bgBody, "#000000", 0.35);

    root.style.setProperty("--bg-outer", bgOuter);
    root.style.setProperty("--bg-card-hover", bgCardHover);
    root.style.setProperty("--bg-announcement", `linear-gradient(90deg, ${bgSurface} 0%, ${announceMid} 50%, ${bgSurface} 100%)`);
    root.style.setProperty("--bg-hero", `linear-gradient(180deg, ${heroTop} 0%, ${bgBody} 100%)`);
    root.style.setProperty("--bg-sticky-nav", hexToRgbaString(bgBody, 0.96));
    root.style.setProperty("--bg-banner", `linear-gradient(135deg, ${bgCard} 0%, ${bgSurface} 100%)`);
    root.style.setProperty("--bg-footer", `linear-gradient(180deg, ${bgBody} 0%, ${footerBottom} 100%)`);
    root.style.setProperty("--bg-footer-card", bgSurface);
    root.style.setProperty("--bg-pill", bgSurface);
    root.style.setProperty("--bg-pill-hover", bgCard);
    root.style.setProperty("--bg-input", bgSurface);

    // عدّادات الأصناف عالية التباين في الوضع الليلي
    root.style.setProperty("--bg-count-badge", hexToRgbaString(primary, 0.24));
    root.style.setProperty("--text-count-badge", "#ffffff");
    root.style.setProperty("--border-count-badge", hexToRgbaString(primary, 0.52));

    // النصوص والحدود في الوضع الليلي
    root.style.setProperty("--text-heading", "#ffffff");
    root.style.setProperty("--text-primary", textColor);
    root.style.setProperty("--text-secondary", "#cbd5e1");
    root.style.setProperty("--text-muted", "#94a3b8");
    root.style.setProperty("--border-subtle", "rgba(255, 255, 255, 0.10)");
    root.style.setProperty("--border-strong", "rgba(255, 255, 255, 0.20)");

    document.body.classList.remove("light-theme-mode");
  }

  if (t.borderRadius) {
    root.style.setProperty("--radius-md", t.borderRadius);
    root.style.setProperty("--radius-lg", `calc(${t.borderRadius} + 6px)`);
  }
}

// ==========================================================================
// 12. تشغيل وتهيئة التطبيق (Bootstrap Application)
// ==========================================================================
function syncMenuLiveFromConfig() {
  refreshConfigState();
  applyThemeFromConfig();
  syncPageMetadata();
  renderTemplateFromConfig();
  updateRestaurantStatus();
  updateCategoryCounts();
  state.currentCategory = "all";
  renderProducts();
}

function initApp() {
  refreshConfigState();
  applyThemeFromConfig();
  syncPageMetadata();
  initDOM();
  renderTemplateFromConfig();
  updateRestaurantStatus();
  updateCategoryCounts();
  renderProducts();
  setupEventListeners();
  loadCartFromStorage();
  console.log(`👑 تم تحميل منيو "${RESTAURANT.name}" بنجاح!`);
}

// مزامنة تلقائية فورية بين التبويبات: عند حفظ أي تعديل في لوحة التحكم تتحدث صفحة المنيو والميتا لحظياً
window.addEventListener("storage", (e) => {
  if (e.key === "restaurant_custom_config") {
    syncMenuLiveFromConfig();
  }
});

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initApp);
} else {
  initApp();
}

// فحص حالة المطعم تلقائياً كل دقيقة
setInterval(updateRestaurantStatus, 60000);

// ==========================================================================
// 13. حفظ بيانات العميل المتكررة + متابعة حالة الطلبات (v3.2)
// ==========================================================================
function saveCustomerProfile() {
  try {
    const profile = {
      name: (document.getElementById("orderCustomerNameInput")?.value || "").trim(),
      phone: (document.getElementById("orderCustomerPhoneInput")?.value || "").trim(),
      address: (document.getElementById("orderAddressInput")?.value || "").trim(),
      paymentMethod: state.paymentMethod || "",
      orderType: state.orderType || "delivery"
    };
    localStorage.setItem("bederpos_customer_profile", JSON.stringify(profile));
  } catch (e) {}
}

function loadCustomerProfile() {
  try {
    const raw = localStorage.getItem("bederpos_customer_profile");
    if (!raw) return;
    const p = JSON.parse(raw);
    if (p.name && document.getElementById("orderCustomerNameInput")) document.getElementById("orderCustomerNameInput").value = p.name;
    if (p.phone && document.getElementById("orderCustomerPhoneInput")) document.getElementById("orderCustomerPhoneInput").value = p.phone;
    if (p.address && document.getElementById("orderAddressInput")) document.getElementById("orderAddressInput").value = p.address;
    if (p.paymentMethod) {
      state.paymentMethod = p.paymentMethod;
      document.querySelectorAll(".payment-method-btn").forEach(b => {
        b.classList.toggle("active", b.getAttribute("data-payment") === p.paymentMethod);
      });
    }
  } catch (e) {}
}

function saveOrderToLocalHistory(orderObj) {
  try {
    const list = JSON.parse(localStorage.getItem("bederpos_orders_list") || "[]");
    list.unshift(orderObj);
    localStorage.setItem("bederpos_orders_list", JSON.stringify(list.slice(0, 100)));
  } catch (e) {}
}

function openMyOrdersModal() {
  const modal = document.getElementById("myOrdersModal");
  const body = document.getElementById("myOrdersListBody");
  if (!modal || !body) return;
  let orders = [];
  try { orders = JSON.parse(localStorage.getItem("bederpos_orders_list") || "[]"); } catch (e) {}

  if (!orders.length) {
    body.innerHTML = `<div style="text-align:center; padding:2rem; color:var(--text-muted);"><i class="fa-solid fa-receipt" style="font-size:2rem; margin-bottom:0.5rem;"></i><p>لا توجد طلبات مسجلة بعد على هذا الجهاز.</p></div>`;
  } else {
    body.innerHTML = orders.map(o => {
      const stMap = {
        pending: { cls: "pending", txt: "قيد الانتظار ⏳" },
        confirmed: { cls: "confirmed", txt: "مؤكد الاستلام ✅" },
        rejected: { cls: "rejected", txt: "مرفوض ❌" }
      };
      const st = stMap[o.status] || stMap.pending;
      return `
        <div class="order-track-card">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; margin-bottom:0.4rem;">
            <strong style="color:var(--text-heading);">${escapeHtml(o.id)}</strong>
            <span class="order-status-pill ${st.cls}">${st.txt}</span>
          </div>
          <div style="font-size:0.78rem; color:var(--text-secondary); margin-bottom:0.35rem;">
            ${escapeHtml(o.createdAtDisplay || "")} • ${escapeHtml(o.paymentMethod || "")} • <strong>${Number(o.total || 0).toFixed(2)} ${CURRENCY}</strong>
          </div>
          <div style="font-size:0.8rem; color:var(--text-primary);">
            ${(o.items || []).map(i => `${escapeHtml(i.name)}${i.sizeName ? ` (${escapeHtml(i.sizeName)})` : ""} ×${i.quantity}`).join("، ")}
          </div>
          ${o.invoiceNote ? `<div style="font-size:0.76rem; color:var(--text-muted); margin-top:4px;">📝 ${escapeHtml(o.invoiceNote)}</div>` : ""}
          ${o.status === "rejected" && o.rejectionReason ? `<div style="font-size:0.8rem; color:#f87171; margin-top:6px; padding:6px 8px; border-radius:8px; background:rgba(239,68,68,0.1);">سبب الرفض: ${escapeHtml(o.rejectionReason)}</div>` : ""}
        </div>`;
    }).join("");
  }
  modal.classList.add("active");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function closeMyOrdersModal() {
  const modal = document.getElementById("myOrdersModal");
  if (modal) { modal.classList.remove("active"); modal.setAttribute("aria-hidden", "true"); }
  document.body.style.overflow = "";
}
window.openMyOrdersModal = openMyOrdersModal;
window.closeMyOrdersModal = closeMyOrdersModal;
