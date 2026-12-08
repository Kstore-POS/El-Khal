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
// 0. نظام حماية وقفل لوحة التحكم بكلمة مرور (v3.1)
// ==========================================================================
const ADMIN_PASS_HASH_KEY = "bederpos_admin_pass_hash";
const ADMIN_SESSION_UNLOCK_KEY = "bederpos_admin_unlocked";
let adminHasInitialized = false;

async function hashAdminPassword(password) {
  const text = "bederpos_v31::" + String(password || "");
  try {
    if (window.crypto && window.crypto.subtle) {
      const buf = new TextEncoder().encode(text);
      const digest = await window.crypto.subtle.digest("SHA-256", buf);
      return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, "0")).join("");
    }
  } catch (e) {}
  // Fallback deterministic hash for non-secure contexts
  let h1 = 0x811c9dc5, h2 = 0x1000193;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b) >>> 0;
  }
  return ("fb_" + h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0"));
}

function isAdminSessionUnlocked() {
  try {
    const storedHash = localStorage.getItem(ADMIN_PASS_HASH_KEY);
    const sessionToken = sessionStorage.getItem(ADMIN_SESSION_UNLOCK_KEY);
    return Boolean(storedHash && sessionToken && sessionToken === storedHash.slice(0, 16));
  } catch (e) {
    return false;
  }
}

function showAdminLockScreen() {
  document.body.classList.add("admin-locked");
  const overlay = document.getElementById("adminLockOverlay");
  if (!overlay) return;
  overlay.style.display = "flex";
  const hasPass = Boolean(localStorage.getItem(ADMIN_PASS_HASH_KEY));
  const title = document.getElementById("adminLockTitle");
  const sub = document.getElementById("adminLockSubtitle");
  const confirmGroup = document.getElementById("adminLockConfirmGroup");
  const confirmInput = document.getElementById("adminLockConfirm");
  const submitBtn = document.getElementById("adminLockSubmitBtn");
  const errEl = document.getElementById("adminLockError");
  if (errEl) { errEl.style.display = "none"; errEl.textContent = ""; }
  const pwInput = document.getElementById("adminLockPassword");
  if (pwInput) pwInput.value = "";
  if (confirmInput) confirmInput.value = "";

  if (!hasPass) {
    if (title) title.textContent = "تعيين كلمة مرور المدير (لأول مرة)";
    if (sub) sub.textContent = "قم بتعيين كلمة مرور لحماية لوحة التحكم من وصول العملاء أو غير المصرح لهم.";
    if (confirmGroup) confirmGroup.style.display = "block";
    if (confirmInput) confirmInput.required = true;
    if (submitBtn) submitBtn.innerHTML = `<i class="fa-solid fa-shield-halved"></i> <span>حفظ كلمة المرور والدخول</span>`;
  } else {
    if (title) title.textContent = "لوحة تحكم المدير (مقفلة)";
    if (sub) sub.textContent = "أدخل كلمة مرور الإدارة للمتابعة. هذه الصفحة مخصصة لصاحب المطعم فقط.";
    if (confirmGroup) confirmGroup.style.display = "none";
    if (confirmInput) confirmInput.required = false;
    if (submitBtn) submitBtn.innerHTML = `<i class="fa-solid fa-unlock-keyhole"></i> <span>فتح لوحة التحكم</span>`;
  }
  setTimeout(() => { if (pwInput) pwInput.focus(); }, 60);
}

function unlockAdminUI() {
  document.body.classList.remove("admin-locked");
  const overlay = document.getElementById("adminLockOverlay");
  if (overlay) overlay.style.display = "none";
  if (!adminHasInitialized) {
    adminHasInitialized = true;
    initAdmin();
  }
}

window.submitAdminLockForm = async function(event) {
  if (event) event.preventDefault();
  const pw = (document.getElementById("adminLockPassword")?.value || "");
  const confirmPw = (document.getElementById("adminLockConfirm")?.value || "");
  const errEl = document.getElementById("adminLockError");
  const showErr = (msg) => {
    if (errEl) { errEl.textContent = msg; errEl.style.display = "block"; }
  };

  if (pw.length < 4) {
    showErr("كلمة المرور يجب أن تكون 4 أحرف على الأقل.");
    return;
  }

  const storedHash = localStorage.getItem(ADMIN_PASS_HASH_KEY);
  if (!storedHash) {
    if (pw !== confirmPw) {
      showErr("كلمتا المرور غير متطابقتين.");
      return;
    }
    const newHash = await hashAdminPassword(pw);
    localStorage.setItem(ADMIN_PASS_HASH_KEY, newHash);
    sessionStorage.setItem(ADMIN_SESSION_UNLOCK_KEY, newHash.slice(0, 16));
    unlockAdminUI();
    showToast("تم تعيين كلمة مرور الإدارة وحماية اللوحة بنجاح! 🔒", "success");
    return;
  }

  const inputHash = await hashAdminPassword(pw);
  if (inputHash !== storedHash) {
    showErr("كلمة المرور غير صحيحة. حاول مرة أخرى.");
    return;
  }
  sessionStorage.setItem(ADMIN_SESSION_UNLOCK_KEY, storedHash.slice(0, 16));
  unlockAdminUI();
};

window.lockAdminPanel = function() {
  try { sessionStorage.removeItem(ADMIN_SESSION_UNLOCK_KEY); } catch (e) {}
  showAdminLockScreen();
};

window.changeAdminPassword = async function() {
  const newPw = prompt("أدخل كلمة المرور الجديدة للإدارة (4 أحرف على الأقل):");
  if (newPw === null) return;
  if (newPw.length < 4) {
    showToast("كلمة المرور قصيرة جداً (4 أحرف على الأقل)", "error");
    return;
  }
  const newHash = await hashAdminPassword(newPw);
  localStorage.setItem(ADMIN_PASS_HASH_KEY, newHash);
  sessionStorage.setItem(ADMIN_SESSION_UNLOCK_KEY, newHash.slice(0, 16));
  showToast("تم تغيير كلمة مرور لوحة التحكم بنجاح 🔒", "success");
};

