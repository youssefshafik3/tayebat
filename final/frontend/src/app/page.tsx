"use client";

/**
 * Start Page — Tayebat Login & Registration Portal (نظام الطيبات)
 * ---------------------------------------------------------------------------
 * Requirement 3.1(c) & 3.1(e):
 * - Opens on a start page with Login and Register for each user type
 *   (Admins are Login Only).
 * - Validates required fields, 11-digit phones, dates, and hides passwords
 *   with show/hide toggle and live password strength meter.
 * - Includes custom Tayebat logo, hero artwork, role-specific illustrations,
 *   organic wave divider, dark/light toggle, EN/AR RTL toggle, and instant
 *   Guest "Try Demo Account" shortcuts backed by `seed_data.sql`.
 */

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Languages,
  Leaf,
  Moon,
  Sparkles,
  Sun,
  Zap,
} from "lucide-react";
import { api } from "@/lib/apiClient";
import { AlertBanner, useFeedback } from "@/components/ui/FeedbackBanner";
import { Button, Card } from "@/components/ui/Primitives";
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
    subtitleAr: "اختر بين المطاعم والصيدليات، جهّز سلتك وتتبع طلبك لحظياً",
    canRegister: true,
    home: "/customer",
  },
  Partner: {
    label: "Partner",
    labelAr: "شريك",
    subtitle: "Register your restaurant or pharmacy, manage products & promos",
    subtitleAr: "سجّل مطعمك أو صيدليتك وأدر المنتجات والخصومات والمبيعات",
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
    subtitleAr: "إدارة المتاجر والمناطق والقسائم والحظر وتقارير المنصة",
    canRegister: false,
    home: "/admin",
  },
};

const DEMO_ACCOUNTS: {
  role: UserRole;
  label: string;
  username: string;
  password: string;
}[] = [
  { role: "Customer", label: "Customer · Ahmed (500 EGP)", username: "ahmed.salem", password: "Pass@017" },
  { role: "Customer", label: "Customer · Sara", username: "sara.mostafa", password: "Pass@018" },
  { role: "Admin", label: "Super Admin · Mona", username: "mona.hassan", password: "Pass@001" },
  { role: "Admin", label: "Zone Admin · Karim (Maadi)", username: "karim.adel", password: "Pass@002" },
  { role: "Partner", label: "Partner · Koshary El Tahrir", username: "tarek.fouad", password: "Pass@004" },
  { role: "Partner", label: "Partner · Seif Pharmacy", username: "seif.mahmoud", password: "Pass@006" },
  { role: "Partner", label: "Partner · New (Mai)", username: "mai.lotfy", password: "Pass@011" },
  { role: "Rider", label: "Rider · Ali (Maadi)", username: "ali.ibrahim", password: "Pass@012" },
];

