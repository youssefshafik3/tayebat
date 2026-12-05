"use client";

/**
 * Start Page — Tayebat Login & Registration Portal (نظام الطيبات)
 * Fully localized in English & polished Egyptian Arabic (RTL).
 */

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Languages,
  Leaf,
  MapPin,
  Moon,
  Sparkles,
  Sun,
  Zap,
} from "lucide-react";
import { api } from "@/lib/apiClient";
import { AlertBanner, useFeedback } from "@/components/ui/FeedbackBanner";
import { Button, Card } from "@/components/ui/Primitives";
import { FaqSection } from "@/components/ui/FaqSection";
import { TayebatChatbot } from "@/components/ui/TayebatChatbot";
import { TeamFooter } from "@/components/layout/TeamFooter";
import { useThemeLang } from "@/components/providers/ThemeLanguageProvider";
import { ASSETS } from "@/lib/assetMap";
import { getPasswordStrength } from "@/lib/formatters";
import type { SessionUser, UserRole, Zone } from "@/types/database";

const ROLE_META: Record<
  UserRole,
  {
    label: string;
    labelAr: string;
    subtitle: string;
    subtitleAr: string;
    canRegister: boolean;
    home: string;
  }
> = {
  Customer: {
    label: "Customer",
    labelAr: "عميل",
    subtitle: "Choose Restaurants or Pharmacies, build carts, and track live ETAs",
    subtitleAr: "اختار بين المطاعم والصيدليات، جهّز سلتك وتابع طلبك لحظة بلحظة",
    canRegister: true,
    home: "/customer",
  },
  Partner: {
    label: "Partner",
    labelAr: "شريك",
    subtitle: "Register your restaurant or pharmacy, manage products & promos",
    subtitleAr: "سجّل مطعمك أو صيدليتك، وأدر منتجاتك وعروضك ومبيعاتك بسهولة",
    canRegister: true,
    home: "/partner",
  },
  Rider: {
    label: "Rider",
    labelAr: "مندوب توصيل",
    subtitle: "Toggle availability, pick up and deliver orders, track earnings",
    subtitleAr: "فعّل جاهزيتك، استلم وسلّم الطلبات وتابع أرباحك وتقييماتك",
    canRegister: true,
    home: "/rider",
  },
  Admin: {
    label: "Admin",
    labelAr: "مدير النظام",
    subtitle: "Govern businesses, zones, vouchers, blacklists & platform insights",
    subtitleAr: "إدارة المتاجر والمناطق والقسائم والحظر وتقارير المنصة بالكامل",
    canRegister: false,
    home: "/admin",
  },
};

const DEMO_ACCOUNTS: {
  role: UserRole;
  label: string;
  labelAr: string;
  username: string;
  password: string;
}[] = [
  { role: "Customer", label: "Customer · Ahmed (500 EGP)", labelAr: "عميل · أحمد سالم (500 جنيه)", username: "ahmed.salem", password: "Pass@017" },
  { role: "Customer", label: "Customer · Sara", labelAr: "عميل · سارة مصطفى", username: "sara.mostafa", password: "Pass@018" },
  { role: "Admin", label: "Super Admin · Mona", labelAr: "مدير عام · منى حسن", username: "mona.hassan", password: "Pass@001" },
  { role: "Admin", label: "Zone Admin · Karim (Maadi)", labelAr: "مدير منطقة · كريم (المعادي)", username: "karim.adel", password: "Pass@002" },
  { role: "Partner", label: "Partner · Koshary El Tahrir", labelAr: "شريك · كشري التحرير", username: "tarek.fouad", password: "Pass@004" },
  { role: "Partner", label: "Partner · Seif Pharmacy", labelAr: "شريك · صيدلية سيف", username: "seif.mahmoud", password: "Pass@006" },
  { role: "Partner", label: "Partner · New (Mai)", labelAr: "شريك جديد · مي لطفي", username: "mai.lotfy", password: "Pass@011" },
  { role: "Rider", label: "Rider · Ali (Maadi)", labelAr: "مندوب · علي إبراهيم (المعادي)", username: "ali.ibrahim", password: "Pass@012" },
];

