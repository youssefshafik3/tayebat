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

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  Bell,
  Bike,
  ChevronRight,
  Command,
  Heart,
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
import { useThemeLang } from "@/components/providers/ThemeLanguageProvider";
import { ASSETS } from "@/lib/assetMap";
import type {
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
  const { theme, toggleTheme, lang, toggleLang, t, cartBounceTick } = useThemeLang();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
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

  const navItems = getNavItems(user.role);

  useEffect(() => {
    if (cartBounceTick > 0) {
      setBouncingCart(true);
      const timer = setTimeout(() => setBouncingCart(false), 550);
      return () => clearTimeout(timer);
    }
  }, [cartBounceTick]);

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
    <div className="min-h-screen" style={{ backgroundColor: "var(--bg-page)" }}>
      {/* Sticky Top Navbar */}
      <header
        className="no-print sticky top-0 z-40 border-b backdrop-blur-md transition-colors"
        style={{
          backgroundColor: "color-mix(in srgb, var(--bg-card) 92%, transparent)",
          borderColor: "var(--border-color)",
        }}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          {/* Left: Hamburger + Tayebat Logo + Single-line Role Pill */}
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
              <div className="flex items-center gap-2">
                <span
                  className="text-base font-extrabold tracking-tight whitespace-nowrap"
                  style={{ color: "var(--text-primary)" }}
                >
                  {t("brandName")}
                </span>
                <span
                  className="hidden sm:inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap"
                  style={{
                    backgroundColor: "var(--primary-soft)",
                    color: "var(--primary-text-on-soft)",
                    borderColor: "var(--primary)",
                  }}
                >
                  {roleLabel}
                </span>
              </div>
            </Link>
          </div>

          {/* Center: Clean Non-Wrapping Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1 rounded-2xl p-1" style={{ backgroundColor: "var(--bg-soft)" }}>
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
                  className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold whitespace-nowrap transition-all duration-200 ${
                    active ? "shadow-sm" : "hover:opacity-100"
                  } ${item.isCart && bouncingCart ? "animate-cart-bounce" : ""}`}
                >
                  {item.icon}
                  <span>{t(item.labelKey)}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right: Compact Utility Controls with Tooltips */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Demo Account / SQL Server Pill */}
            <span
              title={
                dbMode === "mssql"
                  ? "Connected live to the SQL Server Milestone 2 database"
                  : "Using seeded Demo account data from seed_data.sql (switch to SQL Server via DB_MODE=mssql)"
              }
              className="hidden xl:inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap cursor-help"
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

            {/* Admin Ctrl+K Quick Jump */}
            {user.role === "Admin" && (
              <button
                type="button"
                onClick={() => setCmdOpen(true)}
                title={t("quickJump")}
                className="hidden sm:inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold cursor-pointer btn-micro"
                style={{
                  backgroundColor: "var(--bg-soft)",
                  borderColor: "var(--border-color)",
                  color: "var(--text-muted)",
                }}
              >
                <Command className="h-3.5 w-3.5" />
                <span className="hidden 2xl:inline">K</span>
              </button>
            )}

            {/* Admin Notification Bell */}
            {user.role === "Admin" && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((prev) => !prev)}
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
                    className="animate-modal-in absolute end-0 mt-2 w-72 rounded-2xl border p-3.5 shadow-xl z-50"
                    style={{
                      backgroundColor: "var(--bg-raised)",
                      borderColor: "var(--border-color)",
                    }}
                  >
                    <div className="flex items-center justify-between pb-2 mb-2 border-b" style={{ borderColor: "var(--border-subtle)" }}>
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
                      <p className="text-xs py-2" style={{ color: "var(--text-muted)" }}>
                        All clear — no order reconciliation mismatches or low ratings today.
                      </p>
                    ) : (
                      <div className="space-y-2 text-xs">
                        {adminAlerts.mismatches > 0 && (
                          <Link
                            href="/admin"
                            onClick={() => setNotifOpen(false)}
                            className="flex items-start gap-2 rounded-xl p-2 border"
                            style={{
                              backgroundColor: "var(--danger-soft)",
                              borderColor: "var(--danger-border)",
                              color: "var(--danger-text)",
                            }}
                          >
                            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                            <span>
                              <strong>{adminAlerts.mismatches}</strong> order total reconciliation warning(s). Inspect Dashboard.
                            </span>
                          </Link>
                        )}
                        {adminAlerts.lowRatings > 0 && (
                          <Link
                            href="/admin/insights"
                            onClick={() => setNotifOpen(false)}
                            className="flex items-start gap-2 rounded-xl p-2 border"
                            style={{
                              backgroundColor: "var(--honey-soft)",
                              borderColor: "var(--honey-border)",
                              color: "var(--honey-text)",
                            }}
                          >
                            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                            <span>
                              <strong>{adminAlerts.lowRatings}</strong> low rating(s) recorded today. Inspect Market Insights.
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
              title={lang === "en" ? "Switch to Arabic (RTL)" : "Switch to English (LTR)"}
              className="inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold cursor-pointer btn-micro"
              style={{
                backgroundColor: "var(--bg-card)",
                borderColor: "var(--border-color)",
                color: "var(--text-primary)",
              }}
            >
              <Languages className="h-3.5 w-3.5" style={{ color: "var(--primary)" }} />
              <span>{lang === "en" ? "AR" : "EN"}</span>
            </button>

            {/* Animated Sun / Moon Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              title={theme === "light" ? "Switch to Dark Mode" : "Switch to Light Mode"}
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

            {/* Change Password icon button */}
            <button
              type="button"
              onClick={() => setPwOpen(true)}
              title={t("changePassword")}
              className="rounded-xl border p-2 cursor-pointer btn-micro"
              style={{
                backgroundColor: "var(--bg-card)",
                borderColor: "var(--border-color)",
                color: "var(--text-muted)",
              }}
              aria-label="Change password"
            >
              <KeyRound className="h-4 w-4" />
            </button>

            {/* User Avatar + Logout */}
            <img
              src={ASSETS.roleAvatar[user.role]}
              alt={user.displayName || user.username}
              title={user.displayName || user.username}
              className="hidden md:block h-8 w-8 rounded-full object-cover border"
              style={{ borderColor: "var(--border-color)" }}
            />

            <Button variant="outline" size="sm" onClick={handleLogout} title={t("logout")}>
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t("logout")}</span>
            </Button>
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
                    {t(item.labelKey)}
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
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-1.5 text-xs sm:px-6">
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
                  Store Menu
                </span>
              </>
            )}
          </div>
          <span className="hidden sm:inline font-medium" style={{ color: "var(--text-muted)" }}>
            {user.displayName || user.username}
          </span>
        </div>
      </div>

      {/* Main Content Container with smooth page transition */}
      <main key={pathname} className="mx-auto max-w-7xl px-4 py-6 sm:px-6 animate-page-enter">
        {children}
      </main>

      {/* Change Password Modal */}
      <Modal open={pwOpen} onClose={() => setPwOpen(false)} title={t("changePassword")}>
        <form onSubmit={handleChangePassword} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold" style={{ color: "var(--text-muted)" }}>
              Current Password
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
              New Password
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
              Repeat New Password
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
              Update Password
            </Button>
          </div>
        </form>
      </Modal>

      {/* Admin Ctrl+K Command Palette */}
      {user.role === "Admin" && (
        <Modal open={cmdOpen} onClose={() => setCmdOpen(false)} title="Quick Command Palette (Ctrl+K)">
          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 opacity-50" />
              <input
                type="text"
                autoFocus
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="Jump to Dashboard, Governance, Vouchers, Zones, Insights..."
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
