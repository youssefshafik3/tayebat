"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export type ThemeMode = "light" | "dark";
export type Language = "en" | "ar";

const DICT: Record<string, { en: string; ar: string }> = {
  brandName: { en: "Tayebat", ar: "الطيبات" },
  brandTagline: {
    en: "Local Business Delivery & Fulfillment",
    ar: "نظام الطيبات لتوصيل المطاعم والصيدليات",
  },
  demoAccount: { en: "Demo account", ar: "حساب تجريبي" },
  sqlServer: { en: "SQL Server", ar: "خادم SQL" },
  logout: { en: "Log out", ar: "خروج" },
  password: { en: "Password", ar: "كلمة المرور" },
  changePassword: { en: "Change Password", ar: "تغيير كلمة المرور" },
  cancel: { en: "Cancel", ar: "إلغاء" },
  confirm: { en: "Confirm", ar: "تأكيد" },
  save: { en: "Save", ar: "حفظ" },
  search: { en: "Search", ar: "بحث" },
  reset: { en: "Reset", ar: "إعادة ضبط" },
  exportCsv: { en: "Export CSV", ar: "تصدير CSV" },

  // Roles
  Customer: { en: "Customer", ar: "عميل" },
  Partner: { en: "Partner", ar: "شريك" },
  Rider: { en: "Rider", ar: "مندوب" },
  Admin: { en: "Admin", ar: "مدير" },
  "Super Admin": { en: "Super Admin", ar: "مدير عام" },
  "Zone Admin": { en: "Zone Admin", ar: "مدير منطقة" },

  // Nav (short, non-wrapping labels!)
  navDashboard: { en: "Dashboard", ar: "الرئيسية" },
  navGovernance: { en: "Governance", ar: "الحوكمة" },
  navCustomers: { en: "Vouchers", ar: "القسائم" },
  navZones: { en: "Zones", ar: "المناطق" },
  navInsights: { en: "Insights", ar: "التقارير" },
  navMyBusiness: { en: "Business", ar: "المتجر" },
  navProducts: { en: "Products", ar: "المنتجات" },
  navSales: { en: "Performance", ar: "الأداء" },
  navDeliveries: { en: "Deliveries", ar: "التوصيلات" },
  navEarnings: { en: "Earnings", ar: "الأرباح" },
  navBrowse: { en: "Explore", ar: "استكشاف" },
  navCart: { en: "Cart", ar: "السلة" },
  navOrders: { en: "Orders", ar: "طلباتي" },
  navFavorites: { en: "Favorites", ar: "المفضلة" },
  navAccount: { en: "Account", ar: "حسابي" },

  // Start page
  chooseAccountType: { en: "1. Choose Your Account Type", ar: "1. اختر نوع الحساب" },
  tryGuestDemo: { en: "Try a Demo Account", ar: "جرّب حساباً تجريبياً" },
  signIn: { en: "Sign In", ar: "تسجيل الدخول" },
  register: { en: "Register", ar: "إنشاء حساب" },
  loginOnly: { en: "Login Only", ar: "دخول فقط" },

  // Customer Browse (Restaurants vs Pharmacies)
  chooseService: {
    en: "What are you looking for today?",
    ar: "ماذا تبحث عنه اليوم؟",
  },
  restaurants: { en: "Restaurants", ar: "المطاعم" },
  restaurantsSub: {
    en: "Fresh meals, grills, pizza, sushi & desserts",
    ar: "وجبات طازجة، مشويات، بيتزا، سوشي وحلويات",
  },
  pharmacies: { en: "Pharmacies", ar: "الصيدليات" },
  pharmaciesSub: {
    en: "Medicines, vitamins, painkillers & personal care",
    ar: "أدوية، فيتامينات، مسكنات وعناية شخصية",
  },
  recommendedForYou: { en: "Recommended For You", ar: "مقترح خصيصاً لك" },
  openNow: { en: "Open now", ar: "مفتوح الآن" },
  closedNow: { en: "Closed", ar: "مغلق" },
  open24h: { en: "Open 24h", ar: "مفتوح 24 ساعة" },
  deliversToZone: { en: "Delivers to your zone", ar: "يوصل لمنطقتك" },
  otherZone: { en: "Other zone", ar: "منطقة أخرى" },
  addToCart: { en: "Add to Cart", ar: "أضف للسلة" },
  openMenu: { en: "Open Menu", ar: "عرض القائمة" },
  openPharmacy: { en: "Open Pharmacy", ar: "عرض الصيدلية" },
  quickJump: { en: "Quick Jump (Ctrl+K)", ar: "انتقال سريع (Ctrl+K)" },
  notifications: { en: "Alerts", ar: "التنبيهات" },
  printReceipt: { en: "Print Receipt", ar: "طباعة الفاتورة" },
};

interface ThemeLangContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  lang: Language;
  toggleLang: () => void;
  t: (key: string, fallback?: string) => string;
  cartBounceTick: number;
  triggerCartBounce: () => void;
}

const ThemeLangContext = createContext<ThemeLangContextValue | null>(null);

export function ThemeLanguageProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [lang, setLang] = useState<Language>("en");
  const [cartBounceTick, setCartBounceTick] = useState(0);

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem("tayebat_theme") as ThemeMode | null;
      const savedLang = localStorage.getItem("tayebat_lang") as Language | null;
      if (savedTheme === "dark" || savedTheme === "light") setTheme(savedTheme);
      if (savedLang === "ar" || savedLang === "en") setLang(savedLang);
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-theme", theme);
    if (theme === "dark") root.classList.add("dark");
    else root.classList.remove("dark");
    try {
      localStorage.setItem("tayebat_theme", theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("lang", lang);
    root.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");
    try {
      localStorage.setItem("tayebat_lang", lang);
    } catch {
      // ignore
    }
  }, [lang]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  }, []);

  const toggleLang = useCallback(() => {
    setLang((prev) => (prev === "en" ? "ar" : "en"));
  }, []);

  const t = useCallback(
    (key: string, fallback?: string) => {
      const entry = DICT[key];
      if (!entry) return fallback ?? key;
      return entry[lang];
    },
    [lang]
  );

  const triggerCartBounce = useCallback(() => {
    setCartBounceTick((n) => n + 1);
  }, []);

  return (
    <ThemeLangContext.Provider
      value={{ theme, toggleTheme, lang, toggleLang, t, cartBounceTick, triggerCartBounce }}
    >
      {children}
    </ThemeLangContext.Provider>
  );
}

export function useThemeLang() {
  const ctx = useContext(ThemeLangContext);
  if (!ctx) throw new Error("useThemeLang must be used inside ThemeLanguageProvider");
  return ctx;
}
