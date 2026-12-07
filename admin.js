/**
 * ================================================================================================
 * 👑 لوحة تحكم منيو المطاعم الذكية الاحترافية (BederPOS Smart Restaurant Menu Engine)
 * ملف المنطق البرمجي التفاعلي: admin.js (الإصدار 2.5 المتكامل)
 * ================================================================================================
 * يدعم:
 * 1. دعم تعدد الأحجام والأسعار للأصناف (Multi-sizes) مع محدد أحجام ديناميكي.
 * 2. نظام قوالب المظهر والتصميم (Themes Customizer & Presets) مع 8 ثيمات جاهزة وحفظ قوالب مخصصة.
 * 3. إدارة كاملة للتصنيفات (CRUD Categories) مع إعادة الترتيب وحذف الأقسام.
 * 4. خيارات الحذف الشامل (Batch Deletion): حذف قسم مع كل وجباته، وتصفير المنيو بالكامل (Reset Menu).
 * 5. نظام النسخ الاحتياطي التلقائي (BederPOS Auto Backup) مع استرجاع وتنزيل ورفع ملفات JSON.
 * 6. إدارة متقدمة للصور (Image Manager & History): رفع وضغط الصور من الكمبيوتر وأرشيف وسائط كامل.
 * 7. استيراد وتصدير Excel و CSV عبر SheetJS وتصدير ملف config.js جاهز للنشر على GitHub.
 * ================================================================================================
 */

// حالة التطبيق في لوحة التحكم
let appConfig = null;
let currentTab = "general";
let editingCategoryId = null;
let editingItemId = null;
let currentSizes = []; // الأحجام الخاصة بالوجبة قيد التعديل
let pendingExcelItems = [];
let pendingExcelMeta = { totalCategories: 0, newCategories: [], skippedRows: 0, categoryCounts: {} };
let imageTargetInputId = null; // الحقل المستهدف عند الاختيار من أرشيف الصور
let projectDirHandle = null;   // مقبض مجلد المشروع للمزامنة المباشرة (File System Access API)

// القوالب الجاهزة المعتمدة (16 Built-in Modern Themes - Unified Light & Dark)
const BUILTIN_THEMES = [
  {
    id: "royal-zinger",
    name: "الملكي الداكن (زنجر كينج)",
    desc: "برتقالي وأسود ملكي فخم مع توهج ناري",
    primaryColor: "#ff5722",
    secondaryColor: "#ff8a00",
    bgBody: "#0f0f14",
    bgSurface: "#171720",
    bgCard: "#1f1f2a",
    textColor: "#f3f4f6",
    borderRadius: "14px",
    isLight: false
  },
  {
    id: "flame-red",
    name: "الناري (برجر وبيتزا)",
    desc: "أحمر جمر وأسود جذاب لمطاعم البرجر والبيتزا",
    primaryColor: "#e53935",
    secondaryColor: "#ff5252",
    bgBody: "#100a0a",
    bgSurface: "#1a1010",
    bgCard: "#241414",
    textColor: "#fef2f2",
    borderRadius: "12px",
    isLight: false
  },
  {
    id: "luxury-gold",
    name: "الذهبي الفاخر (Royal Gold)",
    desc: "أصفر عنبر وذهبي ملكي مع خلفيات سوداء عميقة",
    primaryColor: "#f59e0b",
    secondaryColor: "#fbbf24",
    bgBody: "#0d0b07",
    bgSurface: "#18140c",
    bgCard: "#221c10",
    textColor: "#fef9c3",
    borderRadius: "16px",
    isLight: false
  },
  {
    id: "emerald-fresh",
    name: "الزمردي الصحي (Healthy Fresh)",
    desc: "أخضر نضارة لمطاعم المأكولات الصحية والدايت والمشويات",
    primaryColor: "#10b981",
    secondaryColor: "#34d399",
    bgBody: "#07130f",
    bgSurface: "#0e1f18",
    bgCard: "#142b22",
    textColor: "#ecfdf5",
    borderRadius: "14px",
    isLight: false
  },
  {
    id: "modern-violet",
    name: "البنفسجي العصري (Modern Cafe)",
    desc: "أرجواني وبنفسجي نيون أنيق للكافيهات والحلويات",
    primaryColor: "#8b5cf6",
    secondaryColor: "#a78bfa",
    bgBody: "#0e0a18",
    bgSurface: "#161025",
    bgCard: "#201834",
    textColor: "#f5f3ff",
    borderRadius: "16px",
    isLight: false
  },
  {
    id: "ocean-blue",
    name: "الأزرق البحري (Ocean Seafood)",
    desc: "أزرق سماوي وكحلي فاخر لمأكولات البحر والعصائر",
    primaryColor: "#0284c7",
    secondaryColor: "#38bdf8",
    bgBody: "#061017",
    bgSurface: "#0c1924",
    bgCard: "#132433",
    textColor: "#f0f9ff",
    borderRadius: "12px",
    isLight: false
  },
  {
    id: "clean-light",
    name: "الفاتح العصري (Clean Light Mode)",
    desc: "تصميم نهاري ناصع وأنيق بخلفيات بيضاء مريحة للعين",
    primaryColor: "#ea580c",
    secondaryColor: "#f97316",
    bgBody: "#f8fafc",
    bgSurface: "#ffffff",
    bgCard: "#ffffff",
    textColor: "#0f172a",
    borderRadius: "14px",
    isLight: true
  },
  {
    id: "cyber-neon",
    name: "السايبر نيون (Cyber Neon)",
    desc: "تركواز ووردي متوهج للوجبات السريعة الشبابية",
    primaryColor: "#06b6d4",
    secondaryColor: "#ec4899",
    bgBody: "#060709",
    bgSurface: "#0d1017",
    bgCard: "#131822",
    textColor: "#f8fafc",
    borderRadius: "18px",
    isLight: false
  },
  {
    id: "midnight-velvet",
    name: "فخامة الليل الملكية (Midnight Velvet)",
    desc: "نيلي وياقوتي عميق مع تدرجات ليلية هادئة وفاخرة",
    primaryColor: "#6366f1",
    secondaryColor: "#818cf8",
    bgBody: "#0a0b14",
    bgSurface: "#121424",
    bgCard: "#1a1d33",
    textColor: "#f8fafc",
    borderRadius: "16px",
    isLight: false
  },
  {
    id: "matcha-latte",
    name: "ماتشا كافيه (Matcha & Olive)",
    desc: "أخضر زيتوني وماتشا دافئ للمقاهي والمخبوزات العصرية",
    primaryColor: "#65a30d",
    secondaryColor: "#84cc16",
    bgBody: "#0e1208",
    bgSurface: "#171f0d",
    bgCard: "#222d14",
    textColor: "#f7fee7",
    borderRadius: "18px",
    isLight: false
  },
  {
    id: "sunset-amber",
    name: "غروب العنبر الدافئ (Sunset Amber)",
    desc: "عنبر دافئ ونحاسي جذاب للمشويات والشاورما ومطاعم اللحوم",
    primaryColor: "#d97706",
    secondaryColor: "#f59e0b",
    bgBody: "#120d08",
    bgSurface: "#1c150c",
    bgCard: "#261e12",
    textColor: "#fffbeb",
    borderRadius: "14px",
    isLight: false
  },
  {
    id: "rose-blossom",
    name: "ساكورا الوردي الفاتح (Sweet Pastel Light)",
    desc: "وضع نهاري زهري فاتح ناعم وأنيق لمحلات الحلويات والوافل والكريب",
    primaryColor: "#e11d48",
    secondaryColor: "#f43f5e",
    bgBody: "#fff1f2",
    bgSurface: "#ffffff",
    bgCard: "#ffffff",
    textColor: "#1f1215",
    borderRadius: "18px",
    isLight: true
  },
  {
    id: "charcoal-grill",
    name: "فحم المشويات الفاخر (Charcoal Grill)",
    desc: "فحمي داكن فاخر مع جمر برتقالي وعنبر ذهبي مصمم خصيصاً لمطاعم المشويات والكباب",
    primaryColor: "#ea580c",
    secondaryColor: "#f59e0b",
    bgBody: "#0d0a08",
    bgSurface: "#17120e",
    bgCard: "#221a14",
    textColor: "#fff7ed",
    borderRadius: "14px",
    isLight: false
  },
  {
    id: "oriental-terracotta",
    name: "الشرقي الدافئ (Oriental Terracotta)",
    desc: "وضع نهاري ترابي دافئ بألوان الفخار والعسل مثالي للطواجن والفتة والمطبخ الشرقي",
    primaryColor: "#b45309",
    secondaryColor: "#d97706",
    bgBody: "#faf5ee",
    bgSurface: "#ffffff",
    bgCard: "#ffffff",
    textColor: "#1c140d",
    borderRadius: "14px",
    isLight: true
  },
  {
    id: "western-bistro",
    name: "البسترو الغربي (Western Bistro)",
    desc: "أردوازي داكن مع عنابي وذهبي راقٍ لمطاعم الستيك والباستا والوجبات الغربية",
    primaryColor: "#dc2626",
    secondaryColor: "#f59e0b",
    bgBody: "#0b0f14",
    bgSurface: "#131a22",
    bgCard: "#1b2530",
    textColor: "#f8fafc",
    borderRadius: "12px",
    isLight: false
  },
  {
    id: "clean-minimal-light",
    name: "العصري النقي (Clean Minimal Light)",
    desc: "وضع نهاري أبيض نقي مع فيروزي عميق عالي التباين وتصميم عصري مريح لجميع المطاعم",
    primaryColor: "#0f766e",
    secondaryColor: "#14b8a6",
    bgBody: "#f4f6f9",
    bgSurface: "#ffffff",
    bgCard: "#ffffff",
    textColor: "#0f172a",
    borderRadius: "14px",
    isLight: true
  }
];

// ==========================================================================
// 1. تهيئة وتحميل البيانات (Config Loader & Initialization)
// ==========================================================================
function initAdmin() {
  loadConfigData();
  seedImageHistory();
  setupNavigation();
  renderAllPanels();
  setupEventListeners();
  checkStorageStatus();
  console.log("⚡ لوحة التحكم المتكاملة BederPOS جاهزة ومحملة بنجاح!");
}

function loadConfigData() {
  try {
    const saved = localStorage.getItem("restaurant_custom_config");
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && parsed.restaurant && parsed.menuItems) {
        appConfig = parsed;
        ensureConfigIntegrity();
        return;
      }
    }
  } catch (err) {
    console.warn("تعذر تحميل الإعدادات من التخزين المحلي:", err);
  }

  // الرجوع إلى الإعدادات الافتراضية
  if (typeof RESTAURANT_CONFIG !== "undefined") {
    appConfig = JSON.parse(JSON.stringify(RESTAURANT_CONFIG));
  } else if (typeof window !== "undefined" && window.RESTAURANT_CONFIG) {
    appConfig = JSON.parse(JSON.stringify(window.RESTAURANT_CONFIG));
  } else {
    appConfig = createDefaultConfigSkeleton();
  }

  ensureConfigIntegrity();
}

function ensureConfigIntegrity() {
  if (!appConfig.theme) {
    appConfig.theme = JSON.parse(JSON.stringify(BUILTIN_THEMES[0]));
  }
  if (!appConfig.categories) {
    appConfig.categories = [{ id: "all", name: "جميع الأصناف", image: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=200&q=80", icon: "fa-solid fa-layer-group" }];
  }
  if (!appConfig.menuItems) {
    appConfig.menuItems = [];
  }
}

function checkStorageStatus() {
  const statusChip = document.getElementById("storageStatusChip");
  const isCustom = localStorage.getItem("restaurant_custom_config");
  if (statusChip) {
    if (isCustom) {
      statusChip.innerHTML = `<span class="dot" style="background:#10b981; box-shadow:0 0 8px #10b981;"></span> بيانات مخصصة محفوظة`;
    } else {
      statusChip.innerHTML = `<span class="dot" style="background:#f59e0b; box-shadow:0 0 8px #f59e0b;"></span> الإعدادات الافتراضية`;
    }
  }
}

// ==========================================================================
// 2. إدارة التبويبات والتنقل (Tab Navigation)
// ==========================================================================
function setupNavigation() {
  const navBtns = document.querySelectorAll(".nav-item-btn[data-tab]");
  navBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      const targetTab = btn.getAttribute("data-tab");
      switchTab(targetTab);
    });
  });

  const mobileToggle = document.getElementById("mobileNavToggle");
  const sidebar = document.getElementById("adminSidebar");
  if (mobileToggle && sidebar) {
    mobileToggle.addEventListener("click", () => {
      sidebar.classList.toggle("open");
    });
  }
}

function switchTab(tabId) {
  currentTab = tabId;

  document.querySelectorAll(".nav-item-btn[data-tab]").forEach(btn => {
    btn.classList.toggle("active", btn.getAttribute("data-tab") === tabId);
  });

  document.querySelectorAll(".tab-pane").forEach(pane => {
    pane.classList.toggle("active", pane.id === `tab-${tabId}`);
  });

  const sidebar = document.getElementById("adminSidebar");
  if (sidebar) sidebar.classList.remove("open");

  if (tabId === "export") {
    renderExportCode();
  } else if (tabId === "items") {
    renderItemsTab();
  } else if (tabId === "categories") {
    renderCategoriesTab();
  } else if (tabId === "theme") {
    renderThemeTab();
  } else if (tabId === "backup") {
    renderBackupTab();
  } else if (tabId === "gallery") {
    renderMediaGalleryTab();
  }
}

// ==========================================================================
// 3. عرض كافة أقسام لوحة التحكم (Render All Panels)
// ==========================================================================
function renderAllPanels() {
  renderBrandHeader();
  renderGeneralTab();
  renderCategoriesTab();
  renderItemsTab();
  renderThemeTab();
  renderBackupTab();
  renderExportCode();
}

function renderBrandHeader() {
  const nameEl = document.getElementById("topbarRestaurantName");
  if (nameEl && appConfig.restaurant) {
    nameEl.textContent = appConfig.restaurant.name || "منيو المطعم";
  }

  const logoBadge = document.getElementById("topbarLogoBadge");
  if (logoBadge && appConfig.restaurant) {
    if (appConfig.restaurant.logo && appConfig.restaurant.logo.type === "image" && appConfig.restaurant.logo.imageUrl) {
      logoBadge.innerHTML = `<img src="${appConfig.restaurant.logo.imageUrl}" alt="Logo" onerror="this.outerHTML='👑';">`;
    } else {
      logoBadge.innerHTML = `👑`;
    }
  }
}

// ==========================================================================
// 4. قسم البيانات العامة (General Tab)
// ==========================================================================
function renderGeneralTab() {
  const r = appConfig.restaurant || {};
  const c = r.contact || {};
  const s = r.schedule || {};
  const a = r.announcement || {};

  setInputValue("genNameAr", r.name || "");
  setInputValue("genNameEn", r.nameEn || "");
  setInputValue("genTagline", r.tagline || "");
  setInputValue("genDescription", r.description || "");
  setInputValue("genCurrency", r.currency || "ج.م");
  setInputValue("genCurrencyFull", r.currencyFull || "جنيه مصري");

  const logoType = (r.logo && r.logo.type) ? r.logo.type : "image";
  setInputValue("genLogoType", logoType);
  setInputValue("genLogoUrl", (r.logo && r.logo.imageUrl) ? r.logo.imageUrl : "");
  updateLogoPreview();

  const annBox = document.getElementById("genAnnEnabled");
  if (annBox) annBox.checked = a.enabled !== false;
  setInputValue("genAnnOpen", a.openText || "");
  setInputValue("genAnnClosed", a.closedText || "");

  setInputValue("genScheduleDisplay", s.displayHours || "");
  setInputValue("genScheduleOpen", s.openHour !== undefined ? s.openHour : 11);
  setInputValue("genScheduleClose", s.closeHour !== undefined ? s.closeHour : 3);
  const overnightBox = document.getElementById("genScheduleOvernight");
  if (overnightBox) overnightBox.checked = s.isOvernight !== false;

  setInputValue("genWhatsappNumber", c.whatsappOrderNumber || "");
  setInputValue("genWhatsappDisplay", c.whatsappDisplay || "");
  setInputValue("genFacebookUrl", c.facebookUrl || "");
  setInputValue("genInstagramUrl", c.instagramUrl || "");

  const f = r.footer || {};
  setInputValue("genFooterCopyright", f.copyright || "");
  setInputValue("genFooterCredits", f.credits || "");

  renderPhonesRepeater();
}

function updateLogoPreview() {
  const type = document.getElementById("genLogoType")?.value || "image";
  const url = document.getElementById("genLogoUrl")?.value || "";
  const preview = document.getElementById("genLogoPreviewBox");
  if (!preview) return;

  if (type === "image" && url) {
    preview.innerHTML = `<img src="${url}" style="width:100%; height:100%; object-fit:cover; border-radius:inherit;" onerror="this.outerHTML='<span style=\\'font-size:1.8rem\\'>👑</span>';">`;
  } else {
    preview.innerHTML = `<span style="font-size:1.8rem">👑</span>`;
  }
}

function renderPhonesRepeater() {
  const container = document.getElementById("phonesRepeaterContainer");
  if (!container) return;

  const phones = (appConfig.restaurant.contact && appConfig.restaurant.contact.phoneNumbers) 
    ? appConfig.restaurant.contact.phoneNumbers 
    : [];

  if (phones.length === 0) {
    container.innerHTML = `<div style="color:var(--text-muted); font-size:0.85rem; padding:0.5rem 0;">لا توجد أرقام هواتف مسجلة حالياً.</div>`;
    return;
  }

  let html = "";
  phones.forEach((item, index) => {
    html += `
      <div style="display:flex; align-items:center; gap:0.65rem; margin-bottom:0.65rem;">
        <input type="text" class="form-control" placeholder="اسم الخط (مثال: الخط الساخن 1)" value="${escapeHtml(item.label || '')}" oninput="updatePhoneItem(${index}, 'label', this.value)" style="flex:1;">
        <input type="tel" class="form-control" placeholder="رقم الهاتف" value="${escapeHtml(item.number || '')}" oninput="updatePhoneItem(${index}, 'number', this.value)" style="flex:1;">
        <button type="button" class="btn-icon danger" onclick="removePhoneItem(${index})" title="حذف الرقم">
          <i class="fa-solid fa-trash-can"></i>
        </button>
      </div>
    `;
  });

  container.innerHTML = html;
}

window.addPhoneItem = function() {
  if (!appConfig.restaurant.contact.phoneNumbers) {
    appConfig.restaurant.contact.phoneNumbers = [];
  }
  const count = appConfig.restaurant.contact.phoneNumbers.length + 1;
  appConfig.restaurant.contact.phoneNumbers.push({
    label: `الخط الساخن ${count}`,
    number: "",
    icon: "fa-solid fa-phone"
  });
  renderPhonesRepeater();
};

window.removePhoneItem = function(index) {
  if (appConfig.restaurant.contact.phoneNumbers) {
    appConfig.restaurant.contact.phoneNumbers.splice(index, 1);
    renderPhonesRepeater();
  }
};

window.updatePhoneItem = function(index, field, value) {
  if (appConfig.restaurant.contact.phoneNumbers && appConfig.restaurant.contact.phoneNumbers[index]) {
    appConfig.restaurant.contact.phoneNumbers[index][field] = value.trim();
  }
};

