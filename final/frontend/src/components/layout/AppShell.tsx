"use client";

/**
 * Authenticated Navigation Shell (`AppShell`)
 * ---------------------------------------------------------------------------
 * - Uncrowded sticky navbar with crisp non-wrapping labels, tooltips, and
 *   mobile hamburger drawer.
 * - Custom Tayebat Bowl Logo + role badge + "Demo account" pill with tooltip.
 * - Animated Sun/Moon theme toggle & EN/AR RTL language toggle.
 * - Animated cart bounce indicator when items are added.
 * - Breadcrumbs below header.
 * - Admin Notification Bell (reconciliation mismatches + low ratings today)
 *   and Admin Ctrl+K Command Palette to jump between pages.
 * - Log out button and Change Password modal on every authenticated page.
 */

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  Bell,
  Bike,
  ChevronDown,
  ChevronRight,
  Command,
  Heart,
  HelpCircle,
  Home,
  KeyRound,
  Languages,
  LogOut,
  MapPin,
  Menu,
  Moon,
  Package,
  Search,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Store,
  Sun,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { api } from "@/lib/apiClient";
import { useFeedback } from "@/components/ui/FeedbackBanner";
import { Button, Modal } from "@/components/ui/Primitives";
import { FaqSection } from "@/components/ui/FaqSection";
import { TayebatChatbot } from "@/components/ui/TayebatChatbot";
import { TeamFooter } from "@/components/layout/TeamFooter";
import { useThemeLang } from "@/components/providers/ThemeLanguageProvider";
import { ASSETS } from "@/lib/assetMap";
import type {
  CartItemRow,
  OrderReconciliationIssue,
  PlatformHealthSnapshot,
  SessionUser,
  UserRole,
} from "@/types/database";

interface NavItem {
  href: string;
  labelKey: string;
  icon: React.ReactNode;
  isCart?: boolean;
}

function getNavItems(role: UserRole): NavItem[] {
  switch (role) {
    case "Admin":
      return [
        { href: "/admin", labelKey: "navDashboard", icon: <Home className="h-4 w-4" /> },
        { href: "/admin/governance", labelKey: "navGovernance", icon: <ShieldCheck className="h-4 w-4" /> },
        { href: "/admin/customers", labelKey: "navCustomers", icon: <Users className="h-4 w-4" /> },
        { href: "/admin/zones", labelKey: "navZones", icon: <MapPin className="h-4 w-4" /> },
        { href: "/admin/insights", labelKey: "navInsights", icon: <BarChart3 className="h-4 w-4" /> },
      ];
    case "Partner":
      return [
        { href: "/partner", labelKey: "navMyBusiness", icon: <Store className="h-4 w-4" /> },
        { href: "/partner/products", labelKey: "navProducts", icon: <Package className="h-4 w-4" /> },
        { href: "/partner/performance", labelKey: "navSales", icon: <BarChart3 className="h-4 w-4" /> },
      ];
    case "Rider":
      return [
        { href: "/rider", labelKey: "navDeliveries", icon: <Bike className="h-4 w-4" /> },
        { href: "/rider/performance", labelKey: "navEarnings", icon: <BarChart3 className="h-4 w-4" /> },
      ];
    case "Customer":
      return [
        { href: "/customer", labelKey: "navBrowse", icon: <Home className="h-4 w-4" /> },
        { href: "/customer/cart", labelKey: "navCart", icon: <ShoppingCart className="h-4 w-4" />, isCart: true },
        { href: "/customer/orders", labelKey: "navOrders", icon: <ShoppingBag className="h-4 w-4" /> },
        { href: "/customer/favorites", labelKey: "navFavorites", icon: <Heart className="h-4 w-4" /> },
        { href: "/customer/account", labelKey: "navAccount", icon: <UserCheck className="h-4 w-4" /> },
      ];
  }
}