export default function StartPage() {
  const router = useRouter();
  const { notifyResult } = useFeedback();
  const { theme, toggleTheme, lang, toggleLang, t } = useThemeLang();

  const [role, setRole] = useState<UserRole>("Customer");
  const [mode, setMode] = useState<"login" | "register">("login");
  const [showPassword, setShowPassword] = useState(false);
  const [zones, setZones] = useState<Zone[]>([]);
  const [dbMode, setDbMode] = useState<"mock" | "mssql">("mock");
  const [existingSession, setExistingSession] = useState<SessionUser | null>(null);
  const [formError, setFormError] = useState<{ msg: string; code?: number } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Login fields
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  // Registration fields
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
      setFormError({ msg: "Please enter both your username and password.", code: -1 });
      return;
    }
    await signInWithCredentials(role, username, password);
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!firstName.trim() || !lastName.trim() || !regUsername.trim() || !regPassword || !email.trim()) {
      setFormError({
        msg: "Please fill in all required fields (First Name, Last Name, Username, Email, Password).",
        code: -1,
      });
      return;
    }
    if (phone.trim() && !/^\d{11}$/.test(phone.trim())) {
      setFormError({
        msg: "Phone number must be exactly 11 digits (numbers only, e.g. 01012345678).",
        code: -1,
      });
      return;
    }
    if (dob && dob > new Date().toISOString().slice(0, 10)) {
      setFormError({ msg: "Date of birth cannot be in the future.", code: -1 });
      return;
    }
    if (role === "Rider" && (!vehicleType.trim() || !plateNo.trim() || !licenseNo.trim() || !zoneId)) {
      setFormError({
        msg: "Riders must provide vehicle type, plate number, license number, and delivery zone.",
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

  return (
    <div className="min-h-screen overflow-x-hidden" style={{ backgroundColor: "var(--bg-page)" }}>
      {/* Hero Banner Section with subtle botanical motifs & organic wave divider */}
      <section
        className="relative overflow-hidden border-b"
        style={{
          backgroundColor: "var(--bg-card)",
          borderColor: "var(--border-subtle)",
        }}
      >
        {/* Subtle Floating Leaves */}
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
                alt="Tayebat Bowl Logo"
                className="h-12 w-12 rounded-2xl object-cover shadow-md border"
                style={{ borderColor: "var(--border-color)" }}
              />
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight" style={{ color: "var(--text-primary)" }}>
                  {lang === "ar" ? "نظام الطيبات للتوصيل" : "Tayebat Delivery Platform"}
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
                    ? "Connected live to SQL Server Milestone 2 database"
                    : "Seeded demo account environment using seed_data.sql"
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
                aria-label="Toggle theme"
              >
                {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Hero Content + Custom Start Page Hero Artwork */}
          <div className="grid items-center gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold"
                style={{
                  backgroundColor: "var(--primary-soft)",
                  borderColor: "var(--primary)",
                  color: "var(--primary-text-on-soft)",
                }}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{lang === "ar" ? "مطاعم وصيدليات منطقتك في مكان واحد" : "Restaurants & Pharmacies · One Unified Platform"}</span>
              </div>

              <h2 className="text-3xl sm:text-4xl font-extrabold leading-tight tracking-tight" style={{ color: "var(--text-primary)" }}>
                {lang === "ar"
                  ? "توصيل سريع ودقيق من أفضل المطاعم والصيدليات القريبة منك"
                  : "Warm local meals & trusted pharmacy essentials, delivered fast."}
              </h2>

              <p className="text-sm sm:text-base max-w-xl leading-relaxed" style={{ color: "var(--text-muted)" }}>
                {lang === "ar"
                  ? "سجّل دخولك كعميل أو شريك أو مندوب أو مدير للوصول إلى لوحتك المخصصة المرتبطة مباشرة بقاعدة البيانات."
                  : "Dedicated portals for Customers, Restaurant & Pharmacy Partners, Riders, and Platform Admins — powered by Milestone 2 database procedures."}
              </p>

              {/* One-click Guest Demo Launcher */}
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <Button
                  size="md"
                  loading={submitting}
                  onClick={() => signInWithCredentials("Customer", "ahmed.salem", "Pass@017")}
                >
                  <Zap className="h-4 w-4" />
                  {lang === "ar" ? "جرّب كعميل فوراً (أحمد)" : "Try as Guest Customer (Ahmed)"}
                </Button>
                <Button
                  size="md"
                  variant="secondary"
                  loading={submitting}
                  onClick={() => signInWithCredentials("Admin", "mona.hassan", "Pass@001")}
                >
                  {lang === "ar" ? "جرّب كمدير عام (منى)" : "Try Super Admin (Mona)"}
                </Button>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div
                className="relative overflow-hidden rounded-3xl border shadow-xl"
                style={{ borderColor: "var(--border-color)" }}
              >
                <img
                  src={ASSETS.startHero}
                  alt="Tayebat delivery platform"
                  className="h-56 sm:h-64 w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                <div className="absolute bottom-3 inset-x-3 flex items-center justify-between gap-2">
                  <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-[#2B2118] shadow-xs">
                    🍽️ Restaurants
                  </span>
                  <span className="rounded-full px-3 py-1 text-xs font-bold text-white shadow-xs" style={{ backgroundColor: "var(--pharmacy)" }}>
                    💊 Pharmacies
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
              You are currently signed in as{" "}
              <strong>{existingSession.displayName || existingSession.username}</strong> (
              {existingSession.role}).
            </span>
            <Button size="sm" onClick={() => router.push(ROLE_META[existingSession.role].home)}>
              Continue to {existingSession.role} Home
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
                        alt={meta.label}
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
                <span>{t("tryGuestDemo")} (seed_data.sql)</span>
              </div>
              <p className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>
                Click any seeded account to auto-fill credentials (or double-click to sign in immediately).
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
                    {acc.label}
                  </button>
                ))}
              </div>
            </Card>
          </div>

          {/* Right Column: Role Banner + Login / Register Form */}
          <div className="lg:col-span-7">
            <Card className="overflow-hidden">
              {/* Role-specific Illustration Header */}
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
                      {lang === "ar" ? ROLE_META[role].labelAr : role}{" "}
                      {mode === "login" ? t("signIn") : t("register")}
                    </h2>
                    <p className="text-xs text-white/85 mt-0.5">
                      {mode === "login"
                        ? `Sign in with your ${role.toLowerCase()} username and password.`
                        : `Create a new ${role.toLowerCase()} account on Tayebat.`}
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
                      title="Could not proceed"
                      message={formError.msg}
                      code={formError.code}
                    />
                  </div>
                )}

                {mode === "login" ? (
                  <form onSubmit={handleLogin} className="space-y-4">
                    <div>
                      <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                        Username *
                      </label>
                      <input
                        type="text"
                        required
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder={role === "Admin" ? "e.g. mona.hassan" : "Enter your username"}
                        className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                        Password *
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword ? "text" : "password"}
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Enter your password"
                          className="w-full rounded-xl border ps-3.5 pe-10 py-2.5 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute end-3 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 cursor-pointer"
                          aria-label="Toggle password visibility"
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    <Button type="submit" size="lg" loading={submitting} className="w-full">
                      {t("signIn")} ({role})
                    </Button>
                  </form>
                ) : (
                  <form onSubmit={handleRegister} className="space-y-4">
                    <div className="grid gap-3.5 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                          First Name *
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
                          Middle Name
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
                          Last Name *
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
                          Username *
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
                          Email *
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
                          Password *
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
                            aria-label="Toggle password visibility"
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
                          Phone (11 digits)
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
                          Date of Birth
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
                          Rider Vehicle & Zone Details
                        </p>
                        <div className="grid gap-3.5 sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                              Vehicle Type *
                            </label>
                            <select
                              value={vehicleType}
                              onChange={(e) => setVehicleType(e.target.value)}
                              className="w-full rounded-xl border px-3 py-2 text-sm"
                            >
                              <option value="Motorcycle">Motorcycle</option>
                              <option value="Bicycle">Bicycle</option>
                              <option value="Car">Car</option>
                              <option value="Scooter">Scooter</option>
                            </select>
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                              Delivery Zone *
                            </label>
                            <select
                              value={zoneId}
                              onChange={(e) => setZoneId(e.target.value)}
                              className="w-full rounded-xl border px-3 py-2 text-sm"
                            >
                              {zones.map((z) => (
                                <option key={z.zone_id} value={z.zone_id}>
                                  {z.zone_name} ({z.delivery_fee} EGP fee)
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                              Plate Number *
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
                              License Number *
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
                      Create {role} Account
                    </Button>
                  </form>
                )}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