function saveGeneralSettingsFromInputs() {
  if (!appConfig.restaurant) appConfig.restaurant = {};
  const r = appConfig.restaurant;
  if (!r.contact) r.contact = {};
  if (!r.schedule) r.schedule = {};
  if (!r.announcement) r.announcement = {};
  if (!r.logo) r.logo = {};
  if (!r.footer) r.footer = {};

  const prevName = (r.name || "").trim();
  const prevNameEn = (r.nameEn || "").trim();

  const newName = getInputValue("genNameAr").trim();
  const newNameEn = getInputValue("genNameEn").trim();

  r.name = newName;
  r.nameEn = newNameEn;
  r.tagline = getInputValue("genTagline").trim();
  r.description = getInputValue("genDescription").trim();
  r.currency = getInputValue("genCurrency").trim() || "ج.م";
  r.currencyFull = getInputValue("genCurrencyFull").trim() || "جنيه مصري";

  r.logo.type = getInputValue("genLogoType") || "image";
  r.logo.imageUrl = getInputValue("genLogoUrl").trim();
  if (!r.logo.fallbackSvg) {
    r.logo.fallbackSvg = `<svg class="flame-svg" viewBox="0 0 24 24" fill="currentColor" width="36" height="36"><path d="M5 16L3 5L8.5 10L12 4L15.5 10L21 5L19 16H5ZM19 19C19 19.55 18.55 20 18 20H6C5.45 20 5 19.55 5 19V17H19V19Z"/></svg>`;
  }

  r.announcement.enabled = document.getElementById("genAnnEnabled")?.checked ?? true;
  r.announcement.openText = getInputValue("genAnnOpen").trim();
  r.announcement.closedText = getInputValue("genAnnClosed").trim();

  r.schedule.displayHours = getInputValue("genScheduleDisplay").trim();
  const parsedOpen = parseInt(getInputValue("genScheduleOpen"), 10);
  const parsedClose = parseInt(getInputValue("genScheduleClose"), 10);
  r.schedule.openHour = isNaN(parsedOpen) ? 11 : parsedOpen;
  r.schedule.closeHour = isNaN(parsedClose) ? 3 : parsedClose;
  r.schedule.isOvernight = document.getElementById("genScheduleOvernight")?.checked ?? true;

  r.contact.whatsappOrderNumber = getInputValue("genWhatsappNumber").replace(/[^0-9]/g, "");
  r.contact.whatsappDisplay = getInputValue("genWhatsappDisplay").trim();
  r.contact.facebookUrl = getInputValue("genFacebookUrl").trim();
  r.contact.instagramUrl = getInputValue("genInstagramUrl").trim();
  if (Array.isArray(r.contact.phoneNumbers)) {
    r.contact.phoneNumbers = r.contact.phoneNumbers.filter(p => p && ((p.label && p.label.trim()) || (p.number && p.number.trim())));
  } else {
    r.contact.phoneNumbers = [];
  }

  let copyrightVal = getInputValue("genFooterCopyright").trim();
  // إذا تغير اسم المطعم وما زال نص الحقوق يحمل اسم المطعم السابق (أو كان فارغاً)، يتم تحديثه تلقائياً
  const nameChanged = newName && prevName && newName !== prevName;
  if (!copyrightVal || (nameChanged && (copyrightVal.includes(prevName) || (prevNameEn && copyrightVal.includes(prevNameEn))))) {
    copyrightVal = `© ${new Date().getFullYear()} ${newName || "المطعم"}${newNameEn ? ` (${newNameEn})` : ""}. جميع الحقوق محفوظة.`;
    setInputValue("genFooterCopyright", copyrightVal);
  }
  r.footer.copyright = copyrightVal;
  r.footer.credits = getInputValue("genFooterCredits").trim() || "صُممت القائمة بتجربة مستخدم عصرية وسريعة ⚡";

  renderBrandHeader();
  if (newName) {
    document.title = `لوحة تحكم ${newName} | BederPOS Smart Menu`;
  }
}

// ==========================================================================
// 5. قسم إدارة الأقسام والتصنيفات (Categories CRUD)
// ==========================================================================
function renderCategoriesTab() {
  const container = document.getElementById("categoriesListContainer");
  const countBadge = document.getElementById("categoriesCountBadge");
  if (!container) return;

  const categories = appConfig.categories || [];
  if (countBadge) countBadge.textContent = `${categories.length} أقسام`;

  if (categories.length === 0) {
    container.innerHTML = `
      <div style="text-align:center; padding:3rem; color:var(--text-muted);">
        <i class="fa-solid fa-layer-group" style="font-size:2.5rem; margin-bottom:1rem; opacity:0.5;"></i>
        <p>لا توجد تصنيفات حالياً. قم بإضافة قسم جديد للبدء.</p>
      </div>
    `;
    return;
  }

  let html = `
    <div class="table-responsive">
      <table class="admin-table">
        <thead>
          <tr>
            <th style="width: 50px;">ترتيب</th>
            <th style="width: 70px;">الصورة</th>
            <th>اسم القسم بالعربية</th>
            <th>المعرّف (ID)</th>
            <th>الأيقونة</th>
            <th>عدد الأصناف</th>
            <th style="width: 220px; text-align: center;">إجراءات الإدارة</th>
          </tr>
        </thead>
        <tbody>
  `;

  categories.forEach((cat, index) => {
    const itemCount = (appConfig.menuItems || []).filter(item => item.category === cat.id).length;
    const isAll = cat.id === "all";

    html += `
      <tr>
        <td style="text-align: center;">
          ${!isAll ? `
            <div style="display:flex; flex-direction:column; gap:2px;">
              <button type="button" class="btn-icon" style="width:24px; height:24px; font-size:0.65rem;" onclick="moveCategoryUp('${cat.id}')" title="تحريك لأعلى">▲</button>
              <button type="button" class="btn-icon" style="width:24px; height:24px; font-size:0.65rem;" onclick="moveCategoryDown('${cat.id}')" title="تحريك لأسفل">▼</button>
            </div>
          ` : `<span>—</span>`}
        </td>
        <td>
          <img src="${cat.image || 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=120&q=80'}" class="item-thumb" alt="${escapeHtml(cat.name)}" onerror="this.src='https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=120&q=80';">
        </td>
        <td>
          <strong style="font-size:0.95rem; color:#fff;">${escapeHtml(cat.name)}</strong>
        </td>
        <td>
          <code style="background:rgba(255,255,255,0.06); padding:2px 8px; border-radius:4px; color:#38bdf8; font-size:0.8rem;">${escapeHtml(cat.id)}</code>
        </td>
        <td>
          <i class="${cat.icon || 'fa-solid fa-utensils'}" style="color:var(--primary); font-size:1.1rem;"></i>
        </td>
        <td>
          <span class="badge-tag category">${itemCount} وجبة</span>
        </td>
        <td style="text-align: center;">
          <div style="display:inline-flex; gap:0.4rem; flex-wrap:wrap; justify-content:center;">
            <button type="button" class="btn-icon" onclick="openCategoryModal('${cat.id}')" title="تعديل القسم">
              <i class="fa-solid fa-pen-to-square"></i>
            </button>
            ${!isAll ? `
              <button type="button" class="btn-icon danger" onclick="deleteCategory('${cat.id}')" title="حذف القسم فقط">
                <i class="fa-solid fa-trash-can"></i>
              </button>
              <button type="button" class="btn-admin btn-outline-danger" style="padding:0.25rem 0.6rem; font-size:0.75rem;" onclick="deleteCategoryWithItems('${cat.id}')" title="حذف هذا القسم وكافة أصنافه دفعة واحدة">
                <i class="fa-solid fa-burst"></i> حذف بالكامل
              </button>
            ` : `<span style="font-size:0.75rem; color:var(--text-muted); align-self:center;">قسم رئيسي شامل</span>`}
          </div>
        </td>
      </tr>
    `;
  });

  html += `</tbody></table></div>`;
  container.innerHTML = html;

  updateCategoryDropdowns();
}

function updateCategoryDropdowns() {
  const filterSelect = document.getElementById("itemCategoryFilter");
  const modalSelect = document.getElementById("modalItemCategory");
  const categories = appConfig.categories || [];

  if (filterSelect) {
    const currentVal = filterSelect.value || "all";
    filterSelect.innerHTML = `<option value="all">جميع الأقسام (${(appConfig.menuItems || []).length})</option>` +
      categories.filter(c => c.id !== "all").map(c => {
        const count = (appConfig.menuItems || []).filter(i => i.category === c.id).length;
        return `<option value="${c.id}">${c.name} (${count})</option>`;
      }).join("");
    filterSelect.value = currentVal;
  }

  if (modalSelect) {
    modalSelect.innerHTML = categories.filter(c => c.id !== "all").map(c => {
      return `<option value="${c.id}">${c.name}</option>`;
    }).join("");
  }
}

window.moveCategoryUp = function(catId) {
  const cats = appConfig.categories;
  const idx = cats.findIndex(c => c.id === catId);
  if (idx <= 1) return; // index 0 is 'all'
  const temp = cats[idx];
  cats[idx] = cats[idx - 1];
  cats[idx - 1] = temp;
  saveAllChangesLive(true);
  renderCategoriesTab();
};

window.moveCategoryDown = function(catId) {
  const cats = appConfig.categories;
  const idx = cats.findIndex(c => c.id === catId);
  if (idx === -1 || idx >= cats.length - 1 || idx === 0) return;
  const temp = cats[idx];
  cats[idx] = cats[idx + 1];
  cats[idx + 1] = temp;
  saveAllChangesLive(true);
  renderCategoriesTab();
};

window.openCategoryModal = function(catId = null) {
  editingCategoryId = catId;
  const modal = document.getElementById("categoryModal");
  const titleEl = document.getElementById("categoryModalTitle");
  const idInput = document.getElementById("catModalId");
  const nameInput = document.getElementById("catModalName");
  const imageInput = document.getElementById("catModalImage");
  const iconInput = document.getElementById("catModalIcon");

  if (catId) {
    const cat = (appConfig.categories || []).find(c => c.id === catId);
    if (!cat) return;
    titleEl.textContent = `تعديل قسم: ${cat.name}`;
    idInput.value = cat.id;
    idInput.disabled = (cat.id === "all");
    nameInput.value = cat.name || "";
    imageInput.value = cat.image || "";
    iconInput.value = cat.icon || "fa-solid fa-burger";
  } else {
    titleEl.textContent = "إضافة قسم جديد";
    idInput.value = "";
    idInput.disabled = false;
    nameInput.value = "";
    imageInput.value = "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=200&q=80";
    iconInput.value = "fa-solid fa-burger";
  }

  updateCatModalImagePreview();
  modal.classList.add("active");
  setTimeout(() => {
    if (nameInput) {
      nameInput.focus();
      nameInput.select();
    }
  }, 60);
};

window.closeCategoryModal = function() {
  const modal = document.getElementById("categoryModal");
  if (modal) modal.classList.remove("active");
  editingCategoryId = null;
};

window.updateCatModalImagePreview = function() {
  const url = document.getElementById("catModalImage")?.value || "";
  const preview = document.getElementById("catModalImagePreview");
  if (!preview) return;
  preview.innerHTML = `<img src="${url}" style="width:100%; height:100%; object-fit:cover; border-radius:inherit;" onerror="this.src='https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=200&q=80';">`;
};

window.saveCategoryModal = function() {
  const name = document.getElementById("catModalName").value.trim();
  let id = document.getElementById("catModalId").value.trim();
  const image = document.getElementById("catModalImage").value.trim();
  const icon = document.getElementById("catModalIcon").value.trim() || "fa-solid fa-utensils";

  if (!name) {
    showToast("يرجى كتابة اسم القسم بالعربية", "error");
    return;
  }

  if (!id) {
    id = "cat_" + Math.random().toString(36).substring(2, 7);
  } else {
    id = id.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9_-]/g, "");
  }

  if (!appConfig.categories) appConfig.categories = [];

  if (editingCategoryId) {
    const index = appConfig.categories.findIndex(c => c.id === editingCategoryId);
    if (index !== -1) {
      appConfig.categories[index].name = name;
      appConfig.categories[index].image = image;
      appConfig.categories[index].icon = icon;
      if (editingCategoryId !== id && editingCategoryId !== "all") {
        appConfig.categories[index].id = id;
        (appConfig.menuItems || []).forEach(item => {
          if (item.category === editingCategoryId) item.category = id;
        });
      }
    }
    showToast(`تم تحديث القسم "${name}" بنجاح!`, "success");
  } else {
    if (appConfig.categories.some(c => c.id === id)) {
      showToast("المعرّف (ID) مستخدم بالفعل لقسم آخر", "error");
      return;
    }
    appConfig.categories.push({ id, name, image, icon });
    showToast(`تمت إضافة القسم "${name}" بنجاح!`, "success");
  }

  // حفظ الصورة في أرشيف الصور تلقائياً
  if (image) recordImageInHistory(image, name);

  closeCategoryModal();
  saveAllChangesLive(true);
  createAutoBackup(`تعديل/إضافة قسم: ${name}`, true);
  renderCategoriesTab();
};

window.deleteCategory = function(catId) {
  if (catId === "all") {
    showToast("لا يمكن حذف قسم 'جميع الأصناف' الأساسي", "error");
    return;
  }

  const cat = (appConfig.categories || []).find(c => c.id === catId);
  const itemsInCat = (appConfig.menuItems || []).filter(i => i.category === catId).length;

  let msg = `هل أنت متأكد من حذف قسم "${cat ? cat.name : catId}"؟`;
  if (itemsInCat > 0) {
    msg += `\n⚠️ ملاحظة: سيتم نقل الوجبات التابعة له (${itemsInCat} وجبة) إلى القسم الرئيسي دون حذفها.`;
  }

  if (confirm(msg)) {
    appConfig.categories = appConfig.categories.filter(c => c.id !== catId);
    (appConfig.menuItems || []).forEach(i => {
      if (i.category === catId) i.category = "all";
    });
    saveAllChangesLive(true);
    createAutoBackup(`حذف قسم: ${cat ? cat.name : catId}`, true);
    showToast("تم حذف القسم بنجاح", "success");
    renderCategoriesTab();
    renderItemsTab();
  }
};

// حذف القسم بكل وجباته التابعة دفعة واحدة (Batch Category Deletion)
window.deleteCategoryWithItems = function(catId) {
  if (catId === "all") {
    showToast("لا يمكن حذف القسم الرئيسي الشامل", "error");
    return;
  }

  const cat = (appConfig.categories || []).find(c => c.id === catId);
  const itemsInCat = (appConfig.menuItems || []).filter(i => i.category === catId);

  const confirmMsg = `⚠️ تحذير شديد:\nهل أنت متأكد من حذف قسم "${cat ? cat.name : catId}" وجميع الوجبات التابعة له (${itemsInCat.length} وجبة) بالكامل؟\nهذا الإجراء لا يمكن التراجع عنه.`;
  if (confirm(confirmMsg)) {
    appConfig.categories = appConfig.categories.filter(c => c.id !== catId);
    appConfig.menuItems = appConfig.menuItems.filter(i => i.category !== catId);

    saveAllChangesLive(true);
    createAutoBackup(`حذف شامل للقسم: ${cat ? cat.name : catId} مع ${itemsInCat.length} وجبة`, true);
    showToast(`تم حذف القسم "${cat ? cat.name : catId}" وجميع وجباته (${itemsInCat.length} وجبة) بنجاح!`, "success");
    renderCategoriesTab();
    renderItemsTab();
  }
};