function bootAdminWithLockGate() {
  if (isAdminSessionUnlocked()) {
    unlockAdminUI();
  } else {
    showAdminLockScreen();
  }
}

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
  setInputValue("genImageFolder", typeof getActiveImageFolder === "function" ? getActiveImageFolder() : (r.imageFolder || ""));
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
    const resolvedSrc = typeof resolveAdminImagePreviewSrc === "function" ? resolveAdminImagePreviewSrc(url) : url;
    preview.innerHTML = `<img src="${resolvedSrc}" style="width:100%; height:100%; object-fit:cover; border-radius:inherit;" onerror="this.outerHTML='<span style=\\'font-size:1.8rem\\'>👑</span>';">`;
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
  const rawImgFolder = getInputValue("genImageFolder").trim();
  if (rawImgFolder && typeof slugifyImageFolder === "function") {
    r.imageFolder = slugifyImageFolder(rawImgFolder);
    if (typeof ensureImageFolderRegistered === "function") ensureImageFolderRegistered(r.imageFolder);
  } else if (!r.imageFolder && typeof suggestImageFolderName === "function") {
    r.imageFolder = suggestImageFolderName();
    if (typeof ensureImageFolderRegistered === "function") ensureImageFolderRegistered(r.imageFolder);
  }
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
    const isWeight = item.pricingType === "weight" && Number(item.pricePerKg || item.price) > 0;
    const hasSizes = !isWeight && !!(item.hasSizes && item.sizes && item.sizes.length > 0);
    const minPrice = isWeight ? Number(item.pricePerKg || item.price) : (hasSizes ? Math.min(...item.sizes.map(s => Number(s.price) || 0)) : Number(item.price));

    const tagsHtml = (item.tags || []).map(tag => {
      let label = tag;
      if (tag === "bestseller") label = "الأكثر طلباً ⭐";
      else if (tag === "spicy") label = "حار 🌶️";
      else if (tag === "family") label = "عائلية 👨‍👩‍👧‍👦";
      else if (tag === "new") label = "جديد ✨";
      return `<span class="badge-tag" style="background:rgba(255,138,0,0.12); color:#ff9800; border:1px solid rgba(255,152,0,0.25); font-size:0.68rem;">${label}</span>`;
    }).join("");

    const resolvedImgSrc = typeof resolveAdminImagePreviewSrc === "function"
      ? resolveAdminImagePreviewSrc(item.image)
      : (item.image || 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=200&q=80');
    const isManualPrep = isItemPrepTimeManual(item);
    const prepLabel = (item.prepTime || "").trim();
    const prepBadgeHtml = prepLabel
      ? `<span class="prep-time-badge ${isManualPrep ? 'is-manual' : 'is-auto'}" title="${isManualPrep ? 'وقت مُدخل يدوياً — محمي ومستثنى من التحديث الجماعي' : 'وقت تلقائي قابل للتحديث بالـ AI'}">
           <i class="fa-regular fa-clock"></i> ${escapeHtml(prepLabel)} • ${isManualPrep ? 'يدوي ✍️' : 'تلقائي ✨'}
         </span>`
      : `<span class="prep-time-badge is-auto"><i class="fa-regular fa-clock"></i> بدون وقت (سيُحسب تلقائياً)</span>`;

    html += `
      <div class="item-admin-card ${!isAvail ? 'is-sold-out' : ''}" id="card-item-${item.id}">
        <div class="item-card-top">
          <img src="${resolvedImgSrc || 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=200&q=80'}" class="item-card-img" alt="${escapeHtml(item.name)}" onerror="this.src='https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=200&q=80';">
          <div class="item-card-info">
            <h4 title="${escapeHtml(item.name)}">${escapeHtml(item.name)}</h4>
            <div class="en-name">${escapeHtml(item.nameEn || '')}</div>
            <div style="display:flex; align-items:center; justify-content:space-between; margin-top:0.25rem;">
              <span class="item-card-price">
                ${isWeight ? `<small style="font-size:0.7rem; color:var(--text-muted); font-weight:normal;">سعر الكيلو: </small>` : (hasSizes ? `<small style="font-size:0.7rem; color:var(--text-muted); font-weight:normal;">يبدأ من: </small>` : '')}
                ${minPrice} ${currency}${isWeight ? ' / كجم' : ''}
              </span>
              <span class="badge-tag category" style="font-size:0.7rem;">${escapeHtml(catName)}</span>
            </div>
            <div style="display:flex; align-items:center; gap:0.35rem; flex-wrap:wrap; margin-top:0.25rem;">
              ${isWeight ? `
                <span class="badge-tag" style="background:rgba(56,189,248,0.16); color:#38bdf8; border:1px solid rgba(56,189,248,0.35); font-size:0.68rem;">
                  <i class="fa-solid fa-scale-balanced"></i> بيع بالوزن (كيلو/جرام)
                </span>
              ` : (hasSizes ? `
                <span class="badge-tag" style="background:rgba(14,165,233,0.15); color:#38bdf8; border:1px solid rgba(14,165,233,0.3); font-size:0.68rem;">
                  <i class="fa-solid fa-layer-group"></i> ${item.sizes.length} أحجام متاحة
                </span>
              ` : '')}
              ${prepBadgeHtml}
            </div>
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

// فحص صارم لتحديد ما إذا كان وقت تجهيز الصنف مُدخلاً يدوياً (محمي من التحديث الجماعي)
function isItemPrepTimeManual(item) {
  if (!item) return false;
  if (item.isManualPrepTime === true) return true;
  if (item.isManualPrepTime === false) return false;
  // للأصناف القديمة بدون علامة isManualPrepTime: القيم الفارغة أو الافتراضية القياسية تعتبر تلقائية، وما عداها يُحمى كيدوي
  const p = String(item.prepTime || "").trim();
  if (!p) return false;
  const legacyDefaults = new Set(["10-15 دقيقة", "15 دقيقة", "10-15 دقيقه", "15 دقيقه"]);
  return !legacyDefaults.has(p);
}

// تحديث جماعي لأوقات التجهيز بالـ AI مع استثناء صارم للأصناف المُدخل وقتها يدوياً
window.bulkUpdateAutoPrepTimes = function() {
  const items = appConfig && Array.isArray(appConfig.menuItems) ? appConfig.menuItems : [];
  if (items.length === 0) {
    showToast("لا توجد أصناف في المنيو حالياً لتحديث أوقات التجهيز", "info");
    return;
  }

  const catMap = {};
  (appConfig.categories || []).forEach(c => {
    if (c && c.id) catMap[c.id] = c.name || "";
  });

  let updatedCount = 0;
  let excludedManualCount = 0;
  const manualNamesSample = [];

  items.forEach(item => {
    if (!item) return;
    if (isItemPrepTimeManual(item)) {
      // شرط الاستثناء الصارم: عدم المساس بالوقت اليدوي نهائياً
      item.isManualPrepTime = true;
      excludedManualCount++;
      if (manualNamesSample.length < 5 && item.name) manualNamesSample.push(item.name);
      return;
    }

    const est = estimatePrepTimeWithAI({
      nameAr: item.name || "",
      nameEn: item.nameEn || "",
      categoryName: catMap[item.category] || "",
      description: item.description || "",
      hasSizes: Boolean(item.hasSizes && Array.isArray(item.sizes) && item.sizes.length > 0),
      sizes: item.sizes || []
    });

    item.prepTime = est.prepTime;
    item.isManualPrepTime = false;
    updatedCount++;
  });

  saveAllChangesLive(true);
  createAutoBackup(`تحديث جماعي لأوقات التجهيز (${updatedCount} تلقائي / ${excludedManualCount} يدوي مستثنى)`, true);
  renderItemsTab();

  // عرض بطاقة ملخص تفصيلية في تبويب الأصناف
  const banner = document.getElementById("bulkPrepTimeSummaryBanner");
  if (banner) {
    const manualHint = manualNamesSample.length > 0
      ? `<div style="font-size:0.78rem; color:#fde68a; margin-top:0.35rem;">✍️ أمثلة على الأصناف اليدوية المحمية والمستثناة: ${manualNamesSample.map(n => `<strong>${escapeHtml(n)}</strong>`).join(" • ")}${excludedManualCount > manualNamesSample.length ? " ..." : ""}</div>`
      : "";
    banner.innerHTML = `
      <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:1rem; flex-wrap:wrap;">
        <div>
          <div style="font-size:0.95rem; font-weight:800; color:#e9d5ff; display:flex; align-items:center; gap:0.5rem;">
            <i class="fa-solid fa-stopwatch" style="color:#a78bfa;"></i>
            <span>تم التحديث الجماعي لأوقات التجهيز التلقائية بنجاح!</span>
          </div>
          <div style="font-size:0.84rem; color:#f8fafc; margin-top:0.35rem; display:flex; flex-wrap:wrap; gap:0.85rem;">
            <span>✨ أصناف تم تحديث وقتها تلقائياً بالـ AI: <strong style="color:#34d399;">${updatedCount} صنف</strong></span>
            <span>🛡️ أصناف يدوية تم استثناؤها وحمايتها: <strong style="color:#fcd34d;">${excludedManualCount} صنف</strong></span>
            <span>📦 الإجمالي المفحوص: <strong>${items.length} صنف</strong></span>
          </div>
          ${manualHint}
        </div>
        <button type="button" class="btn-icon" onclick="document.getElementById('bulkPrepTimeSummaryBanner').style.display='none'" title="إغلاق الملخص" style="width:28px; height:28px;">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>
    `;
    banner.style.display = "block";
  }

  showToast(`⏱️ تم تحديث وقت التجهيز لـ ${updatedCount} صنف تلقائياً • وتم استثناء ${excludedManualCount} صنف يدوي بدون تغيير!`, "success", 6500);
  return { updatedCount, excludedManualCount, total: items.length };
};

window.isItemPrepTimeManual = isItemPrepTimeManual;

// ==========================================================================
// v3.1 — توليد الاسم الإنجليزي تلقائياً بالـ AI (قاموس أطعمة + نقحرة ذكية)
// ==========================================================================
const AI_DISH_TRANSLATION_DICT = [
  // عبارات مركبة أولاً (الأطول يُطابق قبل الأقصر)
  ["شيش طاووق", "Shish Tawook"], ["شيش طاوق", "Shish Tawook"], ["كفتة داود باشا", "Dawood Basha Kofta"],
  ["فراخ مشوية", "Grilled Chicken"], ["فراخ بانيه", "Chicken Pane"], ["فراخ مقلية", "Fried Chicken"],
  ["ورق عنب", "Stuffed Vine Leaves"], ["بابا غنوج", "Baba Ghanoush"], ["أم علي", "Om Ali"], ["ام علي", "Om Ali"],
  ["رز بلبن", "Rice Pudding"], ["أرز بلبن", "Rice Pudding"], ["عيش بلدي", "Baladi Bread"], ["مية معدنية", "Mineral Water"],
  ["مياه معدنية", "Mineral Water"], ["بطاطس محمرة", "French Fries"], ["بطاطس مقلية", "French Fries"], ["كول سلو", "Coleslaw"],
  ["سلطة خضراء", "Green Salad"], ["سلطة خضرا", "Green Salad"], ["طحينة", "Tahini"], ["مكس جريل", "Mixed Grill"],
  ["مشويات مشكلة", "Mixed Grill"], ["مشكل مشويات", "Mixed Grill"], ["فول وطعمية", "Foul & Falafel"], ["حواوشي", "Hawawshi"],
  ["كباب حلة", "Kebab Halla"], ["فتة", "Fatta"], ["ملوخية", "Molokhia"], ["محشي", "Mahshi"], ["كشري", "Koshari"],
  ["شاورما", "Shawarma"], ["شاورمة", "Shawarma"], ["كباب", "Kebab"], ["كفتة", "Kofta"], ["كفته", "Kofta"], ["طرب", "Tarb"],
  ["ريش", "Lamb Chops"], ["موزة", "Lamb Shank"], ["كوارع", "Trotters"], ["ممبار", "Mombar"], ["سجق", "Sausage"],
  ["كبدة", "Liver"], ["كبده", "Liver"], ["مخ", "Brain"], ["فراخ", "Chicken"], ["فرخة", "Chicken"], ["دجاج", "Chicken"],
  ["لحمة", "Beef"], ["لحم", "Meat"], ["ضاني", "Lamb"], ["بتلو", "Veal"], ["سمك", "Fish"], ["جمبري", "Shrimp"],
  ["كاليماري", "Calamari"], ["سبيط", "Squid"], ["بوري", "Mullet"], ["بلطي", "Tilapia"], ["تونة", "Tuna"],
  ["بيتزا", "Pizza"], ["برجر", "Burger"], ["بيرجر", "Burger"], ["ساندوتش", "Sandwich"], ["ساندويتش", "Sandwich"], ["سندوتش", "Sandwich"],
  ["وجبة", "Meal"], ["وجبه", "Meal"], ["طبق", "Plate"], ["صينية", "Tray"], ["كومبو", "Combo"], ["عائلي", "Family"],
  ["زنجر", "Zinger"], ["كريسبي", "Crispy"], ["استربس", "Strips"], ["ستربس", "Strips"], ["ناجتس", "Nuggets"], ["أجنحة", "Wings"], ["اجنحة", "Wings"], ["وينجز", "Wings"],
  ["بطاطس", "Potatoes"], ["أرز", "Rice"], ["ارز", "Rice"], ["رز", "Rice"], ["مكرونة", "Pasta"], ["مكرونه", "Pasta"], ["باستا", "Pasta"],
  ["بشاميل", "Bechamel"], ["سلطة", "Salad"], ["سلطه", "Salad"], ["شوربة", "Soup"], ["شوربه", "Soup"], ["عدس", "Lentil"],
  ["فول", "Foul"], ["طعمية", "Falafel"], ["فلافل", "Falafel"], ["بيض", "Eggs"], ["جبنة", "Cheese"], ["جبن", "Cheese"], ["موتزاريلا", "Mozzarella"],
  ["رومي", "Roumi"], ["شيدر", "Cheddar"], ["زيتون", "Olives"], ["مشروم", "Mushroom"], ["فلفل", "Pepper"], ["بصل", "Onion"], ["ثوم", "Garlic"],
  ["خضار", "Vegetables"], ["مخلل", "Pickles"], ["عيش", "Bread"], ["خبز", "Bread"], ["فطير", "Feteer"], ["فطيرة", "Pie"], ["كريب", "Crepe"],
  ["حلو", "Sweet"], ["حلويات", "Desserts"], ["كنافة", "Kunafa"], ["بسبوسة", "Basbousa"], ["جلاش", "Goulash"], ["قطايف", "Qatayef"],
  ["آيس كريم", "Ice Cream"], ["ايس كريم", "Ice Cream"], ["كيك", "Cake"], ["تشيز كيك", "Cheesecake"], ["شوكولاتة", "Chocolate"], ["شيكولاتة", "Chocolate"], ["نوتيلا", "Nutella"],
  ["عصير", "Juice"], ["مانجو", "Mango"], ["برتقال", "Orange"], ["فراولة", "Strawberry"], ["ليمون", "Lemon"], ["نعناع", "Mint"], ["جوافة", "Guava"], ["موز", "Banana"],
  ["قصب", "Sugarcane"], ["كركديه", "Hibiscus"], ["تمر هندي", "Tamarind"], ["سوبيا", "Sobia"], ["ميلك شيك", "Milkshake"], ["سموزي", "Smoothie"],
  ["شاي", "Tea"], ["قهوة", "Coffee"], ["نسكافيه", "Nescafe"], ["كابتشينو", "Cappuccino"], ["لاتيه", "Latte"], ["اسبريسو", "Espresso"],
  ["بيبسي", "Pepsi"], ["كوكاكولا", "Coca-Cola"], ["كولا", "Cola"], ["سفن أب", "7Up"], ["سفن اب", "7Up"], ["مياه", "Water"], ["مية", "Water"], ["صودا", "Soda"],
  ["مشوي", "Grilled"], ["مشوية", "Grilled"], ["مشويه", "Grilled"], ["مقلي", "Fried"], ["مقلية", "Fried"], ["بانيه", "Pane"], ["محمر", "Roasted"], ["محمرة", "Roasted"],
  ["حار", "Spicy"], ["سبايسي", "Spicy"], ["بالجبنة", "with Cheese"], ["بالجبن", "with Cheese"], ["باللحمة", "with Meat"], ["بالفراخ", "with Chicken"],
  ["بالبيض", "with Eggs"], ["بالسجق", "with Sausage"], ["بالخضار", "with Vegetables"], ["سادة", "Plain"], ["سادا", "Plain"], ["مشكل", "Mixed"], ["مكس", "Mix"],
  ["سوبر", "Super"], ["كينج", "King"], ["ميجا", "Mega"], ["دبل", "Double"], ["تربل", "Triple"], ["كلاسيك", "Classic"], ["سبيشال", "Special"], ["سبيشيال", "Special"], ["خاص", "Special"],
  ["صغير", "Small"], ["وسط", "Medium"], ["كبير", "Large"], ["ربع", "Quarter"], ["نص", "Half"], ["نصف", "Half"], ["كيلو", "Kilo"], ["قطعة", "Piece"], ["قطع", "Pieces"],
  ["إضافات", "Extras"], ["اضافات", "Extras"], ["صوص", "Sauce"], ["كاتشب", "Ketchup"], ["مايونيز", "Mayonnaise"], ["رانش", "Ranch"], ["باربكيو", "BBQ"],
  ["و", "&"]
].sort((a, b) => b[0].length - a[0].length);

function transliterateArabicWord(word) {
  const map = {
    "ا": "a", "أ": "a", "إ": "e", "آ": "a", "ب": "b", "ت": "t", "ث": "th", "ج": "g", "ح": "h", "خ": "kh", "د": "d", "ذ": "z",
    "ر": "r", "ز": "z", "س": "s", "ش": "sh", "ص": "s", "ض": "d", "ط": "t", "ظ": "z", "ع": "a", "غ": "gh", "ف": "f", "ق": "k",
    "ك": "k", "ل": "l", "م": "m", "ن": "n", "ه": "h", "ة": "a", "و": "o", "ؤ": "o", "ي": "i", "ى": "a", "ئ": "e", "ء": ""
  };
  let out = "";
  for (const ch of word) out += (map[ch] !== undefined ? map[ch] : (/[a-z0-9]/i.test(ch) ? ch : ""));
  out = out.replace(/(.)\1{2,}/g, "$1$1");
  return out ? out.charAt(0).toUpperCase() + out.slice(1) : "";
}

// يترجم اسم الصنف العربي إلى اسم إنجليزي مناسب للمنيو
function aiTranslateDishName(nameAr) {
  let text = String(nameAr || "").replace(/[ـ]/g, "").replace(/\s+/g, " ").trim();
  if (!text) return "";
  // لو الاسم مكتوب بالإنجليزي بالفعل
  if (!/[\u0600-\u06FF]/.test(text)) return text.replace(/\b\w/g, c => c.toUpperCase());

  const tokens = [];
  let rest = " " + text + " ";
  // استبدال العبارات المعروفة بعلامات
  AI_DISH_TRANSLATION_DICT.forEach(([ar, en], idx) => {
    const re = new RegExp(`(^|\\s|ال)${ar.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?=\\s|$)`, "g");
    rest = rest.replace(re, (m, pre) => ` §${idx}§ `);
  });
  rest.trim().split(/\s+/).forEach(tok => {
    const m = tok.match(/^§(\d+)§$/);
    if (m) tokens.push(AI_DISH_TRANSLATION_DICT[Number(m[1])][1]);
    else if (/^[\d.,]+$/.test(tok)) tokens.push(tok);
    else if (/[a-z]/i.test(tok)) tokens.push(tok);
    else {
      let w = tok.replace(/^(بال|ال|ب)(?=.{3,})/, "");
      const t = transliterateArabicWord(w);
      if (t) tokens.push(t);
    }
  });
  let result = tokens.join(" ").replace(/\s+&\s+&/g, " &").replace(/^&\s*|\s*&$/g, "").replace(/\s+/g, " ").trim();
  // "Sandwich Kofta" -> "Kofta Sandwich" (الصيغة الإنجليزية الطبيعية)
  result = result.replace(/^(Sandwich|Meal|Plate|Tray|Pizza|Burger|Soup|Salad|Juice|Pasta|Crepe|Pie)\s+(?!with\b|&)(.+)$/i, "$2 $1");
  return result.replace(/\b\w/g, c => c.toUpperCase()).replace(/\bWith\b/g, "with");
}
window.aiTranslateDishName = aiTranslateDishName;

function isItemNameEnManual(item) {
  if (!item) return false;
  if (item.isManualNameEn === true) return true;
  if (item.isManualNameEn === false) return false;
  // الأصناف القديمة: أي اسم إنجليزي موجود مسبقاً يُعتبر يدوياً ومحمياً
  return Boolean(String(item.nameEn || "").trim());
}
window.isItemNameEnManual = isItemNameEnManual;

let currentItemNameEnIsManual = false;
window.markItemNameEnManual = function() {
  currentItemNameEnIsManual = Boolean(getInputValue("itemModalNameEn").trim());
};
window.generateCurrentItemNameEn = function() {
  const nameAr = getInputValue("itemModalNameAr").trim();
  if (!nameAr) { showToast("اكتب الاسم العربي أولاً لتوليد الاسم الإنجليزي", "info"); return; }
  const en = aiTranslateDishName(nameAr);
  setInputValue("itemModalNameEn", en);
  currentItemNameEnIsManual = false;
  showToast(`🌐 تم توليد الاسم الإنجليزي: ${en} (يمكنك تعديله يدوياً)`, "success");
};

function renderBulkSummaryBanner(bannerId, color, icon, title, lines) {
  const banner = document.getElementById(bannerId);
  if (!banner) return;
  banner.innerHTML = `
    <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:1rem; flex-wrap:wrap;">
      <div>
        <div style="font-size:0.95rem; font-weight:800; color:#f8fafc; display:flex; align-items:center; gap:0.5rem;">
          <i class="fa-solid ${icon}" style="color:${color};"></i><span>${title}</span>
        </div>
        <div style="font-size:0.84rem; color:#f8fafc; margin-top:0.35rem; display:flex; flex-wrap:wrap; gap:0.85rem;">
          ${lines.map(l => `<span>${l}</span>`).join("")}
        </div>
      </div>
      <button type="button" class="btn-icon" onclick="document.getElementById('${bannerId}').style.display='none'" title="إغلاق الملخص" style="width:28px; height:28px;">
        <i class="fa-solid fa-xmark"></i>
      </button>
    </div>`;
  banner.style.display = "block";
}

// توليد جماعي للأسماء الإنجليزية مع استثناء الأسماء اليدوية
window.bulkGenerateEnglishNames = function() {
  const items = appConfig && Array.isArray(appConfig.menuItems) ? appConfig.menuItems : [];
  if (!items.length) { showToast("لا توجد أصناف في المنيو حالياً", "info"); return; }
  let generated = 0, skippedManual = 0;
  items.forEach(item => {
    if (!item || !item.name) return;
    if (isItemNameEnManual(item)) { item.isManualNameEn = true; skippedManual++; return; }
    item.nameEn = aiTranslateDishName(item.name);
    item.isManualNameEn = false;
    generated++;
  });
  saveAllChangesLive(true);
  createAutoBackup(`توليد جماعي للأسماء الإنجليزية (${generated} مولّد / ${skippedManual} يدوي مستثنى)`, true);
  renderItemsTab();
  renderBulkSummaryBanner("bulkNameEnSummaryBanner", "#38bdf8", "fa-language", "تم توليد الأسماء الإنجليزية بنجاح!", [
    `✨ أسماء تم توليدها بالـ AI: <strong style="color:#34d399;">${generated} صنف</strong>`,
    `🛡️ أسماء يدوية مستثناة: <strong style="color:#fcd34d;">${skippedManual} صنف</strong>`,
    `📦 الإجمالي المفحوص: <strong>${items.length} صنف</strong>`
  ]);
  showToast(`🌐 تم توليد ${generated} اسم إنجليزي • واستثناء ${skippedManual} اسم يدوي`, "success", 6000);
  return { generated, skippedManual, total: items.length };
};

function itemHasImage(item) {
  const img = String((item && item.image) || "").trim();
  return Boolean(img) && !/^(null|undefined|#)$/i.test(img);
}

// توليد/مطابقة صور جماعياً للأصناف بدون صورة (الأرشيف أولاً ثم الـ AI)
let isBulkImagesRunning = false;
window.bulkGenerateMissingImages = async function() {
  if (isBulkImagesRunning) return;
  const items = appConfig && Array.isArray(appConfig.menuItems) ? appConfig.menuItems : [];
  const targets = items.filter(it => it && it.name && !itemHasImage(it));
  const skipped = items.length - targets.length;
  if (!targets.length) {
    renderBulkSummaryBanner("bulkAiImagesSummaryBanner", "#f472b6", "fa-images", "كل الأصناف لديها صور بالفعل ✅", [
      `🖼️ أصناف لديها صورة وتم تخطيها: <strong>${skipped} صنف</strong>`
    ]);
    showToast("كل الأصناف لديها صور بالفعل — لا شيء للتوليد", "info");
    return { archive: 0, generated: 0, failed: 0, skipped };
  }
  const btn = document.getElementById("bulkAiImagesBtn");
  const btnHtml = btn ? btn.innerHTML : "";
  const activeFolder = typeof getActiveImageFolder === "function" ? getActiveImageFolder() : "default-menu";
  const catMap = {};
  (appConfig.categories || []).forEach(c => { if (c && c.id) catMap[c.id] = c.name || ""; });

  let fromArchive = 0, generated = 0, failed = 0;
  isBulkImagesRunning = true;
  if (btn) btn.disabled = true;
  try {
    for (let i = 0; i < targets.length; i++) {
      const item = targets[i];
      if (btn) btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> <span>جاري معالجة ${i + 1} / ${targets.length}...</span>`;
      try {
        const resolved = await resolveSmartItemImage({
          nameAr: item.name || "", nameEn: item.nameEn || "",
          categoryId: item.category || "", categoryName: catMap[item.category] || "",
          description: item.description || "", forceGenerate: false
        });
        if (resolved && resolved.url) {
          item.image = resolved.url;
          if (resolved.source === "archive") fromArchive++; else generated++;
          try {
            recordImageInHistory(resolved.url, item.name, {
              folder: resolved.folder || activeFolder, path: resolved.url,
              category: item.category, categoryName: catMap[item.category] || "",
              keywords: extractSearchKeywords(`${item.name} ${item.nameEn || ""} ${catMap[item.category] || ""} ${item.description || ""}`),
              source: resolved.source === "archive" ? "archive" : "ai-generated"
            });
          } catch (e) {}
        } else failed++;
      } catch (e) {
        console.warn("bulk image failed", item.name, e);
        failed++;
      }
    }
  } finally {
    isBulkImagesRunning = false;
    if (btn) { btn.disabled = false; btn.innerHTML = btnHtml; }
  }
  saveAllChangesLive(true);
  createAutoBackup(`توليد صور جماعي (${fromArchive} أرشيف / ${generated} AI / ${skipped} متخطى)`, true);
  renderItemsTab();
  renderBulkSummaryBanner("bulkAiImagesSummaryBanner", "#f472b6", "fa-images", "اكتمل التوليد الجماعي للصور!", [
    `🗂️ صور من الأرشيف: <strong style="color:#34d399;">${fromArchive}</strong>`,
    `✨ صور مولّدة بالـ AI في pic/${escapeHtml(activeFolder)}/: <strong style="color:#a78bfa;">${generated}</strong>`,
    `⏭️ أصناف لديها صورة وتم تخطيها: <strong style="color:#fcd34d;">${skipped}</strong>`,
    failed ? `⚠️ فشل: <strong style="color:#f87171;">${failed}</strong>` : ""
  ].filter(Boolean));
  showToast(`🖼️ تمت معالجة ${targets.length} صنف: ${fromArchive} من الأرشيف • ${generated} بالـ AI`, "success", 6500);
  return { archive: fromArchive, generated, failed, skipped };
};

// مفتاح البيع بالوزن في نافذة الصنف
window.toggleWeightPricing = function(enabled) {
  const box = document.getElementById("itemWeightPricingContainer");
  const sizesSwitch = document.getElementById("itemMultiSizesSwitchGroup");
  const singlePrice = document.getElementById("itemSinglePriceGroup");
  const hasSizesCb = document.getElementById("itemModalHasSizes");
  if (box) box.style.display = enabled ? "block" : "none";
  if (sizesSwitch) sizesSwitch.style.display = enabled ? "none" : "";
  if (enabled) {
    if (hasSizesCb) hasSizesCb.checked = false;
    toggleMultiSizes(false);
    if (singlePrice) singlePrice.style.display = "none";
    if (!getInputValue("itemModalPricePerKg")) setInputValue("itemModalPricePerKg", getInputValue("itemModalPrice") || "");
    if (!getInputValue("itemModalDefaultWeight")) setInputValue("itemModalDefaultWeight", "0.5");
    if (!getInputValue("itemModalWeightStep")) setInputValue("itemModalWeightStep", "0.25");
    if (!getInputValue("itemModalWeightPresets")) setInputValue("itemModalWeightPresets", "0.25, 0.5, 0.75, 1");
  } else {
    toggleMultiSizes(Boolean(hasSizesCb && hasSizesCb.checked));
  }
};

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

let currentItemPrepTimeIsManual = false;

function updatePrepTimeModeHint() {
  const hint = document.getElementById("prepTimeModeHint");
  const val = getInputValue("itemModalPrepTime").trim();
  if (!hint) return;
  if (!val) {
    hint.style.display = "none";
    return;
  }
  if (currentItemPrepTimeIsManual) {
    hint.className = "prep-mode-hint is-manual";
    hint.innerHTML = `<i class="fa-solid fa-shield-halved"></i> وقت مُدخل يدوياً — محمي ومستثنى من التحديث الجماعي`;
  } else {
    hint.className = "prep-mode-hint is-auto";
    hint.innerHTML = `<i class="fa-solid fa-wand-magic-sparkles"></i> وقت تلقائي بالـ AI — قابل للتحديث الجماعي أو التعديل اليدوي`;
  }
  hint.style.display = "flex";
}

window.markItemPrepTimeManual = function() {
  const val = getInputValue("itemModalPrepTime").trim();
  currentItemPrepTimeIsManual = Boolean(val);
  updatePrepTimeModeHint();
};

