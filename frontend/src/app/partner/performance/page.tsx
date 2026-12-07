"use client";

/**
 * Partner Business Performance (Requirement 3.4d)
 * Fully localized in English & polished Egyptian Arabic (RTL).
 */

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BarChart3, Download, Star } from "lucide-react";
import { RoleGuard } from "@/components/layout/RoleGuard";
import { api } from "@/lib/apiClient";
import {
  AnimatedCounter,
  Button,
  Card,
  CardHeader,
  EmptyState,
  LoadingState,
  PageHeader,
} from "@/components/ui/Primitives";
import { useThemeLang } from "@/components/providers/ThemeLanguageProvider";
import { exportRowsToCsv, formatReviews } from "@/lib/formatters";
import type {
  BusinessFeedbackOverview,
  BusinessSalesRow,
  PartnerBusiness,
} from "@/types/database";

function PartnerPerformanceContent() {
  const { lang, L, egp } = useThemeLang();
  const [fromDate, setFromDate] = useState("2026-09-01");
  const [toDate, setToDate] = useState(new Date().toISOString().slice(0, 10));
  const [business, setBusiness] = useState<PartnerBusiness | null>(null);
  const [sales, setSales] = useState<BusinessSalesRow[]>([]);
  const [feedback, setFeedback] = useState<BusinessFeedbackOverview | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    const res = await api.get<{
      business: PartnerBusiness | null;
      sales: BusinessSalesRow[];
      feedback: BusinessFeedbackOverview | null;
    }>(`/api/partner/performance?from=${fromDate}&to=${toDate}`);
    if (res.ok && res.data) {
      setBusiness(res.data.business);
      setSales(res.data.sales);
      setFeedback(res.data.feedback);
    }
    setLoading(false);
  }, [fromDate, toDate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) {
    return <LoadingState label={L("Loading business performance...", "بنحمّل تقرير أداء متجرك...")} />;
  }

  if (!business) {
    return (
      <EmptyState
        icon={<BarChart3 className="h-8 w-8" />}
        title={L("No business registered yet", "لسه مسجّلتش متجر")}
        description={L(
          "Register your business first to track product sales and customer feedback.",
          "سجّل متجرك الأول عشان تتابع المبيعات وتقييمات العملاء."
        )}
        action={
          <Link href="/partner">
            <Button>{L("Go to My Business", "روح لصفحة متجري")}</Button>
          </Link>
        }
      />
    );
  }

  const totalRevenue = sales.reduce((acc, r) => acc + r.revenue_per_product, 0);
  const totalUnits = sales.reduce((acc, r) => acc + r.units_sold, 0);
  const maxProdRev = Math.max(1, ...sales.map((s) => s.revenue_per_product));
  const fbTotal = Math.max(1, feedback?.number_of_feedbacks ?? 0);
  const isPharmacy = business.business_type === "Pharmacy";

  const starRows = [
    { label: L("5 stars", "5 نجوم"), count: feedback?.five_star ?? 0 },
    { label: L("4 stars", "4 نجوم"), count: feedback?.four_star ?? 0 },
    { label: L("3 stars", "3 نجوم"), count: feedback?.three_star ?? 0 },
    { label: L("2 stars", "نجمتين"), count: feedback?.two_star ?? 0 },
    { label: L("1 star", "نجمة واحدة"), count: feedback?.one_star ?? 0 },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={L("My Business Performance", "أداء متجري والمبيعات")}
        description={L(
          `Revenue breakdown and customer sentiment for ${business.business_name}.`,
          `تفاصيل المبيعات وآراء العملاء عن ${business.business_name}.`
        )}
        actions={
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              exportRowsToCsv(
                `${business.business_name}-sales.csv`,
                ["Product", "Units Sold", "Revenue EGP"],
                sales.map((s) => [s.product_name, s.units_sold, s.revenue_per_product.toFixed(2)])
              )
            }
          >
            <Download className="h-3.5 w-3.5" /> {L("Export Sales CSV", "تصدير المبيعات CSV")}
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            title={L("Product Sales Report", "تقرير مبيعات المنتجات")}
            subtitle={L("Which products bring your revenue in this period?", "أنهي منتجات بتجيبلك أعلى مبيعات في الفترة دي؟")}
            action={
              <div className="flex items-center gap-1.5 text-xs">
                <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="rounded-lg border px-2 py-1" />
                <span>–</span>
                <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="rounded-lg border px-2 py-1" />
              </div>
            }
          />
          <div className="p-5 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border p-4" style={{ backgroundColor: "var(--bg-soft)", borderColor: "var(--border-color)" }}>
                <p className="text-[11px] font-extrabold uppercase" style={{ color: "var(--text-muted)" }}>
                  {L("Units Sold", "القطع المباعة")}
                </p>
                <p className="mt-1 text-2xl font-extrabold">
                  <AnimatedCounter value={totalUnits} />
                </p>
              </div>
              <div
                className="rounded-2xl border p-4"
                style={{
                  backgroundColor: isPharmacy ? "var(--pharmacy-soft)" : "var(--primary-soft)",
                  borderColor: isPharmacy ? "var(--pharmacy)" : "var(--primary)",
                  color: isPharmacy ? "var(--pharmacy-text)" : "var(--primary-text-on-soft)",
                }}
              >
                <p className="text-[11px] font-extrabold uppercase">{L("Total Revenue", "إجمالي المبيعات")}</p>
                <p className="mt-1 text-2xl font-extrabold">
                  <AnimatedCounter value={totalRevenue} decimals={2} suffix={` ${egp}`} />
                </p>
              </div>
            </div>

            {sales.length === 0 ? (
              <EmptyState
                title={L("No sales in this date range", "مفيش مبيعات في الفترة دي")}
                description={L(
                  "Try expanding your date range (seed orders are from September 2026).",
                  "جرّب توسّع فترة البحث (الطلبات التجريبية موجودة في سبتمبر 2026)."
                )}
              />
            ) : (
              <div className="space-y-2.5">
                {sales.map((s) => {
                  const pct = Math.round((s.revenue_per_product / maxProdRev) * 100);
                  return (
                    <div
                      key={s.product_id}
                      className="relative overflow-hidden rounded-xl border px-4 py-3"
                      style={{ borderColor: "var(--border-subtle)" }}
                    >
                      <div
                        className="pointer-events-none absolute inset-y-0 start-0 animate-bar-grow opacity-15"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: isPharmacy ? "var(--pharmacy)" : "var(--primary)",
                        }}
                      />
                      <div className="relative flex items-center justify-between text-sm">
                        <span className="font-bold">{s.product_name}</span>
                        <div className="flex items-center gap-4">
                          <span className="text-xs font-semibold" style={{ color: "var(--text-muted)" }}>
                            {L(`${s.units_sold} sold`, `اتباع ${s.units_sold}`)}
                          </span>
                          <span
                            className="font-extrabold"
                            style={{ color: isPharmacy ? "var(--pharmacy)" : "var(--primary)" }}
                          >
                            {s.revenue_per_product.toFixed(2)} {egp}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader
            title={L("Customer Feedback Overview", "ملخص تقييمات العملاء")}
            subtitle={L("What do customers think of your business?", "رأي العملاء في متجرك إيه؟")}
          />
          <div className="p-5 space-y-5">
            <div
              className="flex items-center gap-4 rounded-2xl border p-4"
              style={{ backgroundColor: "var(--honey-soft)", borderColor: "var(--honey-border)" }}
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl" style={{ backgroundColor: "var(--bg-card)" }}>
                <Star className="h-6 w-6" style={{ fill: "var(--honey)", color: "var(--honey)" }} />
              </div>
              <div>
                <p className="text-2xl font-extrabold">
                  {feedback?.avg_rating !== null && feedback?.avg_rating !== undefined
                    ? `${feedback.avg_rating.toFixed(2)} / 5`
                    : L("No ratings yet", "لسه مفيش تقييمات")}
                </p>
                <p className="text-xs" style={{ color: "var(--honey-text)" }}>
                  {L("Based on", "بناءً على")} {formatReviews(feedback?.number_of_feedbacks ?? 0, lang)}
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              {starRows.map((row) => {
                const pct = feedback?.number_of_feedbacks ? Math.round((row.count / fbTotal) * 100) : 0;
                return (
                  <div key={row.label} className="flex items-center gap-3 text-xs">
                    <span className="w-16 font-semibold" style={{ color: "var(--text-muted)" }}>
                      {row.label}
                    </span>
                    <div className="h-2.5 flex-1 rounded-full overflow-hidden" style={{ backgroundColor: "var(--bg-soft)" }}>
                      <div className="h-full rounded-full animate-bar-grow" style={{ width: `${pct}%`, backgroundColor: "var(--honey)" }} />
                    </div>
                    <span className="w-8 text-end font-extrabold">{row.count}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

export default function PartnerPerformancePage() {
  return <RoleGuard allowedRole="Partner">{() => <PartnerPerformanceContent />}</RoleGuard>;
}
