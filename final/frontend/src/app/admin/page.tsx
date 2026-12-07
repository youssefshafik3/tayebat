"use client";

/**
 * Admin Home & Platform Dashboard (Requirements 3.2a & 3.3a)
 * Fully localized in English & polished Egyptian Arabic (RTL).
 */

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BarChart3,
  Bike,
  CheckCircle2,
  Clock,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Store,
  Users,
} from "lucide-react";
import { RoleGuard } from "@/components/layout/RoleGuard";
import { api } from "@/lib/apiClient";
import {
  AnimatedCounter,
  Card,
  CardHeader,
  LoadingState,
  PageHeader,
  StatusBadge,
} from "@/components/ui/Primitives";
import { useThemeLang } from "@/components/providers/ThemeLanguageProvider";
import type {
  AdminProfile,
  OrderReconciliationIssue,
  PlatformHealthSnapshot,
} from "@/types/database";

function AdminDashboardContent() {
  const { L, egp } = useThemeLang();
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [health, setHealth] = useState<PlatformHealthSnapshot | null>(null);
  const [issues, setIssues] = useState<OrderReconciliationIssue[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get<AdminProfile>("/api/admin/profile"),
      api.get<{ health: PlatformHealthSnapshot; reconciliation: OrderReconciliationIssue[] }>(
        "/api/admin/dashboard"
      ),
    ]).then(([profRes, dashRes]) => {
      if (profRes.ok && profRes.data) setProfile(profRes.data);
      if (dashRes.ok && dashRes.data) {
        setHealth(dashRes.data.health);
        setIssues(dashRes.data.reconciliation);
      }
      setLoading(false);
    });
  }, []);

  if (loading) {
    return <LoadingState label={L("Loading platform dashboard...", "بنحمّل لوحة متابعة المنصة...")} />;
  }

  const kpis = [
    {
      label: L("Active Businesses", "المتاجر النشطة"),
      value: health?.active_businesses ?? 0,
      decimals: 0,
      suffix: "",
      icon: <Store className="h-4 w-4" style={{ color: "var(--primary)" }} />,
    },
    {
      label: L("Available Riders", "المندوبون المتاحون"),
      value: health?.available_riders ?? 0,
      decimals: 0,
      suffix: "",
      icon: <Bike className="h-4 w-4" style={{ color: "var(--pharmacy)" }} />,
    },
    {
      label: L("Orders Today", "طلبات النهاردة"),
      value: health?.orders_today ?? 0,
      decimals: 0,
      suffix: "",
      icon: <ShoppingBag className="h-4 w-4" style={{ color: "var(--honey)" }} />,
    },
    {
      label: L("Avg Speed Today", "متوسط التوصيل النهاردة"),
      value: health?.avg_delivery_time_today ?? null,
      decimals: 1,
      suffix: L(" min", " دقيقة"),
      icon: <Clock className="h-4 w-4" style={{ color: "var(--primary)" }} />,
    },
    {
      label: L("Low Ratings Today", "تقييمات قليلة النهاردة"),
      value: health?.low_ratings_today ?? 0,
      decimals: 0,
      suffix: "",
      icon: <AlertTriangle className="h-4 w-4" style={{ color: "var(--danger)" }} />,
    },
  ];

  const shortcuts = [
    {
      href: "/admin/governance",
      icon: <ShieldCheck className="h-6 w-6" style={{ color: "var(--primary)" }} />,
      title: L("Businesses & Admins", "المتاجر والمديرون"),
      desc: L(
        "Approve/reject pending applications, suspend businesses, and manage admins.",
        "راجع طلبات المتاجر الجديدة، أوقف أو فعّل المتاجر، وأدر حسابات المديرين."
      ),
    },
    {
      href: "/admin/customers",
      icon: <Users className="h-6 w-6" style={{ color: "var(--honey)" }} />,
      title: L("Vouchers & Blacklist", "القسائم وحظر العملاء"),
      desc: L(
        "Issue promo vouchers to customers and manage customer blacklists.",
        "اصدر قسائم خصم للعملاء وتابع قائمة الحظر ورفع الحظر."
      ),
    },
    {
      href: "/admin/zones",
      icon: <MapPin className="h-6 w-6" style={{ color: "var(--pharmacy)" }} />,
      title: L("Zones & Heat Map", "المناطق وخريطة الأداء"),
      desc: L(
        "Compare zone performance, delivery speeds, heat map intensity, and fees.",
        "قارن أداء المناطق وسرعة التوصيل وخريطة الأداء ورسوم التوصيل."
      ),
    },
    {
      href: "/admin/insights",
      icon: <BarChart3 className="h-6 w-6" style={{ color: "var(--primary)" }} />,
      title: L("Revenue, Riders & Market", "الإيرادات والمندوبون والسوق"),
      desc: L(
        "Inspect daily revenue charts, top riders, and best-selling products.",
        "شوف رسوم الإيرادات اليومية، وأفضل المندوبين، والمنتجات الأكثر مبيعاً."
      ),
    },
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        title={L(
          `Welcome, ${profile?.admin_name ?? "Admin"}`,
          `أهلاً بيك يا ${profile?.admin_name ?? "مدير النظام"}`
        )}
        description={L(
          "Monitor platform health today, verify order reconciliation, and press Ctrl+K anytime to jump between workspaces.",
          "تابع حالة المنصة النهاردة، واتأكد من مطابقة حسابات الطلبات، واضغط Ctrl+K في أي وقت للانتقال السريع."
        )}
        actions={
          <div className="flex items-center gap-2">
            <StatusBadge status={profile?.role ?? "Admin"} />
            {profile?.role === "Zone Admin" && profile.zone_name && (
              <span
                className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-bold"
                style={{
                  backgroundColor: "var(--primary-soft)",
                  borderColor: "var(--primary)",
                  color: "var(--primary-text-on-soft)",
                }}
              >
                <MapPin className="h-3.5 w-3.5" />
                {L("Zone:", "المنطقة:")} {profile.zone_name}
              </span>
            )}
          </div>
        }
      />

      {issues.length > 0 ? (
        <Card
          className="animate-alert-pulse border-2"
          style={{
            backgroundColor: "var(--danger-soft)",
            borderColor: "var(--danger)",
          }}
        >
          <div className="p-5">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0" style={{ color: "var(--danger)" }} />
              <div className="flex-1">
                <h2 className="text-base font-extrabold" style={{ color: "var(--danger-text)" }}>
                  {L(
                    `Order Reconciliation Warning (${issues.length} mismatched ${issues.length === 1 ? "order" : "orders"})`,
                    `تحذير مطابقة الحسابات (${issues.length} طلب فيه فرق)`
                  )}
                </h2>
                <p className="mt-0.5 text-sm" style={{ color: "var(--danger-text)" }}>
                  {L(
                    "The following orders have a mismatch between sub-order totals, order total, or payment amount:",
                    "الطلبات دي فيها فرق بين إجمالي الطلبات الفرعية أو إجمالي الطلب أو مبلغ الدفع:"
                  )}
                </p>
                <div
                  className="mt-3 overflow-x-auto rounded-xl border"
                  style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--danger-border)" }}
                >
                  <table className="w-full text-start text-sm">
                    <thead
                      className="text-xs font-bold"
                      style={{ backgroundColor: "var(--danger-soft)", color: "var(--danger-text)" }}
                    >
                      <tr>
                        <th className="px-4 py-2.5 text-start">{L("Order ID", "رقم الطلب")}</th>
                        <th className="px-4 py-2.5 text-start">{L("Expected Total", "الإجمالي المتوقع")}</th>
                        <th className="px-4 py-2.5 text-start">{L("Recorded Order Total", "الإجمالي المسجّل")}</th>
                        <th className="px-4 py-2.5 text-start">{L("Payment Amount", "مبلغ الدفع")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y" style={{ borderColor: "var(--border-subtle)" }}>
                      {issues.map((row) => (
                        <tr key={row.order_id}>
                          <td className="px-4 py-2.5 font-extrabold">#{row.order_id}</td>
                          <td className="px-4 py-2.5">
                            {row.expected_total.toFixed(2)} {egp}
                          </td>
                          <td className="px-4 py-2.5">
                            {row.order_total.toFixed(2)} {egp}
                          </td>
                          <td className="px-4 py-2.5">
                            {row.payment_amount !== null
                              ? `${row.payment_amount.toFixed(2)} ${egp}`
                              : L("Missing", "غير مسجّل")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </Card>
      ) : (
        <div
          className="flex items-center gap-3 rounded-2xl border px-5 py-3.5 text-sm"
          style={{
            backgroundColor: "var(--primary-soft)",
            borderColor: "var(--primary)",
            color: "var(--primary-text-on-soft)",
          }}
        >
          <CheckCircle2 className="h-5 w-5 shrink-0" style={{ color: "var(--primary)" }} />
          <span>
            <strong>{L("Order Reconciliation Healthy:", "حسابات الطلبات مظبوطة 100%:")}</strong>{" "}
            {L(
              "All recorded orders match their sub-order totals and payment amounts.",
              "كل الطلبات المسجّلة متطابقة مع الطلبات الفرعية ومبالغ الدفع."
            )}
          </span>
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
        {kpis.map((k, idx) => (
          <Card
            key={k.label}
            style={{ animationDelay: `${idx * 50}ms` }}
            className="animate-stagger p-6 transition-transform hover:-translate-y-0.5"
          >
            <div className="flex items-center justify-between gap-2" style={{ color: "var(--text-muted)" }}>
              <span className="text-[11px] font-extrabold uppercase tracking-wider">{k.label}</span>
              {k.icon}
            </div>
            <p className="mt-3 text-2xl font-extrabold">
              {k.value !== null ? (
                <AnimatedCounter value={k.value} decimals={k.decimals} suffix={k.suffix} />
              ) : (
                "—"
              )}
            </p>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader
          title={L("Admin Workspace Shortcuts", "اختصارات لوحة الإدارة")}
          subtitle={
            profile?.role === "Zone Admin"
              ? L(
                  `Note: Super Admin-only features are hidden for your Zone Admin (${profile.zone_name}) account.`,
                  `ملحوظة: الصلاحيات الخاصة بالمدير العام مخفية عن حساب مدير المنطقة (${profile.zone_name}).`
                )
              : L(
                  "Full Super Admin governance and platform insights.",
                  "كل صلاحيات المدير العام لإدارة المنصة والتقارير."
                )
          }
        />
        <div className="grid gap-5 p-6 sm:grid-cols-2 lg:grid-cols-4">
          {shortcuts.map((s, idx) => (
            <Link
              key={s.href}
              href={s.href}
              style={{
                animationDelay: `${idx * 50}ms`,
                backgroundColor: "var(--bg-soft)",
                borderColor: "var(--border-color)",
              }}
              className="animate-stagger biz-card rounded-2xl border p-5 block"
            >
              {s.icon}
              <h3 className="mt-3.5 text-sm font-extrabold">{s.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed" style={{ color: "var(--text-muted)" }}>
                {s.desc}
              </p>
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
}

export default function AdminHomePage() {
  return <RoleGuard allowedRole="Admin">{() => <AdminDashboardContent />}</RoleGuard>;
}
