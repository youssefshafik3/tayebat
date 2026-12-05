"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  DICT,
  currencyLabel,
  translateCategory,
  translatePaymentMethod,
  translateServerMessage,
  translateStatus,
  translateVehicle,
  type Language,
} from "@/lib/i18n";

export type ThemeMode = "light" | "dark";
export type { Language };

interface ThemeLangContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  lang: Language;
  isAr: boolean;
  toggleLang: () => void;
  t: (key: string, fallback?: string) => string;
  /** Ergonomic inline bilingual helper: L("English text", "نص مصري مهذب") */
  L: (en: string, ar: string) => string;
  tStatus: (status: string) => string;
  tCategory: (cat: string) => string;
  tPay: (method: string | null | undefined) => string;
  tVehicle: (v: string) => string;
  tMsg: (msg: string, code?: number) => string;
  egp: string;
  cartBounceTick: number;
  triggerCartBounce: () => void;
}

const ThemeLangContext = createContext<ThemeLangContextValue | null>(null);

export function ThemeLanguageProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>("dark");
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

  const L = useCallback(
    (en: string, ar: string) => (lang === "ar" ? ar : en),
    [lang]
  );

  const tStatus = useCallback((s: string) => translateStatus(s, lang), [lang]);
  const tCategory = useCallback((c: string) => translateCategory(c, lang), [lang]);
  const tPay = useCallback((m: string | null | undefined) => translatePaymentMethod(m, lang), [lang]);
  const tVehicle = useCallback((v: string) => translateVehicle(v, lang), [lang]);
  const tMsg = useCallback((m: string, code?: number) => translateServerMessage(m, code, lang), [lang]);

  const triggerCartBounce = useCallback(() => {
    setCartBounceTick((n) => n + 1);
  }, []);

  return (
    <ThemeLangContext.Provider
      value={{
        theme,
        toggleTheme,
        lang,
        isAr: lang === "ar",
        toggleLang,
        t,
        L,
        tStatus,
        tCategory,
        tPay,
        tVehicle,
        tMsg,
        egp: currencyLabel(lang),
        cartBounceTick,
        triggerCartBounce,
      }}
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