// تصفير المنيو بالكامل للبدء من جديد (Reset Menu Entirely)
window.resetMenuEntirely = function() {
  const confirmMsg = `⚠️ تحذير تصفير المنيو:\nهل أنت متأكد من رغبتك في تفريغ وتصفير المنيو بالكامل؟\nسيتم حذف كافة الأصناف والأقسام المخصصة للبدء من جديد لمطعم آخر.\n(سيتم أخذ نسخة احتياطية تلقائياً قبل الحذف لضمان الأمان).`;
  if (confirm(confirmMsg)) {
    createAutoBackup("نسخة احتياطية قبل تصفير المنيو بالكامل", true);

    const alsoResetIdentity = confirm(
      "🆕 هل تريد أيضاً مسح بيانات هوية المطعم السابق (الاسم، اللوجو، أرقام الواتساب والهواتف، وروابط التواصل) لتجهيز استمبة نظيفة لمطعم جديد تماماً؟\n\n• اضغط (موافق / OK) لمسح بيانات المطعم السابق أيضاً.\n• اضغط (إلغاء / Cancel) للإبقاء على اسم وبيانات المطعم وتفريغ الأصناف والأقسام فقط."
    );

    appConfig.menuItems = [];
    appConfig.categories = [
      { id: "all", name: "جميع الأصناف", image: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=200&q=80", icon: "fa-solid fa-layer-group" }
    ];

    if (alsoResetIdentity) {
      const freshSkeleton = createDefaultConfigSkeleton();
      appConfig.restaurant = freshSkeleton.restaurant;
      renderGeneralTab();
      renderBrandHeader();
    }

    saveAllChangesLive(true);
    showToast(
      alsoResetIdentity
        ? "تم تصفير المنيو وهوية المطعم بالكامل بنجاح! يمكنك الآن إدخال بيانات وأصناف مطعمك الجديد بدون أي بقايا."
        : "تم تصفير وإفراغ الأصناف والأقسام بنجاح! يمكنك الآن البدء بإضافة أصناف وتصنيفات مطعمك الجديد.",
      "success",
      6000
    );
    renderCategoriesTab();
    renderItemsTab();
    renderExportCode();
  }
};

// ==========================================================================
// 6. قسم إدارة الأصناف والوجبات (Menu Items CRUD & Multi-sizes)
// ==========================================================================
function renderItemsTab() {
  const container = document.getElementById("itemsContainer");
  const countBadge = document.getElementById("itemsCountBadge");
  const searchInput = document.getElementById("itemsSearchInput");
  const catFilter = document.getElementById("itemCategoryFilter");
  if (!container) return;

  const query = (searchInput?.value || "").trim().toLowerCase();
  const selectedCat = catFilter?.value || "all";

  let items = appConfig.menuItems || [];

  if (selectedCat !== "all") {
    items = items.filter(item => item.category === selectedCat);
  }

  if (query) {
    items = items.filter(item => {
      const matchName = (item.name || "").toLowerCase().includes(query);
      const matchEn = (item.nameEn || "").toLowerCase().includes(query);
      const matchDesc = (item.description || "").toLowerCase().includes(query);
      const matchTags = (item.tags || []).some(t => t.toLowerCase().includes(query));
      return matchName || matchEn || matchDesc || matchTags;
    });
  }

  if (countBadge) {
    countBadge.textContent = `${items.length} من ${(appConfig.menuItems || []).length} وجبة`;
  }

  if (items.length === 0) {
    container.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 4rem 1rem; color: var(--text-muted); background: var(--admin-bg-card); border-radius: var(--radius-lg); border: 1px solid var(--admin-border);">
        <i class="fa-solid fa-utensils" style="font-size: 2.5rem; margin-bottom: 1rem; opacity: 0.4;"></i>
        <h3 style="font-size: 1.1rem; color: #fff; margin-bottom: 0.35rem;">لم يتم العثور على أي وجبات</h3>
        <p style="font-size: 0.85rem;">جرب تغيير كلمة البحث أو فلتر القسم، أو قم بإضافة وجبة جديدة.</p>
      </div>
    `;
    return;
  }

  const categoryMap = {};
  (appConfig.categories || []).forEach(c => { categoryMap[c.id] = c.name; });

  const currency = (appConfig.restaurant && appConfig.restaurant.currency) ? appConfig.restaurant.currency : "ج.م";

  let html = "";
  items.forEach(item => {
    const isAvail = item.isAvailable !== false;
    const catName = categoryMap[item.category] || item.category;
    const hasSizes = !!(item.hasSizes && item.sizes && item.sizes.length > 0);
    const minPrice = hasSizes ? Math.min(...item.sizes.map(s => Number(s.price) || 0)) : Number(item.price);

    const tagsHtml = (item.tags || []).map(tag => {
      let label = tag;
      if (tag === "bestseller") label = "الأكثر طلباً ⭐";
      else if (tag === "spicy") label = "حار 🌶️";
      else if (tag === "family") label = "عائلية 👨‍👩‍👧‍👦";
      else if (tag === "new") label = "جديد ✨";
      return `<span class="badge-tag" style="background:rgba(255,138,0,0.12); color:#ff9800; border:1px solid rgba(255,152,0,0.25); font-size:0.68rem;">${label}</span>`;
    }).join("");

    html += `
      <div class="item-admin-card ${!isAvail ? 'is-sold-out' : ''}" id="card-item-${item.id}">
        <div class="item-card-top">
          <img src="${item.image || 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=200&q=80'}" class="item-card-img" alt="${escapeHtml(item.name)}" onerror="this.src='https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=200&q=80';">
          <div class="item-card-info">
            <h4 title="${escapeHtml(item.name)}">${escapeHtml(item.name)}</h4>
            <div class="en-name">${escapeHtml(item.nameEn || '')}</div>
            <div style="display:flex; align-items:center; justify-content:space-between; margin-top:0.25rem;">
              <span class="item-card-price">
                ${hasSizes ? `<small style="font-size:0.7rem; color:var(--text-muted); font-weight:normal;">يبدأ من: </small>` : ''}
                ${minPrice} ${currency}
              </span>
              <span class="badge-tag category" style="font-size:0.7rem;">${escapeHtml(catName)}</span>
            </div>
            ${hasSizes ? `
              <div style="margin-top:0.3rem;">
                <span class="badge-tag" style="background:rgba(14,165,233,0.15); color:#38bdf8; border:1px solid rgba(14,165,233,0.3); font-size:0.68rem;">
                  <i class="fa-solid fa-layer-group"></i> ${item.sizes.length} أحجام متاحة
                </span>
              </div>
            ` : ''}
            ${tagsHtml ? `<div class="item-card-tags">${tagsHtml}</div>` : ''}
          </div>
        </div>

        <div class="item-card-bottom">
          <label class="switch-label" title="تغيير حالة توفر الصنف فوراً">
            <input type="checkbox" class="switch-input" ${isAvail ? 'checked' : ''} onchange="toggleItemAvailability('${item.id}', this.checked)">
            <span class="switch-slider"></span>
            <span style="font-size: 0.8rem; font-weight: 700; color: ${isAvail ? '#34d399' : '#f87171'};" id="status-label-${item.id}">
              ${isAvail ? 'متوفر 🟢' : 'خلصان 🔴'}
            </span>
          </label>

          <div class="item-actions-btns">
            <button type="button" class="btn-icon" onclick="openItemModal('${item.id}')" title="تعديل الوجبة والأحجام">
              <i class="fa-solid fa-pen-to-square"></i>
            </button>
            <button type="button" class="btn-icon danger" onclick="deleteMenuItem('${item.id}')" title="حذف الوجبة">
              <i class="fa-solid fa-trash-can"></i>
            </button>
          </div>
        </div>
      </div>
    `;
  });

  container.innerHTML = html;
}

window.toggleItemAvailability = function(itemId, isChecked) {
  const item = (appConfig.menuItems || []).find(i => i.id === itemId);
  if (item) {
    item.isAvailable = isChecked;
    const card = document.getElementById(`card-item-${itemId}`);
    const label = document.getElementById(`status-label-${itemId}`);

    if (card) card.classList.toggle("is-sold-out", !isChecked);
    if (label) {
      label.style.color = isChecked ? "#34d399" : "#f87171";
      label.textContent = isChecked ? "متوفر 🟢" : "خلصان 🔴";
    }

    saveAllChangesLive(true);
    showToast(`تم تحديث حالة "${item.name}": ${isChecked ? 'متوفر الآن' : 'غير متوفر (Sold Out)'}`, "success");
  }
};

// ==========================================================================
// محدد الأحجام التفاعلي في نافذة إضافة وتعديل الوجبة (Multi-sizes Repeater)
// ==========================================================================
window.toggleMultiSizes = function(enabled) {
  const repeater = document.getElementById("itemSizesRepeaterContainer");
  const singlePriceGroup = document.getElementById("itemSinglePriceGroup");

  if (repeater) repeater.style.display = enabled ? "flex" : "none";
  if (singlePriceGroup) singlePriceGroup.style.display = enabled ? "none" : "flex";

  if (enabled && currentSizes.length === 0) {
    currentSizes = [
      { name: "حجم عادي", price: 95, calories: 0 },
      { name: "حجم كبير (كومبو)", price: 135, calories: 0 }
    ];
    renderSizesRepeater();
  }
};

window.addSizeRow = function(name = "", price = "", calories = "") {
  currentSizes.push({
    name: name || `حجم إضافي ${currentSizes.length + 1}`,
    price: price || 0,
    calories: calories || 0
  });
  renderSizesRepeater();
};

window.removeSizeRow = function(index) {
  if (currentSizes.length <= 1) {
    showToast("يجب أن يحتوي الصنف على حجم واحد على الأقل", "info");
    return;
  }
  currentSizes.splice(index, 1);
  renderSizesRepeater();
};

window.updateSizeRow = function(index, field, value) {
  if (currentSizes[index]) {
    if (field === "price" || field === "calories") {
      currentSizes[index][field] = parseFloat(value) || 0;
    } else {
      currentSizes[index][field] = String(value).trim();
    }
  }
};

function renderSizesRepeater() {
  const container = document.getElementById("sizesRowsContainer");
  if (!container) return;

  if (currentSizes.length === 0) {
    container.innerHTML = `<div style="color:var(--text-muted); font-size:0.8rem; text-align:center;">اضغط زر '+ إضافة حجم' بالأسفل لبدء إضافة الأحجام.</div>`;
    return;
  }

  let html = "";
  currentSizes.forEach((sz, idx) => {
    html += `
      <div class="size-row-item">
        <input type="text" class="form-control size-name-input" placeholder="اسم الحجم (مثال: ربع، نصف، لارج)" value="${escapeHtml(sz.name)}" oninput="updateSizeRow(${idx}, 'name', this.value)">
        <input type="number" class="form-control size-price-input" placeholder="السعر" min="0" step="0.5" value="${sz.price}" oninput="updateSizeRow(${idx}, 'price', this.value)">
        <input type="number" class="form-control size-cal-input" placeholder="السعرات (اختياري)" min="0" value="${sz.calories || ''}" oninput="updateSizeRow(${idx}, 'calories', this.value)">
        <button type="button" class="btn-icon danger" onclick="removeSizeRow(${idx})" title="حذف هذا الحجم">
          <i class="fa-solid fa-trash-can"></i>
        </button>
      </div>
    `;
  });

  container.innerHTML = html;
}

window.openItemModal = function(itemId = null) {
  editingItemId = itemId;
  const modal = document.getElementById("itemModal");
  const titleEl = document.getElementById("itemModalTitle");

  updateCategoryDropdowns();

  if (itemId) {
    const item = (appConfig.menuItems || []).find(i => i.id === itemId);
    if (!item) return;
    titleEl.textContent = `تعديل صنف: ${item.name}`;
    setInputValue("itemModalId", item.id);
    setInputValue("itemModalNameAr", item.name || "");
    setInputValue("itemModalNameEn", item.nameEn || "");
    setInputValue("modalItemCategory", item.category || "");
    setInputValue("itemModalPrice", item.price || 0);
    setInputValue("itemModalCalories", item.calories || 0);
    setInputValue("itemModalPrepTime", item.prepTime || "");
    setInputValue("itemModalImage", item.image || "");
    setInputValue("itemModalDescription", item.description || "");

    const hasSizes = !!(item.hasSizes && item.sizes && item.sizes.length > 0);
    const hasSizesCheckbox = document.getElementById("itemModalHasSizes");
    if (hasSizesCheckbox) hasSizesCheckbox.checked = hasSizes;

    currentSizes = hasSizes ? JSON.parse(JSON.stringify(item.sizes)) : [];
    toggleMultiSizes(hasSizes);
    if (hasSizes) renderSizesRepeater();

    const tags = item.tags || [];
    document.getElementById("tagBestseller").checked = tags.includes("bestseller");
    document.getElementById("tagSpicy").checked = tags.includes("spicy");
    document.getElementById("tagFamily").checked = tags.includes("family");
    document.getElementById("tagNew").checked = tags.includes("new");

    document.getElementById("itemModalAvailable").checked = item.isAvailable !== false;
  } else {
    titleEl.textContent = "إضافة صنف جديد";
    setInputValue("itemModalId", "");
    setInputValue("itemModalNameAr", "");
    setInputValue("itemModalNameEn", "");
    setInputValue("itemModalPrice", "");
    setInputValue("itemModalCalories", 0);
    setInputValue("itemModalPrepTime", "10-15 دقيقة");
    setInputValue("itemModalImage", "https://images.unsplash.com/photo-1625813506062-0aeb1d7a094b?auto=format&fit=crop&w=800&q=80");
    setInputValue("itemModalDescription", "");

    const hasSizesCheckbox = document.getElementById("itemModalHasSizes");
    if (hasSizesCheckbox) hasSizesCheckbox.checked = false;
    currentSizes = [];
    toggleMultiSizes(false);

    document.getElementById("tagBestseller").checked = false;
    document.getElementById("tagSpicy").checked = false;
    document.getElementById("tagFamily").checked = false;
    document.getElementById("tagNew").checked = true;
    document.getElementById("itemModalAvailable").checked = true;
  }

  updateItemModalImagePreview();
  modal.classList.add("active");
  setTimeout(() => {
    const nameInput = document.getElementById("itemModalNameAr");
    if (nameInput) {
      nameInput.focus();
      nameInput.select();
    }
  }, 60);
};

window.closeItemModal = function() {
  const modal = document.getElementById("itemModal");
  if (modal) modal.classList.remove("active");
  editingItemId = null;
  currentSizes = [];
};

window.updateItemModalImagePreview = function() {
  const url = document.getElementById("itemModalImage")?.value || "";
  const preview = document.getElementById("itemModalImagePreview");
  if (!preview) return;
  preview.innerHTML = `<img src="${url}" style="width:100%; height:100%; object-fit:cover; border-radius:inherit;" onerror="this.src='https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=200&q=80';">`;
};

window.saveItemModal = function() {
  const nameAr = getInputValue("itemModalNameAr").trim();
  const nameEn = getInputValue("itemModalNameEn").trim();
  let id = getInputValue("itemModalId").trim();
  const category = getInputValue("modalItemCategory") || "all";
  const calories = parseInt(getInputValue("itemModalCalories")) || 0;
  const prepTime = getInputValue("itemModalPrepTime").trim();
  const image = getInputValue("itemModalImage").trim();
  const description = getInputValue("itemModalDescription").trim();
  const isAvailable = document.getElementById("itemModalAvailable").checked;
  const hasSizes = document.getElementById("itemModalHasSizes").checked;

  if (!nameAr) {
    showToast("يرجى كتابة اسم الصنف بالعربية", "error");
    return;
  }

  let finalPrice = 0;
  let finalSizes = [];

  if (hasSizes) {
    if (currentSizes.length === 0) {
      showToast("يرجى إضافة حجم وسعر واحد على الأقل", "error");
      return;
    }
    const invalid = currentSizes.some(s => !s.name.trim() || Number(s.price) <= 0);
    if (invalid) {
      showToast("يرجى التأكد من كتابة اسم وسعر صحيح لكل حجم من الأحجام", "error");
      return;
    }
    finalSizes = currentSizes.map(s => ({
      name: s.name.trim(),
      price: Number(s.price),
      calories: parseInt(s.calories) || 0
    }));
    finalPrice = Math.min(...finalSizes.map(s => s.price));
  } else {
    finalPrice = parseFloat(getInputValue("itemModalPrice")) || 0;
    if (finalPrice <= 0) {
      showToast("يرجى إدخال سعر صحيح للصنف", "error");
      return;
    }
  }

  if (!id) {
    id = "item_" + Math.random().toString(36).substring(2, 7);
  }

  const tags = [];
  if (document.getElementById("tagBestseller").checked) tags.push("bestseller");
  if (document.getElementById("tagSpicy").checked) tags.push("spicy");
  if (document.getElementById("tagFamily").checked) tags.push("family");
  if (document.getElementById("tagNew").checked) tags.push("new");

  if (!appConfig.menuItems) appConfig.menuItems = [];

  const itemObj = {
    id,
    name: nameAr,
    nameEn,
    category,
    price: finalPrice,
    hasSizes: hasSizes,
    sizes: finalSizes,
    calories,
    prepTime,
    image,
    description,
    tags,
    isAvailable
  };

  if (editingItemId) {
    const index = appConfig.menuItems.findIndex(i => i.id === editingItemId);
    if (index !== -1) {
      appConfig.menuItems[index] = itemObj;
    }
    showToast(`تم تعديل وجبة "${nameAr}" بنجاح!`, "success");
  } else {
    appConfig.menuItems.push(itemObj);
    showToast(`تمت إضافة وجبة "${nameAr}" إلى القائمة!`, "success");
  }

  if (image) recordImageInHistory(image, nameAr);

  closeItemModal();
  saveAllChangesLive(true);
  createAutoBackup(`تعديل/إضافة صنف: ${nameAr}`, true);
  renderItemsTab();
  renderCategoriesTab();
};

window.deleteMenuItem = function(itemId) {
  const item = (appConfig.menuItems || []).find(i => i.id === itemId);
  if (!item) return;

  if (confirm(`هل أنت متأكد من حذف الوجبة: "${item.name}"؟`)) {
    appConfig.menuItems = appConfig.menuItems.filter(i => i.id !== itemId);
    saveAllChangesLive(true);
    createAutoBackup(`حذف وجبة: ${item.name}`, true);
    showToast(`تم حذف الوجبة "${item.name}" بنجاح`, "success");
    renderItemsTab();
    renderCategoriesTab();
  }
};

// ==========================================================================
// 7. قسم استيراد وتصدير Excel (Excel Import & Export using SheetJS)
// ==========================================================================
function setupExcelHandlers() {
  const fileInput = document.getElementById("excelFileInput");
  const dropzone = document.getElementById("excelDropzone");

  if (fileInput) {
    fileInput.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (file) handleExcelFile(file);
      // تفريغ قيمة المدخل للسماح بإعادة رفع نفس الملف بعد تعديله دون تحديث الصفحة
      e.target.value = "";
    });
  }

  if (dropzone) {
    dropzone.addEventListener("dragover", (e) => {
      e.preventDefault();
      dropzone.classList.add("dragover");
    });
    dropzone.addEventListener("dragleave", () => {
      dropzone.classList.remove("dragover");
    });
    dropzone.addEventListener("drop", (e) => {
      e.preventDefault();
      dropzone.classList.remove("dragover");
      const file = e.dataTransfer.files[0];
      if (file) handleExcelFile(file);
    });
    dropzone.addEventListener("click", (e) => {
      if (e.target && e.target.closest && e.target.closest("button")) return;
      if (fileInput) fileInput.click();
    });
  }
}

// تنظيف النصوص الظاهرة (إزالة المحارف الخفية والمسافات الزائدة والمكررة)
function cleanDisplayText(val) {
  if (val === undefined || val === null) return "";
  return String(val)
    .replace(/[\u200B-\u200F\uFEFF]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

// توحيد النصوص العربية والإنجليزية للمطابقة الدقيقة (للتصنيفات والعناوين)
function normalizeArabicKey(val) {
  return cleanDisplayText(val)
    .toLowerCase()
    .replace(/\u0640/g, "")          // إزالة التطويل (ـ)
    .replace(/[أإآٱ]/g, "ا")         // توحيد الهمزات
    .replace(/ة/g, "ه")              // توحيد التاء المربوطة والهاء
    .replace(/ى/g, "ي");             // توحيد الألف المقصورة والياء
}

// دوال مساعدة ذكية ومتقدمة لمعالجة واستخراج بيانات الإكسل بدقة واستقلالية تامة
function normalizeExcelHeader(k) {
  if (!k) return "";
  return normalizeArabicKey(k)
    .replace(/[_\s\-\(\)\[\]\/\\:]+/g, ""); // توحيد وإزالة الفواصل
}

// تحويل الأرقام المشرقية والفارسية إلى أرقام قياسية
function toStandardDigits(str) {
  if (str === undefined || str === null) return "";
  return String(str)
    .replace(/[\u0660-\u0669]/g, d => d.charCodeAt(0) - 0x0660)
    .replace(/[\u06F0-\u06F9]/g, d => d.charCodeAt(0) - 0x06F0);
}

// فك الخلايا المدمجة (Merged Cells) في ورقة الإكسل لضمان وصول اسم القسم لكل الصفوف التابعة له
function expandMergedCells(worksheet) {
  if (!worksheet || !Array.isArray(worksheet["!merges"])) return;
  worksheet["!merges"].forEach(merge => {
    const startRef = XLSX.utils.encode_cell(merge.s);
    const startCell = worksheet[startRef];
    if (!startCell) return;
    for (let r = merge.s.r; r <= merge.e.r; r++) {
      for (let c = merge.s.c; c <= merge.e.c; c++) {
        if (r === merge.s.r && c === merge.s.c) continue;
        const cellRef = XLSX.utils.encode_cell({ r, c });
        if (!worksheet[cellRef] || worksheet[cellRef].v === undefined || worksheet[cellRef].v === "") {
          worksheet[cellRef] = { t: startCell.t, v: startCell.v, w: startCell.w };
        }
      }
    }
  });
}

// اكتشاف صف العناوين الحقيقي تلقائياً وتحويل الورقة إلى صفوف منظمة
function extractRowsFromWorksheet(worksheet, sheetName, isMultiSheet) {
  expandMergedCells(worksheet);
  const matrix = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: "" });
  if (!matrix || matrix.length === 0) return [];

  const knownHeaderTokens = new Set([
    "الاسم", "اسم", "اسمالصنف", "اسمالوجبه", "الصنف", "الوجبه", "المنتج", "name", "itemname", "item", "product", "title",
    "القسم", "قسم", "التصنيف", "تصنيف", "الفئه", "فئه", "category", "section", "group",
    "السعر", "سعر", "سعرالصنف", "الاسعار", "price", "prices", "cost", "rate",
    "الاحجام", "احجام", "الحجم", "sizes", "size"
  ]);

  let headerRowIdx = -1;
  const maxScan = Math.min(matrix.length, 15);
  for (let r = 0; r < maxScan; r++) {
    const rowArr = matrix[r] || [];
    let matches = 0;
    rowArr.forEach(cell => {
      const norm = normalizeExcelHeader(cell);
      if (norm && knownHeaderTokens.has(norm)) matches++;
    });
    if (matches >= 1) {
      headerRowIdx = r;
      break;
    }
  }

  // في حال لم نجد صف عناوين مطابقاً، نستخدم أول صف غير فارغ
  if (headerRowIdx === -1) {
    headerRowIdx = matrix.findIndex(rowArr =>
      Array.isArray(rowArr) && rowArr.some(c => cleanDisplayText(c) !== "")
    );
  }
  if (headerRowIdx === -1) return [];

  const rawHeaders = matrix[headerRowIdx] || [];
  const usedKeys = {};
  const headers = rawHeaders.map((h, idx) => {
    const clean = cleanDisplayText(h);
    let key = clean || `__COL_${idx}`;
    if (usedKeys[key]) {
      usedKeys[key]++;
      key = `${key}_${usedKeys[key]}`;
    } else {
      usedKeys[key] = 1;
    }
    return key;
  });

  // تحديد ما إذا كان اسم الورقة صالحاً كقسم احتياطي (عند وجود عدة أوراق بأسماء أقسام)
  const genericSheets = new Set(["sheet1", "sheet2", "sheet3", "ورقه1", "ورقه2", "ورقه3", "المنيو", "منيو", "قائمهالطعام", "menu", "items", "products", "data"]);
  const normSheet = normalizeExcelHeader(sheetName);
  const sheetFallbackCategory = (isMultiSheet && normSheet && !genericSheets.has(normSheet)) ? cleanDisplayText(sheetName) : "";

  const rows = [];
  for (let r = headerRowIdx + 1; r < matrix.length; r++) {
    const rowArr = matrix[r] || [];
    const obj = {};
    let hasAnyValue = false;
    for (let c = 0; c < headers.length; c++) {
      const val = rowArr[c] !== undefined && rowArr[c] !== null ? rowArr[c] : "";
      if (cleanDisplayText(val) !== "") hasAnyValue = true;
      obj[headers[c]] = val;
    }
    if (hasAnyValue) {
      if (sheetFallbackCategory) obj.__sheetCategoryFallback = sheetFallbackCategory;
      rows.push(obj);
    } else {
      rows.push({ __isEmptyRow: true });
    }
  }
  return rows;
}

function handleExcelFile(file) {
  if (typeof XLSX === "undefined") {
    showToast("مكتبة SheetJS غير محملة، تأكد من الاتصال بالإنترنت", "error");
    return;
  }

  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const data = new Uint8Array(e.target.result);
      const workbook = XLSX.read(data, { type: "array" });
      const sheetNames = workbook.SheetNames || [];

      if (sheetNames.length === 0) {
        showToast("ملف الإكسل فارغ أو لا يحتوي على أوراق صالحة!", "error");
        return;
      }

      const isMultiSheet = sheetNames.length > 1;
      let allRawRows = [];
      sheetNames.forEach(sName => {
        const ws = workbook.Sheets[sName];
        if (!ws) return;
        const sheetRows = extractRowsFromWorksheet(ws, sName, isMultiSheet);
        if (sheetRows.length > 0) {
          allRawRows.push(...sheetRows);
        }
      });

      if (allRawRows.length === 0) {
        showToast("ملف الإكسل فارغ أو لا يحتوي على صفوف صالحة!", "error");
        return;
      }

      parseExcelRows(allRawRows);
    } catch (err) {
      console.error("خطأ في قراءة ملف الإكسل:", err);
      showToast("حدث خطأ أثناء قراءة الملف، تأكد من صحة تنسيق Excel أو CSV", "error");
    }
  };
  reader.readAsArrayBuffer(file);
}

function parseFlexibleNumber(val) {
  if (val === undefined || val === null || val === "") return 0;
  if (typeof val === "number") return isNaN(val) ? 0 : val;

  let str = toStandardDigits(val).trim();
  // إزالة فواصل الآلاف بين الأرقام فقط (مثل 1,250)
  str = str.replace(/(\d),(?=\d{3}\b)/g, "$1");
  const match = str.match(/\d+(\.\d+)?/);
  if (match) {
    const num = parseFloat(match[0]);
    return isNaN(num) ? 0 : num;
  }
  return 0;
}

function extractRawPriceCell(row) {
  if (!row) return "";
  const keys = Object.keys(row);
  for (const k of keys) {
    const norm = normalizeExcelHeader(k);
    if (norm === "السعر" || norm === "سعر" || norm === "سعرالصنف" || norm === "الاسعار" || norm === "اسعار" || norm === "price" || norm === "prices" || norm === "rate" || norm === "cost" || norm === "amount") {
      if (row[k] !== undefined && row[k] !== null && cleanDisplayText(row[k]) !== "") {
        return row[k];
      }
    }
  }
  for (const k of keys) {
    const norm = normalizeExcelHeader(k);
    if ((norm.includes("سعر") || norm.includes("price")) && !/\d+$/.test(norm)) {
      if (row[k] !== undefined && row[k] !== null && cleanDisplayText(row[k]) !== "") {
        return row[k];
      }
    }
  }
  return "";
}

function extractRowPrice(row) {
  if (!row) return 0;
  const raw = extractRawPriceCell(row);
  return parseFlexibleNumber(raw);
}

function stripCurrencyNoise(str) {
  return String(str || "")
    .replace(/\b(egp|sar|aed|usd|le|l\.e)\b/gi, "")
    .replace(/(ج\.م|جنيه مصري|جنيه|جنيها|ر\.س|ريال سعودي|ريال|درهم|د\.إ|\$)/gi, "")
    .trim();
}

function parseSizeEntriesText(rawText) {
  const results = [];
  if (!rawText || !cleanDisplayText(rawText)) return results;

  const normalizedText = toStandardDigits(rawText);
  // تقسيم الأحجام عبر الفواصل الشائعة: | أو سطر جديد أو فاصلة أو فاصلة عربية أو فاصلة منقوطة أو سلاش أو +
  const sizeEntries = normalizedText.split(/[|\n\r,،;/+]+/);

  sizeEntries.forEach(ent => {
    const trimmed = cleanDisplayText(ent);
    if (!trimmed) return;

    const cleaned = stripCurrencyNoise(trimmed);
    let sName = "";
    let sPrice = 0;

    // أ) صيغة مفصولة بنقطتين أو يساوي أو شرطة: "عادي: 95" أو "كومبو = 135" أو "وسط - 80"
    if (/[:=\-–—]/.test(cleaned)) {
      const parts = cleaned.split(/[:=\-–—]/);
      if (parts.length >= 2) {
        const lastPart = parts[parts.length - 1].trim();
        const firstPart = parts.slice(0, -1).join(" ").trim();
        const lastNum = parseFlexibleNumber(lastPart);
        const firstNum = parseFlexibleNumber(parts[0]);

        if (lastNum > 0 && firstPart) {
          sName = firstPart;
          sPrice = lastNum;
        } else if (firstNum > 0 && parts.slice(1).join(" ").trim()) {
          // في حال كتابة السعر أولاً ثم اسم الحجم (مثال: "95 : عادي")
          sPrice = firstNum;
          sName = parts.slice(1).join(" ").trim();
        }
      }
    } else {
      // ب) صيغة مبسطة بمسافة أو أقواس: "عادي 95" أو "3 قطع 165" أو "كبير (140)"
      const parenMatch = cleaned.match(/^(.*?)\(\s*(\d+(?:\.\d+)?)\s*\)\s*$/);
      if (parenMatch) {
        sName = parenMatch[1].trim();
        sPrice = parseFloat(parenMatch[2]) || 0;
      } else {
        const endNumMatch = cleaned.match(/^(.*\S)\s+(\d+(?:\.\d+)?)$/);
        if (endNumMatch) {
          sName = endNumMatch[1].trim();
          sPrice = parseFloat(endNumMatch[2]) || 0;
        } else {
          const startNumMatch = cleaned.match(/^(\d+(?:\.\d+)?)\s+(\S.*)$/);
          if (startNumMatch) {
            sPrice = parseFloat(startNumMatch[1]) || 0;
            sName = startNumMatch[2].trim();
          }
        }
      }
    }

    // تنظيف اسم الحجم من الأقواس والرموز الزائدة
    sName = cleanDisplayText(sName).replace(/^[\s:\-–—=\(\)\[\]]+|[\s:\-–—=\(\)\[\]]+$/g, "").trim();

    if (sName && sPrice > 0) {
      results.push({
        name: sName,
        price: sPrice,
        calories: 0
      });
    }
  });

  return results;
}

function parseFlexibleSizes(rawSizes, row, rawPriceVal = "") {
  let parsedSizes = [];

  // 1. فحص خلية الأحجام بالصيغ المباشرة (اسم: سعر)
  if (rawSizes && cleanDisplayText(rawSizes)) {
    parsedSizes = parseSizeEntriesText(rawSizes);

    // 2. حالة القوائم المتوازية: عمود الأحجام يحتوي أسماء فقط ("صغير، وسط، كبير") وعمود السعر يحتوي الأسعار ("50، 70، 90")
    if (parsedSizes.length === 0 && rawPriceVal && cleanDisplayText(rawPriceVal)) {
      const sizeNames = cleanDisplayText(rawSizes)
        .split(/[|\n\r,،;/+\-–—]+/)
        .map(s => cleanDisplayText(s))
        .filter(Boolean);
      const priceVals = toStandardDigits(rawPriceVal)
        .split(/[|\n\r,،;/+\-–—]+/)
        .map(p => parseFlexibleNumber(p))
        .filter(n => n > 0);

      if (sizeNames.length > 0 && priceVals.length > 0 && sizeNames.length === priceVals.length) {
        for (let i = 0; i < sizeNames.length; i++) {
          parsedSizes.push({ name: sizeNames[i], price: priceVals[i], calories: 0 });
        }
      }
    }
  }

  // 3. فحص ما إذا كان المستخدم كتب الأحجام والأسعار مباشرة داخل خلية "السعر"
  if (parsedSizes.length === 0 && rawPriceVal && typeof rawPriceVal === "string" && /[:=|\/،,\n\r]/.test(rawPriceVal)) {
    const fromPriceCell = parseSizeEntriesText(rawPriceVal);
    if (fromPriceCell.length > 0) {
      parsedSizes = fromPriceCell;
    }
  }

  // 4. فحص الأعمدة المنفصلة المرقمة (حجم 1، سعر 1، حجم 2، سعر 2 ... حتى 10)
  if (parsedSizes.length === 0 && row) {
    const keys = Object.keys(row);
    for (let i = 1; i <= 10; i++) {
      const nameKey = keys.find(k => {
        const n = normalizeExcelHeader(k);
        return n === `حجم${i}` || n === `الحجم${i}` || n === `size${i}`;
      });
      const priceKey = keys.find(k => {
        const n = normalizeExcelHeader(k);
        return n === `سعر${i}` || n === `السعر${i}` || n === `price${i}`;
      });

      if (nameKey && priceKey) {
        const sName = cleanDisplayText(row[nameKey]);
        const sPrice = parseFlexibleNumber(row[priceKey]);
        if (sName && sPrice > 0) {
          parsedSizes.push({ name: sName, price: sPrice, calories: 0 });
        }
      }
    }
  }

  // 5. فحص أعمدة الأحجام المصممة كجدول مصفوفي (مثل وجود أعمدة بأسماء: صغير / وسط / كبير / ربع / نص / كيلو)
  if (parsedSizes.length === 0 && row) {
    const knownMatrixSizes = new Set([
      "صغير", "وسط", "متوسط", "كبير", "عائلي", "سنجل", "دبل", "كومبو", "عادي", "سوبر", "جامبو",
      "ربع", "ربعكيلو", "نص", "نصف", "نصفكيلو", "كيلو",
      "small", "medium", "large", "xl", "xlarge", "regular", "single", "double", "combo", "family"
    ]);
    Object.keys(row).forEach(k => {
      const norm = normalizeExcelHeader(k);
      if (knownMatrixSizes.has(norm)) {
        const sPrice = parseFlexibleNumber(row[k]);
        if (sPrice > 0) {
          parsedSizes.push({ name: cleanDisplayText(k), price: sPrice, calories: 0 });
        }
      }
    });
  }

  return parsedSizes;
}

function parseExcelRows(rawRows) {
  pendingExcelItems = [];
  const existingCategories = appConfig.categories || [];

  // خريطة موحدة لكل التصنيفات خلال جلسة الاستيراد (الحالية + الجديدة)
  // تضمن أن كل الأصناف التابعة لنفس القسم تأخذ نفس المعرّف (ID) بالضبط دون تكرار أو ضياع
  const sessionCategoryMap = new Map();
  existingCategories.forEach(cat => {
    if (!cat) return;
    const normName = normalizeArabicKey(cat.name);
    const normId = normalizeArabicKey(cat.id);
    const entry = { id: cat.id, name: cleanDisplayText(cat.name), isNew: false };
    if (normName) sessionCategoryMap.set(normName, entry);
    if (normId && !sessionCategoryMap.has(normId)) sessionCategoryMap.set(normId, entry);
  });

  const newCategoriesMap = new Map(); // normKey -> { id, name } (بدون تكرار نهائياً)
  const categoryCounts = {};          // catName -> count of imported items
  const usedCategoryIds = new Set();

  let skippedRows = 0;
  let lastSeenCategory = "";
  let newCatCounter = 0;
  const batchStamp = Date.now().toString(36);

  rawRows.forEach((row, idx) => {
    if (!row || row.__isEmptyRow) {
      skippedRows++;
      return;
    }

    let name = "";
    let nameEn = "";
    let rawCategory = "";
    let calories = 0;
    let prepTime = "10-15 دقيقة";
    let description = "";
    let image = "";
    let rawTags = "";
    let rawAvail = "نعم";
    let rawSizes = "";

    // استخراج الحقول بناءً على تطابق مرن وموحد للعناوين العربية والإنجليزية
    Object.keys(row).forEach(k => {
      if (k.startsWith("__")) return;
      const norm = normalizeExcelHeader(k);
      const val = row[k];
      if (norm === "الاسم" || norm === "name" || norm === "اسم" || norm === "اسمالصنف" || norm === "اسمالوجبه" || norm === "الصنف" || norm === "الوجبه" || norm === "المنتج" || norm === "itemname" || norm === "item" || norm === "product" || norm === "title") {
        if (!name) name = cleanDisplayText(val);
      } else if (norm === "الاسمبالانجليزيه" || norm === "الاسمبالانجليزي" || norm === "nameen" || norm === "englishname" || norm === "enname") {
        if (!nameEn) nameEn = cleanDisplayText(val);
      } else if (norm === "القسم" || norm === "قسم" || norm === "category" || norm === "التصنيف" || norm === "تصنيف" || norm === "الفئه" || norm === "فئه" || norm === "section" || norm === "group") {
        if (!rawCategory) rawCategory = cleanDisplayText(val);
      } else if (norm === "السعرات" || norm === "سعرات" || norm === "calories" || norm === "cal") {
        calories = parseInt(parseFlexibleNumber(val), 10) || 0;
      } else if (norm === "وقتالتجهيز" || norm === "مدهالتجهيز" || norm === "preptime" || norm === "time") {
        const pt = cleanDisplayText(val);
        if (pt) prepTime = pt;
      } else if (norm === "الوصف" || norm === "وصف" || norm === "description" || norm === "desc" || norm === "المكونات" || norm === "تفاصيل") {
        if (!description) description = cleanDisplayText(val);
      } else if (norm === "رابطالصوره" || norm === "image" || norm === "صوره" || norm === "الصوره" || norm === "img" || norm === "photo" || norm === "imageurl") {
        if (!image) image = cleanDisplayText(val);
      } else if (norm === "الوسوم" || norm === "وسوم" || norm === "tags" || norm === "tag" || norm === "التاجات") {
        if (!rawTags) rawTags = cleanDisplayText(val);
      } else if (norm === "متوفر" || norm === "isavailable" || norm === "available" || norm === "status" || norm === "الحاله") {
        const av = cleanDisplayText(val).toLowerCase();
        if (av) rawAvail = av;
      } else if (norm === "الاحجام" || norm === "احجام" || norm === "الحجم" || norm === "حجم" || norm === "sizes" || norm === "size" || norm === "الاحجاموالاسعار") {
        if (!rawSizes) rawSizes = cleanDisplayText(val);
      }
    });

    // إذا كان الصف يحتوي على اسم قسم فقط بدون اسم صنف (صف عنوان قسم فاصل)، نحفظ القسم للصفوف التالية ونتخطى الصف
    if (!name) {
      if (rawCategory) lastSeenCategory = rawCategory;
      skippedRows++;
      return;
    }

    // في حال كانت خلية القسم فارغة، نرث آخر قسم ظهر (يدعم تجميع الأصناف تحت قسم واحد في الإكسل) أو اسم الورقة
    if (!rawCategory) {
      if (row.__sheetCategoryFallback) {
        rawCategory = row.__sheetCategoryFallback;
      } else if (lastSeenCategory) {
        rawCategory = lastSeenCategory;
      }
    } else {
      lastSeenCategory = rawCategory;
    }

    // استخراج السعر والأحجام المستقلين تماماً لهذا الصف
    const rawPriceVal = extractRawPriceCell(row);
    const singlePrice = parseFlexibleNumber(rawPriceVal);
    const parsedSizes = parseFlexibleSizes(rawSizes, row, rawPriceVal);
    const hasSizes = parsedSizes.length > 0;

    // السعر النهائي للصنف: أقل حجم إذا كان له أحجام، وإلا السعر الفردي لهذا الصف
    const finalPrice = hasSizes
      ? Math.min(...parsedSizes.map(s => s.price))
      : singlePrice;

    // مطابقة القسم أو إنشاؤه مرة واحدة فقط لكل اسم قسم موحّد
    let matchedCatId = "all";
    let resolvedCatName = "أصناف عامة";

    if (rawCategory) {
      const normCatKey = normalizeArabicKey(rawCategory);
      if (sessionCategoryMap.has(normCatKey)) {
        const existingEntry = sessionCategoryMap.get(normCatKey);
        matchedCatId = existingEntry.id;
        resolvedCatName = existingEntry.name;
      } else {
        newCatCounter++;
        matchedCatId = `cat_${batchStamp}_${newCatCounter}`;
        resolvedCatName = rawCategory;
        const newEntry = { id: matchedCatId, name: resolvedCatName, isNew: true };
        sessionCategoryMap.set(normCatKey, newEntry);
        newCategoriesMap.set(normCatKey, { id: matchedCatId, name: resolvedCatName });
      }
    }

    usedCategoryIds.add(matchedCatId);
    categoryCounts[resolvedCatName] = (categoryCounts[resolvedCatName] || 0) + 1;

    // معالجة التاجات والوسوم
    const tags = [];
    if (rawTags) {
      const splitTags = rawTags.split(/[,،\-\|\/]+/).map(t => normalizeArabicKey(t));
      splitTags.forEach(t => {
        if ((t.includes("حار") || t.includes("spicy")) && !tags.includes("spicy")) tags.push("spicy");
        if ((t.includes("اكثر") || t.includes("طلب") || t.includes("bestseller") || t.includes("star")) && !tags.includes("bestseller")) tags.push("bestseller");
        if ((t.includes("عائل") || t.includes("family")) && !tags.includes("family")) tags.push("family");
        if ((t.includes("جديد") || t.includes("new")) && !tags.includes("new")) tags.push("new");
      });
    }

    const normAvail = normalizeArabicKey(rawAvail);
    const isAvailable = !(normAvail === "لا" || normAvail === "خلصان" || normAvail === "غير متوفر" || normAvail === "false" || normAvail === "0" || normAvail === "no");

    pendingExcelItems.push({
      id: `xl_${batchStamp}_${idx + 1}`,
      name,
      nameEn,
      category: matchedCatId,
      categoryLabel: resolvedCatName,
      price: finalPrice,
      hasSizes,
      sizes: parsedSizes,
      calories,
      prepTime,
      description,
      image: image || "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=80",
      tags,
      isAvailable
    });
  });

  if (pendingExcelItems.length === 0) {
    showToast("لم يتم العثور على أي أصناف صالحة في الملف، تأكد من وجود عمود 'الاسم'", "error");
    return;
  }

  pendingExcelMeta = {
    totalCategories: usedCategoryIds.size,
    newCategories: Array.from(newCategoriesMap.values()),
    skippedRows,
    categoryCounts
  };

  openExcelPreviewModal();
}

function openExcelPreviewModal() {
  const modal = document.getElementById("excelPreviewModal");
  const countEl = document.getElementById("excelPreviewCount");
  const tableBody = document.getElementById("excelPreviewTableBody");
  const newCatsAlert = document.getElementById("excelNewCatsAlert");

  if (!modal) return;

  const totalItems = pendingExcelItems.length;
  const totalCats = pendingExcelMeta.totalCategories || Object.keys(pendingExcelMeta.categoryCounts || {}).length;
  const multiSizeCount = pendingExcelItems.filter(i => i.hasSizes).length;

  if (countEl) {
    let summaryTxt = `${totalItems} صنف في ${totalCats} تصنيف جاهزة للاستيراد`;
    if (multiSizeCount > 0) summaryTxt += ` (${multiSizeCount} متعدد الأحجام)`;
    countEl.textContent = summaryTxt;
  }

  if (newCatsAlert) {
    const newCats = pendingExcelMeta.newCategories || [];
    const catBreakdown = Object.entries(pendingExcelMeta.categoryCounts || {})
      .map(([cName, cCount]) => `<span style="display:inline-block; background:rgba(255,255,255,0.08); padding:2px 8px; border-radius:999px; margin:2px 3px; font-size:0.78rem;">${escapeHtml(cName)} (<strong>${cCount}</strong>)</span>`)
      .join("");

    let alertParts = [];
    if (newCats.length > 0) {
      const catNames = newCats.map(c => escapeHtml(c.name)).join("، ");
      alertParts.push(`<div><strong>✨ تصنيفات جديدة سيتم إنشاؤها تلقائياً (${newCats.length}):</strong> ${catNames}</div>`);
    }
    if (catBreakdown) {
      alertParts.push(`<div style="margin-top:4px;"><strong>📂 توزيع الأصناف حسب التصنيف:</strong> ${catBreakdown}</div>`);
    }
    if (pendingExcelMeta.skippedRows > 0) {
      alertParts.push(`<div style="margin-top:4px; opacity:0.85; font-size:0.78rem;"><i class="fa-solid fa-filter"></i> تم تجاهل ${pendingExcelMeta.skippedRows} صف فارغ أو بدون اسم صنف تلقائياً.</div>`);
    }

    if (alertParts.length > 0) {
      newCatsAlert.innerHTML = alertParts.join("");
      newCatsAlert.style.display = "block";
    } else {
      newCatsAlert.style.display = "none";
    }
  }

  if (tableBody) {
    let rowsHtml = "";
    const previewLimit = 100;
    pendingExcelItems.slice(0, previewLimit).forEach((item, idx) => {
      const priceLabel = item.hasSizes
        ? `${item.price} <small style="color:#38bdf8;">(${item.sizes.length} أحجام)</small>`
        : `${item.price}`;
      rowsHtml += `
        <tr>
          <td>${idx + 1}</td>
          <td><strong>${escapeHtml(item.name)}</strong></td>
          <td>${escapeHtml(item.categoryLabel)}</td>
          <td>${priceLabel}</td>
          <td>${item.isAvailable ? '<span style="color:#34d399">متوفر</span>' : '<span style="color:#f87171">خلصان</span>'}</td>
        </tr>
      `;
    });
    if (pendingExcelItems.length > previewLimit) {
      rowsHtml += `<tr><td colspan="5" style="text-align:center; color:var(--text-muted);">... وسيتم استيراد بقية الأصناف بالكامل (${pendingExcelItems.length - previewLimit} صنف إضافي)</td></tr>`;
    }
    tableBody.innerHTML = rowsHtml;
  }

  modal.classList.add("active");
}

window.closeExcelPreviewModal = function() {
  const modal = document.getElementById("excelPreviewModal");
  if (modal) modal.classList.remove("active");
  pendingExcelItems = [];
  pendingExcelMeta = { totalCategories: 0, newCategories: [], skippedRows: 0, categoryCounts: {} };
};

window.dismissExcelImportSummary = function() {
  const banner = document.getElementById("excelImportSummaryBanner");
  if (banner) banner.style.display = "none";
};

function showExcelImportSummaryBanner(stats) {
  const banner = document.getElementById("excelImportSummaryBanner");
  if (!banner) return;

  const breakdownHtml = Object.entries(stats.categoryBreakdown || {})
    .map(([cName, cCount]) => `<span style="display:inline-flex; align-items:center; gap:4px; background:rgba(16,185,129,0.15); border:1px solid rgba(16,185,129,0.3); color:#6ee7b7; padding:2px 9px; border-radius:999px; font-size:0.78rem; font-weight:700;">${escapeHtml(cName)}: ${cCount}</span>`)
    .join(" ");

  banner.innerHTML = `
    <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:1rem;">
      <div style="flex:1;">
        <div style="display:flex; align-items:center; gap:0.5rem; font-size:0.98rem; font-weight:800; color:#34d399; margin-bottom:0.35rem;">
          <i class="fa-solid fa-circle-check"></i>
          <span>${stats.mode === "replace" ? "تم استبدال المنيو واستيراد ملف الإكسل بنجاح!" : "تم استيراد وإضافة الأصناف من ملف الإكسل بنجاح!"}</span>
        </div>
        <div style="font-size:0.86rem; color:var(--text-primary); line-height:1.7;">
          تم استيراد <strong>${stats.itemsCount} صنف</strong> موزعة على <strong>${stats.categoriesCount} تصنيف</strong>
          ${stats.newCategoriesCount > 0 ? `(منها <strong>${stats.newCategoriesCount} تصنيف جديد</strong> تم إنشاؤه تلقائياً)` : `(ضمن التصنيفات الموجودة)`}
          ${stats.multiSizeCount > 0 ? ` • وتشمل <strong>${stats.multiSizeCount} صنف</strong> متعدد الأحجام` : ""}
          ${stats.skippedRows > 0 ? ` • تم تجاهل <strong>${stats.skippedRows} صف</strong> فارغ` : ""}.
        </div>
        ${breakdownHtml ? `<div style="display:flex; flex-wrap:wrap; gap:0.35rem; margin-top:0.55rem;">${breakdownHtml}</div>` : ""}
      </div>
      <button type="button" class="btn-icon" onclick="dismissExcelImportSummary()" title="إغلاق الملخص" style="flex-shrink:0;">
        <i class="fa-solid fa-xmark"></i>
      </button>
    </div>
  `;
  banner.style.display = "block";
}

window.confirmExcelImport = function(mode) {
  if (!pendingExcelItems || pendingExcelItems.length === 0) return;

  if (!Array.isArray(appConfig.categories)) {
    appConfig.categories = [];
  }
  if (!appConfig.categories.some(c => c.id === "all")) {
    appConfig.categories.unshift({
      id: "all",
      name: "جميع الأصناف",
      image: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=200&q=80",
      icon: "fa-solid fa-layer-group"
    });
  }

  // خريطة موحدة للتصنيفات الفعلية الموجودة في appConfig لضمان ربط 100% من الأصناف بالمعرّف الصحيح
  const catByNormName = new Map();
  const catById = new Map();
  appConfig.categories.forEach(c => {
    if (!c) return;
    catById.set(c.id, c);
    const norm = normalizeArabicKey(c.name);
    if (norm) catByNormName.set(norm, c);
  });

  let newCategoriesCount = 0;
  const importedCategoryIds = new Set();
  const categoryBreakdown = {};

  const cleanItems = pendingExcelItems.map((item, idx) => {
    let resolvedCatId = "all";
    let resolvedCatName = item.categoryLabel || "أصناف عامة";

    if (item.category !== "all" && item.categoryLabel) {
      const normName = normalizeArabicKey(item.categoryLabel);
      let targetCat = catByNormName.get(normName) || catById.get(item.category);

      if (!targetCat) {
        const newCatId = catById.has(item.category)
          ? `cat_${Date.now().toString(36)}_${idx}`
          : item.category;
        targetCat = {
          id: newCatId,
          name: cleanDisplayText(item.categoryLabel),
          image: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=200&q=80",
          icon: "fa-solid fa-utensils"
        };
        appConfig.categories.push(targetCat);
        catByNormName.set(normName, targetCat);
        catById.set(targetCat.id, targetCat);
        newCategoriesCount++;
      }

      resolvedCatId = targetCat.id;
      resolvedCatName = targetCat.name;
    }

    importedCategoryIds.add(resolvedCatId);
    categoryBreakdown[resolvedCatName] = (categoryBreakdown[resolvedCatName] || 0) + 1;

    return {
      id: item.id,
      name: item.name,
      nameEn: item.nameEn,
      category: resolvedCatId,
      price: item.price,
      hasSizes: item.hasSizes || false,
      sizes: item.sizes || [],
      calories: item.calories,
      prepTime: item.prepTime,
      description: item.description,
      image: item.image,
      tags: item.tags,
      isAvailable: item.isAvailable
    };
  });

  const multiSizeCount = cleanItems.filter(i => i.hasSizes).length;
  const skippedRows = pendingExcelMeta.skippedRows || 0;
  const importedCategoriesCount = importedCategoryIds.size;

  if (mode === "replace") {
    appConfig.menuItems = cleanItems;
  } else {
    if (!Array.isArray(appConfig.menuItems)) appConfig.menuItems = [];
    appConfig.menuItems.push(...cleanItems);
  }

  const toastMsg = mode === "replace"
    ? `تم الاستيراد بنجاح: ${cleanItems.length} صنف في ${importedCategoriesCount} تصنيف${newCategoriesCount > 0 ? ` (${newCategoriesCount} تصنيف جديد)` : ""} (استبدال كامل)`
    : `تم الاستيراد بنجاح: إضافة ${cleanItems.length} صنف في ${importedCategoriesCount} تصنيف${newCategoriesCount > 0 ? ` (${newCategoriesCount} تصنيف جديد)` : ""}`;

  closeExcelPreviewModal();
  saveAllChangesLive(true);
  createAutoBackup(`استيراد إكسل (${cleanItems.length} صنف / ${importedCategoriesCount} تصنيف)`, true);
  renderCategoriesTab();
  renderItemsTab();
  switchTab("items");

  // إعادة ضبط فلتر القسم إلى "جميع الأقسام" ليرى المستخدم كافة الأصناف المستوردة فوراً
  const catFilter = document.getElementById("itemCategoryFilter");
  if (catFilter) {
    catFilter.value = "all";
    renderItemsTab();
  }

  showExcelImportSummaryBanner({
    mode,
    itemsCount: cleanItems.length,
    categoriesCount: importedCategoriesCount,
    newCategoriesCount,
    multiSizeCount,
    skippedRows,
    categoryBreakdown
  });
  showToast(toastMsg, "success", 7500);
};

window.downloadExcelTemplate = function() {
  if (typeof XLSX === "undefined") {
    showToast("تعذر تحميل مكتبة SheetJS", "error");
    return;
  }

  const sampleRows = [
    {
      "الاسم": "ساندوتش سوبر كينج زنجر",
      "الاسم_بالانجليزية": "Super King Zinger",
      "القسم": "ساندوتشات الزنجر",
      "السعر": 95,
      "الأحجام": "عادي: 95 | كومبو: 135 | دبل: 165",
      "السعرات": 780,
      "وقت_التجهيز": "10-12 دقيقة",
      "الوصف": "صدور دجاج كريسبي مقرمشة وحارة جداً مع خس كابوتشا، جبن شيدر، وصوص مايونيز زنجر",
      "الوسوم": "حار, الأكثر طلباً",
      "رابط_الصورة": "https://images.unsplash.com/photo-1625813506062-0aeb1d7a094b?auto=format&fit=crop&w=800&q=80",
      "متوفر": "نعم"
    },
    {
      "الاسم": "ساندوتش زنجر كلاسيك",
      "الاسم_بالانجليزية": "Classic Zinger",
      "القسم": "ساندوتشات الزنجر",
      "السعر": 80,
      "الأحجام": "عادي: 80 | كومبو: 115",
      "السعرات": 620,
      "وقت_التجهيز": "10 دقائق",
      "الوصف": "دجاج كريسبي متبل مع خس ومايونيز وجبن شيدر في خبز بريوش طازج",
      "الوسوم": "الأكثر طلباً",
      "رابط_الصورة": "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=800&q=80",
      "متوفر": "نعم"
    },
    {
      "الاسم": "وجبة زنجر كينج بوكس بروستد",
      "الاسم_بالانجليزية": "Zinger King Box",
      "القسم": "وجبات الفرايد تشيكن",
      "السعر": 165,
      "الأحجام": "3 قطع: 165 | 5 قطع: 245 | عائلي 9 قطع: 395",
      "السعرات": 980,
      "وقت_التجهيز": "15 دقيقة",
      "الوصف": "قطع دجاج مقرمش ذهبي مع بطاطس مقلية، كول سلو، خبز طازج وصوص ثومية",
      "الوسوم": "الأكثر طلباً",
      "رابط_الصورة": "https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=800&q=80",
      "متوفر": "نعم"
    },
    {
      "الاسم": "وجبة استربس دجاج مقرمش",
      "الاسم_بالانجليزية": "Crispy Chicken Strips Meal",
      "القسم": "وجبات الفرايد تشيكن",
      "السعر": 135,
      "الأحجام": "4 قطع: 135 | 6 قطع: 185",
      "السعرات": 790,
      "وقت_التجهيز": "12 دقيقة",
      "الوصف": "أصابع صدور دجاج استربس ذهبية مقرمشة مع بطاطس وصوص رانش وباربيكيو",
      "الوسوم": "جديد",
      "رابط_الصورة": "https://images.unsplash.com/photo-1562967914-608f82629710?auto=format&fit=crop&w=800&q=80",
      "متوفر": "نعم"
    },
    {
      "الاسم": "أرز ريزو بالدجاج المقرمش",
      "الاسم_بالانجليزية": "Crispy Chicken Rizo",
      "القسم": "الريزو والمقبلات",
      "السعر": 65,
      "الأحجام": "وسط: 65 | كبير مع استربس: 85",
      "السعرات": 540,
      "وقت_التجهيز": "10 دقائق",
      "الوصف": "أرز مبهر بخلطة زنجر كينج مع قطع استربس كريسبي وصوص باربيكيو مدخن",
      "الوسوم": "الأكثر طلباً",
      "رابط_الصورة": "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=800&q=80",
      "متوفر": "نعم"
    },
    {
      "الاسم": "بطاطس فارم فريتس مقرمشة",
      "الاسم_بالانجليزية": "Crispy French Fries",
      "القسم": "الريزو والمقبلات",
      "السعر": 35,
      "الأحجام": "",
      "السعرات": 320,
      "وقت_التجهيز": "5 دقائق",
      "الوصف": "أصابع بطاطس مقلية ذهبية مقرمشة بتوابل الشيف الخاصة",
      "الوسوم": "جديد",
      "رابط_الصورة": "https://images.unsplash.com/photo-1576107232684-1279f3908594?auto=format&fit=crop&w=800&q=80",
      "متوفر": "نعم"
    }
  ];

  const ws = XLSX.utils.json_to_sheet(sampleRows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "المنيو");
  XLSX.writeFile(wb, "menu_template.xlsx");
  showToast("تم تنزيل نموذج الإكسل التجريبي بنجاح! يدعم الآن صيغة الأحجام المبسطة (عادي: 95 | كومبو: 135)", "success");
};

window.exportCurrentMenuToExcel = function() {
  if (typeof XLSX === "undefined") {
    showToast("تعذر تحميل مكتبة SheetJS", "error");
    return;
  }

  const categoryMap = {};
  (appConfig.categories || []).forEach(c => { categoryMap[c.id] = c.name; });

  const rows = (appConfig.menuItems || []).map(item => {
    let sizesStr = "";
    if (item.hasSizes && item.sizes && item.sizes.length > 0) {
      sizesStr = item.sizes.map(s => `${s.name}: ${s.price}`).join(" | ");
    }

    return {
      "الاسم": item.name || "",
      "الاسم_بالانجليزية": item.nameEn || "",
      "القسم": categoryMap[item.category] || item.category,
      "السعر": item.price || 0,
      "الأحجام": sizesStr,
      "السعرات": item.calories || 0,
      "وقت_التجهيز": item.prepTime || "",
      "الوصف": item.description || "",
      "الوسوم": (item.tags || []).join(", "),
      "رابط_الصورة": item.image || "",
      "متوفر": item.isAvailable !== false ? "نعم" : "لا"
    };
  });

  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "قائمة الطعام");
  const fileName = `menu_export_${(appConfig.restaurant?.name || 'restaurant').replace(/\s+/g, '_')}.xlsx`;
  XLSX.writeFile(wb, fileName);
  showToast(`تم تصدير ${rows.length} وجبة إلى ملف Excel بنجاح!`, "success");
};

// ==========================================================================
// 8. قسم قوالب المظهر وتخصيص الـ Themes (Themes Customizer & Presets)
// ==========================================================================
function renderThemeTab() {
  renderThemePresetsGrid();
  renderCustomThemeEditor();
  renderSavedCustomThemes();
  updateThemePreview();
}

function renderThemePresetsGrid() {
  const container = document.getElementById("themesPresetGrid");
  if (!container) return;

  const currentActiveId = appConfig.theme?.activeThemeId || "royal-zinger";

  container.innerHTML = BUILTIN_THEMES.map(theme => {
    const isActive = theme.id === currentActiveId;
    const modeBadgeHtml = theme.isLight
      ? `<span class="theme-mode-badge is-light">☀️ نهاري فاتح</span>`
      : `<span class="theme-mode-badge is-dark">🌙 ليلي داكن</span>`;
    const activeBadgeHtml = isActive
      ? `<span class="theme-active-badge">✔ القالب النشط</span>`
      : "";
    const countBg = theme.isLight ? `${theme.primaryColor}22` : `${theme.primaryColor}38`;
    const countFg = theme.isLight ? theme.primaryColor : "#ffffff";

    return `
      <div class="theme-preset-card ${isActive ? 'active' : ''}" onclick="applyBuiltinTheme('${theme.id}')">
        <div class="theme-card-badges-row">
          ${modeBadgeHtml}
          ${activeBadgeHtml}
        </div>
        <strong class="theme-card-title">${escapeHtml(theme.name)}</strong>
        <p class="theme-card-desc">${escapeHtml(theme.desc)}</p>
        <div class="theme-mini-preview" style="background:${theme.bgBody}; border-color:${theme.primaryColor}40;">
          <span class="theme-mini-preview-text" style="color:${theme.textColor};">معاينة النص والوضوح</span>
          <span class="theme-mini-preview-count" style="background:${countBg}; color:${countFg}; border:1px solid ${theme.primaryColor}66;">12</span>
        </div>
        <div class="theme-preview-palette">
          <span style="background:${theme.primaryColor};" title="اللون الرئيسي"></span>
          <span style="background:${theme.secondaryColor};" title="اللون الثانوي"></span>
          <span style="background:${theme.bgBody};" title="خلفية الصفحة"></span>
          <span style="background:${theme.bgCard};" title="خلفية الكروت"></span>
        </div>
      </div>
    `;
  }).join("");
}

window.applyBuiltinTheme = function(themeId) {
  const found = BUILTIN_THEMES.find(t => t.id === themeId);
  if (!found) return;

  appConfig.theme = JSON.parse(JSON.stringify(found));
  appConfig.theme.activeThemeId = themeId;

  renderThemeTab();
  saveAllChangesLive(true);
  createAutoBackup(`تطبيق قالب: ${found.name}`, true);
  showToast(`تم تطبيق قالب "${found.name}" بنجاح!`, "success");
};

function renderCustomThemeEditor() {
  const theme = appConfig.theme || BUILTIN_THEMES[0];

  setInputValue("customPrimaryColor", theme.primaryColor || "#ff5722");
  setInputValue("customSecondaryColor", theme.secondaryColor || "#ff8a00");
  setInputValue("customBgBody", theme.bgBody || "#0f0f14");
  setInputValue("customBgCard", theme.bgCard || "#1f1f2a");
  setInputValue("customTextColor", theme.textColor || "#f3f4f6");

  const radiusSelect = document.getElementById("customBorderRadius");
  if (radiusSelect) radiusSelect.value = theme.borderRadius || "14px";

  const lightModeCheckbox = document.getElementById("customIsLightMode");
  if (lightModeCheckbox) lightModeCheckbox.checked = !!theme.isLight;
}

window.onCustomColorChange = function() {
  if (!appConfig.theme) appConfig.theme = {};

  appConfig.theme.primaryColor = getInputValue("customPrimaryColor");
  appConfig.theme.secondaryColor = getInputValue("customSecondaryColor");
  appConfig.theme.bgBody = getInputValue("customBgBody");
  appConfig.theme.bgCard = getInputValue("customBgCard");
  appConfig.theme.textColor = getInputValue("customTextColor");
  appConfig.theme.borderRadius = getInputValue("customBorderRadius") || "14px";
  appConfig.theme.isLight = document.getElementById("customIsLightMode")?.checked || false;
  appConfig.theme.activeThemeId = "custom";

  updateThemePreview();
};

window.saveNewCustomTheme = function() {
  const nameInput = document.getElementById("newThemeNameInput");
  const themeName = nameInput ? nameInput.value.trim() : "";

  if (!themeName) {
    showToast("يرجى كتابة اسم للقالب المخصص أولاً", "error");
    return;
  }

  const customThemeObj = {
    id: "custom_" + Date.now(),
    name: themeName,
    desc: `قالب مخصص تم إنشاؤه في ${new Date().toLocaleDateString('ar-EG')}`,
    primaryColor: getInputValue("customPrimaryColor"),
    secondaryColor: getInputValue("customSecondaryColor"),
    bgBody: getInputValue("customBgBody"),
    bgSurface: getInputValue("customBgBody"),
    bgCard: getInputValue("customBgCard"),
    textColor: getInputValue("customTextColor"),
    borderRadius: getInputValue("customBorderRadius") || "14px",
    isLight: document.getElementById("customIsLightMode")?.checked || false
  };

  let savedThemes = [];
  try {
    const raw = localStorage.getItem("bederpos_custom_themes");
    if (raw) savedThemes = JSON.parse(raw);
  } catch (e) {}

  savedThemes.unshift(customThemeObj);
  localStorage.setItem("bederpos_custom_themes", JSON.stringify(savedThemes));

  appConfig.theme = customThemeObj;
  appConfig.theme.activeThemeId = customThemeObj.id;

  if (nameInput) nameInput.value = "";
  renderThemeTab();
  saveAllChangesLive(true);
  createAutoBackup(`حفظ قالب مخصص: ${themeName}`, true);
  showToast(`🎉 تم حفظ وتطبيق القالب المخصص "${themeName}" بنجاح!`, "success");
};

function renderSavedCustomThemes() {
  const container = document.getElementById("savedCustomThemesContainer");
  if (!container) return;

  let savedThemes = [];
  try {
    const raw = localStorage.getItem("bederpos_custom_themes");
    if (raw) savedThemes = JSON.parse(raw);
  } catch (e) {}

  if (savedThemes.length === 0) {
    container.innerHTML = `<div style="color:var(--text-muted); font-size:0.85rem; padding:0.5rem 0;">لم تقم بحفظ قوالب مخصصة بعد. قم بتعديل الألوان بالأعلى واضغط "حفظ كقالب جديد".</div>`;
    return;
  }

  const activeId = appConfig.theme?.activeThemeId;

  container.innerHTML = savedThemes.map(st => {
    const isActive = st.id === activeId;
    const modeBadgeHtml = st.isLight
      ? `<span class="theme-mode-badge is-light">☀️ نهاري فاتح</span>`
      : `<span class="theme-mode-badge is-dark">🌙 ليلي داكن</span>`;
    const activeBadgeHtml = isActive
      ? `<span class="theme-active-badge">✔ القالب النشط</span>`
      : "";
    return `
      <div class="theme-preset-card ${isActive ? 'active' : ''}">
        <div class="theme-card-badges-row">
          ${modeBadgeHtml}
          <div style="display:flex; align-items:center; gap:0.35rem;">
            ${activeBadgeHtml}
            <button type="button" class="btn-icon danger" style="width:26px; height:26px;" onclick="deleteCustomTheme('${st.id}')" title="حذف هذا القالب">
              <i class="fa-solid fa-trash-can"></i>
            </button>
          </div>
        </div>
        <strong class="theme-card-title">${escapeHtml(st.name)}</strong>
        <div class="theme-preview-palette" style="margin:0.25rem 0;">
          <span style="background:${st.primaryColor};"></span>
          <span style="background:${st.secondaryColor};"></span>
          <span style="background:${st.bgBody};"></span>
          <span style="background:${st.bgCard};"></span>
        </div>
        <button type="button" class="btn-admin btn-secondary" style="width:100%; font-size:0.75rem; padding:0.4rem;" onclick="applyCustomSavedTheme('${st.id}')">
          <i class="fa-solid fa-wand-magic-sparkles"></i> تطبيق القالب
        </button>
      </div>
    `;
  }).join("");
}

window.applyCustomSavedTheme = function(themeId) {
  let savedThemes = [];
  try {
    const raw = localStorage.getItem("bederpos_custom_themes");
    if (raw) savedThemes = JSON.parse(raw);
  } catch (e) {}

  const found = savedThemes.find(t => t.id === themeId);
  if (!found) return;

  appConfig.theme = JSON.parse(JSON.stringify(found));
  appConfig.theme.activeThemeId = themeId;

  renderThemeTab();
  saveAllChangesLive(true);
  createAutoBackup(`تطبيق قالب مخصص: ${found.name}`, true);
  showToast(`تم تطبيق القالب "${found.name}" بنجاح!`, "success");
};

window.deleteCustomTheme = function(themeId) {
  let savedThemes = [];
  try {
    const raw = localStorage.getItem("bederpos_custom_themes");
    if (raw) savedThemes = JSON.parse(raw);
  } catch (e) {}

  savedThemes = savedThemes.filter(t => t.id !== themeId);
  localStorage.setItem("bederpos_custom_themes", JSON.stringify(savedThemes));
  renderSavedCustomThemes();
  showToast("تم حذف القالب المخصص", "info");
};

function updateThemePreview() {
  const primary = appConfig.theme?.primaryColor || "#ff5722";
  const secondary = appConfig.theme?.secondaryColor || "#ff8a00";

  const previewBadge = document.getElementById("themePreviewBadge");
  const previewBtn = document.getElementById("themePreviewBtn");
  const previewPrice = document.getElementById("themePreviewPrice");

  if (previewBadge) {
    previewBadge.style.background = `linear-gradient(135deg, ${primary}, ${secondary})`;
    previewBadge.style.boxShadow = `0 4px 14px ${primary}55`;
  }
  if (previewBtn) {
    previewBtn.style.background = `linear-gradient(135deg, ${primary}, ${secondary})`;
    previewBtn.style.boxShadow = `0 4px 14px ${primary}55`;
  }
  if (previewPrice) {
    previewPrice.style.color = secondary;
  }
}

// ==========================================================================
// 9. نظام النسخ الاحتياطي التلقائي (BederPOS Auto Backup & Backup Center)
// ==========================================================================
function createAutoBackup(reason = "حفظ تلقائي", silent = false) {
  try {
    const cleanSnapshot = (typeof buildCleanExportConfig === "function")
      ? buildCleanExportConfig(false)
      : JSON.parse(JSON.stringify(appConfig));

    const safeRestName = (cleanSnapshot.restaurant?.name || "Menu")
      .replace(/[\\/:*?"<>|]/g, "")
      .replace(/\s+/g, "_")
      .slice(0, 30);

    const backupEntry = {
      id: "backup_" + Date.now(),
      filename: `BederPOS_Backup_${safeRestName}_${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.json`,
      timestamp: new Date().toISOString(),
      displayDate: new Date().toLocaleString("ar-EG", { dateStyle: "short", timeStyle: "medium" }),
      reason: reason,
      restaurantName: cleanSnapshot.restaurant?.name || "مطعم",
      stats: {
        categories: (cleanSnapshot.categories || []).length,
        items: (cleanSnapshot.menuItems || []).length
      },
      config: cleanSnapshot
    };

    let backups = [];
    const saved = localStorage.getItem("bederpos_backups_list");
    if (saved) backups = JSON.parse(saved);

    backups.unshift(backupEntry);
    if (backups.length > 30) backups = backups.slice(0, 30); // أحدث 30 نسخة

    localStorage.setItem("bederpos_backups_list", JSON.stringify(backups));

    // كتابة ملف النسخة الاحتياطية تلقائياً داخل مجلد BederPOS Backup web عند ربط مجلد المشروع
    if (projectDirHandle && typeof writeBackupEntryToDisk === "function") {
      writeBackupEntryToDisk(backupEntry).catch(err => console.warn("تعذر كتابة ملف النسخة الاحتياطية على القرص:", err));
    }

    if (!silent) showToast(`تم إنشاء نسخة احتياطية جديدة بنجاح (${reason})`, "success");
    renderBackupTab();
    return backupEntry;
  } catch (e) {
    console.warn("تعذر إنشاء النسخة الاحتياطية:", e);
    return null;
  }
}

function renderBackupTab() {
  const container = document.getElementById("backupListContainer");
  const countBadge = document.getElementById("backupsCountBadge");
  if (!container) return;

  let backups = [];
  try {
    const saved = localStorage.getItem("bederpos_backups_list");
    if (saved) backups = JSON.parse(saved);
  } catch (e) {}

  if (countBadge) countBadge.textContent = `${backups.length} نسخ محفوظة`;

  if (backups.length === 0) {
    container.innerHTML = `
      <div style="text-align:center; padding:3rem 1rem; color:var(--text-muted); background:var(--admin-bg-card); border-radius:var(--radius-md); border:1px solid var(--admin-border);">
        <i class="fa-solid fa-shield-halved" style="font-size:2.5rem; margin-bottom:1rem; opacity:0.4; color:#10b981;"></i>
        <h4 style="color:#fff; margin-bottom:0.35rem;">لا توجد نسخ احتياطية مسجلة بعد</h4>
        <p style="font-size:0.85rem;">سيقوم النظام تلقائياً بإنشاء نسخة احتياطية بعد كل عملية تعديل أو حفظ، أو يمكنك الضغط على 'إنشاء نسخة الآن'.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = backups.map(b => `
    <div class="backup-card-item">
      <div class="backup-info">
        <div class="backup-icon-box">
          <i class="fa-solid fa-database"></i>
        </div>
        <div>
          <div class="backup-title">${escapeHtml(b.reason)}</div>
          <div class="backup-meta">
            <span><i class="fa-regular fa-clock"></i> ${b.displayDate}</span>
            <span><i class="fa-solid fa-burger"></i> ${b.stats?.items || 0} وجبة</span>
            <span><i class="fa-solid fa-layer-group"></i> ${b.stats?.categories || 0} أقسام</span>
          </div>
        </div>
      </div>
      <div class="backup-actions-group">
        <button type="button" class="btn-admin btn-secondary" style="font-size:0.75rem; padding:0.35rem 0.65rem;" onclick="downloadBackupFile('${b.id}')" title="تنزيل كملف JSON">
          <i class="fa-solid fa-download"></i> تنزيل
        </button>
        <button type="button" class="btn-admin btn-success" style="font-size:0.75rem; padding:0.35rem 0.65rem;" onclick="restoreBackup('${b.id}')" title="استرجاع هذه النسخة">
          <i class="fa-solid fa-rotate-left"></i> استعادة
        </button>
        <button type="button" class="btn-icon danger" style="width:30px; height:30px;" onclick="deleteBackupFromList('${b.id}')" title="حذف من السجل">
          <i class="fa-solid fa-trash-can"></i>
        </button>
      </div>
    </div>
  `).join("");
}

window.createManualBackup = function() {
  saveGeneralSettingsFromInputs();
  createAutoBackup("نسخة احتياطية يدوية من المستخدم");
};

window.restoreBackup = function(backupId) {
  let backups = [];
  try {
    const saved = localStorage.getItem("bederpos_backups_list");
    if (saved) backups = JSON.parse(saved);
  } catch (e) {}

  const target = backups.find(b => b.id === backupId);
  if (!target || !target.config) {
    showToast("تعذر العثور على النسخة المطلوبة", "error");
    return;
  }

  if (confirm(`هل أنت متأكد من استعادة النسخة الاحتياطية المسجلة بتاريخ:\n${target.displayDate} (${target.reason})؟`)) {
    appConfig = JSON.parse(JSON.stringify(target.config));
    saveAllChangesLive(true);
    renderAllPanels();
    showToast("🎉 تمت استعادة النسخة الاحتياطية وتحديث المنيو بالكامل بنجاح!", "success");
  }
};

window.downloadBackupFile = function(backupId) {
  let backups = [];
  try {
    const saved = localStorage.getItem("bederpos_backups_list");
    if (saved) backups = JSON.parse(saved);
  } catch (e) {}

  const target = backups.find(b => b.id === backupId);
  if (!target) return;

  const jsonStr = JSON.stringify(target, null, 2);
  const blob = new Blob([jsonStr], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = target.filename || `BederPOS_Backup_${Date.now()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  showToast("تم تنزيل ملف النسخة الاحتياطية بنجاح!", "success");
};

window.deleteBackupFromList = function(backupId) {
  let backups = [];
  try {
    const saved = localStorage.getItem("bederpos_backups_list");
    if (saved) backups = JSON.parse(saved);
  } catch (e) {}

  backups = backups.filter(b => b.id !== backupId);
  localStorage.setItem("bederpos_backups_list", JSON.stringify(backups));
  renderBackupTab();
  showToast("تم حذف النسخة الاحتياطية من السجل", "info");
};

window.uploadBackupFile = function(file) {
  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const parsed = JSON.parse(e.target.result);
      const conf = parsed.config || parsed.data || parsed;
      if (conf && conf.restaurant && conf.menuItems) {
        if (confirm(`تم قراءة ملف النسخة الاحتياطية بنجاح لمطعم "${conf.restaurant.name}". هل تريد استعادتها الآن؟`)) {
          appConfig = JSON.parse(JSON.stringify(conf));
          saveAllChangesLive(true);
          createAutoBackup("استيراد نسخة احتياطية من ملف خارجي", true);
          renderAllPanels();
          showToast("🎉 تم استيراد واستعادة النسخة الاحتياطية بنجاح!", "success");
        }
      } else {
        showToast("الملف المحدد لا يحتوي على بيانات منيو صالحة لـ BederPOS", "error");
      }
    } catch (err) {
      showToast("الملف غير صالح أو تالف", "error");
    }
  };
  reader.readAsText(file);
};

// ==========================================================================
// 10. إدارة متقدمة للصور والأرشيف (Image Manager & History)
// ==========================================================================
function seedImageHistory() {
  let history = [];
  try {
    const raw = localStorage.getItem("bederpos_image_history");
    if (raw) history = JSON.parse(raw);
  } catch (e) {}

  if (history.length === 0) {
    // جمع الصور الحالية من المنيو لتأسيس الأرشيف
    const defaultImages = [
      { id: "img_1", title: "سوبر زنجر كينج", url: "https://images.unsplash.com/photo-1625813506062-0aeb1d7a094b?auto=format&fit=crop&w=800&q=80" },
      { id: "img_2", title: "وجبة دجاج بروستد", url: "https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=800&q=80" },
      { id: "img_3", title: "أرز ريزو بالدجاج", url: "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=800&q=80" },
      { id: "img_4", title: "مولتن كيك", url: "https://images.unsplash.com/photo-1606890737304-57a1ca8a5b62?auto=format&fit=crop&w=800&q=80" },
      { id: "img_5", title: "مشروبات وصودا", url: "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=800&q=80" },
      { id: "img_6", title: "وجبة عائلية", url: "https://images.unsplash.com/photo-1569058242253-92a9c755a0ec?auto=format&fit=crop&w=800&q=80" }
    ];
    localStorage.setItem("bederpos_image_history", JSON.stringify(defaultImages));
  }
}

function recordImageInHistory(url, title = "صورة وجبة") {
  if (!url) return;
  let history = [];
  try {
    const raw = localStorage.getItem("bederpos_image_history");
    if (raw) history = JSON.parse(raw);
  } catch (e) {}

  if (!history.some(item => item.url === url)) {
    history.unshift({
      id: "img_" + Date.now(),
      title: title || "صورة منيو",
      url: url,
      date: new Date().toLocaleDateString("ar-EG")
    });
    if (history.length > 50) history = history.slice(0, 50);
    localStorage.setItem("bederpos_image_history", JSON.stringify(history));
  }
}

// ضغط ورفع الصور محلياً بواسطة Canvas لتقليل الحجم
window.compressAndUploadImage = function(file, targetFieldId) {
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    const img = new Image();
    img.onload = function() {
      const canvas = document.createElement("canvas");
      let width = img.width;
      let height = img.height;
      const maxDim = 600; // الحد الأقصى للأبعاد 600 بكسل للجوال والويب السريع

      if (width > height) {
        if (width > maxDim) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        }
      } else {
        if (height > maxDim) {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, width, height);

      const compressedDataUrl = canvas.toDataURL("image/jpeg", 0.82);

      const targetInput = document.getElementById(targetFieldId);
      if (targetInput) {
        targetInput.value = compressedDataUrl;
        if (targetFieldId === "itemModalImage") updateItemModalImagePreview();
        if (targetFieldId === "catModalImage") updateCatModalImagePreview();
        if (targetFieldId === "genLogoUrl") updateLogoPreview();
      }

      recordImageInHistory(compressedDataUrl, file.name.replace(/\.[^/.]+$/, ""));
      showToast("🎉 تم رفع وضغط الصورة بنجاح وحفظها في الأرشيف!", "success");
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
};

window.openImageGalleryModal = function(targetFieldId = null) {
  imageTargetInputId = targetFieldId;
  const modal = document.getElementById("imageGalleryModal");
  if (!modal) return;
  renderGalleryGrid();
  modal.classList.add("active");
};

window.closeImageGalleryModal = function() {
  const modal = document.getElementById("imageGalleryModal");
  if (modal) modal.classList.remove("active");
  imageTargetInputId = null;
};

function renderGalleryGrid(filterQuery = "") {
  const container = document.getElementById("galleryGridContainer");
  if (!container) return;

  let history = [];
  try {
    const raw = localStorage.getItem("bederpos_image_history");
    if (raw) history = JSON.parse(raw);
  } catch (e) {}

  if (filterQuery) {
    history = history.filter(h => (h.title || "").toLowerCase().includes(filterQuery.toLowerCase()));
  }

  if (history.length === 0) {
    container.innerHTML = `<div style="grid-column: 1 / -1; text-align:center; padding:2rem; color:var(--text-muted);">لا توجد صور مطابقة في الأرشيف.</div>`;
    return;
  }

  container.innerHTML = history.map(item => `
    <div class="image-gallery-card" onclick="selectImageFromGallery('${item.url}')" title="${escapeHtml(item.title)} - اضغط لاختيار الصورة">
      <img src="${item.url}" alt="${escapeHtml(item.title)}">
      <div class="image-gallery-overlay">
        <span style="font-size:0.75rem; color:#fff; font-weight:800;"><i class="fa-solid fa-check"></i> اختيار</span>
      </div>
      <button type="button" class="image-gallery-delete-btn" onclick="event.stopPropagation(); deleteImageFromGallery('${item.id}')" title="حذف من الأرشيف">
        <i class="fa-solid fa-xmark"></i>
      </button>
    </div>
  `).join("");
}

window.selectImageFromGallery = function(url) {
  if (imageTargetInputId) {
    const input = document.getElementById(imageTargetInputId);
    if (input) {
      input.value = url;
      if (imageTargetInputId === "itemModalImage") updateItemModalImagePreview();
      if (imageTargetInputId === "catModalImage") updateCatModalImagePreview();
      if (imageTargetInputId === "genLogoUrl") updateLogoPreview();
    }
    showToast("تم اختيار الصورة بنجاح وتطبيقها في الحقل!", "success");
  }
  closeImageGalleryModal();
};

window.deleteImageFromGallery = function(imgId) {
  let history = [];
  try {
    const raw = localStorage.getItem("bederpos_image_history");
    if (raw) history = JSON.parse(raw);
  } catch (e) {}

  history = history.filter(h => h.id !== imgId);
  localStorage.setItem("bederpos_image_history", JSON.stringify(history));
  renderGalleryGrid();
  renderMediaGalleryTab();
};

function renderMediaGalleryTab() {
  const container = document.getElementById("mediaGalleryTabGrid");
  if (!container) return;

  let history = [];
  try {
    const raw = localStorage.getItem("bederpos_image_history");
    if (raw) history = JSON.parse(raw);
  } catch (e) {}

  if (history.length === 0) {
    container.innerHTML = `<div style="grid-column: 1 / -1; text-align:center; padding:3rem; color:var(--text-muted);">لا توجد صور في مكتبة الوسائط حالياً.</div>`;
    return;
  }

  container.innerHTML = history.map(item => `
    <div class="image-gallery-card" style="aspect-ratio:1;">
      <img src="${item.url}" alt="${escapeHtml(item.title)}">
      <div class="image-gallery-overlay">
        <a href="${item.url}" target="_blank" class="btn-icon" style="color:#fff;" title="معاينة بالحجم الكامل"><i class="fa-solid fa-eye"></i></a>
        <button type="button" class="btn-icon danger" onclick="deleteImageFromGallery('${item.id}')" title="حذف من المكتبة"><i class="fa-solid fa-trash-can"></i></button>
      </div>
      <div style="position:absolute; bottom:0; left:0; right:0; background:rgba(0,0,0,0.7); font-size:0.7rem; color:#fff; padding:3px 6px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
        ${escapeHtml(item.title)}
      </div>
    </div>
  `).join("");
}

// ==========================================================================
// 11. آليات الحفظ النظيف، تصدير config.js، والمزامنة التلقائية مع ملفات المشروع
// ==========================================================================

// بناء كائن إعدادات نظيف ومكتمل 100% للمطعم الحالي بدون أي بقايا من مطاعم سابقة
function buildCleanExportConfig(syncInputsFirst = true) {
  if (syncInputsFirst && document.getElementById("genNameAr")) {
    saveGeneralSettingsFromInputs();
  }

  const r = appConfig.restaurant || {};
  const c = r.contact || {};
  const s = r.schedule || {};
  const a = r.announcement || {};
  const l = r.logo || {};
  const f = r.footer || {};

  const cleanName = (r.name || "").trim();
  const cleanNameEn = (r.nameEn || "").trim();
  const cleanTagline = (r.tagline || "").trim();
  const cleanDescription = (r.description || "").trim();

  const cleanLogoType = l.type === "svg" ? "svg" : "image";
  const cleanLogoUrl = cleanLogoType === "image" ? (l.imageUrl || "").trim() : "";

  const cleanPhones = Array.isArray(c.phoneNumbers)
    ? c.phoneNumbers
        .filter(p => p && ((p.label && p.label.trim()) || (p.number && p.number.trim())))
        .map(p => ({
          label: (p.label || "هاتف").trim(),
          number: (p.number || "").trim(),
          icon: p.icon || "fa-solid fa-phone"
        }))
    : [];

  const cleanCategories = Array.isArray(appConfig.categories) && appConfig.categories.length > 0
    ? appConfig.categories.map(cat => ({
        id: cat.id,
        name: (cat.name || "").trim(),
        image: (cat.image || "").trim(),
        icon: cat.icon || "fa-solid fa-utensils"
      }))
    : [{ id: "all", name: "جميع الأصناف", image: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=200&q=80", icon: "fa-solid fa-layer-group" }];

  const cleanItems = Array.isArray(appConfig.menuItems)
    ? appConfig.menuItems.map(item => {
        const sizesArr = (item.hasSizes && Array.isArray(item.sizes))
          ? item.sizes
              .filter(sz => sz && (sz.name || "").trim() && Number(sz.price) > 0)
              .map(sz => ({
                name: sz.name.trim(),
                price: Number(sz.price),
                calories: Number(sz.calories) || 0
              }))
          : [];
        const hasSizes = sizesArr.length > 0;
        const basePrice = hasSizes
          ? Math.min(...sizesArr.map(sz => sz.price))
          : (Number(item.price) || 0);

        return {
          id: item.id,
          name: (item.name || "").trim(),
          nameEn: (item.nameEn || "").trim(),
          category: item.category || "all",
          price: basePrice,
          hasSizes,
          sizes: sizesArr,
          calories: Number(item.calories) || 0,
          prepTime: (item.prepTime || "10-15 دقيقة").trim(),
          image: (item.image || "").trim(),
          description: (item.description || "").trim(),
          tags: Array.isArray(item.tags) ? [...item.tags] : [],
          isAvailable: item.isAvailable !== false
        };
      })
    : [];

  const activeTheme = appConfig.theme || BUILTIN_THEMES[0];
  const cleanTheme = {
    activeThemeId: activeTheme.activeThemeId || activeTheme.id || "royal-zinger",
    primaryColor: activeTheme.primaryColor || "#ff5722",
    secondaryColor: activeTheme.secondaryColor || "#ff8a00",
    bgBody: activeTheme.bgBody || "#0f0f14",
    bgSurface: activeTheme.bgSurface || activeTheme.bgBody || "#171720",
    bgCard: activeTheme.bgCard || "#1f1f2a",
    textColor: activeTheme.textColor || "#f3f4f6",
    borderRadius: activeTheme.borderRadius || "14px",
    isLight: !!activeTheme.isLight
  };

  return {
    restaurant: {
      name: cleanName,
      nameEn: cleanNameEn,
      tagline: cleanTagline,
      description: cleanDescription,
      currency: (r.currency || "ج.م").trim(),
      currencyFull: (r.currencyFull || "جنيه مصري").trim(),
      logo: {
        type: cleanLogoType,
        imageUrl: cleanLogoUrl,
        fallbackSvg: l.fallbackSvg || `<svg class="flame-svg" viewBox="0 0 24 24" fill="currentColor" width="36" height="36"><path d="M5 16L3 5L8.5 10L12 4L15.5 10L21 5L19 16H5ZM19 19C19 19.55 18.55 20 18 20H6C5.45 20 5 19.55 5 19V17H19V19Z"/></svg>`
      },
      announcement: {
        enabled: a.enabled !== false,
        openText: (a.openText || "").trim(),
        closedText: (a.closedText || "").trim()
      },
      schedule: {
        displayHours: (s.displayHours || "").trim(),
        openHour: s.openHour !== undefined ? Number(s.openHour) : 11,
        closeHour: s.closeHour !== undefined ? Number(s.closeHour) : 3,
        isOvernight: s.isOvernight !== false
      },
      contact: {
        whatsappOrderNumber: (c.whatsappOrderNumber || "").replace(/[^0-9]/g, ""),
        whatsappDisplay: (c.whatsappDisplay || "").trim(),
        facebookUrl: (c.facebookUrl || "").trim(),
        instagramUrl: (c.instagramUrl || "").trim(),
        phoneNumbers: cleanPhones
      },
      footer: {
        copyright: (f.copyright || `© ${new Date().getFullYear()} ${cleanName || "المطعم"}. جميع الحقوق محفوظة.`).trim(),
        credits: (f.credits || "صُممت القائمة بتجربة مستخدم عصرية وسريعة ⚡").trim()
      }
    },
    paymentMethods: Array.isArray(appConfig.paymentMethods) && appConfig.paymentMethods.length > 0
      ? JSON.parse(JSON.stringify(appConfig.paymentMethods))
      : [
          { id: "instapay", name: "انستا باي (InstaPay)", icon: "fa-solid fa-bolt", badgeClass: "instapay-badge" },
          { id: "vodafone", name: "فودافون كاش", icon: "fa-solid fa-mobile-screen-button", badgeClass: "vodafone-badge" },
          { id: "cash", name: "نقداً عند الاستلام", icon: "fa-solid fa-money-bill-wave", badgeClass: "cash-badge" }
        ],
    orderOptions: appConfig.orderOptions
      ? JSON.parse(JSON.stringify(appConfig.orderOptions))
      : {
          allowDelivery: true,
          allowPickup: true,
          defaultType: "delivery",
          pickupTimes: ["خلال 15-20 دقيقة", "خلال 20-30 دقيقة", "خلال 30-45 دقيقة", "خلال ساعة"]
        },
    quickFilters: Array.isArray(appConfig.quickFilters) && appConfig.quickFilters.length > 0
      ? JSON.parse(JSON.stringify(appConfig.quickFilters))
      : [
          { id: "all", name: "الكل", icon: "" },
          { id: "bestseller", name: "الأكثر طلباً ⭐", icon: "fa-solid fa-star" },
          { id: "spicy", name: "حار نار 🌶️", icon: "fa-solid fa-pepper-hot" },
          { id: "family", name: "عائلية 👨‍👩‍👧‍👦", icon: "fa-solid fa-users" },
          { id: "new", name: "جديد ✨", icon: "fa-solid fa-sparkles" }
        ],
    categories: cleanCategories,
    menuItems: cleanItems,
    theme: cleanTheme
  };
}

// توليد أيقونة SVG data URI متناسقة مع ألوان المطعم
function buildExportFaviconUri(cfg) {
  const primary = cfg.theme?.primaryColor || "#ff5722";
  const secondary = cfg.theme?.secondaryColor || primary;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${primary}"/><stop offset="100%" stop-color="${secondary}"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#g)"/><path fill="#ffffff" d="M16 42L12 20L23 30L32 16L41 30L52 20L48 42H16ZM48 48C48 49.65 46.65 51 45 51H19C17.35 51 16 49.65 16 48V45H48V48Z"/></svg>`;
  return "data:image/svg+xml," + encodeURIComponent(svg);
}

// تحديث وسوم SEO و Open Graph والـ Favicon والهيدر داخل كود index.html تلقائياً
function patchIndexHtmlWithConfig(htmlStr, cfg) {
  if (!htmlStr || !cfg || !cfg.restaurant) return htmlStr;
  const r = cfg.restaurant;
  const rName = r.name || "المنيو الرقمي";
  const rNameEn = r.nameEn || "";
  const rTagline = r.tagline || "قائمة الطعام";
  const fullTitle = `${rName}${rNameEn ? ` | ${rNameEn}` : ""} - ${rTagline}`;
  const description = r.description || `${rName} - ${rTagline}`;

  let shareImage = "";
  if (r.logo && r.logo.type === "image" && r.logo.imageUrl) {
    shareImage = r.logo.imageUrl;
  } else if (Array.isArray(cfg.menuItems) && cfg.menuItems.length > 0) {
    const firstWithImg = cfg.menuItems.find(it => it && it.image);
    if (firstWithImg) shareImage = firstWithImg.image;
  }

  const faviconHref = (r.logo && r.logo.type === "image" && r.logo.imageUrl)
    ? r.logo.imageUrl
    : buildExportFaviconUri(cfg);

  const safeAttr = (val) => escapeHtml(String(val || ""));

  let out = htmlStr;
  out = out.replace(/<title[^>]*>[\s\S]*?<\/title>/i, `<title id="pageTitle">${safeAttr(fullTitle)}</title>`);
  out = out.replace(/<meta\s+name="description"[^>]*>/i, `<meta name="description" id="metaDescription" content="${safeAttr(description)}">`);
  out = out.replace(/<meta\s+property="og:site_name"[^>]*>/i, `<meta property="og:site_name" id="metaOgSiteName" content="${safeAttr(rName)}">`);
  out = out.replace(/<meta\s+property="og:title"[^>]*>/i, `<meta property="og:title" id="metaOgTitle" content="${safeAttr(fullTitle)}">`);
  out = out.replace(/<meta\s+property="og:description"[^>]*>/i, `<meta property="og:description" id="metaOgDescription" content="${safeAttr(description)}">`);
  out = out.replace(/<meta\s+property="og:image"[^>]*>/i, `<meta property="og:image" id="metaOgImage" content="${safeAttr(shareImage)}">`);
  out = out.replace(/<meta\s+name="twitter:title"[^>]*>/i, `<meta name="twitter:title" id="metaTwitterTitle" content="${safeAttr(fullTitle)}">`);
  out = out.replace(/<meta\s+name="twitter:description"[^>]*>/i, `<meta name="twitter:description" id="metaTwitterDescription" content="${safeAttr(description)}">`);
  out = out.replace(/<meta\s+name="twitter:image"[^>]*>/i, `<meta name="twitter:image" id="metaTwitterImage" content="${safeAttr(shareImage)}">`);

  const favTypeAttr = faviconHref.startsWith("data:image/svg+xml") ? ` type="image/svg+xml"` : "";
  out = out.replace(/<link\s+id="dynamicFavicon"[^>]*>/i, `<link id="dynamicFavicon" rel="icon"${favTypeAttr} href="${safeAttr(faviconHref)}">`);
  out = out.replace(/<link\s+id="dynamicAppleIcon"[^>]*>/i, `<link id="dynamicAppleIcon" rel="apple-touch-icon" href="${safeAttr(faviconHref)}">`);

  // تحديث نصوص الهيدر الأولية لمنع ظهور أي نص لمطعم قديم قبل تحميل السكربت
  out = out.replace(/(<h1[^>]*id="heroRestaurantName"[^>]*>)[\s\S]*?(<\/h1>)/i, `$1${safeAttr(rName)}$2`);
  out = out.replace(/(<span[^>]*id="heroRestaurantTagline"[^>]*>)[\s\S]*?(<\/span>)/i, `$1${safeAttr(rTagline)}$2`);
  if (r.schedule && r.schedule.displayHours) {
    out = out.replace(/(<span[^>]*id="heroWorkingHoursText"[^>]*>)[\s\S]*?(<\/span>)/i, `$1ساعات العمل: ${safeAttr(r.schedule.displayHours)}$2`);
  }

  return out;
}

// دوال الكتابة المباشرة لملفات المشروع على القرص عبر File System Access API
async function writeTextFileToDir(rootDir, pathParts, textContent) {
  let currentDir = rootDir;
  for (let i = 0; i < pathParts.length - 1; i++) {
    currentDir = await currentDir.getDirectoryHandle(pathParts[i], { create: true });
  }
  const fileHandle = await currentDir.getFileHandle(pathParts[pathParts.length - 1], { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(textContent);
  await writable.close();
}

async function writeBackupEntryToDisk(backupEntry) {
  if (!projectDirHandle || !backupEntry) return false;
  const jsonText = JSON.stringify(backupEntry, null, 2);
  await writeTextFileToDir(projectDirHandle, ["BederPOS Backup web", backupEntry.filename], jsonText);
  return true;
}

function updateFolderSyncUI() {
  const topBtn = document.getElementById("folderSyncTopBtn");
  const exportStatus = document.getElementById("exportFolderSyncStatus");
  if (projectDirHandle) {
    if (topBtn) {
      topBtn.classList.remove("btn-secondary");
      topBtn.classList.add("btn-success");
      topBtn.innerHTML = `<i class="fa-solid fa-folder-open"></i> <span>مربوط: ${escapeHtml(projectDirHandle.name)}</span>`;
    }
    if (exportStatus) {
      exportStatus.innerHTML = `<span style="color:#34d399; font-weight:700;"><i class="fa-solid fa-link"></i> مجلد المشروع مربوط بالمزامنة المباشرة: <strong>${escapeHtml(projectDirHandle.name)}</strong> — يتم تحديث <code>config.js</code> و <code>js/config.js</code> و <code>index.html</code> و <code>BederPOS Backup web/</code> و <code>system-features.md</code> تلقائياً!</span>`;
    }
  } else {
    if (topBtn) {
      topBtn.classList.remove("btn-success");
      topBtn.classList.add("btn-secondary");
      topBtn.innerHTML = `<i class="fa-solid fa-folder-tree"></i> <span>ربط مجلد المشروع</span>`;
    }
    if (exportStatus) {
      exportStatus.innerHTML = `<span style="color:var(--text-secondary);">اربط مجلد المشروع (<code>restaurant-menu</code>) مرة واحدة لتحديث <code>config.js</code> و <code>js/config.js</code> و <code>index.html</code> والنسخ الاحتياطي و <code>system-features.md</code> على القرص تلقائياً بمجرد الحفظ.</span>`;
    }
  }
}

async function syncProjectFilesToDisk({ backupEntry = null, showFeedback = false } = {}) {
  if (!projectDirHandle) return { synced: false, files: [] };

  const syncedFiles = [];
  const cleanCfg = buildCleanExportConfig(false);
  const configCode = generateConfigJsCode(cleanCfg);

  // 1. تحديث config.js في الجذر و js/config.js معاً بشكل متطابق تماماً
  await writeTextFileToDir(projectDirHandle, ["config.js"], configCode);
  syncedFiles.push("config.js");

  await writeTextFileToDir(projectDirHandle, ["js", "config.js"], configCode);
  syncedFiles.push("js/config.js");

  // 2. قراءة وتحديث وسوم index.html (العنوان، الميتا، og:*، الأيقونة، والهيدر) تلقائياً
  try {
    const idxHandle = await projectDirHandle.getFileHandle("index.html");
    const idxFile = await idxHandle.getFile();
    const rawHtml = await idxFile.text();
    const patchedHtml = patchIndexHtmlWithConfig(rawHtml, cleanCfg);
    await writeTextFileToDir(projectDirHandle, ["index.html"], patchedHtml);
    syncedFiles.push("index.html");
  } catch (e) {
    console.warn("لم يتم العثور على index.html داخل المجلد المربوط أو تعذر تحديثه:", e);
  }

  // 3. كتابة النسخة الاحتياطية داخل مجلد BederPOS Backup web
  if (backupEntry) {
    await writeBackupEntryToDisk(backupEntry);
    syncedFiles.push(`BederPOS Backup web/${backupEntry.filename}`);
  }

  // 4. تحديث ملف system-features.md تلقائياً
  if (typeof generateSystemFeaturesDocMarkdown === "function") {
    const docMd = generateSystemFeaturesDocMarkdown();
    await writeTextFileToDir(projectDirHandle, ["system-features.md"], docMd);
    syncedFiles.push("system-features.md");
  }

  if (showFeedback) {
    showToast(`✅ تمت المزامنة المباشرة للملفات: ${syncedFiles.join(" • ")}`, "success", 6500);
  }
  return { synced: true, files: syncedFiles };
}

window.connectProjectFolder = async function() {
  if (typeof window.showDirectoryPicker !== "function") {
    showToast("متصفحك لا يدعم الربط المباشر للمجلدات (استخدم Chrome أو Edge) — يمكنك استخدام أزرار التصدير المباشر بدلاً من ذلك.", "info", 6000);
    return;
  }

  try {
    const handle = await window.showDirectoryPicker({ mode: "readwrite" });
    projectDirHandle = handle;
    updateFolderSyncUI();

    const cleanCfg = buildCleanExportConfig(true);
    appConfig = cleanCfg;
    localStorage.setItem("restaurant_custom_config", JSON.stringify(appConfig));
    const bk = createAutoBackup("ربط مجلد المشروع ومزامنة أولية", true);
    await syncProjectFilesToDisk({ backupEntry: bk, showFeedback: true });
    renderExportCode();
  } catch (err) {
    if (err && err.name === "AbortError") return;
    console.error("خطأ في ربط مجلد المشروع:", err);
    showToast("تعذر ربط مجلد المشروع، تأكد من منح صلاحية القراءة والكتابة.", "error");
  }
};

window.saveAllChangesLive = function(silent = false) {
  const cleanCfg = buildCleanExportConfig(true);
  appConfig = cleanCfg;

  try {
    localStorage.setItem("restaurant_custom_config", JSON.stringify(appConfig));
    checkStorageStatus();
    renderExportCode();

    if (!silent) {
      const bk = createAutoBackup("حفظ تعديلات المنيو", true);
      if (projectDirHandle) {
        syncProjectFilesToDisk({ backupEntry: bk, showFeedback: false })
          .then(res => {
            showToast(`🎉 تم الحفظ ومزامنة (${res.files.length} ملفات) تلقائياً: config.js و js/config.js و index.html والنسخة الاحتياطية!`, "success", 6500);
          })
          .catch(() => {
            showToast("🎉 تم حفظ التعديلات لحظياً في المتصفح (تعذر التحديث المباشر على القرص).", "success");
          });
      } else {
        showToast("🎉 تم حفظ التعديلات بنجاح! التغييرات مفعلة الآن لحظياً في المنيو (index.html).", "success");
      }
    } else if (projectDirHandle) {
      syncProjectFilesToDisk({ backupEntry: null, showFeedback: false }).catch(() => {});
    }
  } catch (err) {
    console.error("خطأ في حفظ البيانات في localStorage:", err);
    showToast("تعذر الحفظ في المتصفح، قد تكون مساحة التخزين ممتلئة", "error");
  }
};

function generateConfigJsCode(preBuiltCleanConfig = null) {
  const cleanCfg = preBuiltCleanConfig || buildCleanExportConfig(true);
  const formattedJson = JSON.stringify(cleanCfg, null, 2);

  const code = `/**
 * ================================================================================================
 * 👑 استمبة منيو المطاعم الذكية | Smart Restaurant Menu Template
 * ملف الإعدادات والبيانات الرئيسي: config.js (BederPOS Engine v2.7)
 * ================================================================================================
 * المطعم: ${cleanCfg.restaurant?.name || "اسم المطعم"}${cleanCfg.restaurant?.nameEn ? ` (${cleanCfg.restaurant.nameEn})` : ""}
 * تاريخ التصدير: ${new Date().toLocaleString('ar-EG')}
 * عدد الأقسام: ${(cleanCfg.categories || []).length} | عدد الأصناف: ${(cleanCfg.menuItems || []).length}
 * ================================================================================================
 */

const RESTAURANT_CONFIG = ${formattedJson};

if (typeof window !== "undefined") {
  window.RESTAURANT_CONFIG = RESTAURANT_CONFIG;
}
`;
  return code;
}

function renderExportCode() {
  const codeBox = document.getElementById("configJsCodePreview");
  if (codeBox) {
    codeBox.textContent = generateConfigJsCode();
  }
  updateFolderSyncUI();
}

window.downloadConfigFile = async function() {
  const cleanCfg = buildCleanExportConfig(true);
  appConfig = cleanCfg;
  localStorage.setItem("restaurant_custom_config", JSON.stringify(appConfig));
  checkStorageStatus();

  const code = generateConfigJsCode(cleanCfg);
  const bk = createAutoBackup(`تصدير config.js (${cleanCfg.restaurant?.name || "مطعم"})`, true);

  let diskSynced = false;
  if (projectDirHandle) {
    try {
      await syncProjectFilesToDisk({ backupEntry: bk, showFeedback: false });
      diskSynced = true;
    } catch (e) {
      console.warn("تعذرت المزامنة على القرص أثناء التصدير:", e);
    }
  }

  const blob = new Blob([code], { type: "text/javascript;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "config.js";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  showToast(
    diskSynced
      ? "✅ تم تنزيل config.js ومزامنة (config.js + js/config.js + index.html + BederPOS Backup web + system-features.md) على القرص تلقائياً!"
      : "✅ تم تنزيل ملف (config.js) نظيفاً ومكتملاً بكل بيانات المطعم الجديد! استبدل به config.js و js/config.js.",
    "success",
    6500
  );
};

window.downloadUpdatedIndexHtml = async function() {
  const cleanCfg = buildCleanExportConfig(true);
  let rawHtml = "";

  try {
    if (projectDirHandle) {
      const idxHandle = await projectDirHandle.getFileHandle("index.html");
      const idxFile = await idxHandle.getFile();
      rawHtml = await idxFile.text();
    } else {
      const resp = await fetch("index.html");
      if (resp.ok) rawHtml = await resp.text();
    }
  } catch (e) {
    console.warn("تعذر قراءة index.html مباشرة:", e);
  }

  if (!rawHtml) {
    showToast("لإنشاء نسخة محدثة من index.html مباشرةً، يرجى ربط مجلد المشروع أولاً أو فتح اللوحة عبر خادم محلي/GitHub.", "info", 6000);
    return;
  }

  const patched = patchIndexHtmlWithConfig(rawHtml, cleanCfg);
  const blob = new Blob([patched], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "index.html";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  showToast(`✅ تم تنزيل ملف index.html محدّثاً بالكامل ببيانات "${cleanCfg.restaurant?.name || "المطعم"}" (العنوان، الميتا، OG، والأيقونة)!`, "success", 6000);
};

window.copyConfigCode = function() {
  const code = generateConfigJsCode();
  navigator.clipboard.writeText(code).then(() => {
    showToast("تم نسخ كود config.js النظيف بالكامل إلى الحافظة بنجاح!", "success");
  }).catch(() => {
    showToast("تعذر النسخ التلقائي", "error");
  });
};

window.resetToDefaultConfig = function() {
  if (confirm("⚠️ هل أنت متأكد من استعادة الإعدادات الأصلية الافتراضية؟\nسيتم مسح التعديلات واستعادة ملف config.js الأصلي.")) {
    createAutoBackup("نسخة قبل استعادة الإعدادات الأصلية", true);
    localStorage.removeItem("restaurant_custom_config");
    loadConfigData();
    renderAllPanels();
    checkStorageStatus();
    showToast("تمت استعادة الإعدادات الأصلية بنجاح!", "success");
  }
};

// ==========================================================================
// 12. أدوات مساعدة ونظام التنبيهات (Helpers & Toasts)
// ==========================================================================
function getInputValue(id) {
  const el = document.getElementById(id);
  return el ? el.value : "";
}

function setInputValue(id, val) {
  const el = document.getElementById(id);
  if (el) el.value = val;
}

function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function showToast(message, type = "success", duration = 4000) {
  let container = document.getElementById("adminToastContainer");
  if (!container) {
    container = document.createElement("div");
    container.id = "adminToastContainer";
    container.className = "admin-toast-container";
    document.body.appendChild(container);
  }

  const toast = document.createElement("div");
  toast.className = `admin-toast ${type}`;
  const icon = type === "success" ? "fa-solid fa-circle-check" : (type === "info" ? "fa-solid fa-circle-info" : "fa-solid fa-triangle-exclamation");
  toast.innerHTML = `<i class="${icon}"></i> <span>${escapeHtml(message)}</span>`;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateY(10px)";
    toast.style.transition = "all 0.3s ease";
    setTimeout(() => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 300);
  }, duration);
}

function setupEventListeners() {
  const searchInput = document.getElementById("itemsSearchInput");
  const catFilter = document.getElementById("itemCategoryFilter");
  if (searchInput) searchInput.addEventListener("input", renderItemsTab);
  if (catFilter) catFilter.addEventListener("change", renderItemsTab);

  const logoType = document.getElementById("genLogoType");
  const logoUrl = document.getElementById("genLogoUrl");
  if (logoType) logoType.addEventListener("change", updateLogoPreview);
  if (logoUrl) logoUrl.addEventListener("input", updateLogoPreview);

  const gallerySearchInput = document.getElementById("gallerySearchInput");
  if (gallerySearchInput) {
    gallerySearchInput.addEventListener("input", (e) => {
      renderGalleryGrid(e.target.value.trim());
    });
  }

  setupExcelHandlers();

  // تفعيل اختصارات لوحة المفاتيح الاحترافية (Keyboard Shortcuts Engine)
  window.addEventListener("keydown", (e) => {
    // Esc: إغلاق أي نافذة منبثقة مفتوحة
    if (e.key === "Escape") {
      const activeModals = document.querySelectorAll(".admin-modal-backdrop.active");
      if (activeModals && activeModals.length > 0) {
        e.preventDefault();
        if (typeof closeItemModal === "function") closeItemModal();
        if (typeof closeCategoryModal === "function") closeCategoryModal();
        if (typeof closeImageGalleryModal === "function") closeImageGalleryModal();
        if (typeof closeExcelPreviewModal === "function") closeExcelPreviewModal();
        if (typeof closeBackupUploadModal === "function") closeBackupUploadModal();
        activeModals.forEach(m => m.classList.remove("active"));
        return;
      }
    }

    // F1: الحفظ السريع للتعديلات أو النافذة المفتوحة
    if (e.key === "F1") {
      e.preventDefault();
      const itemModal = document.getElementById("itemModal");
      const categoryModal = document.getElementById("categoryModal");

      if (itemModal && itemModal.classList.contains("active")) {
        saveItemModal();
      } else if (categoryModal && categoryModal.classList.contains("active")) {
        saveCategoryModal();
      } else if (currentTab === "theme") {
        if (typeof onCustomColorChange === "function") onCustomColorChange();
        saveAllChangesLive();
      } else {
        saveAllChangesLive();
      }
      return;
    }

    // F2: إضافة صنف جديد أو قسم جديد مع تمركز المؤشر تلقائياً (Auto-focus)
    if (e.key === "F2") {
      e.preventDefault();
      if (currentTab === "categories") {
        openCategoryModal();
      } else {
        if (currentTab !== "items") switchTab("items");
        openItemModal();
      }
      return;
    }

    // F3: نقل المؤشر فوراً لخانة البحث وتحديد النص
    if (e.key === "F3") {
      e.preventDefault();
      if (currentTab !== "items") switchTab("items");
      setTimeout(() => {
        const searchInput = document.getElementById("itemsSearchInput");
        if (searchInput) {
          searchInput.focus();
          searchInput.select();
        }
      }, 50);
      return;
    }
  });
}

// دالة توليد توثيق مميزات النظام برمجياً (Automated System Features Generator)
function generateSystemFeaturesDocMarkdown() {
  const categoriesCount = (appConfig?.categories || []).length;
  const itemsCount = (appConfig?.menuItems || []).length;
  const activeTheme = BUILTIN_THEMES.find(t => t.id === appConfig?.theme?.activeThemeId) || BUILTIN_THEMES[0];

  return `# دليل ومواصفات مميزات النظام الشاملة (BederPOS Smart Menu System Features) 👑

**تاريخ آخر تحديث وتوليد:** ${new Date().toLocaleString('ar-EG')}
**إصدار المنظومة:** v2.6 Enterprise Edition

---

## 🌟 فهرس ومحاور المنظومة الرئيسية:
1. **اختصارات لوحة المفاتيح السريعة (Keyboard Shortcuts)**
2. **محرك المظهر الموحد والـ 16 قالباً المتناسق (16 Unified Light & Dark Themes)**
3. **محرك استيراد وتصدير الإكسل الذكي (Resilient Excel & CSV Engine)**
4. **تجربة اختيار الأحجام الفورية للعميل (Direct 1-Click Fast Sizes UX)**
5. **لوحة التحكم الإدارية ونظام الـ POS المتكامل (Admin Dashboard)**
6. **واجهة المنيو التفاعلية للموبايل (Mobile-First Web Menu)**
7. **مركز النسخ الاحتياطي التلقائي (BederPOS Auto Backup Engine)**
8. **أرشيف ومكتبة الصور وضغط Canvas التلقائي (Client-Side Media Manager)**

---

## 1. ⌨️ اختصارات لوحة المفاتيح الاحترافية (Keyboard Shortcuts)
- **زر [ F1 ]**: الحفظ السريع الشامل للتعديلات في التخزين المحلي، أو حفظ الصنف/القسم مباشرة داخل النوافذ المنبثقة دون لمس الفأرة.
- **زر [ F2 ]**: إضافة فورية؛ يفتح نافذة إضافة قسم جديد عند التواجد في شاشة الأقسام، أو نافذة إضافة صنف جديد مع تمركز مؤشر الكتابة تلقائياً (Auto-focus) داخل خانة اسم الصنف.
- **زر [ F3 ]**: نقل مؤشر الكتابة فوراً إلى شريط البحث وتحديد النص للبحث السريع بالاسم أو السعر أو التاج.
- **زر [ Esc ]**: إغلاق فوري لأي نافذة منبثقة مفتوحة حالياً (مودال الصنف، مودال القسم، أرشيف الصور، معاينة الإكسل).
- **إشارات بصرية مرئية**: طباعة شارات \`<kbd>\` أنيقة ومضيئة فوق الأزرار لتوجيه وإرشاد المستخدم.

---

## 2. 🎨 محرك القوالب والتصميم الموحد (16 Unified Modern Themes)
يحتوي النظام على **16 قالباً احترافياً متناسقاً** مدعومة بمحرك متغيرات CSS موحّد (\`--bg-outer\`, \`--bg-hero\`, \`--bg-announcement\`, \`--bg-sticky-nav\`, \`--bg-banner\`, \`--bg-footer\`, \`--bg-count-badge\`, \`--text-count-badge\`, \`--text-heading\`, \`--text-secondary\`) يضمن تناسقاً تاماً للوضعين النهاري والليلي بدون أي بقع داكنة في الثيمات الفاتحة وبأعلى تباين لعدّادات الأصناف والنصوص:
1. **الملكي الداكن (Royal Zinger)**: برتقالي وأسود ملكي.
2. **الناري (Flame Red)**: أحمر جمر جذاب للبرجر والبيتزا.
3. **الذهبي الفاخر (Royal Gold)**: عنبر وذهبي فاخر للمطاعم الراقية.
4. **الزمردي الصحي (Healthy Fresh)**: أخضر نضارة للمأكولات الصحية والدايت.
5. **البنفسجي العصري (Modern Cafe)**: أرجواني نيون للكافيهات والحلويات.
6. **الأزرق البحري (Ocean Seafood)**: أزرق سماوي وكحلي للمأكولات البحرية.
7. **الفاتح العصري (Clean Light)**: وضع نهاري ناصع بخلفيات بيضاء مريحة.
8. **السايبر نيون (Cyber Neon)**: تركواز ووردي متوهج للوجبات الشبابية.
9. **فخامة الليل الملكية (Midnight Velvet)**: نيلي وياقوتي عميق.
10. **ماتشا كافيه (Matcha & Olive)**: زيتوني وماتشا للمقاهي الحديثة.
11. **غروب العنبر الدافئ (Sunset Amber)**: نحاسي وعنبر للشاورما والمشويات.
12. **ساكورا الوردي الفاتح (Sweet Pastel Light)**: نهاري زهري ناعم متناسق بالكامل للحلويات والكريب.
13. **فحم المشويات الفاخر (Charcoal Grill)**: فحمي داكن فاخر مع جمر برتقالي وعنبر لمطاعم المشويات والكباب.
14. **الشرقي الدافئ (Oriental Terracotta)**: نهاري ترابي دافئ بألوان الفخار والعسل مثالي للطواجن والفتة والمطبخ الشرقي.
15. **البسترو الغربي (Western Bistro)**: أردوازي داكن مع عنابي وذهبي راقٍ لمطاعم الستيك والباستا والوجبات الغربية.
16. **العصري النقي (Clean Minimal Light)**: نهاري أبيض نقي مع فيروزي عميق عالي التباين مناسب لكل المطاعم.
- **صانع القوالب المخصصة + شريط معاينة حي**: بطاقات قوالب مرتبة بشارات غير متداخلة وشريط معاينة مصغّر يوضح تباين النصوص والعدّادات قبل التفعيل.

---

## 3. 📊 محرك استيراد وتصدير الإكسل المطور (Excel Import Engine)
- **استيراد كامل لجميع الصفوف والأصناف في كل قسم**: يمر المحرك على كل صف مستقل ويحفظ خريطة موحدة للتصنيفات خلال جلسة الاستيراد (\`sessionCategoryMap\`) لضمان ربط كافة الأصناف التابعة لنفس القسم بنفس المعرّف دون الاكتفاء بأول صنف أو الكتابة فوق الأصناف السابقة.
- **معالجة ذكية لحالات الإكسل الشائعة**: توحيد أسماء الأقسام وإزالة المسافات الزائدة وتوحيد الهمزات والتاء المربوطة، فك الخلايا المدمجة (Merged Cells)، توريث اسم القسم للصفوف المتتالية، دعم تعدد أوراق العمل، وتجاهل الصفوف الفارغة تلقائياً.
- **معالجة تامة لتسعير الأصناف**: قراءة السعر المستقل لكل صنف على حدة عبر دوال تطابق ذكية، مما يمنع نهائياً تكرار أو توريث سعر الصنف الأول.
- **دعم صيغ الأحجام المبسطة**: قراءة الأحجام بصيغ مرنة مثل: \`عادي: 95 | كومبو: 135\` أو \`صغير: 50, وسط: 70, كبير: 90\` أو \`عادي 95 - كومبو 135\` أو القوائم المتوازية أو الأعمدة المرقمة (\`حجم 1 / سعر 1\`) أو أعمدة المصفوفة (\`صغير / وسط / كبير\`).
- **دعم الأرقام والعملات المتنوعة**: تحويل تلقائي للأرقام المشرقية وإزالة فواصل الآلاف ورموز العملات دون التسبب في أخطاء.
- **ملخص استيراد تفصيلي فوري**: عرض إشعار وبطاقة ملخص واضحة بعد كل استيراد توضح عدد التصنيفات وعدد الأصناف المستوردة فعلياً وتوزيع الأصناف داخل كل تصنيف.
- **نموذج إكسل تجريبي جاهز (\`menu_template.xlsx\`)**: لتنزيله بضغطة زر معبأ بعدة أصناف في كل قسم وتعبئته بسهولة.

---

## 4. ⚡ تجربة اختيار الأحجام الفورية للعميل (Direct 1-Click Fast Sizes UX)
- **إلغاء الخطوات المتعددة**: لا حاجة لفتح صفحة التفاصيل الطويلة ثم اختيار الحجم ثم الضغط على إضافة.
- **النافذة المباشرة السريعة**: بمجرد ضغط العميل على صنف له أحجام، تظهر نافذة تعرض الأحجام وأسعارها وتحتها محدد كمية أنيق \`[-] [ 1 ] [+]\`.
- **موافقة فورية بنقرة واحدة**: الضغط المباشر على الحجم المطلوب يُعد اختياراً وموافقة فورية لإضافة الصنف بالكمية المحددة إلى السلة وإغلاق النافذة بسلاسة فائقة.

---

## 5. 🛡️ مركز النسخ الاحتياطي التلقائي (BederPOS Auto Backup)
- حفظ نسخ احتياطية تلقائية بصيغة JSON بعد كل عملية حفظ أو تعديل أو استيراد.
- مجلد مخصص داخل المشروع باسم \`BederPOS Backup web/\`.
- تسجيل دقيق لتاريخ ووقت النسخ باللغة العربية مع إمكانية التنزيل والاستعادة بنقرة واحدة.

---

## 6. 🖼️ أرشيف الصور وضغط Canvas الذكي
- رفع الصور من الكمبيوتر مباشرة لصور الأصناف والأقسام والشعار.
- ضغط تلقائي وفوري للصور عبر Canvas بأبعاد مثالية وجودة عالية لمنع استهلاك مساحة التخزين وحماية سرعة المنيو.
- أرشيف وسائط كامل لحفظ الصور وإعادة استخدامها بنقرة واحدة.

---

## 7. 🔄 المزامنة التلقائية لهوية المطعم وملفات المشروع (Auto Metadata & Project Sync)
- **تحديث ديناميكي تلقائي لصفحة \`index.html\`**: تحديث \`<title>\` و \`<meta name="description">\` ووسوم المشاركة (\`og:title\`, \`og:description\`, \`og:image\`, \`twitter:*\`) وأيقونة الموقع (\`favicon\` و \`apple-touch-icon\`) فورياً من \`config.js\` أو \`localStorage\` بدون أي نصوص ثابتة لمطاعم سابقة.
- **مزامنة لحظية بين التبويبات**: أي حفظ في لوحة التحكم يحدّث صفحة المنيو المفتوحة في أي تبويب آخر تلقائياً عبر \`storage\` event.
- **تصدير نظيف ومكتمل**: دالة \`buildCleanExportConfig()\` تضمن خلو ملف \`config.js\` المُصدَّر من أي بقايا لمطعم سابق وتحديث حقوق النشر تلقائياً عند تغيير اسم المطعم.
- **الربط المباشر مع مجلد المشروع (File System Access API)**: عند ربط مجلد المشروع يتم تحديث \`config.js\` و \`js/config.js\` و \`index.html\` وكتابة النسخة الاحتياطية داخل \`BederPOS Backup web/\` وتحديث \`system-features.md\` تلقائياً على القرص.

---

## 📈 إحصائيات النظام الحالية:
- **المطعم الحالي:** ${appConfig?.restaurant?.name || "اسم المطعم"}
- **عدد الأقسام النشطة:** ${categoriesCount}
- **إجمالي الأصناف المتاحة:** ${itemsCount}
- **القالب النشط حالياً:** ${activeTheme.name}
`;
}

window.downloadSystemFeaturesDoc = async function() {
  const content = generateSystemFeaturesDocMarkdown();
  if (projectDirHandle) {
    try {
      await writeTextFileToDir(projectDirHandle, ["system-features.md"], content);
    } catch (e) {}
  }
  const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "system-features.md";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast("تم تنزيل وتحديث ملف توثيق مميزات النظام (system-features.md) بنجاح! 📄", "success");
};

function createDefaultConfigSkeleton() {
  return {
    restaurant: {
      name: "اسم المطعم",
      nameEn: "Restaurant Name",
      tagline: "أشهى المأكولات الطازجة 👑",
      description: "مطعم متميز بتقديم أشهى الوجبات السريعة بأعلى جودة.",
      currency: "ج.م",
      currencyFull: "جنيه مصري",
      logo: {
        type: "svg",
        imageUrl: "",
        fallbackSvg: `<svg class="flame-svg" viewBox="0 0 24 24" fill="currentColor" width="36" height="36"><path d="M5 16L3 5L8.5 10L12 4L15.5 10L21 5L19 16H5ZM19 19C19 19.55 18.55 20 18 20H6C5.45 20 5 19.55 5 19V17H19V19Z"/></svg>`
      },
      announcement: { enabled: true, openText: "المطعم مفتوح الآن لاستقبال طلباتكم 🟢", closedText: "المطعم مغلق الآن 🔴" },
      schedule: { displayHours: "يومياً من 11:00 ص حتى 3:00 ص", openHour: 11, closeHour: 3, isOvernight: true },
      contact: { whatsappOrderNumber: "", whatsappDisplay: "", facebookUrl: "", instagramUrl: "", phoneNumbers: [] },
      footer: { copyright: `© ${new Date().getFullYear()} جميع الحقوق محفوظة.`, credits: "صُممت القائمة بتجربة مستخدم عصرية وسريعة ⚡" }
    },
    categories: [
      { id: "all", name: "جميع الأصناف", image: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=200&q=80", icon: "fa-solid fa-layer-group" }
    ],
    menuItems: [],
    theme: JSON.parse(JSON.stringify(BUILTIN_THEMES[0]))
  };
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initAdmin);
} else {
  initAdmin();
}