window.openItemModal = function(itemId = null) {
  editingItemId = itemId;
  const modal = document.getElementById("itemModal");
  const titleEl = document.getElementById("itemModalTitle");

  updateCategoryDropdowns();
  hideAiImageStatusBanner();

  const folderBadge = document.getElementById("itemModalActiveFolderBadge");
  if (folderBadge && typeof getActiveImageFolder === "function") {
    folderBadge.textContent = `(القسم النشط: pic/${getActiveImageFolder()}/)`;
  }

  if (itemId) {
    const item = (appConfig.menuItems || []).find(i => i.id === itemId);
    if (!item) return;
    titleEl.textContent = `تعديل صنف: ${item.name}`;
    setInputValue("itemModalId", item.id);
    setInputValue("itemModalNameAr", item.name || "");
    setInputValue("itemModalNameEn", item.nameEn || "");
    setInputValue("modalItemCategory", item.category || "");
    setInputValue("itemModalPrice", item.price || 0);
    setInputValue("itemModalOriginalPrice", item.originalPrice > item.price ? item.originalPrice : "");
    setInputValue("itemModalAddons", Array.isArray(item.addons) && item.addons.length ? item.addons.map(a => `${a.name}: ${a.price}`).join(" | ") : "");
    setInputValue("itemModalCalories", item.calories || 0);
    setInputValue("itemModalPrepTime", item.prepTime || "");
    setInputValue("itemModalImage", item.image || "");
    setInputValue("itemModalDescription", item.description || "");
    currentItemPrepTimeIsManual = isItemPrepTimeManual(item);

    const hasSizes = !!(item.hasSizes && item.sizes && item.sizes.length > 0);
    const hasSizesCheckbox = document.getElementById("itemModalHasSizes");
    if (hasSizesCheckbox) hasSizesCheckbox.checked = hasSizes;

    currentSizes = hasSizes ? JSON.parse(JSON.stringify(item.sizes)) : [];
    toggleMultiSizes(hasSizes);
    if (hasSizes) renderSizesRepeater();

    currentItemNameEnIsManual = isItemNameEnManual(item);
    const isWeight = item.pricingType === "weight";
    const weightCb = document.getElementById("itemModalIsWeight");
    if (weightCb) weightCb.checked = isWeight;
    setInputValue("itemModalPricePerKg", isWeight ? (item.pricePerKg || item.price || "") : "");
    setInputValue("itemModalDefaultWeight", isWeight ? (item.defaultWeight || 0.5) : "");
    setInputValue("itemModalWeightStep", isWeight ? (item.weightStep || 0.25) : "");
    setInputValue("itemModalWeightPresets", isWeight ? (Array.isArray(item.weightPresets) && item.weightPresets.length ? item.weightPresets.join(", ") : "0.25, 0.5, 0.75, 1") : "");
    toggleWeightPricing(isWeight);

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
    setInputValue("itemModalOriginalPrice", "");
    setInputValue("itemModalAddons", "");
    setInputValue("itemModalCalories", 0);
    // ترك وقت التجهيز والصورة فارغين ليقوم النظام بمطابقة الأرشيف أولاً ثم التوليد/التقدير بالـ AI تلقائياً عند الحفظ
    setInputValue("itemModalPrepTime", "");
    setInputValue("itemModalImage", "");
    setInputValue("itemModalDescription", "");
    currentItemPrepTimeIsManual = false;

    const hasSizesCheckbox = document.getElementById("itemModalHasSizes");
    if (hasSizesCheckbox) hasSizesCheckbox.checked = false;
    currentSizes = [];
    toggleMultiSizes(false);

    currentItemNameEnIsManual = false;
    const weightCbNew = document.getElementById("itemModalIsWeight");
    if (weightCbNew) weightCbNew.checked = false;
    ["itemModalPricePerKg", "itemModalDefaultWeight", "itemModalWeightStep", "itemModalWeightPresets"].forEach(id => setInputValue(id, ""));
    toggleWeightPricing(false);

    document.getElementById("tagBestseller").checked = false;
    document.getElementById("tagSpicy").checked = false;
    document.getElementById("tagFamily").checked = false;
    document.getElementById("tagNew").checked = true;
    document.getElementById("itemModalAvailable").checked = true;
  }

  updatePrepTimeModeHint();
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
  currentItemPrepTimeIsManual = false;
  hideAiImageStatusBanner();
};

window.onManualItemImageInput = function() {
  hideAiImageStatusBanner();
  updateItemModalImagePreview();
};

window.updateItemModalImagePreview = function() {
  const url = (document.getElementById("itemModalImage")?.value || "").trim();
  const preview = document.getElementById("itemModalImagePreview");
  if (!preview) return;
  if (!url) {
    preview.innerHTML = `<div style="display:flex; flex-direction:column; align-items:center; justify-content:center; width:100%; height:100%; color:#a78bfa; gap:2px; text-align:center; padding:4px;" title="سيتم اختيار صورة مطابقة من الأرشيف أو توليد صورة بالـ AI تلقائياً عند الحفظ"><i class="fa-solid fa-wand-magic-sparkles" style="font-size:1.15rem;"></i><span style="font-size:0.55rem; color:#cbd5e1; font-weight:700;">تلقائي AI</span></div>`;
    return;
  }
  const resolvedSrc = typeof resolveAdminImagePreviewSrc === "function" ? resolveAdminImagePreviewSrc(url) : url;
  preview.innerHTML = `<img src="${resolvedSrc}" style="width:100%; height:100%; object-fit:cover; border-radius:inherit;" onerror="this.src='https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=200&q=80';">`;
};

let isSavingItemModal = false;

