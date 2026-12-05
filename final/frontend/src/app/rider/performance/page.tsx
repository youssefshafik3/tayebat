"use client";

/**
 * Rider Performance: Earnings, Ratings & Delivery History (Requirement 3.4g)
 * Fully localized in English & polished Egyptian Arabic (RTL).
 */

import React, { useCallback, useEffect, useState } from "react";
import { Clock, DollarSign, Download, Star } from "lucide-react";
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
  StatusBadge,
} from "@/components/ui/Primitives";
import { useThemeLang } from "@/components/providers/ThemeLanguageProvider";
import { exportRowsToCsv, formatReviews } from "@/lib/formatters";
import type {
  RiderDeliveryHistoryRow,
  RiderEarnings,
  RiderRatingSummary,
} from "@/types/database";

function RiderPerformanceContent() {
  const { lang, L, egp } = useThemeLang();
  const [fromDate, setFromDate] = useState("2026-09-01");
  const [toDate, setToDate] = useState(new Date().toISOString().slice(0, 10));
  const [earnings, setEarnings] = useState<RiderEarnings | null>(null);
  const [ratings, setRatings] = useState<RiderRatingSummary | null>(null);
  const [history, setHistory] = useState<RiderDeliveryHistoryRow[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    const res = await api.get<{
      earnings: RiderEarnings;
      ratingSummary: RiderRatingSummary;
      history: RiderDeliveryHistoryRow[];
    }>(`/api/rider/performance?from=${fromDate}&to=${toDate}`);
    if (res.ok && res.data) {
      setEarnings(res.data.earnings);
      setRatings(res.data.ratingSummary);
      setHistory(res.data.history);
    }
    setLoading(false);
  }, [fromDate, toDate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) {
    return (
      <LoadingState
        label={L("Loading your rider performance...", "بنحمّل تقرير أرباحك وتقييماتك...")}
        variant="scooter"
      />
    );
  }

  const deliveredWithTime = history.filter((h) => h.tracking_time !== null);
  const avgSpeed =
    deliveredWithTime.length > 0
      ? deliveredWithTime.reduce((sum, h) => sum + (h.tracking_time ?? 0), 0) /
        deliveredWithTime.length
      : null;

  const totalRatings = Math.max(1, ratings?.ratings_count ?? 0);
  const starRows = [
    { label: L("5 stars", "5 نجوم"), count: ratings?.five_star ?? 0 },
    { label: L("4 stars", "4 نجوم"), count: ratings?.four_star ?? 0 },
    { label: L("3 stars", "3 نجوم"), count: ratings?.three_star ?? 0 },
    { label: L("2 stars", "نجمتين"), count: ratings?.two_star ?? 0 },
    { label: L("1 star", "نجمة واحدة"), count: ratings?.one_star ?? 0 },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={L("My Earnings, Speed & Ratings", "أرباحي وسرعتي وتقييماتي")}
        description={L(
          "Track how much you earned, how fast you deliver, and how customers rate you.",
          "تابع أرباحك في الفترة اللي تختارها، ومتوسط سرعة توصيلك، وتقييمات العملاء ليك."
        )}
        actions={
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <label className="font-bold" style={{ color: "var(--text-muted)" }}>{L("From:", "من:")}</label>
            <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="rounded-xl border px-2.5 py-1.5" />
            <label className="font-bold" style={{ color: "var(--text-muted)" }}>{L("To:", "إلى:")}</label>
            <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="rounded-xl border px-2.5 py-1.5" />
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                exportRowsToCsv(
                  "tayebat-rider-history.csv",
                  ["Order", "Business", "Status", "Assigned", "Delivered", "Duration Min"],
                  history.map((h) => [
                    h.order_id,
                    h.business_name,
                    h.status,
                    h.assigned_at,
                    h.delivered_at ?? "",
                    h.tracking_time ?? "",
                  ])
                )
              }
            >
              <Download className="h-3.5 w-3.5" /> CSV
            </Button>
          </div>
        }
      />

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5 animate-stagger">
          <div className="flex items-center justify-between" style={{ color: "var(--text-muted)" }}>
            <span className="text-[11px] font-extrabold uppercase">{L("Completed Deliveries", "التوصيلات المكتملة")}</span>
            <DollarSign className="h-4 w-4" style={{ color: "var(--primary)" }} />
          </div>
          <p className="mt-2 text-2xl font-extrabold">
            <AnimatedCounter value={earnings?.completed_deliveries ?? 0} />
          </p>
        </Card>

        <Card
          className="p-5 animate-stagger"
          style={{
            backgroundColor: "var(--primary-soft)",
            borderColor: "var(--primary)",
            color: "var(--primary-text-on-soft)",
          }}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase">{L("My Earnings (80% of fees)", "أرباحي (80% من الرسوم)")}</span>
            <DollarSign className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-extrabold">
            <AnimatedCounter value={earnings?.total_earnings ?? 0} decimals={2} suffix={` ${egp}`} />
          </p>
          <p className="mt-0.5 text-xs opacity-85">
            {L("Total fees:", "إجمالي رسوم التوصيل:")} {(earnings?.total_delivery_fees ?? 0).toFixed(2)} {egp}
          </p>
        </Card>

        <Card className="p-5 animate-stagger">
          <div className="flex items-center justify-between" style={{ color: "var(--text-muted)" }}>
            <span className="text-[11px] font-extrabold uppercase">{L("Average Speed", "متوسط وقت التوصيل")}</span>
            <Clock className="h-4 w-4" style={{ color: "var(--pharmacy)" }} />
          </div>
          <p className="mt-2 text-2xl font-extrabold">
            {avgSpeed !== null ? <AnimatedCounter value={avgSpeed} decimals={1} suffix={L(" min", " دقيقة")} /> : "—"}
          </p>
        </Card>

        <Card className="p-5 animate-stagger">
          <div className="flex items-center justify-between" style={{ color: "var(--text-muted)" }}>
            <span className="text-[11px] font-extrabold uppercase">{L("Average Rating", "متوسط التقييم")}</span>
            <Star className="h-4 w-4" style={{ fill: "var(--honey)", color: "var(--honey)" }} />
          </div>
          <p className="mt-2 text-2xl font-extrabold">
            {ratings?.avg_rating !== null && ratings?.avg_rating !== undefined
              ? `${ratings.avg_rating.toFixed(2)} / 5`
              : L("No ratings", "مفيش تقييمات")}
          </p>
          <p className="mt-0.5 text-xs" style={{ color: "var(--text-muted)" }}>
            {formatReviews(ratings?.ratings_count ?? 0, lang)}
          </p>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-4">
          <CardHeader
            title={L("Rating Breakdown", "تفصيل التقييمات")}
            subtitle={L("Customer ratings across all deliveries.", "تقييمات العملاء في كل توصيلاتك.")}
          />
          <div className="space-y-3 p-5">
            {starRows.map((row) => {
              const pct = ratings?.ratings_count ? Math.round((row.count / totalRatings) * 100) : 0;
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
        </Card>

        <Card className="lg:col-span-8">
          <CardHeader
            title={L(`Delivery History (${history.length})`, `سجل التوصيلات (${history.length})`)}
            subtitle={L("Delivered and cancelled assignments in the selected period.", "التوصيلات اللي تمت أو اتلغت في الفترة المختارة.")}
          />
          <div className="overflow-x-auto p-5">
            {history.length === 0 ? (
              <EmptyState title={L("No delivery history in this period", "مفيش سجل توصيلات في الفترة دي")} />
            ) : (
              <table className="w-full text-start text-sm">
                <thead className="border-b text-xs font-bold" style={{ borderColor: "var(--border-color)", color: "var(--text-muted)" }}>
                  <tr>
                    <th className="pb-3 pe-4 text-start">{L("Order", "الطلب")}</th>
                    <th className="pb-3 pe-4 text-start">{L("Business", "المتجر")}</th>
                    <th className="pb-3 pe-4 text-start">{L("Status", "الحالة")}</th>
                    <th className="pb-3 pe-4 text-start">{L("Assigned", "التعيين")}</th>
                    <th className="pb-3 pe-4 text-start">{L("Delivered", "التسليم")}</th>
                    <th className="pb-3 text-start">{L("Duration", "المدة")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: "var(--border-subtle)" }}>
                  {history.map((h) => (
                    <tr key={h.delivery_id}>
                      <td className="py-3 pe-4 font-extrabold">#{h.order_id}</td>
                      <td className="py-3 pe-4 font-semibold">{h.business_name}</td>
                      <td className="py-3 pe-4">
                        <StatusBadge status={h.status} />
                      </td>
                      <td className="py-3 pe-4 text-xs" style={{ color: "var(--text-muted)" }}>{h.assigned_at}</td>
                      <td className="py-3 pe-4 text-xs" style={{ color: "var(--text-muted)" }}>{h.delivered_at || "—"}</td>
                      <td className="py-3 font-bold">
                        {h.tracking_time !== null ? `${h.tracking_time} ${L("min", "دقيقة")}` : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

export default function RiderPerformancePage() {
  return <RoleGuard allowedRole="Rider">{() => <RiderPerformanceContent />}</RoleGuard>;
}