export function AppShell({
  user,
  dbMode,
  children,
}: {
  user: SessionUser;
  dbMode?: "mock" | "mssql";
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { notifyResult } = useFeedback();
  const { theme, toggleTheme, lang, toggleLang, t, L, cartBounceTick } = useThemeLang();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const notifMenuRef = useRef<HTMLDivElement>(null);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [repeatPassword, setRepeatPassword] = useState("");
  const [pwLoading, setPwLoading] = useState(false);

  // Admin Command Palette (Ctrl+K) & Notification Bell
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [notifOpen, setNotifOpen] = useState(false);
  const [adminAlerts, setAdminAlerts] = useState<{
    mismatches: number;
    lowRatings: number;
  }>({ mismatches: 0, lowRatings: 0 });

  const [bouncingCart, setBouncingCart] = useState(false);
  const [cartItemCount, setCartItemCount] = useState<number>(0);
  const [faqOpen, setFaqOpen] = useState(false);

  const navItems = getNavItems(user.role);

  useEffect(() => {
    if (cartBounceTick > 0) {
      setBouncingCart(true);
      const timer = setTimeout(() => setBouncingCart(false), 550);
      return () => clearTimeout(timer);
    }
  }, [cartBounceTick]);

  // Live Customer Cart item count badge in header
  useEffect(() => {
    if (user.role !== "Customer") return;
    let active = true;
    api.get<{ items: CartItemRow[] }>("/api/customer/cart").then((res) => {
      if (!active) return;
      if (res.ok && res.data) {
        const totalQty = res.data.items.reduce((sum, item) => sum + item.quantity, 0);
        setCartItemCount(totalQty);
      }
    });
    return () => {
      active = false;
    };
  }, [user.role, pathname, cartBounceTick]);

  // Admin Ctrl+K shortcut + live alerts from Platform_Health_Snapshot & Reconcile_Order_Totals
  useEffect(() => {
    if (user.role !== "Admin") return;

    api
      .get<{ health: PlatformHealthSnapshot; reconciliation: OrderReconciliationIssue[] }>(
        "/api/admin/dashboard"
      )
      .then((res) => {
        if (res.ok && res.data) {
          setAdminAlerts({
            mismatches: res.data.reconciliation.length,
            lowRatings: res.data.health?.low_ratings_today ?? 0,
          });
        }
      });

    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [user.role, pathname]);

  useEffect(() => {
    setAccountOpen(false);
    setNotifOpen(false);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
      if (notifMenuRef.current && !notifMenuRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  async function handleLogout() {
    const res = await api.post("/api/auth/logout");
    notifyResult(res);
    router.push("/");
    router.refresh();
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (!oldPassword || !newPassword || !repeatPassword) {
      notifyResult({ ok: false, message: "Please fill in all password fields." });
      return;
    }
    if (newPassword !== repeatPassword) {
      notifyResult({ ok: false, message: "New password and confirmation do not match." });
      return;
    }
    setPwLoading(true);
    const res = await api.post("/api/auth/change-password", {
      old_password: oldPassword,
      new_password: newPassword,
      new_password_repeat: repeatPassword,
    });
    setPwLoading(false);
    notifyResult(res);
    if (res.ok) {
      setPwOpen(false);
      setOldPassword("");
      setNewPassword("");
      setRepeatPassword("");
    }
  }

  const totalAlerts = adminAlerts.mismatches + adminAlerts.lowRatings;
  const activeNav = navItems.find((item) =>
    item.href === navItems[0].href ? pathname === item.href : pathname.startsWith(item.href)
  );
  const roleLabel = user.role === "Admin" && user.adminRole ? t(user.adminRole) : t(user.role);

  const cmdMatches = navItems.filter((item) =>
    t(item.labelKey).toLowerCase().includes(cmdQuery.trim().toLowerCase()) ||
    item.href.toLowerCase().includes(cmdQuery.trim().toLowerCase())
  );

  return (
    <div className="min-h-screen flex flex-col">
      {/* Sticky Top Navbar — Airy, Zero-Overflow Layout */}
      <header
        className="no-print sticky top-0 z-40 border-b backdrop-blur-md transition-colors"
        style={{
          backgroundColor: "color-mix(in srgb, var(--bg-card) 92%, transparent)",
          borderColor: "var(--border-color)",
        }}
      >
        <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
          {/* Left: Hamburger + Tayebat Brand */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="rounded-xl p-2 lg:hidden cursor-pointer"
              style={{ color: "var(--text-primary)" }}
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <Link href={navItems[0].href} className="flex items-center gap-2.5 group">
              <img
                src={ASSETS.appLogo}
                alt="Tayebat Logo"
                className="h-9 w-9 rounded-xl object-cover shadow-xs transition-transform group-hover:scale-105 border"
                style={{ borderColor: "var(--border-color)" }}
              />
              <span
                className="text-base font-extrabold tracking-tight whitespace-nowrap"
                style={{ color: "var(--text-primary)" }}
              >
                {t("brandName")}
              </span>
            </Link>
          </div>

          {/* Center: Clean Non-Wrapping Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1 rounded-2xl p-1.5" style={{ backgroundColor: "var(--bg-soft)" }}>
            {navItems.map((item) => {
              const active =
                item.href === navItems[0].href
                  ? pathname === item.href
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  style={
                    active
                      ? {
                          backgroundColor: "var(--primary)",
                          color: "#FFFFFF",
                        }
                      : {
                          color: "var(--text-muted)",
                        }
                  }
                  className={`flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold whitespace-nowrap transition-all duration-200 ${
                    active ? "shadow-sm" : "hover:opacity-100"
                  } ${item.isCart && bouncingCart ? "animate-cart-bounce" : ""}`}
                >
                  {item.icon}
                  <span>{t(item.labelKey)}</span>
                  {item.isCart && cartItemCount > 0 && (
                    <span
                      className="ms-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-extrabold leading-none"
                      style={
                        active
                          ? { backgroundColor: "#FFFFFF", color: "var(--primary)" }
                          : { backgroundColor: "var(--honey)", color: "#2B2118" }
                      }
                    >
                      {cartItemCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right: Streamlined Controls + Account Dropdown */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Admin Notification Bell */}
            {user.role === "Admin" && (
              <div className="relative" ref={notifMenuRef}>
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((prev) => !prev);
                    setAccountOpen(false);
                  }}
                  title={t("notifications")}
                  className="relative rounded-xl border p-2 cursor-pointer btn-micro"
                  style={{
                    backgroundColor: "var(--bg-card)",
                    borderColor: "var(--border-color)",
                    color: "var(--text-primary)",
                  }}
                >
                  <Bell className="h-4 w-4" />
                  {totalAlerts > 0 && (
                    <span
                      className="absolute -top-1 -end-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white"
                      style={{ backgroundColor: "var(--danger)" }}
                    >
                      {totalAlerts}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div
                    className="animate-modal-in absolute end-0 mt-2.5 w-72 rounded-2xl border p-4 shadow-xl z-50"
                    style={{
                      backgroundColor: "var(--bg-raised)",
                      borderColor: "var(--border-color)",
                    }}
                  >
                    <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b" style={{ borderColor: "var(--border-subtle)" }}>
                      <span className="text-xs font-bold">{t("notifications")}</span>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="opacity-60 hover:opacity-100 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {totalAlerts === 0 ? (
                      <p className="text-xs py-2 leading-relaxed" style={{ color: "var(--text-muted)" }}>
                        {L(
                          "All clear — no order reconciliation mismatches or low ratings today.",
                          "كله تمام — مفيش أي فروقات في حسابات الطلبات أو تقييمات قليلة النهاردة."
                        )}
                      </p>
                    ) : (
                      <div className="space-y-2 text-xs">
                        {adminAlerts.mismatches > 0 && (
                          <Link
                            href="/admin"
                            onClick={() => setNotifOpen(false)}
                            className="flex items-start gap-2 rounded-xl p-2.5 border"
                            style={{
                              backgroundColor: "var(--danger-soft)",
                              borderColor: "var(--danger-border)",
                              color: "var(--danger-text)",
                            }}
                          >
                            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                            <span>
                              <strong>{adminAlerts.mismatches}</strong>{" "}
                              {L(
                                "order total reconciliation warning(s). Inspect Dashboard.",
                                "تنبيه بفرق في إجمالي الطلبات. راجع الرئيسية."
                              )}
                            </span>
                          </Link>
                        )}
                        {adminAlerts.lowRatings > 0 && (
                          <Link
                            href="/admin/insights"
                            onClick={() => setNotifOpen(false)}
                            className="flex items-start gap-2 rounded-xl p-2.5 border"
                            style={{
                              backgroundColor: "var(--honey-soft)",
                              borderColor: "var(--honey-border)",
                              color: "var(--honey-text)",
                            }}
                          >
                            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                            <span>
                              <strong>{adminAlerts.lowRatings}</strong>{" "}
                              {L(
                                "low rating(s) recorded today. Inspect Market Insights.",
                                "تقييمات قليلة اتسجلت النهاردة. راجع التقارير."
                              )}
                            </span>
                          </Link>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* EN / AR RTL Toggle */}
            <button
              type="button"
              onClick={toggleLang}
              title={lang === "en" ? "التحويل للعربية" : "Switch to English (LTR)"}
              className="inline-flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-bold cursor-pointer btn-micro"
              style={{
                backgroundColor: "var(--bg-card)",
                borderColor: "var(--border-color)",
                color: "var(--text-primary)",
              }}
            >
              <Languages className="h-3.5 w-3.5" style={{ color: "var(--primary)" }} />
              <span>{lang === "en" ? "عربي" : "EN"}</span>
            </button>

            {/* Animated Sun / Moon Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              title={
                theme === "light"
                  ? L("Switch to Dark Mode", "تفعيل الوضع الليلي")
                  : L("Switch to Light Mode", "تفعيل الوضع النهاري")
              }
              className="rounded-xl border p-2 cursor-pointer btn-micro"
              style={{
                backgroundColor: "var(--bg-card)",
                borderColor: "var(--border-color)",
                color: "var(--honey)",
              }}
              aria-label="Toggle color theme"
            >
              <span className="block transition-transform duration-300" style={{ transform: theme === "dark" ? "rotate(180deg)" : "rotate(0deg)" }}>
                {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </span>
            </button>

            {/* Account Dropdown Menu (houses Status, Ctrl+K, FAQ, Change Password, Logout) */}
            <div className="relative" ref={accountMenuRef}>
              <button
                type="button"
                onClick={() => {
                  setAccountOpen((prev) => !prev);
                  setNotifOpen(false);
                }}
                className="btn-micro inline-flex items-center gap-2 rounded-2xl border ps-1.5 pe-2.5 py-1 cursor-pointer"
                style={{
                  backgroundColor: "var(--bg-card)",
                  borderColor: accountOpen ? "var(--primary)" : "var(--border-color)",
                  color: "var(--text-primary)",
                }}
                aria-label={L("Open account menu", "فتح قائمة الحساب")}
              >
                <img
                  src={ASSETS.roleAvatar[user.role]}
                  alt={user.displayName || user.username}
                  className="h-7 w-7 rounded-full object-cover border"
                  style={{ borderColor: "var(--border-color)" }}
                />
                <span className="hidden sm:inline max-w-[110px] truncate text-xs font-bold">
                  {(user.displayName || user.username).split(" ")[0]}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${accountOpen ? "rotate-180" : ""}`}
                  style={{ color: "var(--text-muted)" }}
                />
              </button>

              {accountOpen && (
                <div
                  className="animate-modal-in absolute end-0 mt-2.5 w-64 rounded-2xl border p-2 shadow-2xl z-50"
                  style={{
                    backgroundColor: "var(--bg-raised)",
                    borderColor: "var(--border-color)",
                  }}
                >
                  {/* Profile header + DB status */}
                  <div
                    className="rounded-xl p-3 mb-1.5 border"
                    style={{
                      backgroundColor: "var(--bg-soft)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <p className="text-sm font-extrabold truncate">{user.displayName || user.username}</p>
                    <p className="text-[11px] truncate" style={{ color: "var(--text-muted)" }}>
                      @{user.username} · {roleLabel}
                    </p>
                    <span
                      className="mt-2 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold"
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
                        className="h-1.5 w-1.5 rounded-full"
                        style={{
                          backgroundColor: dbMode === "mssql" ? "var(--primary)" : "var(--honey)",
                        }}
                      />
                      {dbMode === "mssql" ? t("sqlServer") : t("demoAccount")}
                    </span>
                  </div>

                  {/* Menu actions */}
                  <div className="space-y-0.5 text-xs font-semibold">
                    {user.role === "Admin" && (
                      <button
                        type="button"
                        onClick={() => {
                          setAccountOpen(false);
                          setCmdOpen(true);
                        }}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 cursor-pointer transition-colors hover:bg-white/5"
                        style={{ color: "var(--text-primary)" }}
                      >
                        <span className="flex items-center gap-2.5">
                          <Command className="h-4 w-4" style={{ color: "var(--primary)" }} />
                          {t("quickJump")}
                        </span>
                        <span
                          className="rounded-md border px-1.5 py-0.5 font-mono text-[10px]"
                          style={{ borderColor: "var(--border-color)", color: "var(--text-muted)" }}
                        >
                          Ctrl+K
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setAccountOpen(false);
                        setFaqOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 cursor-pointer transition-colors hover:bg-white/5"
                      style={{ color: "var(--text-primary)" }}
                    >
                      <HelpCircle className="h-4 w-4" style={{ color: "var(--honey)" }} />
                      {L("Help & FAQs", "الأسئلة الشائعة والمساعدة")}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setAccountOpen(false);
                        setPwOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 cursor-pointer transition-colors hover:bg-white/5"
                      style={{ color: "var(--text-primary)" }}
                    >
                      <KeyRound className="h-4 w-4" style={{ color: "var(--text-muted)" }} />
                      {t("changePassword")}
                    </button>

                    <div className="my-1.5 border-t" style={{ borderColor: "var(--border-subtle)" }} />

                    <button
                      type="button"
                      onClick={() => {
                        setAccountOpen(false);
                        handleLogout();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 cursor-pointer transition-colors"
                      style={{ color: "var(--danger)" }}
                    >
                      <LogOut className="h-4 w-4" />
                      {t("logout")}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Hamburger Drawer */}
        {mobileOpen && (
          <nav
            className="border-t px-4 py-3 lg:hidden animate-modal-in"
            style={{
              backgroundColor: "var(--bg-card)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <div className="flex flex-col gap-1">
              {navItems.map((item) => {
                const active =
                  item.href === navItems[0].href
                    ? pathname === item.href
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    style={
                      active
                        ? { backgroundColor: "var(--primary)", color: "#FFFFFF" }
                        : { color: "var(--text-primary)" }
                    }
                    className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold"
                  >
                    {item.icon}
                    <span>{t(item.labelKey)}</span>
                    {item.isCart && cartItemCount > 0 && (
                      <span
                        className="ms-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-extrabold"
                        style={
                          active
                            ? { backgroundColor: "#FFFFFF", color: "var(--primary)" }
                            : { backgroundColor: "var(--honey)", color: "#2B2118" }
                        }
                      >
                        {cartItemCount}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </nav>
        )}
      </header>

      {/* Breadcrumbs Bar */}
      <div
        className="no-print border-b"
        style={{
          backgroundColor: "var(--bg-soft)",
          borderColor: "var(--border-subtle)",
        }}
      >
        <div className="mx-auto flex max-w-[1240px] items-center justify-between px-4 py-2 text-xs sm:px-6">
          <div className="flex items-center gap-1.5" style={{ color: "var(--text-muted)" }}>
            <Link href={navItems[0].href} className="font-semibold hover:underline">
              {t("brandName")} · {roleLabel}
            </Link>
            {activeNav && activeNav.href !== navItems[0].href && (
              <>
                <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" />
                <span className="font-bold" style={{ color: "var(--text-primary)" }}>
                  {t(activeNav.labelKey)}
                </span>
              </>
            )}
            {pathname.includes("/customer/business/") && (
              <>
                <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" />
                <span className="font-bold" style={{ color: "var(--text-primary)" }}>
                  {L("Store Menu", "صفحة المتجر والمنتجات")}
                </span>
              </>
            )}
          </div>
          <span className="hidden sm:inline font-medium" style={{ color: "var(--text-muted)" }}>
            {user.displayName || user.username}
          </span>
        </div>
      </div>

      {/* Main Content Container with generous breathing room */}
      <main key={pathname} className="mx-auto w-full max-w-[1240px] flex-1 px-4 pt-7 pb-16 sm:px-6 sm:pt-8 animate-page-enter">
        {children}
      </main>

      <TeamFooter />

      {/* Floating Role-Aware Bilingual Assistant */}
      <TayebatChatbot role={user.role} displayName={user.displayName || user.username} />

      {/* FAQ Modal */}
      <Modal
        open={faqOpen}
        onClose={() => setFaqOpen(false)}
        title={L("Frequently Asked Questions", "الأسئلة الشائعة")}
      >
        <FaqSection compact />
      </Modal>

      {/* Change Password Modal */}
      <Modal open={pwOpen} onClose={() => setPwOpen(false)} title={t("changePassword")}>
        <form onSubmit={handleChangePassword} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold" style={{ color: "var(--text-muted)" }}>
              {L("Current Password", "كلمة السر الحالية")}
            </label>
            <input
              type="password"
              required
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold" style={{ color: "var(--text-muted)" }}>
              {L("New Password", "كلمة السر الجديدة")}
            </label>
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold" style={{ color: "var(--text-muted)" }}>
              {L("Repeat New Password", "تأكيد كلمة السر الجديدة")}
            </label>
            <input
              type="password"
              required
              value={repeatPassword}
              onChange={(e) => setRepeatPassword(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setPwOpen(false)}>
              {t("cancel")}
            </Button>
            <Button type="submit" loading={pwLoading}>
              {L("Update Password", "حفظ كلمة السر")}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Admin Ctrl+K Command Palette */}
      {user.role === "Admin" && (
        <Modal open={cmdOpen} onClose={() => setCmdOpen(false)} title={t("quickJump")}>
          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 opacity-50" />
              <input
                type="text"
                autoFocus
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder={L(
                  "Jump to Dashboard, Governance, Vouchers, Zones, Insights...",
                  "ابحث للانتقال السريع: الرئيسية، المتاجر، القسائم، المناطق، التقارير..."
                )}
                className="w-full rounded-xl border ps-9 pe-3 py-2 text-sm"
              />
            </div>
            <div className="space-y-1">
              {cmdMatches.map((item) => (
                <button
                  key={item.href}
                  type="button"
                  onClick={() => {
                    setCmdOpen(false);
                    setCmdQuery("");
                    router.push(item.href);
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold cursor-pointer transition-colors"
                  style={{
                    backgroundColor: pathname === item.href ? "var(--primary-soft)" : "var(--bg-soft)",
                    color: pathname === item.href ? "var(--primary-text-on-soft)" : "var(--text-primary)",
                  }}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    {t(item.labelKey)}
                  </span>
                  <span className="text-xs opacity-60">{item.href}</span>
                </button>
              ))}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