export default function StartPage() {
  const router = useRouter();
  const { notifyResult } = useFeedback();
  const { theme, toggleTheme, lang, toggleLang, t, L, egp } = useThemeLang();

  const [role, setRole] = useState<UserRole>("Customer");
  const [mode, setMode] = useState<"login" | "register">("login");
  const [showPassword, setShowPassword] = useState(false);
  const [zones, setZones] = useState<Zone[]>([]);
  const [dbMode, setDbMode] = useState<"mock" | "mssql">("mock");
  const [existingSession, setExistingSession] = useState<SessionUser | null>(null);
  const [formError, setFormError] = useState<{ msg: string; code?: number } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const [firstName, setFirstName] = useState("");
  const [middleName, setMiddleName] = useState("");
  const [lastName, setLastName] = useState("");
  const [regUsername, setRegUsername] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [dob, setDob] = useState("");
  const [vehicleType, setVehicleType] = useState("Motorcycle");
  const [plateNo, setPlateNo] = useState("");
  const [licenseNo, setLicenseNo] = useState("");
  const [zoneId, setZoneId] = useState<string>("");

  useEffect(() => {
    api.get<Zone[]>("/api/zones").then((res) => {
      if (res.dbMode) setDbMode(res.dbMode);
      if (res.ok && res.data) {
        setZones(res.data);
        if (res.data.length > 0) setZoneId(String(res.data[0].zone_id));
      }
    });
    api.get<SessionUser | null>("/api/auth/session").then((res) => {
      if (res.data) setExistingSession(res.data);
    });
  }, []);

  function selectRole(nextRole: UserRole) {
    setRole(nextRole);
    setFormError(null);
    if (!ROLE_META[nextRole].canRegister) {
      setMode("login");
    }
  }

  async function signInWithCredentials(targetRole: UserRole, u: string, p: string) {
    setFormError(null);
    setSubmitting(true);
    const res = await api.post<SessionUser>("/api/auth/login", {
      role: targetRole,
      username: u.trim(),
      password: p,
    });
    setSubmitting(false);

    if (!res.ok) {
      setFormError({ msg: res.message, code: res.code });
      notifyResult(res);
      return;
    }

    notifyResult(res);
    router.push(ROLE_META[targetRole].home);
    router.refresh();
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!username.trim() || !password) {
      setFormError({
        msg: L(
          "Please enter both your username and password.",
          "من فضلك اكتب اسم المستخدم وكلمة السر الأول."
        ),
        code: -1,
      });
      return;
    }
    await signInWithCredentials(role, username, password);
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!firstName.trim() || !lastName.trim() || !regUsername.trim() || !regPassword || !email.trim()) {
      setFormError({
        msg: L(
          "Please fill in all required fields (First Name, Last Name, Username, Email, Password).",
          "املا كل الخانات المطلوبة (الاسم الأول، الاسم الأخير، اسم المستخدم، الإيميل، وكلمة السر)."
        ),
        code: -1,
      });
      return;
    }
    if (phone.trim() && !/^\d{11}$/.test(phone.trim())) {
      setFormError({
        msg: L(
          "Phone number must be exactly 11 digits (numbers only, e.g. 01012345678).",
          "رقم الموبايل لازم يكون 11 رقم بالظبط (أرقام بس زي 01012345678)."
        ),
        code: -1,
      });
      return;
    }
    if (dob && dob > new Date().toISOString().slice(0, 10)) {
      setFormError({
        msg: L(
          "Date of birth cannot be in the future.",
          "تاريخ الميلاد مش ممكن يكون في المستقبل."
        ),
        code: -1,
      });
      return;
    }
    if (role === "Rider" && (!vehicleType.trim() || !plateNo.trim() || !licenseNo.trim() || !zoneId)) {
      setFormError({
        msg: L(
          "Riders must provide vehicle type, plate number, license number, and delivery zone.",
          "المندوب لازم يدخل نوع الوسيلة، رقم اللوحة، رقم الرخصة، ومنطقة التوصيل."
        ),
        code: -1,
      });
      return;
    }

    setSubmitting(true);
    const res = await api.post("/api/auth/register", {
      role,
      first_name: firstName.trim(),
      middle_name: middleName.trim() || null,
      last_name: lastName.trim(),
      username: regUsername.trim(),
      password: regPassword,
      email: email.trim(),
      phone: phone.trim() || null,
      dob: dob || null,
      vehicle_type: vehicleType.trim(),
      plate_no: plateNo.trim(),
      license_no: licenseNo.trim(),
      zone_id: zoneId ? Number(zoneId) : null,
    });
    setSubmitting(false);

    if (!res.ok) {
      setFormError({ msg: res.message, code: res.code });
      notifyResult(res);
      return;
    }

    notifyResult(res);
    setMode("login");
    setUsername(regUsername.trim());
    setPassword("");
  }

  const strength = regPassword ? getPasswordStrength(regPassword) : null;
  const currentRoleLabel = lang === "ar" ? ROLE_META[role].labelAr : ROLE_META[role].label;

  const ZONE_AR_NAMES: Record<string, string> = {
    Maadi: "المعادي",
    Zamalek: "الزمالك",
    "New Cairo": "القاهرة الجديدة",
    Heliopolis: "مصر الجديدة",
  };

  return (
    <div className="min-h-screen overflow-x-hidden">
      {/* Hero Section */}
      <section
        className="relative overflow-hidden border-b"
        style={{
          backgroundColor: "var(--bg-card)",
          borderColor: "var(--border-subtle)",
        }}
      >
        <Leaf
          className="pointer-events-none absolute top-10 start-8 h-16 w-16 opacity-[0.07] animate-float-slow"
          style={{ color: "var(--primary)" }}
        />
        <Leaf
          className="pointer-events-none absolute bottom-12 end-10 h-20 w-20 opacity-[0.07] animate-float-slow"
          style={{ color: "var(--honey)", animationDelay: "1.5s" }}
        />

        <div className="mx-auto max-w-6xl px-4 pt-6 pb-14 sm:px-6">
          {/* Top Bar */}
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 animate-logo-in">
              <img
                src={ASSETS.appLogo}
                alt={L("Tayebat Bowl Logo", "شعار الطيبات")}
                className="h-12 w-12 rounded-2xl object-cover shadow-md border"
                style={{ borderColor: "var(--border-color)" }}
              />
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight" style={{ color: "var(--text-primary)" }}>
                  {L("Tayebat Delivery Platform", "منصة الطيبات للتوصيل")}
                </h1>
                <p className="text-xs sm:text-sm" style={{ color: "var(--text-muted)" }}>
                  {t("brandTagline")}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span
                title={
                  dbMode === "mssql"
                    ? L("Connected live to SQL Server Milestone 2 database", "متصل مباشرة بقاعدة بيانات SQL Server")
                    : L("Seeded demo account environment using seed_data.sql", "شغال ببيانات تجريبية جاهزة من seed_data.sql")
                }
                className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold cursor-help"
                style={
                  dbMode === "mssql"
                    ? {
                        backgroundColor: "var(--primary-soft)",
                        borderColor: "var(--primary)",
                        color: "var(--primary-text-on-soft)",
                      }
                    : {
                        backgroundColor: "var(--honey-soft)",
                        borderColor: "var(--honey-border)",
                        color: "var(--honey-text)",
                      }
                }
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: dbMode === "mssql" ? "var(--primary)" : "var(--honey)" }}
                />
                {dbMode === "mssql" ? t("sqlServer") : t("demoAccount")}
              </span>

              <button
                type="button"
                onClick={toggleLang}
                className="inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold cursor-pointer btn-micro"
                style={{
                  backgroundColor: "var(--bg-soft)",
                  borderColor: "var(--border-color)",
                  color: "var(--text-primary)",
                }}
              >
                <Languages className="h-3.5 w-3.5" style={{ color: "var(--primary)" }} />
                {lang === "en" ? "العربية" : "English"}
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                className="rounded-xl border p-2 cursor-pointer btn-micro"
                style={{
                  backgroundColor: "var(--bg-soft)",
                  borderColor: "var(--border-color)",
                  color: "var(--honey)",
                }}
                aria-label={L("Toggle theme", "تبديل الوضع الليلي")}
              >
                {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Hero Content + Custom Start Page Hero Artwork */}
          <div className="grid items-center gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-4">
              <div
                className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold"
                style={{
                  backgroundColor: "var(--primary-soft)",
                  borderColor: "var(--primary)",
                  color: "var(--primary-text-on-soft)",
                }}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>
                  {L(
                    "Restaurants & Pharmacies · One Unified Platform",
                    "مطاعم وصيدليات منطقتك كلها في مكان واحد"
                  )}
                </span>
              </div>

              <h2 className="text-3xl sm:text-4xl font-extrabold leading-tight tracking-tight" style={{ color: "var(--text-primary)" }}>
                {L(
                  "Warm local meals & trusted pharmacy essentials, delivered fast.",
                  "أكلك السخن وطلبات الصيدلية بتوصلك لحد باب البيت بسرعة وأمان."
                )}
              </h2>

              <p className="text-sm sm:text-base max-w-xl leading-relaxed" style={{ color: "var(--text-muted)" }}>
                {L(
                  "Dedicated portals for Customers, Restaurant & Pharmacy Partners, Riders, and Platform Admins — powered by Milestone 2 database procedures.",
                  "بوابات مخصصة للعملاء، وأصحاب المطاعم والصيدليات، ومندوبي التوصيل، ومديري المنصة — متصلة مباشرة بقاعدة البيانات."
                )}
              </p>

              {/* One-click Guest Demo Launcher */}
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <Button
                  size="md"
                  loading={submitting}
                  onClick={() => signInWithCredentials("Customer", "ahmed.salem", "Pass@017")}
                >
                  <Zap className="h-4 w-4" />
                  {L("Try as Guest Customer (Ahmed)", "جرّب كعميل على طول (أحمد)")}
                </Button>
                <Button
                  size="md"
                  variant="secondary"
                  loading={submitting}
                  onClick={() => signInWithCredentials("Admin", "mona.hassan", "Pass@001")}
                >
                  {L("Try Super Admin (Mona)", "جرّب كمدير عام (منى)")}
                </Button>
              </div>

              {/* Cairo Zone Coverage Strip */}
              {zones.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <span
                    className="inline-flex items-center gap-1.5 text-xs font-bold"
                    style={{ color: "var(--text-muted)" }}
                  >
                    <MapPin className="h-3.5 w-3.5" style={{ color: "var(--primary)" }} />
                    {L("Delivering across:", "بنوصّل في:")}
                  </span>
                  {zones.map((z) => (
                    <span
                      key={z.zone_id}
                      className="rounded-full border px-2.5 py-0.5 text-[11px] font-semibold"
                      style={{
                        backgroundColor: "var(--bg-soft)",
                        borderColor: "var(--border-color)",
                        color: "var(--text-primary)",
                      }}
                    >
                      {lang === "ar" ? (ZONE_AR_NAMES[z.zone_name] ?? z.zone_name) : z.zone_name}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-5">
              <div
                className="relative overflow-hidden rounded-3xl border shadow-xl"
                style={{ borderColor: "var(--border-color)" }}
              >
                <img
                  src={ASSETS.startHero}
                  alt={L("Tayebat delivery platform", "منصة الطيبات")}
                  className="h-56 sm:h-64 w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                <div className="absolute bottom-3 inset-x-3 flex items-center justify-between gap-2">
                  <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-[#2B2118] shadow-xs">
                    🍽️ {t("restaurants")}
                  </span>
                  <span
                    className="rounded-full px-3 py-1 text-xs font-bold text-white shadow-xs"
                    style={{ backgroundColor: "var(--pharmacy)" }}
                  >
                    💊 {t("pharmacies")}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Organic Wave Divider */}
        <svg
          viewBox="0 0 1440 56"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="block w-full h-7 sm:h-10"
          preserveAspectRatio="none"
        >
          <path
            d="M0 24C240 60 480 -8 720 26C960 60 1200 4 1440 28V56H0V24Z"
            style={{ fill: "var(--bg-page)" }}
          />
        </svg>
      </section>

      {/* Main Portal Grid */}
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 animate-page-enter">
        {existingSession && (
          <div
            className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-3.5 text-sm"
            style={{
              backgroundColor: "var(--primary-soft)",
              borderColor: "var(--primary)",
              color: "var(--primary-text-on-soft)",
            }}
          >
            <span>
              {L("You are currently signed in as", "إنت مسجّل دخول دلوقتي بحساب")}{" "}
              <strong>{existingSession.displayName || existingSession.username}</strong> (
              {t(existingSession.role)}).
            </span>
            <Button size="sm" onClick={() => router.push(ROLE_META[existingSession.role].home)}>
              {L(`Continue to ${existingSession.role} Home`, `كمل لصفحة ${t(existingSession.role)}`)}
              <ArrowRight className="h-4 w-4 rtl:rotate-180" />
            </Button>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Column: 4 Role Cards + Quick-Fill Seed Accounts */}
          <div className="space-y-6 lg:col-span-5">
            <Card className="p-5">
              <h2 className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                {t("chooseAccountType")}
              </h2>
              <div className="mt-3 grid gap-2.5">
                {(Object.keys(ROLE_META) as UserRole[]).map((r, idx) => {
                  const meta = ROLE_META[r];
                  const selected = role === r;
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => selectRole(r)}
                      style={{
                        animationDelay: `${idx * 50}ms`,
                        backgroundColor: selected ? "var(--primary-soft)" : "var(--bg-card)",
                        borderColor: selected ? "var(--primary)" : "var(--border-color)",
                      }}
                      className={`animate-stagger flex items-center gap-3.5 rounded-2xl border p-3 text-start transition-all cursor-pointer ${
                        selected ? "shadow-sm ring-2 ring-[var(--ring-glow)]" : "hover:brightness-98"
                      }`}
                    >
                      <img
                        src={ASSETS.roleAvatar[r]}
                        alt={lang === "ar" ? meta.labelAr : meta.label}
                        className="h-12 w-12 shrink-0 rounded-xl object-cover border shadow-xs"
                        style={{ borderColor: selected ? "var(--primary)" : "var(--border-color)" }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-extrabold" style={{ color: "var(--text-primary)" }}>
                            {lang === "ar" ? meta.labelAr : meta.label}
                          </span>
                          {!meta.canRegister && (
                            <span
                              className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                              style={{
                                backgroundColor: "var(--honey-soft)",
                                color: "var(--honey-text)",
                              }}
                            >
                              {t("loginOnly")}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs leading-snug" style={{ color: "var(--text-muted)" }}>
                          {lang === "ar" ? meta.subtitleAr : meta.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </Card>

            {/* Quick-Fill Seed Accounts */}
            <Card className="p-5">
              <div className="flex items-center gap-2 text-sm font-bold" style={{ color: "var(--text-primary)" }}>
                <Sparkles className="h-4 w-4" style={{ color: "var(--honey)" }} />
                <span>{L("Try a Demo Account (seed_data.sql)", "حسابات تجريبية جاهزة")}</span>
              </div>
              <p className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>
                {L(
                  "Click any seeded account to auto-fill credentials (or double-click to sign in immediately).",
                  "اضغط على أي حساب عشان يملا البيانات لوحده، أو اضغط مرتين عشان تدخل على طول."
                )}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.username}
                    type="button"
                    onClick={() => {
                      setRole(acc.role);
                      setMode("login");
                      setUsername(acc.username);
                      setPassword(acc.password);
                      setFormError(null);
                    }}
                    onDoubleClick={() => signInWithCredentials(acc.role, acc.username, acc.password)}
                    className="btn-micro rounded-xl border px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                    style={{
                      backgroundColor: "var(--bg-soft)",
                      borderColor: "var(--border-color)",
                      color: "var(--text-primary)",
                    }}
                  >
                    {lang === "ar" ? acc.labelAr : acc.label}
                  </button>
                ))}
              </div>
            </Card>
          </div>

          {/* Right Column: Role Banner + Login / Register Form */}
          <div className="lg:col-span-7">
            <Card className="overflow-hidden">
              <div className="relative h-36 sm:h-40 w-full overflow-hidden border-b" style={{ borderColor: "var(--border-subtle)" }}>
                <img
                  key={role}
                  src={ASSETS.roleLogin[role]}
                  alt={`${role} portal`}
                  className="h-full w-full object-cover animate-page-enter"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent" />
                <div className="absolute bottom-3.5 inset-x-5 flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-extrabold text-white drop-shadow-xs">
                      {mode === "login"
                        ? L(`${role} Sign In`, `دخول ${currentRoleLabel}`)
                        : L(`${role} Registration`, `حساب ${currentRoleLabel} جديد`)}
                    </h2>
                    <p className="text-xs text-white/85 mt-0.5">
                      {mode === "login"
                        ? L(
                            `Sign in with your ${role.toLowerCase()} username and password.`,
                            `ادخل باسم المستخدم وكلمة السر بتوع حساب ${currentRoleLabel}.`
                          )
                        : L(
                            `Create a new ${role.toLowerCase()} account on Tayebat.`,
                            `اعمل حساب ${currentRoleLabel} جديد على منصة الطيبات.`
                          )}
                    </p>
                  </div>

                  {ROLE_META[role].canRegister && (
                    <div className="inline-flex rounded-xl bg-black/35 p-1 backdrop-blur-md border border-white/20">
                      <button
                        type="button"
                        onClick={() => {
                          setMode("login");
                          setFormError(null);
                        }}
                        className={`rounded-lg px-3.5 py-1.5 text-xs font-bold cursor-pointer transition-all ${
                          mode === "login" ? "bg-white text-[#2B2118] shadow-xs" : "text-white/85"
                        }`}
                      >
                        {t("signIn")}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMode("register");
                          setFormError(null);
                        }}
                        className={`rounded-lg px-3.5 py-1.5 text-xs font-bold cursor-pointer transition-all ${
                          mode === "register" ? "bg-white text-[#2B2118] shadow-xs" : "text-white/85"
                        }`}
                      >
                        {t("register")}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="p-6 sm:p-7">
                {formError && (
                  <div className="mb-5">
                    <AlertBanner
                      variant="error"
                      title={L("Could not proceed", "حصلت مشكلة")}
                      message={formError.msg}
                      code={formError.code}
                    />
                  </div>
                )}

                {mode === "login" ? (
                  <form onSubmit={handleLogin} className="space-y-4">
                    <div>
                      <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                        {L("Username *", "اسم المستخدم *")}
                      </label>
                      <input
                        type="text"
                        required
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder={
                          role === "Admin"
                            ? L("e.g. mona.hassan", "مثال: mona.hassan")
                            : L("Enter your username", "اكتب اسم المستخدم بتاعك")
                        }
                        className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                        {L("Password *", "كلمة السر *")}
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword ? "text" : "password"}
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder={L("Enter your password", "اكتب كلمة السر")}
                          className="w-full rounded-xl border ps-3.5 pe-10 py-2.5 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute end-3 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 cursor-pointer"
                          aria-label={L("Toggle password visibility", "إظهار أو إخفاء كلمة السر")}
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    <Button type="submit" size="lg" loading={submitting} className="w-full">
                      {L(`Sign In as ${role}`, `تسجيل الدخول كـ ${currentRoleLabel}`)}
                    </Button>
                  </form>
                ) : (
                  <form onSubmit={handleRegister} className="space-y-4">
                    <div className="grid gap-3.5 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                          {L("First Name *", "الاسم الأول *")}
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={30}
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          className="w-full rounded-xl border px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                          {L("Middle Name", "الاسم الأوسط")}
                        </label>
                        <input
                          type="text"
                          maxLength={30}
                          value={middleName}
                          onChange={(e) => setMiddleName(e.target.value)}
                          className="w-full rounded-xl border px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                          {L("Last Name *", "الاسم الأخير *")}
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={30}
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          className="w-full rounded-xl border px-3 py-2 text-sm"
                        />
                      </div>
                    </div>

                    <div className="grid gap-3.5 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                          {L("Username *", "اسم المستخدم *")}
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={30}
                          value={regUsername}
                          onChange={(e) => setRegUsername(e.target.value)}
                          className="w-full rounded-xl border px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                          {L("Email *", "البريد الإلكتروني *")}
                        </label>
                        <input
                          type="email"
                          required
                          maxLength={100}
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full rounded-xl border px-3 py-2 text-sm"
                        />
                      </div>
                    </div>

                    <div className="grid gap-3.5 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                          {L("Password *", "كلمة السر *")}
                        </label>
                        <div className="relative">
                          <input
                            type={showPassword ? "text" : "password"}
                            required
                            maxLength={30}
                            value={regPassword}
                            onChange={(e) => setRegPassword(e.target.value)}
                            className="w-full rounded-xl border ps-3 pe-9 py-2 text-sm"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute end-2.5 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 cursor-pointer"
                            aria-label={L("Toggle password visibility", "إظهار أو إخفاء كلمة السر")}
                          >
                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                        {strength && (
                          <div className="mt-1.5 space-y-1">
                            <div className="flex gap-1">
                              {[1, 2, 3, 4].map((lvl) => (
                                <span
                                  key={lvl}
                                  className="h-1 flex-1 rounded-full transition-colors"
                                  style={{
                                    backgroundColor:
                                      lvl <= strength.score ? strength.color : "var(--border-color)",
                                  }}
                                />
                              ))}
                            </div>
                            <p className="text-[11px] font-semibold" style={{ color: strength.color }}>
                              {lang === "ar" ? strength.labelAr : strength.label}
                            </p>
                          </div>
                        )}
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                          {L("Phone (11 digits)", "رقم الموبايل (11 رقم)")}
                        </label>
                        <input
                          type="tel"
                          maxLength={11}
                          placeholder="01012345678"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          className="w-full rounded-xl border px-3 py-2 text-sm"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                          {L("Date of Birth", "تاريخ الميلاد")}
                        </label>
                        <input
                          type="date"
                          value={dob}
                          onChange={(e) => setDob(e.target.value)}
                          className="w-full rounded-xl border px-3 py-2 text-sm"
                        />
                      </div>
                    </div>

                    {role === "Rider" && (
                      <div
                        className="rounded-2xl border p-4 space-y-3.5"
                        style={{
                          backgroundColor: "var(--bg-soft)",
                          borderColor: "var(--border-color)",
                        }}
                      >
                        <p className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                          {L("Rider Vehicle & Zone Details", "بيانات وسيلة التوصيل والمنطقة")}
                        </p>
                        <div className="grid gap-3.5 sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                              {L("Vehicle Type *", "نوع الوسيلة *")}
                            </label>
                            <select
                              value={vehicleType}
                              onChange={(e) => setVehicleType(e.target.value)}
                              className="w-full rounded-xl border px-3 py-2 text-sm"
                            >
                              <option value="Motorcycle">{L("Motorcycle", "موتوسيكل")}</option>
                              <option value="Bicycle">{L("Bicycle", "عجلة")}</option>
                              <option value="Car">{L("Car", "عربية")}</option>
                              <option value="Scooter">{L("Scooter", "سكوتر")}</option>
                            </select>
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                              {L("Delivery Zone *", "منطقة التوصيل *")}
                            </label>
                            <select
                              value={zoneId}
                              onChange={(e) => setZoneId(e.target.value)}
                              className="w-full rounded-xl border px-3 py-2 text-sm"
                            >
                              {zones.map((z) => (
                                <option key={z.zone_id} value={z.zone_id}>
                                  {z.zone_name} ({z.delivery_fee} {egp} {L("fee", "توصيل")})
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                              {L("Plate Number *", "رقم اللوحة *")}
                            </label>
                            <input
                              type="text"
                              required
                              maxLength={15}
                              placeholder="MAA-9901"
                              value={plateNo}
                              onChange={(e) => setPlateNo(e.target.value)}
                              className="w-full rounded-xl border px-3 py-2 text-sm"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                              {L("License Number *", "رقم الرخصة *")}
                            </label>
                            <input
                              type="text"
                              required
                              maxLength={20}
                              placeholder="LIC-9901"
                              value={licenseNo}
                              onChange={(e) => setLicenseNo(e.target.value)}
                              className="w-full rounded-xl border px-3 py-2 text-sm"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    <Button type="submit" size="lg" loading={submitting} className="w-full">
                      {L(`Create ${role} Account`, `إنشاء حساب ${currentRoleLabel}`)}
                    </Button>
                  </form>
                )}
              </div>
            </Card>
          </div>
        </div>

        {/* Frequently Asked Questions Section on Login & Sign-Up Start Page */}
        <section id="faqs" className="mt-10">
          <Card className="p-6 sm:p-8">
            <FaqSection />
          </Card>
        </section>
      </div>

      <TeamFooter />
      <TayebatChatbot role="Guest" />
    </div>
  );
}