window.saveItemModal = async function() {
  if (isSavingItemModal) return;

  const nameAr = getInputValue("itemModalNameAr").trim();
  let nameEn = getInputValue("itemModalNameEn").trim();
  let id = getInputValue("itemModalId").trim();
  const category = getInputValue("modalItemCategory") || "all";
  const calories = parseInt(getInputValue("itemModalCalories")) || 0;
  let prepTime = getInputValue("itemModalPrepTime").trim();
  let image = getInputValue("itemModalImage").trim();
  const description = getInputValue("itemModalDescription").trim();
  const isAvailable = document.getElementById("itemModalAvailable").checked;
  const isWeight = Boolean(document.getElementById("itemModalIsWeight")?.checked);
  const hasSizes = !isWeight && document.getElementById("itemModalHasSizes").checked;

  if (!nameAr) {
    showToast("يرجى كتابة اسم الصنف بالعربية", "error");
    return;
  }

  // الاسم الإنجليزي: لو فارغ يُولّد تلقائياً بالـ AI، ولو مكتوب يدوياً يُحمى
  let isManualNameEn = Boolean(nameEn && currentItemNameEnIsManual);
  if (!nameEn) {
    nameEn = aiTranslateDishName(nameAr);
    isManualNameEn = false;
    setInputValue("itemModalNameEn", nameEn);
  }

  let finalPrice = 0;
  let finalSizes = [];
  let weightFields = {};

  if (isWeight) {
    const pricePerKg = parseFloat(getInputValue("itemModalPricePerKg")) || 0;
    if (pricePerKg <= 0) {
      showToast("يرجى إدخال سعر صحيح للكيلو", "error");
      return;
    }
    const defaultWeight = parseFloat(getInputValue("itemModalDefaultWeight")) || 0.5;
    const weightStep = parseFloat(getInputValue("itemModalWeightStep")) || 0.25;
    let weightPresets = String(getInputValue("itemModalWeightPresets") || "")
      .split(/[,،\s]+/).map(v => parseFloat(v)).filter(v => v > 0 && v <= 50);
    if (!weightPresets.length) weightPresets = [0.25, 0.5, 0.75, 1];
    weightPresets = Array.from(new Set(weightPresets)).sort((a, b) => a - b);
    finalPrice = pricePerKg;
    weightFields = { pricingType: "weight", weightUnit: "kg", pricePerKg, defaultWeight, weightStep, weightPresets };
  } else if (hasSizes) {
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

  const catObj = (appConfig.categories || []).find(c => c.id === category);
  const categoryName = catObj ? catObj.name : "";
  const activeFolder = typeof getActiveImageFolder === "function" ? getActiveImageFolder() : "default-menu";

  const saveBtn = document.getElementById("saveItemModalBtn");
  const originalSaveHtml = saveBtn ? saveBtn.innerHTML : "";
  let imageResolutionSource = "manual";
  let imageResolutionNotice = "";
  let prepTimeNotice = "";
  let isManualPrepTime = Boolean(prepTime && currentItemPrepTimeIsManual);

  isSavingItemModal = true;
  try {
    // 1. تقدير وقت التجهيز تلقائياً بالـ AI عند تركه فارغاً
    if (!prepTime) {
      const est = estimatePrepTimeWithAI({
        nameAr,
        nameEn,
        categoryName,
        description,
        hasSizes,
        sizes: finalSizes
      });
      prepTime = est.prepTime;
      isManualPrepTime = false;
      setInputValue("itemModalPrepTime", prepTime);
      prepTimeNotice = `⏱️ قدّر الـ AI وقت التجهيز تلقائياً: ${prepTime}`;
    }

    // 2. فحص سجل صور قسم المطعم الحالي أولاً، ثم باقي الأرشيف، ثم التوليد التلقائي بالـ AI
    if (!image) {
      if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> <span>جاري مطابقة الأرشيف / الـ AI...</span>`;
      }
      const resolved = await resolveSmartItemImage({
        nameAr,
        nameEn,
        categoryId: category,
        categoryName,
        description,
        forceGenerate: false
      });
      image = resolved.url;
      imageResolutionSource = resolved.source;
      setInputValue("itemModalImage", image);
      updateItemModalImagePreview();

      if (resolved.source === "archive") {
        const scopeTxt = resolved.matchScope === "active-folder"
          ? `من قسم المطعم (pic/${resolved.folder || activeFolder}/)`
          : `من الأرشيف العام (${resolved.folder || "مشترك"})`;
        imageResolutionNotice = `🖼️ تم اختيار صورة مطابقة ${scopeTxt}: "${resolved.matchTitle}" (تطابق ${resolved.confidence}%)`;
      } else {
        imageResolutionNotice = `✨ تم توليد صورة جديدة بالـ AI وحفظها في قسم pic/${activeFolder}/ وسجل الصور!`;
      }
    }

    const tags = [];
    if (document.getElementById("tagBestseller").checked) tags.push("bestseller");
    if (document.getElementById("tagSpicy").checked) tags.push("spicy");
    if (document.getElementById("tagFamily").checked) tags.push("family");
    if (document.getElementById("tagNew").checked) tags.push("new");

    if (!appConfig.menuItems) appConfig.menuItems = [];

    const originalPriceRaw = parseFloat(getInputValue("itemModalOriginalPrice")) || 0;
    const originalPrice = originalPriceRaw > finalPrice ? originalPriceRaw : 0;
    const addonsRaw = getInputValue("itemModalAddons").trim();
    const addons = addonsRaw
      ? addonsRaw.split(/[|،\n]+/).map(part => {
          const m = part.trim().match(/^(.+?)[:：]\s*(\d+(?:\.\d+)?)$/);
          return m ? { name: m[1].trim(), price: Number(m[2]) } : { name: part.trim(), price: 0 };
        }).filter(a => a.name)
      : [];

    const itemObj = {
      id,
      name: nameAr,
      nameEn,
      isManualNameEn,
      category,
      price: finalPrice,
      ...(originalPrice ? { originalPrice } : {}),
      ...(addons.length ? { addons } : {}),
      pricingType: isWeight ? "weight" : "unit",
      ...weightFields,
      hasSizes: hasSizes,
      sizes: finalSizes,
      calories,
      prepTime,
      isManualPrepTime,
      image,
      description,
      tags,
      isAvailable
    };

    const isEditing = Boolean(editingItemId);
    if (isEditing) {
      const index = appConfig.menuItems.findIndex(i => i.id === editingItemId);
      if (index !== -1) {
        appConfig.menuItems[index] = itemObj;
      }
    } else {
      appConfig.menuItems.push(itemObj);
    }

    // تسجيل/تحديث الصورة في سجل الصور المحفوظة مرتبطة بقسم المطعم النشط
    if (image) {
      recordImageInHistory(image, nameAr, {
        folder: activeFolder,
        path: image,
        category,
        categoryName,
        keywords: extractSearchKeywords(`${nameAr} ${nameEn} ${categoryName} ${description}`),
        source: imageResolutionSource === "ai-generated" ? "ai-generated" : (imageResolutionSource === "archive" ? "archive" : "menu")
      });
    }

    closeItemModal();
    saveAllChangesLive(true);
    createAutoBackup(`${isEditing ? "تعديل" : "إضافة"} صنف: ${nameAr}`, true);
    renderItemsTab();
    renderCategoriesTab();
    renderMediaGalleryTab();

    // عرض الإشعارات الواضحة للمستخدم
    showToast(isEditing ? `تم تعديل وجبة "${nameAr}" بنجاح!` : `تمت إضافة وجبة "${nameAr}" إلى القائمة!`, "success");
    if (imageResolutionNotice) showToast(imageResolutionNotice, "info", 5500);
    if (prepTimeNotice) showToast(prepTimeNotice, "info", 4500);
  } finally {
    isSavingItemModal = false;
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.innerHTML = originalSaveHtml;
    }
  }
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
// 10. إدارة الصور الذكية بالـ AI وأرشيف الوسائط وتقدير وقت التجهيز
//     (Smart Image History Reuse-First + AI Generation + AI Prep-Time Engine)
// ==========================================================================

// قاموس المفاهيم الغذائية ثنائي اللغة (عربي / إنجليزي) لمطابقة الأرشيف وتوليد أوصاف احترافية وتقدير وقت التجهيز
const FOOD_SEMANTIC_CONCEPTS = [
  // المشويات واللحوم
  { id: "kofta", terms: ["كفته", "كفتة", "kofta", "kabab kofta", "سيخ كفته"], en: "charcoal grilled Egyptian beef kofta skewers with parsley and grilled tomatoes", prepMin: 20, prepMax: 25, icon: "🍢" },
  { id: "kebab", terms: ["كباب", "كباب لحم", "كباب ضاني", "kebab", "lamb kebab", "meat cubes"], en: "charcoal grilled lamb and beef kebab cubes on skewers with grilled onions", prepMin: 20, prepMax: 28, icon: "🥩" },
  { id: "shish_tawook", terms: ["شيش طاووق", "شيش", "طاووق", "shish", "tawook", "tawouk"], en: "charcoal grilled shish tawook marinated chicken skewers with bell peppers and garlic sauce", prepMin: 18, prepMax: 25, icon: "🍗" },
  { id: "tarb", terms: ["طرب", "tarb"], en: "traditional Egyptian grilled tarb lamb kofta wrapped in caul fat on charcoal", prepMin: 20, prepMax: 25, icon: "🔥" },
  { id: "ribs", terms: ["ريش", "ريش ضاني", "ريش بتلو", "ribs", "lamb chops", "chops"], en: "charcoal grilled tender lamb chops ribs seasoned with Middle Eastern herbs", prepMin: 22, prepMax: 30, icon: "🍖" },
  { id: "grilled_chicken", terms: ["فراخ مشويه", "دجاج مشوي", "فراخ شيش", "فراخ على الفحم", "فراخ فحم", "نص فرخه", "ربع فرخه", "فرخه مشويه", "grilled chicken", "charcoal chicken"], en: "golden charcoal grilled whole chicken with smoky grill marks and spiced rice", prepMin: 20, prepMax: 28, icon: "🍗" },
  { id: "mixed_grill", terms: ["مشكل مشويات", "ميكس جريل", "مكس جريل", "صينيه مشويات", "سرفيس مشويات", "مشويات مشكله", "mixed grill", "mix grill", "grill platter"], en: "lavish Middle Eastern mixed grill platter with kofta, kebab, shish tawook and lamb chops", prepMin: 25, prepMax: 35, icon: "🔥" },
  { id: "sausage", terms: ["سجق", "سجق بلدي", "سجق شرقي", "sausage", "sujuk", "sojouk"], en: "sizzling Egyptian oriental spiced beef sausage with peppers and tomatoes", prepMin: 15, prepMax: 20, icon: "🌭" },
  { id: "liver", terms: ["كبده", "كبدة", "كبده اسكندراني", "liver", "alexandrian liver"], en: "Egyptian Alexandrian pan-seared spiced beef liver with green chili and lemon", prepMin: 12, prepMax: 18, icon: "🥘" },
  { id: "hawawshi", terms: ["حواوشي", "hawawshi", "hawawshy"], en: "crispy baked Egyptian hawawshi pita stuffed with spiced minced beef and herbs", prepMin: 15, prepMax: 20, icon: "🫓" },
  { id: "steak", terms: ["ستيك", "ريب اي", "فيليه", "بيكاتا", "steak", "ribeye", "fillet", "piccata", "beef tenderloin"], en: "juicy seared gourmet beef steak with herb butter and grilled vegetables", prepMin: 18, prepMax: 25, icon: "🥩" },

  // الطواجن والأكلات الشرقية
  { id: "fatta", terms: ["فته", "فتة", "فته شاورما", "فته لحمه", "فته كوارع", "فته موزه", "fatta", "fatteh"], en: "authentic Egyptian fatta layered with crispy bread, white rice, garlic tomato sauce and tender meat", prepMin: 20, prepMax: 28, icon: "🍲" },
  { id: "tagine", terms: ["طاجن", "طواجن", "عكاوي", "موزه", "باميه", "ورقه لحمه", "تورلي", "tagine", "casserole", "oxtail", "okra"], en: "bubbling clay pot Egyptian oven tagine with slow-braised tender meat and rich tomato sauce", prepMin: 25, prepMax: 35, icon: "🍲" },
  { id: "molokhia", terms: ["ملوخيه", "ملوخية", "molokhia", "mulukhiyah"], en: "traditional Egyptian green molokhia soup served hot in clay bowl with garlic coriander topping", prepMin: 15, prepMax: 20, icon: "🍵" },
  { id: "mahshi", terms: ["محشي", "ورق عنب", "كرنب", "كوسه", "باذنجان", "فلفل محشي", "ممبار", "mahshi", "vine leaves", "stuffed grape leaves", "mombar"], en: "traditional Egyptian stuffed vine leaves and vegetables mahshi platter with lemon slices", prepMin: 20, prepMax: 30, icon: "🌿" },
  { id: "pigeon", terms: ["حمام", "حمام محشي", "حمام مشوي", "pigeon", "stuffed pigeon", "hamam"], en: "golden roasted Egyptian stuffed pigeon with spiced freekeh and rice", prepMin: 25, prepMax: 35, icon: "🍗" },
  { id: "duck", terms: ["بط", "بط محشي", "duck", "roasted duck"], en: "crispy golden oven roasted duck served over spiced oriental rice", prepMin: 30, prepMax: 40, icon: "🍗" },
  { id: "rice", terms: ["ارز", "رز", "ريزو", "كبسه", "مندي", "بسمتي", "معمر", "ارز بالخلطه", "rice", "rizo", "kabsa", "mandi", "biryani"], en: "fragrant spiced basmati rice platter topped with roasted nuts and herbs", prepMin: 12, prepMax: 18, icon: "🍚" },

  // الوجبات السريعة والساندوتشات والغربي
  { id: "zinger", terms: ["زنجر", "zinger", "كرانشي", "crunchy"], en: "crispy golden spicy zinger fried chicken burger with melted cheddar cheese and lettuce", prepMin: 12, prepMax: 15, icon: "🍔" },
  { id: "burger", terms: ["برجر", "بيف برجر", "تشيز برجر", "سماش", "burger", "cheeseburger", "smash"], en: "juicy gourmet grilled beef burger with melted cheddar, caramelized onions and brioche bun", prepMin: 12, prepMax: 16, icon: "🍔" },
  { id: "fried_chicken", terms: ["بروستد", "فرايد تشيكن", "كرسبي", "استربس", "تندر", "نجتس", "بانيه", "اسكالوب", "broasted", "fried chicken", "crispy", "strips", "tenders", "nuggets", "pane"], en: "crispy golden fried chicken strips and broasted chicken meal with dipping sauces", prepMin: 14, prepMax: 18, icon: "🍗" },
  { id: "shawarma", terms: ["شاورما", "shawarma", "شاورمه"], en: "sliced Middle Eastern grilled shawarma wrap with garlic sauce and pickles", prepMin: 10, prepMax: 15, icon: "🌯" },
  { id: "pizza", terms: ["بيتزا", "مارجريتا", "بيبروني", "سي فود", "pizza", "margherita", "pepperoni"], en: "artisan stone-baked gourmet pizza with bubbling melted mozzarella and fresh basil", prepMin: 15, prepMax: 22, icon: "🍕" },
  { id: "pasta", terms: ["باستا", "مكرونه", "مكرونة", "نجرسكو", "الفريدو", "بشاميل", "لازانيا", "اسباجتي", "بيني", "فيتوتشيني", "pasta", "negresco", "alfredo", "lasagna", "spaghetti", "penne", "fettuccine", "macaroni"], en: "creamy gourmet Italian pasta dish topped with parmesan and fresh herbs", prepMin: 15, prepMax: 20, icon: "🍝" },
  { id: "crepe", terms: ["كريب", "crepe", "كريب دجاج", "كريب لحم"], en: "golden folded savory crepe stuffed with crispy chicken, melted cheese and sauces", prepMin: 12, prepMax: 15, icon: "🌮" },
  { id: "fajita", terms: ["فاهيتا", "كاساديا", "تشيكن جريل", "كوردون بلو", "fajita", "quesadilla", "cordon bleu"], en: "sizzling grilled chicken fajita with colorful bell peppers and melted cheese", prepMin: 15, prepMax: 20, icon: "🥘" },
  { id: "hotdog", terms: ["هوت دوج", "هوتدوج", "فرانكفورتر", "hotdog", "hot dog"], en: "gourmet grilled hot dog sandwich with mustard, ketchup and crispy onions", prepMin: 8, prepMax: 12, icon: "🌭" },
  { id: "sandwich", terms: ["ساندوتش", "ساندويتش", "سندوتش", "كيزر", "فرنساوي", "تورتيلا", "sandwich", "wrap", "sub", "tortilla"], en: "freshly toasted restaurant gourmet sandwich stuffed with tender fillings and crisp lettuce", prepMin: 10, prepMax: 15, icon: "🥪" },
  { id: "seafood", terms: ["سمك", "جمبري", "كاليماري", "سبيط", "سلمون", "تونه", "مأكولات بحريه", "فيليه سمك", "fish", "shrimp", "prawns", "calamari", "salmon", "seafood"], en: "gourmet grilled seafood platter with succulent shrimp and fresh lemon herbs", prepMin: 18, prepMax: 25, icon: "🦐" },
  { id: "sushi", terms: ["سوشي", "ماكي", "ساشيمي", "نيجيري", "نودلز", "رامن", "sushi", "maki", "sashimi", "ramen", "noodles"], en: "fresh artisanal Japanese sushi rolls platter with salmon, avocado, soy sauce and ginger", prepMin: 15, prepMax: 20, icon: "🍣" },

  // المقبلات والسلطات والشوربات
  { id: "fries", terms: ["بطاطس", "فرايز", "ودجز", "شيبسي", "بطاطس بالجبنه", "fries", "french fries", "wedges", "chips"], en: "crispy golden seasoned French fries served with creamy dipping sauce", prepMin: 8, prepMax: 12, icon: "🍟" },
  { id: "appetizer", terms: ["سمبوسك", "كبيبه", "كبة", "مقبلات", "حلقات بصل", "موتزاريلا ستيكس", "اصابع جبنه", "samosa", "sambousek", "kibbeh", "onion rings", "mozzarella sticks", "appetizer"], en: "crispy golden Middle Eastern appetizers platter with samosa and kibbeh", prepMin: 10, prepMax: 14, icon: "🥟" },
  { id: "salad", terms: ["سلطه", "سلطة", "سيزر", "تبوله", "فتوش", "كول سلو", "طحينه", "ثوميه", "بابا غنوج", "حمص", "مخلل", "salad", "caesar", "tabbouleh", "fattoush", "coleslaw", "tahini", "hummus"], en: "vibrant fresh gourmet restaurant salad bowl with crisp greens and dressing", prepMin: 5, prepMax: 8, icon: "🥗" },
  { id: "soup", terms: ["شوربه", "شوربة", "لسان عصفور", "كريمه", "مشروم", "عدس", "soup", "orzo", "cream soup", "lentil soup"], en: "steaming hot gourmet restaurant soup served in ceramic bowl with toasted croutons", prepMin: 8, prepMax: 12, icon: "🥣" },
  { id: "kids_meal", terms: ["اطفال", "أطفال", "كيدز", "kids", "happy meal"], en: "colorful appetizing kids restaurant meal box with crispy nuggets and golden fries", prepMin: 10, prepMax: 14, icon: "🧸" },

  // الحلويات والمشروبات
  { id: "molten_cake", terms: ["مولتن", "كيك", "تشيز كيك", "براونيز", "تارت", "تيراميسو", "جاتوه", "molten", "cake", "cheesecake", "brownie", "tiramisu"], en: "decadent warm chocolate molten lava cake with vanilla ice cream scoop", prepMin: 8, prepMax: 12, icon: "🍰" },
  { id: "waffle", terms: ["وافل", "بان كيك", "دوناتس", "waffle", "pancake", "donuts"], en: "crispy Belgian waffle drizzled with rich melted chocolate and fresh berries", prepMin: 8, prepMax: 12, icon: "🧇" },
  { id: "oriental_sweet", terms: ["ام علي", "أم علي", "كنافه", "كنافة", "بسبوسه", "بقلاوه", "رز بلبن", "مهلبيه", "حلويات شرقيه", "om ali", "kunafa", "basbousa", "baklava", "rice pudding"], en: "traditional Egyptian oriental dessert kunafa and om ali topped with pistachios and cream", prepMin: 8, prepMax: 14, icon: "🍮" },
  { id: "ice_cream", terms: ["ايس كريم", "آيس كريم", "جيلاتو", "صنداي", "ميلك شيك", "ice cream", "gelato", "sundae", "milkshake"], en: "creamy gourmet ice cream scoops in glass bowl with chocolate drizzle", prepMin: 4, prepMax: 7, icon: "🍨" },
  { id: "juice", terms: ["عصير", "فريش", "مانجو", "فراوله", "جوافه", "برتقال", "ليمون", "سموزي", "موهيتو", "كوكتيل", "juice", "smoothie", "mojito", "mango", "strawberry", "orange", "lemon"], en: "refreshing freshly squeezed tropical fruit juice glass with ice and mint garnish", prepMin: 5, prepMax: 7, icon: "🍹" },
  { id: "coffee", terms: ["قهوه", "قهوة", "لاتيه", "كابتشينو", "اسبريسو", "موكا", "نسكافيه", "شاي", "ينسون", "سحلب", "هوت شوكليت", "coffee", "latte", "cappuccino", "espresso", "mocha", "tea", "hot chocolate"], en: "barista crafted hot specialty coffee latte with delicate foam art in ceramic cup", prepMin: 5, prepMax: 7, icon: "☕" },
  { id: "soda", terms: ["بيبسي", "كوكاكولا", "كولا", "سفن", "سبرايت", "ميرندا", "فانتا", "صودا", "مياه", "ماء", "كانز", "مشروب غازي", "pepsi", "cola", "coca", "7up", "sprite", "soda", "water", "soft drink"], en: "chilled sparkling soft drink glass with ice cubes and fresh lemon slice", prepMin: 3, prepMax: 5, icon: "🥤" }
];

const STOP_WORDS_AR_EN = new Set([
  "وجبه", "وجبة", "طبق", "صنف", "طلب", "كبير", "كبيره", "صغير", "صغيره", "وسط", "متوسط",
  "ربع", "نصف", "نص", "كيلو", "سوبر", "اكسترا", "اضافه", "جديد", "حار", "بارد", "خاص",
  "مميز", "بلدي", "عادي", "كومبو", "دبل", "سنجل", "عائلي", "عائليه", "مع", "من", "في",
  "علي", "على", "او", "بال", "و", "ال", "طازه", "طازج", "ممتاز", "ملكي", "جامبو",
  "meal", "dish", "plate", "special", "super", "large", "small", "medium", "regular",
  "combo", "double", "single", "extra", "new", "hot", "cold", "spicy", "with", "and",
  "the", "of", "fresh", "royal", "king", "family", "classic", "original"
]);

function normalizeTextForAiMatch(str) {
  if (!str) return "";
  return String(str)
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "") // إزالة التشكيل والتطويل
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/[^a-z0-9\u0621-\u064A\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractSearchKeywords(text) {
  const norm = normalizeTextForAiMatch(text);
  if (!norm) return [];
  const rawTokens = norm.split(" ").filter(Boolean);
  const tokens = new Set();
  rawTokens.forEach((tok) => {
    const clean = tok.startsWith("ال") && tok.length >= 4 ? tok.slice(2) : tok;
    if (clean.length >= 2 && !STOP_WORDS_AR_EN.has(clean) && !STOP_WORDS_AR_EN.has(tok)) {
      tokens.add(clean);
    }
  });
  return Array.from(tokens);
}

function detectFoodConcepts(text) {
  const norm = normalizeTextForAiMatch(text);
  if (!norm) return [];
  const rawTokens = new Set(norm.split(" ").filter(Boolean));
  const tokens = new Set(extractSearchKeywords(norm));
  const matched = [];

  FOOD_SEMANTIC_CONCEPTS.forEach((concept) => {
    let hit = false;
    for (const term of concept.terms) {
      const nTerm = normalizeTextForAiMatch(term);
      if (!nTerm) continue;
      if (nTerm.includes(" ")) {
        if (norm.includes(nTerm)) { hit = true; break; }
      } else {
        const stripped = nTerm.startsWith("ال") && nTerm.length >= 4 ? nTerm.slice(2) : nTerm;
        const isAscii = /^[a-z0-9]+$/.test(stripped);
        if (tokens.has(stripped) || tokens.has(nTerm) || rawTokens.has(nTerm)) {
          hit = true;
          break;
        }
        // تطابق جزئي آمن للجذور العربية الطويلة فقط (>= 5 حروف) لتفادي التطابق العرضي داخل كلمات إنجليزية مختلفة مثل pane داخل japanese
        if (!isAscii && stripped.length >= 5 && norm.includes(stripped)) {
          hit = true;
          break;
        }
      }
    }
    if (hit) matched.push(concept);
  });

  return matched;
}

// --------------------------------------------------------------------------
// 0) نظام أقسام/مجلدات الصور لكل مطعم وعميل (Per-Restaurant Image Folders: pic/<folder>/)
// --------------------------------------------------------------------------
let activeGalleryFilterFolder = "__active__"; // "__active__" | "__all__" | "<folderSlug>"

function slugifyImageFolder(raw) {
  if (!raw) return "";
  const arMap = {
    "ا": "a", "أ": "a", "إ": "e", "آ": "a", "ب": "b", "ت": "t", "ث": "th",
    "ج": "g", "ح": "h", "خ": "kh", "د": "d", "ذ": "z", "ر": "r", "ز": "z",
    "س": "s", "ش": "sh", "ص": "s", "ض": "d", "ط": "t", "ظ": "z", "ع": "a",
    "غ": "gh", "ف": "f", "ق": "q", "ك": "k", "ل": "l", "م": "m", "ن": "n",
    "ه": "h", "ة": "a", "و": "w", "ؤ": "w", "ي": "y", "ى": "a", "ئ": "y"
  };
  let str = String(raw).trim().toLowerCase()
    .replace(/^pic[\\/]+/i, "")
    .replace(/^مطعم\s+/i, "")
    .replace(/^restaurant\s+/i, "");

  let out = "";
  for (const ch of str) {
    if (/[a-z0-9]/.test(ch)) out += ch;
    else if (arMap[ch]) out += arMap[ch];
    else if (/[\s\-_\/\\]/.test(ch)) out += "-";
  }
  return out.replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
}

function suggestImageFolderName() {
  const r = (appConfig && appConfig.restaurant) ? appConfig.restaurant : {};
  const fromEn = slugifyImageFolder(r.nameEn || "");
  if (fromEn) return fromEn;
  const fromAr = slugifyImageFolder(r.name || "");
  if (fromAr) return fromAr;
  return "default-menu";
}

function getImageFoldersList() {
  let list = [];
  try {
    const raw = localStorage.getItem("bederpos_image_folders");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) list = parsed.map(slugifyImageFolder).filter(Boolean);
    }
  } catch (e) {}
  return Array.from(new Set(list));
}

function saveImageFoldersList(list) {
  const clean = Array.from(new Set((list || []).map(slugifyImageFolder).filter(Boolean)));
  try {
    localStorage.setItem("bederpos_image_folders", JSON.stringify(clean));
  } catch (e) {}
  return clean;
}

function ensureImageFolderRegistered(slug) {
  const clean = slugifyImageFolder(slug) || "default-menu";
  const list = getImageFoldersList();
  if (!list.includes(clean)) {
    list.unshift(clean);
    saveImageFoldersList(list);
  }
  return clean;
}

function getActiveImageFolder() {
  let folder = (appConfig && appConfig.restaurant && appConfig.restaurant.imageFolder)
    ? slugifyImageFolder(appConfig.restaurant.imageFolder)
    : "";
  if (!folder) {
    folder = suggestImageFolderName();
    if (appConfig && appConfig.restaurant) {
      appConfig.restaurant.imageFolder = folder;
    }
  }
  return ensureImageFolderRegistered(folder);
}

window.setActiveImageFolder = function(folderName, showFeedback = false) {
  const clean = slugifyImageFolder(folderName);
  if (!clean) {
    if (showFeedback) showToast("يرجى إدخال اسم قسم صور صالح (حروف إنجليزية أو عربية)", "error");
    return getActiveImageFolder();
  }
  if (!appConfig.restaurant) appConfig.restaurant = {};
  appConfig.restaurant.imageFolder = clean;
  ensureImageFolderRegistered(clean);
  activeGalleryFilterFolder = "__active__";

  setInputValue("genImageFolder", clean);
  renderImageFoldersUI();
  renderMediaGalleryTab();
  renderExportCode();
  saveAllChangesLive(true);

  if (showFeedback) {
    showToast(`📁 تم تفعيل قسم الصور الخاص بالمطعم: pic/${clean}/`, "success");
  }
  return clean;
};

window.createImageFolder = function() {
  const input = document.getElementById("newImageFolderInput");
  const raw = input ? input.value.trim() : "";
  const clean = slugifyImageFolder(raw);
  if (!clean) {
    showToast("يرجى كتابة اسم قسم صور جديد أولاً (مثال: el-khal أو burger-house)", "error");
    if (input) input.focus();
    return null;
  }

  ensureImageFolderRegistered(clean);
  if (input) input.value = "";
  window.setActiveImageFolder(clean, false);

  // إنشاء المجلد الفرعي فعلياً داخل pic/<clean>/ إذا كان مجلد المشروع مربوطاً
  if (projectDirHandle) {
    projectDirHandle.getDirectoryHandle("pic", { create: true })
      .then(picDir => picDir.getDirectoryHandle(clean, { create: true }))
      .catch(() => {});
  }

  showToast(`✅ تم إنشاء وتفعيل قسم الصور الجديد: pic/${clean}/`, "success");
  return clean;
};

window.suggestImageFolderFromRestaurant = function(applyNow = true) {
  const suggested = suggestImageFolderName();
  const newInput = document.getElementById("newImageFolderInput");
  if (newInput) newInput.value = suggested;
  if (applyNow) {
    window.setActiveImageFolder(suggested, true);
  }
  return suggested;
};

function buildPicFileName(title, ext = "jpg") {
  const slug = slugifyImageFolder(title || "dish") || "dish";
  const stamp = Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 4);
  return `${slug.slice(0, 28)}_${stamp}.${ext}`;
}

function buildPicRelativePath(folderSlug, filename) {
  const folder = slugifyImageFolder(folderSlug) || getActiveImageFolder();
  return `pic/${folder}/${filename}`;
}

function saveLocalPicCache(picPath, dataUrl) {
  if (!picPath || !dataUrl || !dataUrl.startsWith("data:image")) return;
  try {
    const raw = localStorage.getItem("bederpos_local_pic_cache");
    const cache = raw ? JSON.parse(raw) : {};
    cache[picPath] = dataUrl;
    const keys = Object.keys(cache);
    if (keys.length > 45) {
      delete cache[keys[0]];
    }
    localStorage.setItem("bederpos_local_pic_cache", JSON.stringify(cache));
  } catch (e) {
    try {
      // في حالة امتلاء مساحة التخزين، نحتفظ بأحدث 15 صورة في الكاش المؤقت
      const raw = localStorage.getItem("bederpos_local_pic_cache");
      const cache = raw ? JSON.parse(raw) : {};
      const recent = Object.keys(cache).slice(-14);
      const slim = {};
      recent.forEach(k => { slim[k] = cache[k]; });
      slim[picPath] = dataUrl;
      localStorage.setItem("bederpos_local_pic_cache", JSON.stringify(slim));
    } catch (e2) {}
  }
}

function getLocalPicCache(picPath) {
  if (!picPath) return "";
  try {
    const raw = localStorage.getItem("bederpos_local_pic_cache");
    if (raw) {
      const cache = JSON.parse(raw);
      if (cache && cache[picPath]) return cache[picPath];
    }
  } catch (e) {}
  const hist = getImageHistoryList();
  const hit = hist.find(h => h && (h.url === picPath || h.path === picPath) && h.previewDataUrl);
  return hit ? hit.previewDataUrl : "";
}

function resolveAdminImagePreviewSrc(rawSrc) {
  const src = (rawSrc || "").trim();
  if (!src) return "";
  if (src.startsWith("pic/")) {
    const cached = getLocalPicCache(src);
    if (cached) return cached;
  }
  return src;
}

function dataUrlToBlob(dataUrl) {
  const parts = String(dataUrl || "").split(",");
  if (parts.length < 2) return null;
  const mimeMatch = parts[0].match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : "image/jpeg";
  const binStr = atob(parts[1]);
  const arr = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) arr[i] = binStr.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

async function writeBlobFileToDir(rootDir, pathParts, blob) {
  let currentDir = rootDir;
  for (let i = 0; i < pathParts.length - 1; i++) {
    currentDir = await currentDir.getDirectoryHandle(pathParts[i], { create: true });
  }
  const fileHandle = await currentDir.getFileHandle(pathParts[pathParts.length - 1], { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(blob);
  await writable.close();
}

async function persistImageToFolderDiskIfLinked(picPath, dataUrl) {
  if (!projectDirHandle || !picPath || !picPath.startsWith("pic/") || !dataUrl || !dataUrl.startsWith("data:image")) {
    return false;
  }
  try {
    const blob = dataUrlToBlob(dataUrl);
    if (!blob) return false;
    const parts = picPath.split("/").filter(Boolean);
    await writeBlobFileToDir(projectDirHandle, parts, blob);
    return true;
  } catch (e) {
    console.warn("تعذرت كتابة الصورة على القرص داخل مجلد pic/:", e);
    return false;
  }
}

function getImageHistoryList() {
  try {
    const raw = localStorage.getItem("bederpos_image_history");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {}
  return [];
}

function saveImageHistoryList(list) {
  let trimmed = Array.isArray(list) ? list.slice(0, 150) : [];
  try {
    localStorage.setItem("bederpos_image_history", JSON.stringify(trimmed));
  } catch (err) {
    try {
      trimmed = trimmed.slice(0, 60).map(item => {
        if (item && item.previewDataUrl && item.previewDataUrl.length > 90000) {
          const copy = { ...item };
          delete copy.previewDataUrl;
          return copy;
        }
        return item;
      });
      localStorage.setItem("bederpos_image_history", JSON.stringify(trimmed));
    } catch (e2) {
      console.warn("تعذر حفظ كامل سجل الصور بسبب مساحة التخزين:", e2);
    }
  }
}

function inferFolderFromPath(url, fallbackFolder) {
  if (url && typeof url === "string") {
    const m = url.match(/^pic\/([^\/]+)\//i);
    if (m && m[1]) return slugifyImageFolder(m[1]);
  }
  return fallbackFolder || getActiveImageFolder();
}

function seedImageHistory() {
  const activeFolder = getActiveImageFolder();
  // 1. فهرسة صور أصناف وأقسام المنيو الحالي تلقائياً داخل قسم المطعم النشط
  syncMenuImagesIntoHistory(false);
  const history = getImageHistoryList();
  const specificCount = history.filter(h => h && !h.isGenericPlaceholder).length;

  // 2. إذا كان السجل لا يحتوي على صور مخصصة كافية بعد، نضيف عينات غذائية متنوعة داخل الأرشيف المشترك (_shared)
  if (specificCount < 3) {
    const defaultImages = [
      { id: "img_seed_1", folder: "_shared", title: "سوبر زنجر كينج", categoryName: "ساندوتشات", keywords: ["زنجر", "برجر", "ساندوتش", "دجاج"], source: "archive", url: "https://images.unsplash.com/photo-1625813506062-0aeb1d7a094b?auto=format&fit=crop&w=800&q=80" },
      { id: "img_seed_2", folder: "_shared", title: "وجبة دجاج بروستد", categoryName: "وجبات", keywords: ["بروستد", "كرسبي", "دجاج", "فراخ"], source: "archive", url: "https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=800&q=80" },
      { id: "img_seed_3", folder: "_shared", title: "أرز ريزو بالدجاج", categoryName: "أرز", keywords: ["ارز", "رز", "ريزو", "دجاج"], source: "archive", url: "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=800&q=80" },
      { id: "img_seed_4", folder: "_shared", title: "مولتن كيك شوكولاتة", categoryName: "حلويات", keywords: ["مولتن", "كيك", "حلويات", "شوكولاته"], source: "archive", url: "https://images.unsplash.com/photo-1606890737304-57a1ca8a5b62?auto=format&fit=crop&w=800&q=80" },
      { id: "img_seed_5", folder: "_shared", title: "مشروبات وصودا باردة", categoryName: "مشروبات", keywords: ["مشروبات", "صودا", "بيبسي", "كولا"], source: "archive", url: "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=800&q=80" },
      { id: "img_seed_6", folder: "_shared", title: "مشويات مشكلة على الفحم", categoryName: "مشويات", keywords: ["مشويات", "كفتة", "كباب", "فحم"], source: "archive", url: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=80" }
    ];
    const existingUrls = new Set(history.map(h => h.url));
    let changed = false;
    defaultImages.forEach(img => {
      if (!existingUrls.has(img.url)) {
        history.push(img);
        existingUrls.add(img.url);
        changed = true;
      }
    });
    if (changed) saveImageHistoryList(history);
  }
  ensureImageFolderRegistered(activeFolder);
}

// فهرسة جميع صور المنيو الحالي (أصناف وأقسام) داخل قسم المطعم النشط في سجل الصور
window.syncMenuImagesIntoHistory = function(showFeedback = false) {
  if (!appConfig) return 0;
  const activeFolder = getActiveImageFolder();
  const history = getImageHistoryList();
  const byUrlAndFolder = new Map();
  history.forEach((entry) => {
    if (entry && entry.url) {
      if (!entry.folder) entry.folder = inferFolderFromPath(entry.url, activeFolder);
      byUrlAndFolder.set(`${entry.folder}::${entry.url}`, entry);
      if (entry.folder !== "_shared") ensureImageFolderRegistered(entry.folder);
    }
  });

  const catNameById = {};
  (appConfig.categories || []).forEach((c) => {
    if (c && c.id) catNameById[c.id] = c.name || "";
  });

  // كشف الصور الافتراضية العامة المكررة عبر 3 أقسام مختلفة أو أكثر لمنع تلوث الكلمات المفتاحية والمطابقة الخاطئة
  const urlCategoriesMap = new Map();
  (appConfig.menuItems || []).forEach((item) => {
    const url = (item && item.image ? String(item.image).trim() : "");
    if (!url) return;
    if (!urlCategoriesMap.has(url)) urlCategoriesMap.set(url, new Set());
    urlCategoriesMap.get(url).add(item.category || "all");
  });

  let addedCount = 0;

  (appConfig.menuItems || []).forEach((item, idx) => {
    const url = (item && item.image ? String(item.image).trim() : "");
    if (!url) return;
    const itemFolder = inferFolderFromPath(url, activeFolder);
    const key = `${itemFolder}::${url}`;
    const catName = catNameById[item.category] || "";
    const isGenericMultiCat = (urlCategoriesMap.get(url)?.size || 0) >= 3;
    const kws = isGenericMultiCat
      ? []
      : extractSearchKeywords(`${item.name || ""} ${item.nameEn || ""} ${catName} ${item.description || ""}`);

    if (byUrlAndFolder.has(key)) {
      const existing = byUrlAndFolder.get(key);
      if (isGenericMultiCat && existing.source !== "ai-generated" && existing.source !== "uploaded") {
        existing.isGenericPlaceholder = true;
      } else if (!existing.isGenericPlaceholder) {
        const mergedKw = new Set([...(existing.keywords || []), ...kws]);
        existing.keywords = Array.from(mergedKw);
        if (item.name && existing.title && !existing.title.includes(item.name)) {
          existing.altTitles = Array.from(new Set([...(existing.altTitles || []), item.name]));
        }
        if (!existing.category && item.category) existing.category = item.category;
        if (!existing.categoryName && catName) existing.categoryName = catName;
      }
    } else {
      const newEntry = {
        id: `img_menu_${Date.now()}_${idx}`,
        folder: itemFolder,
        path: url,
        title: isGenericMultiCat ? "صورة افتراضية عامة للمنيو" : (item.name || "صورة صنف"),
        url,
        category: isGenericMultiCat ? "" : (item.category || ""),
        categoryName: isGenericMultiCat ? "" : catName,
        keywords: kws,
        isGenericPlaceholder: isGenericMultiCat,
        source: "menu",
        date: new Date().toLocaleDateString("ar-EG")
      };
      history.push(newEntry);
      byUrlAndFolder.set(key, newEntry);
      addedCount++;
    }
  });

  (appConfig.categories || []).forEach((cat, idx) => {
    const url = (cat && cat.image ? String(cat.image).trim() : "");
    if (!url || cat.id === "all") return;
    const catFolder = inferFolderFromPath(url, activeFolder);
    const key = `${catFolder}::${url}`;
    const kws = extractSearchKeywords(cat.name || "");
    if (!byUrlAndFolder.has(key)) {
      const newEntry = {
        id: `img_cat_${Date.now()}_${idx}`,
        folder: catFolder,
        path: url,
        title: `قسم ${cat.name}`,
        url,
        category: cat.id,
        categoryName: cat.name || "",
        keywords: kws,
        source: "menu",
        date: new Date().toLocaleDateString("ar-EG")
      };
      history.push(newEntry);
      byUrlAndFolder.set(key, newEntry);
      addedCount++;
    }
  });

  saveImageHistoryList(history);
  if (showFeedback) {
    renderImageFoldersUI();
    renderMediaGalleryTab();
    showToast(
      addedCount > 0
        ? `✅ تمت فهرسة ${addedCount} صورة جديدة داخل قسم pic/${activeFolder}/ (الإجمالي: ${history.length} صورة).`
        : `✅ جميع صور المنيو مفهرسة ومحدّثة بالفعل في قسم pic/${activeFolder}/ (${history.length} صورة).`,
      "success"
    );
  }
  return addedCount;
};

function recordImageInHistory(url, title = "صورة وجبة", meta = {}) {
  const cleanUrl = (url || "").trim();
  if (!cleanUrl) return;
  const folder = meta.folder ? slugifyImageFolder(meta.folder) : inferFolderFromPath(cleanUrl, getActiveImageFolder());
  if (folder && folder !== "_shared") ensureImageFolderRegistered(folder);

  const history = getImageHistoryList();
  const extraKeywords = Array.isArray(meta.keywords) ? meta.keywords : extractSearchKeywords(`${title} ${meta.categoryName || ""}`);

  const existing = history.find(item => item.url === cleanUrl && (item.folder || folder) === folder);
  if (existing) {
    existing.folder = folder;
    if (meta.path) existing.path = meta.path;
    if (meta.previewDataUrl) existing.previewDataUrl = meta.previewDataUrl;
    if (!existing.isGenericPlaceholder || meta.source === "ai-generated" || meta.source === "uploaded") {
      const mergedKw = new Set([...(existing.keywords || []), ...extraKeywords]);
      existing.keywords = Array.from(mergedKw);
      if (title && existing.title !== title) {
        existing.altTitles = Array.from(new Set([...(existing.altTitles || []), title]));
      }
      if (meta.category && !existing.category) existing.category = meta.category;
      if (meta.categoryName && !existing.categoryName) existing.categoryName = meta.categoryName;
      if (meta.source === "ai-generated" || meta.source === "uploaded") {
        existing.source = meta.source;
        existing.isGenericPlaceholder = false;
      }
    }
    saveImageHistoryList(history);
    return;
  }

  history.unshift({
    id: "img_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
    folder: folder || getActiveImageFolder(),
    path: meta.path || cleanUrl,
    title: title || "صورة منيو",
    url: cleanUrl,
    previewDataUrl: meta.previewDataUrl || "",
    category: meta.category || "",
    categoryName: meta.categoryName || "",
    keywords: extraKeywords,
    prompt: meta.prompt || "",
    source: meta.source || "archive",
    date: new Date().toLocaleDateString("ar-EG")
  });

  saveImageHistoryList(history);
}

// --------------------------------------------------------------------------
// 1) محرك البحث والمطابقة الدلالية المعزول حسب قسم المطعم أولاً (Folder-Isolated Priority Matcher)
// --------------------------------------------------------------------------
function scoreHistoryCandidates(candidates, { nameAr, nameEn, categoryId, categoryName, description }) {
  const queryNameNorm = normalizeTextForAiMatch(`${nameAr} ${nameEn}`);
  const queryFullText = `${nameAr} ${nameEn} ${description}`;
  const queryNameTokens = extractSearchKeywords(`${nameAr} ${nameEn}`);
  const queryAllTokens = extractSearchKeywords(`${nameAr} ${nameEn} ${description}`);
  const queryConcepts = detectFoodConcepts(queryFullText);
  const queryConceptIds = new Set(queryConcepts.map(c => c.id));
  const normCatName = normalizeTextForAiMatch(categoryName);

  let bestCandidate = null;
  let bestScore = 0;
  let bestMatchedConcepts = [];

  candidates.forEach((entry) => {
    if (!entry || !entry.url || entry.isGenericPlaceholder) return;

    const entryTitleNorm = normalizeTextForAiMatch(entry.title || "");
    const altTitlesStr = Array.isArray(entry.altTitles) ? entry.altTitles.join(" ") : "";
    const entryKeywordsStr = Array.isArray(entry.keywords) ? entry.keywords.join(" ") : "";
    const entryFullText = `${entry.title || ""} ${altTitlesStr} ${entryKeywordsStr} ${entry.categoryName || ""}`;
    const entryTokens = new Set(extractSearchKeywords(entryFullText));
    const entryTitleTokens = new Set(extractSearchKeywords(`${entry.title || ""} ${altTitlesStr}`));
    const entryConcepts = detectFoodConcepts(`${entry.title || ""} ${altTitlesStr} ${entryKeywordsStr}`);
    const entryConceptIds = new Set(entryConcepts.map(c => c.id));

    let score = 0;
    const sharedConcepts = [];

    // أ) تطابق تام مع عنوان الصورة المحفوظة
    if (queryNameNorm && entryTitleNorm && (queryNameNorm === entryTitleNorm || normalizeTextForAiMatch(nameAr) === entryTitleNorm)) {
      score += 100;
    } else if (queryNameNorm.length >= 4 && entryTitleNorm.length >= 4 && (entryTitleNorm.includes(queryNameNorm) || queryNameNorm.includes(entryTitleNorm))) {
      score += 55;
    }

    // ب) تطابق المفاهيم الغذائية الدلالية
    queryConceptIds.forEach((cid) => {
      if (entryConceptIds.has(cid)) {
        score += 48;
        sharedConcepts.push(cid);
      }
    });

    // ج) تطابق الكلمات المفتاحية المباشرة في اسم الصنف
    let directNameOverlap = 0;
    queryNameTokens.forEach((tok) => {
      if (entryTitleTokens.has(tok)) {
        score += 30;
        directNameOverlap++;
      } else if (entryTokens.has(tok)) {
        score += 18;
        directNameOverlap++;
      }
    });

    // د) تطابق كلمات الوصف
    queryAllTokens.forEach((tok) => {
      if (!queryNameTokens.includes(tok) && entryTokens.has(tok)) {
        score += 8;
      }
    });

    // هـ) منع التطابق الخاطئ بين مفاهيم غذائية مختلفة تماماً
    if (queryConceptIds.size > 0 && entryConceptIds.size > 0 && sharedConcepts.length === 0 && directNameOverlap === 0) {
      score -= 30;
    }

    // و) مكافأة تطابق القسم
    const sameCategory = (categoryId && categoryId !== "all" && entry.category === categoryId) ||
      (normCatName && entry.categoryName && normalizeTextForAiMatch(entry.categoryName) === normCatName);
    if (sameCategory && (score >= 18 || (queryNameTokens.length > 0 && queryNameTokens.some(t => normCatName.includes(t))))) {
      score += 12;
    }

    if (score > bestScore) {
      bestScore = score;
      bestCandidate = entry;
      bestMatchedConcepts = sharedConcepts;
    }
  });

  return { bestCandidate, bestScore, bestMatchedConcepts };
}

function findBestMatchingHistoryImage({ nameAr = "", nameEn = "", categoryId = "", categoryName = "", description = "", targetFolder = "" }) {
  const history = getImageHistoryList();
  if (history.length === 0) return { matched: false };

  const activeFolder = targetFolder ? slugifyImageFolder(targetFolder) : getActiveImageFolder();
  const activeFolderEntries = history.filter(e => e && !e.isGenericPlaceholder && e.folder === activeFolder);
  const otherFolderEntries = history.filter(e => e && !e.isGenericPlaceholder && e.folder !== activeFolder);

  // الأولوية الأولى: مطابقة الصور المحفوظة داخل قسم المطعم/العميل النشط أولاً
  const activeRes = scoreHistoryCandidates(activeFolderEntries, { nameAr, nameEn, categoryId, categoryName, description });
  if (activeRes.bestCandidate && activeRes.bestScore >= 35) {
    const confidence = Math.min(99, Math.max(65, Math.round(55 + activeRes.bestScore * 0.45)));
    return {
      matched: true,
      matchScope: "active-folder",
      folder: activeFolder,
      item: activeRes.bestCandidate,
      score: activeRes.bestScore,
      confidence,
      matchedConcepts: activeRes.bestMatchedConcepts,
      reason: `تطابق من قسم المطعم النشط (pic/${activeFolder}/): "${activeRes.bestCandidate.title}"`
    };
  }

  // الأولوية الثانية: البحث في الأقسام الأخرى / الأرشيف المشترك بعتبة دقة أعلى
  const otherRes = scoreHistoryCandidates(otherFolderEntries, { nameAr, nameEn, categoryId, categoryName, description });
  if (otherRes.bestCandidate && otherRes.bestScore >= 42) {
    const confidence = Math.min(98, Math.max(62, Math.round(52 + otherRes.bestScore * 0.44)));
    return {
      matched: true,
      matchScope: "other-folder",
      folder: otherRes.bestCandidate.folder || "_shared",
      item: otherRes.bestCandidate,
      score: otherRes.bestScore,
      confidence,
      matchedConcepts: otherRes.bestMatchedConcepts,
      reason: `تطابق من الأرشيف العام (${otherRes.bestCandidate.folder || "_shared"}): "${otherRes.bestCandidate.title}"`
    };
  }

  return { matched: false };
}

// --------------------------------------------------------------------------
// 2) محرك التوليد التلقائي بالـ AI والحفظ في مجلد المطعم pic/<folder>/<file>
// --------------------------------------------------------------------------
function buildAiFoodImagePrompt({ nameAr = "", nameEn = "", categoryName = "", description = "" }) {
  const concepts = detectFoodConcepts(`${nameAr} ${nameEn} ${categoryName} ${description}`);
  const conceptVisuals = concepts.slice(0, 2).map(c => c.en).join(", ");
  const cleanEn = (nameEn || "").trim();

  if (conceptVisuals) {
    return `Professional gourmet restaurant food photography of ${cleanEn ? cleanEn + ", " : ""}${conceptVisuals}, plated elegantly on ceramic dish, appetizing warm studio lighting, shallow depth of field, ultra realistic, 4k`;
  }
  if (cleanEn) {
    return `Professional gourmet restaurant food photography of ${cleanEn}, appetizing dish plated elegantly, warm studio lighting, shallow depth of field, high detail, 4k`;
  }
  return `Professional gourmet Middle Eastern restaurant dish photography inspired by ${nameAr} ${categoryName}, appetizing plated meal, warm studio lighting, ultra realistic, 4k`;
}

// رسم صورة استوديو غذائية أنيقة عبر Canvas كبديل فوري آمن في حالة عدم توفر الإنترنت
function renderOfflineAiDishCanvas(nameAr, nameEn, categoryName, concepts) {
  const canvas = document.createElement("canvas");
  canvas.width = 600;
  canvas.height = 450;
  const ctx = canvas.getContext("2d");

  const primary = (appConfig && appConfig.theme && appConfig.theme.primaryColor) || "#ea580c";
  const secondary = (appConfig && appConfig.theme && appConfig.theme.secondaryColor) || "#f59e0b";

  const bgGrad = ctx.createRadialGradient(300, 190, 30, 300, 225, 380);
  bgGrad.addColorStop(0, "#2a1f18");
  bgGrad.addColorStop(0.65, "#15110e");
  bgGrad.addColorStop(1, "#0b0908");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 600, 450);

  const glowGrad = ctx.createRadialGradient(300, 185, 10, 300, 185, 145);
  glowGrad.addColorStop(0, primary + "55");
  glowGrad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glowGrad;
  ctx.beginPath();
  ctx.arc(300, 185, 145, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#1f1b18";
  ctx.strokeStyle = secondary;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(300, 185, 105, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = "rgba(255,255,255,0.14)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(300, 185, 86, 0, Math.PI * 2);
  ctx.stroke();

  const icon = (concepts && concepts[0] && concepts[0].icon) ? concepts[0].icon : "🍽️";
  ctx.font = "76px 'Segoe UI Emoji', 'Apple Color Emoji', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(icon, 300, 190);

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 28px Cairo, Tahoma, Arial, sans-serif";
  ctx.fillText((nameAr || "وجبة مميزة").slice(0, 28), 300, 336);

  if (nameEn || categoryName) {
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "600 17px Cairo, Tahoma, Arial, sans-serif";
    ctx.fillText((nameEn || categoryName).slice(0, 36), 300, 372);
  }

  ctx.fillStyle = primary;
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(220, 398, 160, 28, 14) : ctx.rect(220, 398, 160, 28);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 13px Cairo, Tahoma, Arial, sans-serif";
  ctx.fillText("✨ AI Dish Studio", 300, 413);

  return canvas.toDataURL("image/jpeg", 0.85);
}

function loadRemoteAiImageWithFallback(remoteUrl, fallbackFn, timeoutMs = 8000) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (val) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(val);
    };

    const timer = setTimeout(() => finish(fallbackFn()), timeoutMs);

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = function() {
      try {
        const canvas = document.createElement("canvas");
        const maxDim = 600;
        let w = img.naturalWidth || 600;
        let h = img.naturalHeight || 450;
        if (w > maxDim) {
          h = Math.round((h * maxDim) / w);
          w = maxDim;
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
        finish(dataUrl);
      } catch (corsErr) {
        finish(remoteUrl);
      }
    };
    img.onerror = function() {
      finish(fallbackFn());
    };
    img.src = remoteUrl;
  });
}

async function generateAiDishImage({ nameAr = "", nameEn = "", categoryId = "", categoryName = "", description = "" }) {
  const activeFolder = getActiveImageFolder();
  const prompt = buildAiFoodImagePrompt({ nameAr, nameEn, categoryName, description });
  const concepts = detectFoodConcepts(`${nameAr} ${nameEn} ${categoryName} ${description}`);
  const seed = Math.floor(10000 + Math.random() * 899999);
  const aiRemoteUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=640&height=480&nologo=true&seed=${seed}`;

  const rawGenerated = await loadRemoteAiImageWithFallback(
    aiRemoteUrl,
    () => renderOfflineAiDishCanvas(nameAr, nameEn, categoryName, concepts),
    7500
  );

  // بناء مسار منظم بصيغة pic/<اسم_القسم>/<اسم_الملف>.jpg وحفظ المعاينة والملف محلياً
  const fileName = buildPicFileName(nameEn || nameAr || "ai-dish", "jpg");
  const picPath = buildPicRelativePath(activeFolder, fileName);
  const hasLocalDataUrl = typeof rawGenerated === "string" && rawGenerated.startsWith("data:image");

  let canonicalUrl = rawGenerated;
  let savedToDisk = false;
  if (hasLocalDataUrl) {
    canonicalUrl = picPath;
    saveLocalPicCache(picPath, rawGenerated);
    savedToDisk = await persistImageToFolderDiskIfLinked(picPath, rawGenerated);
  }

  // حفظ الصورة المولّدة تلقائياً في سجل الصور تحت قسم المطعم النشط لإعادة استخدامها مستقبلاً
  recordImageInHistory(canonicalUrl, nameAr || nameEn || "صورة AI", {
    folder: activeFolder,
    path: canonicalUrl,
    previewDataUrl: hasLocalDataUrl ? rawGenerated : "",
    category: categoryId,
    categoryName,
    keywords: extractSearchKeywords(`${nameAr} ${nameEn} ${categoryName} ${description}`),
    prompt,
    source: "ai-generated"
  });
  renderImageFoldersUI();
  renderMediaGalleryTab();

  return {
    url: canonicalUrl,
    path: canonicalUrl,
    folder: activeFolder,
    savedToDisk,
    source: "ai-generated",
    prompt
  };
}

// المنسّق الذكي الموحد: يفحص قسم المطعم النشط أولاً، ثم باقي الأرشيف، ولا يولّد بالـ AI إلا عند عدم وجود مطابقة
async function resolveSmartItemImage({ nameAr = "", nameEn = "", categoryId = "", categoryName = "", description = "", forceGenerate = false }) {
  if (!forceGenerate) {
    const match = findBestMatchingHistoryImage({ nameAr, nameEn, categoryId, categoryName, description });
    if (match.matched && match.item) {
      return {
        url: match.item.url,
        source: "archive",
        matchScope: match.matchScope,
        folder: match.folder,
        matchTitle: match.item.title,
        confidence: match.confidence,
        reason: match.reason
      };
    }
  }
  return await generateAiDishImage({ nameAr, nameEn, categoryId, categoryName, description });
}

// --------------------------------------------------------------------------
// 3) محرك تقدير وقت التجهيز بالذكاء الاصطناعي (AI Prep-Time Estimator)
// --------------------------------------------------------------------------
function estimatePrepTimeWithAI({ nameAr = "", nameEn = "", categoryName = "", description = "", hasSizes = false, sizes = [] }) {
  const fullText = `${nameAr} ${nameEn} ${categoryName} ${description}`;
  const norm = normalizeTextForAiMatch(fullText);
  const concepts = detectFoodConcepts(fullText);

  let minT = 12;
  let maxT = 18;
  let reason = "تقدير قياسي لوجبة مطعم طازجة";

  if (concepts.length > 0) {
    // إذا كان الصنف سوشي صراحةً نأخذ وقت السوشي بدل الشواء البحري، وإلا نأخذ أطول وقت طهي بين المكونات لضمان دقة المطبخ
    const sushiConcept = concepts.find(c => c.id === "sushi");
    const chosen = sushiConcept || concepts.reduce((acc, cur) => (cur.prepMax > acc.prepMax ? cur : acc), concepts[0]);
    minT = chosen.prepMin;
    maxT = chosen.prepMax;
    reason = `بناءً على نوع الصنف وطريقة التحضير (${categoryName || nameAr})`;
  } else if (/مشوي|فحم|شوايه|grill|bbq/.test(norm)) {
    minT = 20; maxT = 28; reason = "تقدير لأصناف المشويات على الفحم";
  } else if (/طاجن|فرن|مخبوز|oven|baked/.test(norm)) {
    minT = 25; maxT = 35; reason = "تقدير لأصناف الفرن والطواجن";
  } else if (/مشروب|عصير|قهوه|شاي|بارد|drink|juice|coffee/.test(norm)) {
    minT = 4; maxT = 7; reason = "تقدير سريع للمشروبات";
  } else if (/سلطه|مقبلات|صوص|salad|dip/.test(norm)) {
    minT = 5; maxT = 8; reason = "تقدير سريع للسلطات والمقبلات";
  } else if (/حلو|حلويات|كيك|dessert|sweet/.test(norm)) {
    minT = 8; maxT = 12; reason = "تقدير للحلويات";
  }

  // تعديل إضافي للكميات الكبيرة أو الوجبات العائلية أو الصواني أو الكيلو
  const sizesText = hasSizes && Array.isArray(sizes) ? sizes.map(s => s.name || "").join(" ") : "";
  const bulkNorm = normalizeTextForAiMatch(`${fullText} ${sizesText}`);
  if (/عائلي|صينيه|سرفيس|كيلو|مشكل|وليمه|family|platter|kilo|tray/.test(bulkNorm) && minT >= 12) {
    minT += 5;
    maxT += 8;
    reason += " مع مراعاة الحجم العائلي/الكبير";
  }

  return {
    prepTime: `${minT}-${maxT} دقيقة`,
    minMinutes: minT,
    maxMinutes: maxT,
    reason
  };
}

// --------------------------------------------------------------------------
// 4) دوال الواجهة التفاعلية داخل نافذة إضافة/تعديل الصنف (Modal AI Actions)
// --------------------------------------------------------------------------
function showAiImageStatusBanner(message, mode = "from-archive") {
  const box = document.getElementById("aiImageStatusBox");
  const textEl = document.getElementById("aiImageStatusText");
  if (!box || !textEl) return;
  box.className = `ai-status-banner ${mode}`;
  textEl.innerHTML = message;
  box.style.display = "flex";
}

function hideAiImageStatusBanner() {
  const box = document.getElementById("aiImageStatusBox");
  if (box) box.style.display = "none";
}

window.smartResolveItemModalImage = async function(forceGenerate = false) {
  const nameAr = getInputValue("itemModalNameAr").trim();
  const nameEn = getInputValue("itemModalNameEn").trim();
  const categoryId = getInputValue("modalItemCategory") || "all";
  const description = getInputValue("itemModalDescription").trim();

  if (!nameAr && !nameEn) {
    showToast("يرجى كتابة اسم الصنف أولاً ليتمكن النظام من مطابقة الأرشيف أو التوليد بالـ AI", "error");
    const nameInput = document.getElementById("itemModalNameAr");
    if (nameInput) nameInput.focus();
    return;
  }

  const activeFolder = getActiveImageFolder();
  const catObj = (appConfig.categories || []).find(c => c.id === categoryId);
  const categoryName = catObj ? catObj.name : "";
  const btn = document.getElementById("aiSmartImageBtn");

  if (btn) btn.disabled = true;
  showAiImageStatusBanner(
    forceGenerate
      ? `<i class="fa-solid fa-spinner fa-spin"></i> جاري توليد صورة جديدة بالذكاء الاصطناعي وحفظها في <code>pic/${escapeHtml(activeFolder)}/</code>...`
      : `<i class="fa-solid fa-spinner fa-spin"></i> جاري فحص صور قسم المطعم (<code>pic/${escapeHtml(activeFolder)}/</code>) أولاً ثم باقي الأرشيف...`,
    "is-loading"
  );

  try {
    const result = await resolveSmartItemImage({
      nameAr,
      nameEn,
      categoryId,
      categoryName,
      description,
      forceGenerate
    });

    setInputValue("itemModalImage", result.url);
    updateItemModalImagePreview();

    if (result.source === "archive") {
      const scopeLabel = result.matchScope === "active-folder"
        ? `من قسم المطعم النشط (<code>pic/${escapeHtml(result.folder || activeFolder)}/</code>)`
        : `من الأرشيف العام (<code>${escapeHtml(result.folder || "_shared")}</code>)`;
      showAiImageStatusBanner(
        `<i class="fa-solid fa-circle-check" style="color:#34d399;"></i> <strong>تم اختيار صورة مطابقة ${scopeLabel}</strong> — "${escapeHtml(result.matchTitle)}" (نسبة التطابق: ${result.confidence}%). يمكنك استبدالها أو إعادة التوليد بالـ AI من الأزرار أدناه.`,
        "from-archive"
      );
      showToast(`🖼️ تم اختيار صورة مطابقة من الأرشيف المحفوظ ("${result.matchTitle}")`, "success", 5000);
    } else {
      const diskNote = result.savedToDisk
        ? `وحُفظ الملف فعلياً على القرص في <code>${escapeHtml(result.url)}</code>`
        : `بمسار <code>${escapeHtml(result.url)}</code> (يمكنك تنزيلها للمجلد أو ربط مجلد المشروع للحفظ المباشر)`;
      showAiImageStatusBanner(
        `<i class="fa-solid fa-wand-magic-sparkles" style="color:#c4b5fd;"></i> <strong>${forceGenerate ? "تم إعادة توليد صورة جديدة بالـ AI" : "لم توجد مطابقة — تم توليد صورة جديدة بالـ AI"}</strong> ${diskNote} وأُضيفت تلقائياً لسجل صور القسم.`,
        "from-ai"
      );
      showToast(`✨ تم توليد صورة جديدة بالـ AI وحفظها في قسم pic/${activeFolder}/!`, "success", 5000);
    }
  } finally {
    if (btn) btn.disabled = false;
  }
};

window.estimateCurrentItemPrepTime = function() {
  const nameAr = getInputValue("itemModalNameAr").trim();
  const nameEn = getInputValue("itemModalNameEn").trim();
  const categoryId = getInputValue("modalItemCategory") || "all";
  const description = getInputValue("itemModalDescription").trim();
  const hasSizes = document.getElementById("itemModalHasSizes")?.checked || false;

  if (!nameAr && !nameEn) {
    showToast("يرجى كتابة اسم الصنف أولاً لتقدير وقت التجهيز بدقة", "error");
    return;
  }

  const catObj = (appConfig.categories || []).find(c => c.id === categoryId);
  const categoryName = catObj ? catObj.name : "";
  const est = estimatePrepTimeWithAI({
    nameAr,
    nameEn,
    categoryName,
    description,
    hasSizes,
    sizes: currentSizes
  });

  setInputValue("itemModalPrepTime", est.prepTime);
  currentItemPrepTimeIsManual = false;
  updatePrepTimeModeHint();
  showToast(`⏱️ قدّر الـ AI وقت التجهيز تلقائياً: ${est.prepTime} (${est.reason})`, "info", 4500);
};

// تنزيل ملف الصورة منظماً باسمه لوضعه داخل مجلد pic/<اسم_القسم>/
window.downloadHistoryImageFile = function(imgId) {
  const history = getImageHistoryList();
  const found = history.find(h => h.id === imgId);
  if (!found) return;
  triggerPicFileDownload(found.url, found.previewDataUrl, found.folder || getActiveImageFolder(), found.title);
};

window.downloadCurrentItemModalImage = function() {
  const rawPath = getInputValue("itemModalImage").trim();
  if (!rawPath) {
    showToast("لا توجد صورة حالية لتنزيلها", "info");
    return;
  }
  const title = getInputValue("itemModalNameAr").trim() || "dish";
  const cached = getLocalPicCache(rawPath);
  triggerPicFileDownload(rawPath, cached, getActiveImageFolder(), title);
};

function triggerPicFileDownload(picPath, dataUrl, folderSlug, title) {
  const folder = inferFolderFromPath(picPath, folderSlug || getActiveImageFolder());
  const fileName = (picPath && picPath.startsWith("pic/"))
    ? picPath.split("/").pop()
    : buildPicFileName(title || "dish", "jpg");
  const resolvedData = dataUrl || getLocalPicCache(picPath) || (picPath && picPath.startsWith("data:image") ? picPath : "");

  if (resolvedData && resolvedData.startsWith("data:image")) {
    const blob = dataUrlToBlob(resolvedData);
    if (blob) {
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(objUrl);
      showToast(`⬇️ تم تنزيل "${fileName}" — ضعه داخل المجلد: pic/${folder}/${fileName}`, "success", 6500);
      return;
    }
  }
  if (picPath && /^https?:\/\//i.test(picPath)) {
    window.open(picPath, "_blank");
    showToast(`تم فتح الصورة — يمكنك حفظها داخل pic/${folder}/${fileName}`, "info", 5000);
  } else {
    showToast("هذه الصورة مرتبطة بمسار محلي على القرص مباشرةً.", "info");
  }
}

// تصدير دوال المحرك عالمياً للاستخدام والاختبار المباشر
window.slugifyImageFolder = slugifyImageFolder;
window.getActiveImageFolder = getActiveImageFolder;
window.getImageFoldersList = getImageFoldersList;
window.findBestMatchingHistoryImage = findBestMatchingHistoryImage;
window.resolveSmartItemImage = resolveSmartItemImage;
window.estimatePrepTimeWithAI = estimatePrepTimeWithAI;

// ضغط ورفع الصور محلياً وحفظها بمسار pic/<القسم_النشط>/<اسم_الملف>.jpg مع الكتابة المباشرة للقرص عند ربط المجلد
window.compressAndUploadImage = function(file, targetFieldId) {
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    const img = new Image();
    img.onload = async function() {
      const canvas = document.createElement("canvas");
      let width = img.width;
      let height = img.height;
      const maxDim = 600;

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
      const activeFolder = getActiveImageFolder();
      const itemTitle = targetFieldId === "itemModalImage"
        ? (getInputValue("itemModalNameAr").trim() || file.name.replace(/\.[^/.]+$/, ""))
        : (targetFieldId === "catModalImage"
            ? (getInputValue("catModalName").trim() || file.name.replace(/\.[^/.]+$/, ""))
            : file.name.replace(/\.[^/.]+$/, ""));

      const fileName = buildPicFileName(itemTitle || "image", "jpg");
      const picPath = buildPicRelativePath(activeFolder, fileName);

      // حفظ في ذاكرة المعاينة المحلية + الكتابة المباشرة في pic/<folder>/<file> إذا كان مجلد المشروع مربوطاً
      saveLocalPicCache(picPath, compressedDataUrl);
      const savedOnDisk = await persistImageToFolderDiskIfLinked(picPath, compressedDataUrl);

      const targetInput = document.getElementById(targetFieldId);
      if (targetInput) {
        targetInput.value = picPath;
        if (targetFieldId === "itemModalImage") {
          hideAiImageStatusBanner();
          updateItemModalImagePreview();
        }
        if (targetFieldId === "catModalImage") updateCatModalImagePreview();
        if (targetFieldId === "genLogoUrl") updateLogoPreview();
      }

      recordImageInHistory(picPath, itemTitle, {
        folder: activeFolder,
        path: picPath,
        previewDataUrl: compressedDataUrl,
        source: "uploaded"
      });
      renderImageFoldersUI();
      renderMediaGalleryTab();
      renderGalleryGrid();

      showToast(
        savedOnDisk
          ? `🎉 تم رفع الصورة وحفظها مباشرة على القرص في المسار: ${picPath}`
          : `🎉 تم تجهيز الصورة بمسار ${picPath} وحفظها في أرشيف القسم! (اربط مجلد المشروع أو نزّلها للمجلد)`,
        "success",
        6000
      );
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
};

// تحديث واجهة أقسام/مجلدات الصور في تبويب الأرشيف والمودالات
function renderImageFoldersUI() {
  const activeFolder = getActiveImageFolder();
  const folders = getImageFoldersList();
  const history = getImageHistoryList();

  // عدّ الصور لكل قسم
  const counts = {};
  history.forEach(h => {
    const f = h.folder || activeFolder;
    counts[f] = (counts[f] || 0) + 1;
  });

  // 1. القائمة المنسدلة للقسم النشط
  const activeSelect = document.getElementById("activeImageFolderSelect");
  if (activeSelect) {
    activeSelect.innerHTML = folders.map(f =>
      `<option value="${escapeHtml(f)}" ${f === activeFolder ? "selected" : ""}>pic/${escapeHtml(f)}/ (${counts[f] || 0})</option>`
    ).join("");
  }

  // 2. شارة المسار النشط
  const pathPill = document.getElementById("activeImageFolderPathPill");
  if (pathPill) {
    pathPill.innerHTML = `<i class="fa-solid fa-folder-tree"></i> pic/${escapeHtml(activeFolder)}/`;
  }

  // 3. حقل القسم في تبويب البيانات العامة + شارة نافذة الصنف
  const genFolderInput = document.getElementById("genImageFolder");
  if (genFolderInput && document.activeElement !== genFolderInput) {
    genFolderInput.value = activeFolder;
  }
  const modalFolderBadge = document.getElementById("itemModalActiveFolderBadge");
  if (modalFolderBadge) {
    modalFolderBadge.textContent = `(القسم النشط: pic/${activeFolder}/)`;
  }

  // 4. أزرار تصفية الأقسام في تبويب الأرشيف
  const pillsContainer = document.getElementById("imageFolderPills");
  if (pillsContainer) {
    let pillsHtml = `
      <button type="button" class="folder-chip-btn ${activeGalleryFilterFolder === "__active__" ? "active" : ""}" onclick="setGalleryFolderFilter('__active__')">
        <i class="fa-solid fa-star" style="color:#fbbf24;"></i>
        <span>القسم النشط (pic/${escapeHtml(activeFolder)})</span>
        <span class="folder-chip-count">${counts[activeFolder] || 0}</span>
      </button>
      <button type="button" class="folder-chip-btn ${activeGalleryFilterFolder === "__all__" ? "active" : ""}" onclick="setGalleryFolderFilter('__all__')">
        <i class="fa-solid fa-layer-group"></i>
        <span>جميع الأقسام</span>
        <span class="folder-chip-count">${history.length}</span>
      </button>
    `;
    folders.filter(f => f !== activeFolder).forEach(f => {
      pillsHtml += `
        <button type="button" class="folder-chip-btn ${activeGalleryFilterFolder === f ? "active" : ""}" onclick="setGalleryFolderFilter('${escapeHtml(f)}')">
          <i class="fa-solid fa-folder"></i>
          <span>pic/${escapeHtml(f)}</span>
          <span class="folder-chip-count">${counts[f] || 0}</span>
        </button>
      `;
    });
    if (counts["_shared"]) {
      pillsHtml += `
        <button type="button" class="folder-chip-btn ${activeGalleryFilterFolder === "_shared" ? "active" : ""}" onclick="setGalleryFolderFilter('_shared')">
          <i class="fa-solid fa-globe"></i>
          <span>الأرشيف المشترك</span>
          <span class="folder-chip-count">${counts["_shared"]}</span>
        </button>
      `;
    }
    pillsContainer.innerHTML = pillsHtml;
  }

  // 5. قائمة تصفية القسم داخل مودال اختيار الصور
  const modalSelect = document.getElementById("modalGalleryFolderFilter");
  if (modalSelect) {
    const prevVal = modalSelect.value || "__active__";
    let opts = `<option value="__active__">القسم النشط: pic/${escapeHtml(activeFolder)}/ (${counts[activeFolder] || 0})</option>`;
    opts += `<option value="__all__">جميع الأقسام (${history.length})</option>`;
    folders.filter(f => f !== activeFolder).forEach(f => {
      opts += `<option value="${escapeHtml(f)}">pic/${escapeHtml(f)}/ (${counts[f] || 0})</option>`;
    });
    if (counts["_shared"]) {
      opts += `<option value="_shared">الأرشيف المشترك (${counts["_shared"]})</option>`;
    }
    modalSelect.innerHTML = opts;
    if (Array.from(modalSelect.options).some(o => o.value === prevVal)) {
      modalSelect.value = prevVal;
    }
  }
}

window.setGalleryFolderFilter = function(folderVal) {
  activeGalleryFilterFolder = folderVal || "__active__";
  renderImageFoldersUI();
  renderMediaGalleryTab();
};

window.openImageGalleryModal = function(targetFieldId = null) {
  imageTargetInputId = targetFieldId;
  const modal = document.getElementById("imageGalleryModal");
  if (!modal) return;
  renderImageFoldersUI();
  renderGalleryGrid();
  modal.classList.add("active");
};

window.closeImageGalleryModal = function() {
  const modal = document.getElementById("imageGalleryModal");
  if (modal) modal.classList.remove("active");
  imageTargetInputId = null;
};

function getGallerySourceBadgeHtml(source) {
  if (source === "ai-generated") return `<span class="gallery-source-badge is-ai">✨ AI</span>`;
  if (source === "uploaded") return `<span class="gallery-source-badge is-uploaded">⬆️ مرفوعة</span>`;
  return `<span class="gallery-source-badge is-archive">📁 أرشيف</span>`;
}

function getGalleryFolderBadgeHtml(folder) {
  const label = folder === "_shared" ? "مشترك" : (folder || getActiveImageFolder());
  return `<span class="gallery-folder-badge" title="قسم الصور: ${escapeHtml(label)}">${escapeHtml(label)}</span>`;
}

function renderGalleryGrid(filterQuery = "") {
  const container = document.getElementById("galleryGridContainer");
  if (!container) return;

  const activeFolder = getActiveImageFolder();
  const modalFilter = document.getElementById("modalGalleryFolderFilter")?.value || "__active__";
  let history = getImageHistoryList();

  if (modalFilter === "__active__") {
    history = history.filter(h => (h.folder || activeFolder) === activeFolder);
  } else if (modalFilter !== "__all__") {
    history = history.filter(h => (h.folder || activeFolder) === modalFilter);
  }

  if (filterQuery) {
    const qNorm = normalizeTextForAiMatch(filterQuery);
    history = history.filter(h => {
      const hay = normalizeTextForAiMatch(`${h.title || ""} ${(h.keywords || []).join(" ")} ${h.categoryName || ""} ${h.folder || ""}`);
      return hay.includes(qNorm);
    });
  }

  if (history.length === 0) {
    container.innerHTML = `<div style="grid-column: 1 / -1; text-align:center; padding:2rem; color:var(--text-muted);">لا توجد صور في هذا القسم حالياً — يمكنك رفع صورة جديدة أو التبديل إلى "جميع الأقسام".</div>`;
    return;
  }

  container.innerHTML = history.map(item => {
    const previewSrc = resolveAdminImagePreviewSrc(item.url);
    return `
      <div class="image-gallery-card" onclick="selectImageFromGalleryById('${item.id}')" title="${escapeHtml(item.title)} (${escapeHtml(item.url)}) - اضغط لاختيار الصورة">
        ${getGallerySourceBadgeHtml(item.source)}
        ${getGalleryFolderBadgeHtml(item.folder)}
        <img src="${previewSrc}" alt="${escapeHtml(item.title)}">
        <div class="image-gallery-overlay">
          <span style="font-size:0.75rem; color:#fff; font-weight:800;"><i class="fa-solid fa-check"></i> اختيار</span>
        </div>
        <div style="position:absolute; bottom:0; left:0; right:0; background:rgba(0,0,0,0.72); font-size:0.68rem; color:#fff; padding:2px 6px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
          ${escapeHtml(item.title)}
        </div>
        <button type="button" class="image-gallery-delete-btn" onclick="event.stopPropagation(); deleteImageFromGallery('${item.id}')" title="حذف من الأرشيف">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>
    `;
  }).join("");
}

window.selectImageFromGalleryById = function(imgId) {
  const history = getImageHistoryList();
  const found = history.find(h => h.id === imgId);
  if (found && found.url) {
    window.selectImageFromGallery(found.url, found.title);
  }
};

window.selectImageFromGallery = function(url, title = "") {
  if (imageTargetInputId) {
    const input = document.getElementById(imageTargetInputId);
    if (input) {
      input.value = url;
      if (imageTargetInputId === "itemModalImage") {
        hideAiImageStatusBanner();
        updateItemModalImagePreview();
      }
      if (imageTargetInputId === "catModalImage") updateCatModalImagePreview();
      if (imageTargetInputId === "genLogoUrl") updateLogoPreview();
    }
    showToast(title ? `تم اختيار الصورة "${title}" من الأرشيف بنجاح!` : "تم اختيار الصورة بنجاح وتطبيقها في الحقل!", "success");
  }
  closeImageGalleryModal();
};

window.deleteImageFromGallery = function(imgId) {
  const history = getImageHistoryList().filter(h => h.id !== imgId);
  saveImageHistoryList(history);
  renderImageFoldersUI();
  renderGalleryGrid();
  renderMediaGalleryTab();
};

function renderMediaGalleryTab() {
  renderImageFoldersUI();
  const container = document.getElementById("mediaGalleryTabGrid");
  const countBadge = document.getElementById("galleryTotalCountBadge");
  const activeFolder = getActiveImageFolder();
  const fullHistory = getImageHistoryList();

  let filtered = fullHistory;
  if (activeGalleryFilterFolder === "__active__") {
    filtered = fullHistory.filter(h => (h.folder || activeFolder) === activeFolder);
  } else if (activeGalleryFilterFolder !== "__all__") {
    filtered = fullHistory.filter(h => (h.folder || activeFolder) === activeGalleryFilterFolder);
  }

  if (countBadge) {
    countBadge.textContent = `${filtered.length} من ${fullHistory.length} صورة`;
  }
  if (!container) return;

  if (filtered.length === 0) {
    container.innerHTML = `<div style="grid-column: 1 / -1; text-align:center; padding:3rem; color:var(--text-muted);">لا توجد صور محفوظة في قسم <code>pic/${escapeHtml(activeGalleryFilterFolder === "__active__" ? activeFolder : activeGalleryFilterFolder)}/</code> بعد. ارفع صورة أو ولّدها بالـ AI لتُحفظ هنا تلقائياً.</div>`;
    return;
  }

  container.innerHTML = filtered.map(item => {
    const previewSrc = resolveAdminImagePreviewSrc(item.url);
    return `
      <div class="image-gallery-card" style="aspect-ratio:1;" title="${escapeHtml(item.title)} — ${escapeHtml(item.url)}">
        ${getGallerySourceBadgeHtml(item.source)}
        ${getGalleryFolderBadgeHtml(item.folder)}
        <img src="${previewSrc}" alt="${escapeHtml(item.title)}">
        <div class="image-gallery-overlay">
          <button type="button" class="btn-icon" style="color:#38bdf8;" onclick="downloadHistoryImageFile('${item.id}')" title="تنزيل الملف لوضعه في ${escapeHtml(item.url)}"><i class="fa-solid fa-download"></i></button>
          <button type="button" class="btn-icon danger" onclick="deleteImageFromGallery('${item.id}')" title="حذف من المكتبة"><i class="fa-solid fa-trash-can"></i></button>
        </div>
        <div style="position:absolute; bottom:0; left:0; right:0; background:rgba(0,0,0,0.75); font-size:0.68rem; color:#fff; padding:3px 6px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
          ${escapeHtml(item.title)}
        </div>
      </div>
    `;
  }).join("");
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

        const isWeight = item.pricingType === "weight" && Number(item.pricePerKg || item.price) > 0;
        const weightPart = isWeight
          ? {
              pricingType: "weight",
              weightUnit: "kg",
              pricePerKg: Number(item.pricePerKg || item.price),
              defaultWeight: Number(item.defaultWeight) > 0 ? Number(item.defaultWeight) : 0.5,
              weightStep: Number(item.weightStep) > 0 ? Number(item.weightStep) : 0.25,
              weightPresets: (Array.isArray(item.weightPresets) && item.weightPresets.length ? item.weightPresets : [0.25, 0.5, 0.75, 1]).map(Number).filter(n => n > 0)
            }
          : { pricingType: "unit" };

        const itemPriceOut = isWeight ? weightPart.pricePerKg : basePrice;
        const origOut = Number(item.originalPrice) > itemPriceOut ? Number(item.originalPrice) : 0;
        const addonsOut = Array.isArray(item.addons)
          ? item.addons.filter(a => a && a.name).map(a => ({ name: String(a.name).trim(), price: Math.max(0, Number(a.price) || 0) }))
          : [];

        return {
          id: item.id,
          name: (item.name || "").trim(),
          nameEn: (item.nameEn || "").trim(),
          isManualNameEn: Boolean(isItemNameEnManual(item)),
          category: item.category || "all",
          price: itemPriceOut,
          ...(origOut ? { originalPrice: origOut } : {}),
          ...(addonsOut.length ? { addons: addonsOut } : {}),
          ...weightPart,
          hasSizes: isWeight ? false : hasSizes,
          sizes: isWeight ? [] : sizesArr,
          calories: Number(item.calories) || 0,
          prepTime: (item.prepTime || "10-15 دقيقة").trim(),
          isManualPrepTime: Boolean(isItemPrepTimeManual(item)),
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
      imageFolder: typeof getActiveImageFolder === "function" ? getActiveImageFolder() : (r.imageFolder || "default-menu"),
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

  // 4. مزامنة ملفات الصور المحلية المحفوظة في الكاش إلى مجلد pic/<اسم_القسم>/ على القرص
  try {
    const activeFolder = getActiveImageFolder();
    const history = getImageHistoryList();
    let writtenPics = 0;
    for (const entry of history) {
      if (entry && entry.url && entry.url.startsWith(`pic/${activeFolder}/`)) {
        const dataUrl = entry.previewDataUrl || getLocalPicCache(entry.url);
        if (dataUrl && dataUrl.startsWith("data:image")) {
          const ok = await persistImageToFolderDiskIfLinked(entry.url, dataUrl);
          if (ok) writtenPics++;
        }
      }
    }
    if (writtenPics > 0) syncedFiles.push(`pic/${activeFolder}/ (${writtenPics} صور)`);
  } catch (e) {}

  // 5. تحديث ملف system-features.md تلقائياً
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
**إصدار المنظومة:** v3.2 Enterprise Edition

---

## 🌟 فهرس ومحاور المنظومة الرئيسية:
1. **اختصارات لوحة المفاتيح السريعة (Keyboard Shortcuts)**
2. **محرك المظهر الموحد والـ 16 قالباً المتناسق (16 Unified Light & Dark Themes)**
3. **محرك استيراد وتصدير الإكسل الذكي (Resilient Excel & CSV Engine)**
4. **تجربة اختيار الأحجام الفورية للعميل (Direct 1-Click Fast Sizes UX)**
5. **مركز النسخ الاحتياطي التلقائي (BederPOS Auto Backup Engine)**
6. **نظام أقسام ومجلدات الصور لكل مطعم (\`pic/<اسم_القسم>/\`) والبحث الذكي بالـ AI**
7. **التحديث الجماعي لأوقات التجهيز التلقائية مع الاستثناء الصارم للإدخال اليدوي**
8. **المزامنة التلقائية لهوية المطعم وملفات المشروع (\`config.js\`, \`index.html\`, \`pic/\`, \`system-features.md\`)**
9. **نظام البيع بالوزن (كيلو / جرام) للعميل ولوحة التحكم (v3.1)**
10. **التوليد التلقائي للأسماء الإنجليزية (\`nameEn\`) والتوليد الجماعي للصور بالـ AI (v3.1)**
11. **إخفاء زر الإدارة وحماية \`admin.html\` بكلمة مرور + تنبيهات الحفظ المحلي (v3.1)**
12. **أزرار الدفع بتفويض الأحداث + فحص سلامة الأزرار + الخصومات + الإضافات والملاحظات + حفظ بيانات العميل + إدارة الطلبات (v3.2)**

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
- حفظ نسخ احتياطية تلقائية بصيغة JSON بعد كل عملية حفظ أو تعديل أو استيراد أو تحديث جماعي لأوقات التجهيز.
- مجلد مخصص داخل المشروع باسم \`BederPOS Backup web/\`.
- تسجيل دقيق لتاريخ ووقت النسخ باللغة العربية مع إمكانية التنزيل والاستعادة بنقرة واحدة.

---

## 6. 📁🤖 نظام أقسام ومجلدات الصور لكل مطعم (\`pic/<اسم_القسم>/\`) والبحث الذكي بالـ AI
- **قسم صور مستقل لكل مطعم أو عميل**: إمكانية إنشاء واختيار قسم الصور النشط داخل \`admin.html\` (مع اقتراح تلقائي من اسم المطعم مثل \`el-khal\`) وحفظ مسار الصور في بيانات الأصناف و\`config.js\` بالصيغة المنظمة \`pic/<اسم_القسم>/<اسم_الملف>\`.
- **عزل سجل الصور وأولوية المطابقة بالقسم**: سجل الصور (\`bederpos_image_history\`) مصنّف حسب قسم المطعم؛ عند إضافة صنف بدون صورة يدوية يعطي المحرك الأولوية الأولى للبحث داخل **قسم المطعم النشط** قبل البحث في الأقسام الأخرى أو التوليد بالذكاء الاصطناعي، مع إشعار واضح وأزرار فورية لإعادة التوليد بالـ AI أو الاستبدال أو التنزيل للمجلد.
- **حفظ محلي منظم + دعم المعاينة الفورية في \`index.html\`**: عند ربط مجلد المشروع يتم حفظ ملفات الصور فعلياً داخل \`pic/<اسم_القسم>/\` على القرص تلقائياً، كما يتوفر زر تنزيل منظم لكل صورة مع ذاكرة معاينة فورية (\`bederpos_local_pic_cache\`) تضمن عرض الصور بسلاسة في \`index.html\` و\`admin.html\`.

---

## 7. ⏱️ التحديث الجماعي لأوقات التجهيز التلقائية (مع استثناء الإدخال اليدوي)
- **تقدير وقت التجهيز بالـ AI (\`estimatePrepTimeWithAI\`)**: عند ترك وقت التجهيز فارغاً يُقدّر النظام الوقت المناسب بالدقائق تلقائياً بناءً على نوع الصنف وحجمه.
- **زر التحديث الجماعي في شاشة الأصناف (\`bulkUpdateAutoPrepTimes\`)**: يحدّث بضغطة زر واحدة أوقات التجهيز لكافة الأصناف الفارغة أو التلقائية/الافتراضية فقط.
- **شرط الاستثناء الصارم للإدخال اليدوي (\`isManualPrepTime\`)**: أي صنف قام المستخدم بكتابة أو تعديل وقت تجهيزه يدوياً يُميّز بشارة \`يدوي ✍️\` ويُستثنى تماماً دون أي تغيير، مع عرض ملخص فوري يوضح عدد الأصناف المُحدَّثة تلقائياً وعدد الأصناف اليدوية المستثناة، وحفظ نسخة احتياطية وتحديث التوثيق تلقائياً.

---

## 8. 🔄 المزامنة التلقائية لهوية المطعم وملفات المشروع (Auto Metadata & Project Sync)
- **تحديث ديناميكي تلقائي لصفحة \`index.html\`**: تحديث \`<title>\` و \`<meta name="description">\` ووسوم المشاركة (\`og:title\`, \`og:description\`, \`og:image\`, \`twitter:*\`) وأيقونة الموقع (\`favicon\` و \`apple-touch-icon\`) فورياً من \`config.js\` أو \`localStorage\` بدون أي نصوص ثابتة لمطاعم سابقة.
- **تصدير نظيف ومكتمل**: دالة \`buildCleanExportConfig()\` تُصدّر \`restaurant.imageFolder\` و \`item.isManualPrepTime\` ومسارات \`pic/<اسم_القسم>/<اسم_الملف>\` بدقة تامة.
- **الربط المباشر مع مجلد المشروع (File System Access API)**: عند ربط مجلد المشروع يتم تحديث \`config.js\` و \`js/config.js\` و \`index.html\` وملفات الصور داخل \`pic/<اسم_القسم>/\` والنسخ الاحتياطي داخل \`BederPOS Backup web/\` وتحديث \`system-features.md\` تلقائياً على القرص.

---

## 9. ⚖️ نظام البيع بالوزن (كيلو / جرام) — v3.1
- **في لوحة التحكم (\`admin.html\`)**: مفتاح تفعيل البيع بالوزن للصنف مع تحديد سعر الكيلو، الوزن الافتراضي، خطوة الزيادة، والأوزان المقترحة الجاهزة.
- **في شاشة العميل (\`index.html\` و \`app.js\`)**: نافذة اختيار وزن تفاعلية تعرض الأوزان الجاهزة للضغط السريع (ربع كيلو، نص كيلو، تلت أرباع كيلو، كيلو...) مع إدخال يدوي بالـ **كيلو أو الجرام**، وحساب السعر والإجمالي تلقائياً، وإضافة الوزن وسعر الكيلو في السلة ورسالة واتساب.

---

## 10. 🌐🖼️ التوليد التلقائي للأسماء الإنجليزية والصور بالـ AI — v3.1
- **توليد \`nameEn\` تلقائياً (\`aiTranslateDishName\`)**: عند ترك الاسم الإنجليزي فارغاً يولّده النظام تلقائياً مع إمكانية التعديل اليدوي وحمايته بعلامة \`isManualNameEn\`.
- **زر التوليد الجماعي للأسماء الإنجليزية**: يملأ الأسماء الفارغة أو التلقائية فقط ويستثني الأسماء المدخلة يدوياً مع عرض ملخص فوري.
- **زر التوليد الجماعي لصور الـ AI للأصناف بدون صورة**: يبحث في أرشيف الصور أولاً (بأولوية القسم النشط) ثم يولّد بالـ AI ويحفظ في \`pic/<اسم_القسم>/\` مع تخطي الأصناف التي لديها صور.

---

## 11. 🔒 إخفاء لوحة التحكم وحمايتها بكلمة مرور + تنبيهات الإدارة — v3.1
- **إخفاء زر لوحة التحكم من \`index.html\`**: لا يظهر رابط الإدارة للعملاء إلا بإضافة المعامل السري \`?admin=bederpos\` لرابط المنيو.
- **شاشة قفل بكلمة مرور في \`admin.html\`**: لا تظهر أي أدوات إدارة قبل إدخال كلمة المرور (مع إعداد كلمة المرور عند أول استخدام وتخزينها مشفّرة في \`bederpos_admin_pass_hash\`).
- **تنبيهات واضحة للمدير**: توضيح أن التعديلات في المتصفح تُحفظ محلياً فقط (\`localStorage\`) لحين تصدير \`config.js\` ورفعه للاستضافة أو ربط مجلد المشروع، وأن \`admin.html\` خاصة بالمدير فقط.

---

## 12. 🩺🛒 تحديثات v3.2 (الدفع، فحص الأزرار، الخصومات، الإضافات، الطلبات)
- **إصلاح أزرار طريقة الدفع**: تفويض أحداث موثوق (\`.closest(".payment-method-btn")\`) مع تمييز النشط، وتمرير الاختيار إلى رسالة واتساب.
- **فحص سلامة الأزرار (\`runButtonHealthCheck\`)**: فحص تلقائي لجميع الأزرار وعرض تقرير بالعدد الإجمالي، السليم، والمشاكل مع نسخ احتياطي وتوثيق تلقائي.
- **الخصومات على الأصناف (\`originalPrice\`)**: عرض السعر الجديد بجانب السعر القديم مشطوباً (مثل \`100 بدل 120\`) وحساب السلة بالسعر الفعلي.
- **الإضافات الاختيارية وملاحظات الصنف والفاتورة**: اختيار إضافات مدفوعة وملاحظات خاصة بالصنف، وحقل \`ملاحظة على الفاتورة\` قبل إرسال واتساب.
- **حفظ بيانات العميل محلياً**: حفظ الاسم، الهاتف، العنوان، وطريقة الدفع المفضلة في \`bederpos_customer_profile\`.
- **إدارة الطلبات ومتابعة الحالة**: شاشة متابعة للعميل، وتبويب \`إدارة الطلبات\` للمدير لتأكيد الاستلام أو رفض الطلب مع سبب الرفض.

---

## 📈 إحصائيات النظام الحالية:
- **المطعم الحالي:** ${appConfig?.restaurant?.name || "اسم المطعم"}
- **قسم الصور النشط:** \`pic/${typeof getActiveImageFolder === "function" ? getActiveImageFolder() : "default-menu"}/\`
- **عدد الأقسام النشطة:** ${categoriesCount}
- **إجمالي الأصناف المتاحة:** ${itemsCount}
- **عدد الصور المحفوظة في الأرشيف الذكي:** ${getImageHistoryList().length}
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
  document.addEventListener("DOMContentLoaded", bootAdminWithLockGate);
} else {
  bootAdminWithLockGate();
}

// ==========================================================================
// v3.2 — فحص سلامة الأزرار (Button Health Check) + إدارة الطلبات للمدير
// ==========================================================================
window.runButtonHealthCheck = async function() {
  const els = Array.from(document.querySelectorAll("button, a.btn-admin"));
  let okCount = 0;
  const issues = [];

  els.forEach((el, idx) => {
    const label = (el.textContent || el.getAttribute("title") || el.getAttribute("aria-label") || el.id || ("زر #" + (idx + 1))).replace(/\s+/g, " ").trim().slice(0, 60);
    const cs = window.getComputedStyle(el);
    const hasAction = Boolean(
      el.getAttribute("onclick") ||
      el.getAttribute("data-tab") ||
      el.type === "submit" ||
      (el.tagName === "A" && el.getAttribute("href")) ||
      el.id === "mobileNavToggle"
    );
    const reasons = [];
    if (el.disabled) reasons.push("معطّل (disabled)");
    if (cs && cs.pointerEvents === "none") reasons.push("pointer-events: none");
    if (!hasAction) reasons.push("بدون حدث click أو رابط");
    if (reasons.length) issues.push({ id: el.id || ("btn-" + (idx + 1)), label, reason: reasons.join("، ") });
    else okCount++;
  });

  const banner = document.getElementById("buttonHealthReportBanner");
  if (banner) {
    banner.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:1rem; flex-wrap:wrap;">
        <div>
          <div style="font-weight:800; color:#7dd3fc; font-size:0.95rem;"><i class="fa-solid fa-stethoscope"></i> تقرير فحص سلامة الأزرار</div>
          <div style="font-size:0.85rem; color:#f8fafc; margin-top:0.3rem; display:flex; gap:1rem; flex-wrap:wrap;">
            <span>إجمالي الأزرار المفحوصة: <strong>${els.length}</strong></span>
            <span>تعمل بدون مشاكل: <strong style="color:#34d399;">${okCount}</strong></span>
            <span>توجد بها مشاكل: <strong style="color:${issues.length ? '#f87171' : '#34d399'};">${issues.length}</strong></span>
          </div>
          ${issues.length ? `<ul style="margin:0.5rem 0 0; padding-right:1.2rem; font-size:0.8rem; color:#fca5a5;">${issues.map(i => `<li><strong>${escapeHtml(i.label)}</strong> (${escapeHtml(i.id)}): ${escapeHtml(i.reason)}</li>`).join("")}</ul>` : ""}
        </div>
        <button type="button" class="btn-icon" onclick="document.getElementById('buttonHealthReportBanner').style.display='none'" title="إغلاق" style="width:28px; height:28px;"><i class="fa-solid fa-xmark"></i></button>
      </div>`;
    banner.style.display = "block";
  }

  createAutoBackup(`فحص سلامة الأزرار (${okCount}/${els.length} سليم)`, true);
  if (projectDirHandle && typeof writeTextFileToDir === "function") {
    try { await writeTextFileToDir(projectDirHandle, ["system-features.md"], generateSystemFeaturesDocMarkdown()); } catch (e) {}
  }
  showToast(`🩺 تم فحص ${els.length} زر: ${okCount} سليم • ${issues.length} به مشكلة`, issues.length ? "info" : "success", 5500);
  return { total: els.length, ok: okCount, issues };
};

window.renderOrdersTab = function() {
  const container = document.getElementById("adminOrdersContainer");
  const badge = document.getElementById("ordersPendingBadge");
  let orders = [];
  try { orders = JSON.parse(localStorage.getItem("bederpos_orders_list") || "[]"); } catch (e) {}
  const pendingCount = orders.filter(o => o.status === "pending").length;
  if (badge) badge.textContent = pendingCount;
  if (!container) return;

  if (!orders.length) {
    container.innerHTML = `<div class="admin-card" style="text-align:center; padding:2.5rem; color:var(--text-muted);"><i class="fa-solid fa-clipboard-list" style="font-size:2.2rem; margin-bottom:0.5rem;"></i><p>لا توجد طلبات مسجلة حتى الآن.</p></div>`;
    return;
  }

  const currency = (appConfig?.restaurant?.currency) || "ج.م";
  container.innerHTML = orders.map(o => {
    const stLabel = o.status === "confirmed" ? "مؤكد الاستلام ✅" : (o.status === "rejected" ? "مرفوض ❌" : "قيد الانتظار ⏳");
    const stColor = o.status === "confirmed" ? "#34d399" : (o.status === "rejected" ? "#f87171" : "#fbbf24");
    return `
      <div class="admin-card" style="padding:1rem 1.25rem;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.5rem;">
          <strong style="color:#fff;">${escapeHtml(o.id)} — ${escapeHtml(o.customerName || "عميل")}</strong>
          <span style="font-weight:800; color:${stColor};">${stLabel}</span>
        </div>
        <div style="font-size:0.83rem; color:var(--text-secondary); margin-bottom:0.4rem;">
          ${o.customerPhone ? `📱 ${escapeHtml(o.customerPhone)} • ` : ""}${o.address ? `📍 ${escapeHtml(o.address)} • ` : ""}💳 ${escapeHtml(o.paymentMethod || "")} • 💰 <strong>${Number(o.total || 0).toFixed(2)} ${currency}</strong>
        </div>
        <div style="font-size:0.85rem; color:#f8fafc; margin-bottom:0.4rem;">
          ${(o.items || []).map(i => `${escapeHtml(i.name)}${i.sizeName ? ` (${escapeHtml(i.sizeName)})` : ""} ×${i.quantity}`).join("، ")}
        </div>
        ${o.invoiceNote ? `<div style="font-size:0.8rem; color:#fde68a; margin-bottom:0.4rem;">📝 ملاحظة الفاتورة: ${escapeHtml(o.invoiceNote)}</div>` : ""}
        ${o.status === "rejected" && o.rejectionReason ? `<div style="font-size:0.82rem; color:#fca5a5; margin-bottom:0.5rem;">سبب الرفض: ${escapeHtml(o.rejectionReason)}</div>` : ""}
        <div style="display:flex; gap:0.5rem; flex-wrap:wrap; margin-top:0.5rem;">
          <button type="button" class="btn-admin btn-success" onclick="confirmOrderStatus('${escapeHtml(o.id)}')"><i class="fa-solid fa-check"></i> تأكيد الاستلام</button>
          <button type="button" class="btn-admin btn-outline-danger" onclick="rejectOrderWithReason('${escapeHtml(o.id)}')"><i class="fa-solid fa-xmark"></i> رفض الطلب</button>
        </div>
      </div>`;
  }).join("");
};

window.confirmOrderStatus = function(orderId) {
  let orders = [];
  try { orders = JSON.parse(localStorage.getItem("bederpos_orders_list") || "[]"); } catch (e) {}
  const target = orders.find(o => o.id === orderId);
  if (!target) return;
  target.status = "confirmed";
  target.rejectionReason = "";
  localStorage.setItem("bederpos_orders_list", JSON.stringify(orders));
  createAutoBackup(`تأكيد استلام الطلب ${orderId}`, true);
  renderOrdersTab();
  showToast(`✅ تم تأكيد استلام الطلب ${orderId}`, "success");
};

window.rejectOrderWithReason = function(orderId) {
  const reason = prompt("اكتب سبب رفض الطلب (سيظهر للعميل):");
  if (reason === null) return;
  const cleanReason = reason.trim();
  if (!cleanReason) { showToast("يرجى كتابة سبب الرفض أولاً", "error"); return; }
  let orders = [];
  try { orders = JSON.parse(localStorage.getItem("bederpos_orders_list") || "[]"); } catch (e) {}
  const target = orders.find(o => o.id === orderId);
  if (!target) return;
  target.status = "rejected";
  target.rejectionReason = cleanReason;
  localStorage.setItem("bederpos_orders_list", JSON.stringify(orders));
  createAutoBackup(`رفض الطلب ${orderId}: ${cleanReason}`, true);
  renderOrdersTab();
  showToast(`❌ تم رفض الطلب ${orderId} وحفظ السبب`, "info");
};
