"use client";

/**
 * Admin Insights: Revenue Donut Chart, Daily Orders Line Chart, Riders & Market (3.3d-f)
 * Fully localized in English & polished Egyptian Arabic (RTL).
 */

import React, { useCallback, useEffect, useState } from "react";
import { Award, DollarSign, Download, Star, TrendingUp } from "lucide-react";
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
import { exportRowsToCsv, formatDeliveries } from "@/lib/formatters";
import type {
  BusinessRatingRow,
  DailyOrderTrendRow,
  DailyRevenueRow,
  RiderPerformanceRow,
  TopRiderRow,
  TopSellingProductRow,
} from "@/types/database";

function InsightsContent() {
  const { lang, L, egp } = useThemeLang();
  const [reportDate, setReportDate] = useState("2026-09-01");
  const [fromDate, setFromDate] = useState("2026-09-01");
  const [toDate, setToDate] = useState(new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(true);

  const [dailyRevenue, setDailyRevenue] = useState<DailyRevenueRow[]>([]);
  const [topRiders, setTopRiders] = useState<TopRiderRow[]>([]);
  const [riderSummary, setRiderSummary] = useState<RiderPerformanceRow[]>([]);
  const [topProducts, setTopProducts] = useState<TopSellingProductRow[]>([]);
  const [businessRatings, setBusinessRatings] = useState<BusinessRatingRow[]>([]);
  const [dailyTrend, setDailyTrend] = useState<DailyOrderTrendRow[]>([]);

  const loadData = useCallback(async () => {
    const res = await api.get<{
      dailyRevenue: DailyRevenueRow[];
      topRiders: TopRiderRow[];
      riderPerfSummary: RiderPerformanceRow[];
      topProducts: TopSellingProductRow[];
      businessRatings: BusinessRatingRow[];
      dailyOrdersTrend?: DailyOrderTrendRow[];
    }>(`/api/admin/insights?date=${reportDate}&from=${fromDate}&to=${toDate}`);
    if (res.ok && res.data) {
      setDailyRevenue(res.data.dailyRevenue);
      setTopRiders(res.data.topRiders);
      setRiderSummary(res.data.riderPerfSummary);
      setTopProducts(res.data.topProducts);
      setBusinessRatings(res.data.businessRatings);
      setDailyTrend(res.data.dailyOrdersTrend ?? []);
    }
    setLoading(false);
  }, [reportDate, fromDate, toDate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) {
    return (
      <LoadingState
        label={L("Loading revenue, rider & market insights...", "بنحمّل تقارير الإيرادات والمندوبين والسوق...")}
      />
    );
  }

  const totalGross = dailyRevenue.reduce((s, r) => s + r.gross_sales, 0);
  const totalFees = dailyRevenue.reduce((s, r) => s + r.delivery_fees, 0);
  const totalCommission = dailyRevenue.reduce((s, r) => s + r.platform_commission, 0);

  const restRev = topProducts
    .filter((p) => p.business_type === "Restaurant")
    .reduce((s, p) => s + p.total_revenue, 0);
  const pharmRev = topProducts
    .filter((p) => p.business_type === "Pharmacy")
    .reduce((s, p) => s + p.total_revenue, 0);
  const totalMixRev = Math.max(1, restRev + pharmRev);
  const restPct = Math.round((restRev / totalMixRev) * 100);
  const pharmPct = 100 - restPct;
  const donutCircumference = 2 * Math.PI * 46;
  const restStroke = (restPct / 100) * donutCircumference;

  const maxTrendOrders = Math.max(2, ...dailyTrend.map((d) => d.order_count));
  const chartW = 460;
  const chartH = 140;
  const padX = 28;
  const padY = 18;
  const points = dailyTrend.map((d, i) => {
    const x =
      dailyTrend.length <= 1
        ? chartW / 2
        : padX + (i / (dailyTrend.length - 1)) * (chartW - padX * 2);
    const y = chartH - padY - (d.order_count / maxTrendOrders) * (chartH - padY * 2);
    return { ...d, x, y };
  });
  const polylinePts = points.map((p) => `${p.x},${p.y}`).join(" ");
  const maxProductRev = Math.max(1, ...topProducts.map((p) => p.total_revenue));

  return (
    <div className="space-y-6">
      <PageHeader
        title={L("Revenue, Riders & Market Insights", "تقارير الإيرادات والمندوبين والسوق")}
        description={L(
          "Analyze daily revenue sources, order trends, top riders, and customer-favorite products & businesses.",
          "تابع مصادر الإيرادات اليومية، واتجاه الطلبات، وأفضل المندوبين، والمنتجات والمتاجر اللي بيحبها العملاء."
        )}
      />

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader
            title={L("Revenue by Business Type", "الإيرادات حسب نوع المتجر")}
            subtitle={L("Restaurants vs. Pharmacies across delivered sales.", "توزيع المبيعات بين المطاعم والصيدليات.")}
          />
          <div className="p-5 flex flex-wrap items-center justify-around gap-4">
            <div className="relative h-36 w-36">
              <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
                <circle cx="60" cy="60" r="46" fill="none" stroke="var(--pharmacy)" strokeWidth="16" />
                <circle
                  cx="60"
                  cy="60"
                  r="46"
                  fill="none"
                  stroke="var(--primary)"
                  strokeWidth="16"
                  strokeDasharray={`${restStroke} ${donutCircumference}`}
                  strokeLinecap="butt"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[10px] font-bold uppercase" style={{ color: "var(--text-muted)" }}>
                  {L("Total", "الإجمالي")}
                </span>
                <span className="text-sm font-extrabold">{(restRev + pharmRev).toFixed(0)}</span>
                <span className="text-[10px]" style={{ color: "var(--text-muted)" }}>{egp}</span>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center gap-2.5">
                <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: "var(--primary)" }} />
                <div>
                  <p className="font-extrabold">
                    {L(`Restaurants (${restPct}%)`, `المطاعم (${restPct}%)`)}
                  </p>
                  <p style={{ color: "var(--text-muted)" }}>
                    {restRev.toFixed(2)} {egp}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: "var(--pharmacy)" }} />
                <div>
                  <p className="font-extrabold">
                    {L(`Pharmacies (${pharmPct}%)`, `الصيدليات (${pharmPct}%)`)}
                  </p>
                  <p style={{ color: "var(--text-muted)" }}>
                    {pharmRev.toFixed(2)} {egp}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader
            title={L("Daily Orders Trend", "حركة الطلبات اليومية")}
            subtitle={L("Non-cancelled order volume over time.", "عدد الطلبات غير الملغاة على مدار الأيام.")}
          />
          <div className="p-5">
            {dailyTrend.length === 0 ? (
              <EmptyState title={L("No order trend data yet", "مفيش بيانات طلبات كفاية لسه")} />
            ) : (
              <div className="overflow-x-auto">
                <svg viewBox={`0 0 ${chartW} ${chartH + 22}`} className="w-full h-44">
                  {[0.25, 0.5, 0.75, 1].map((frac) => {
                    const y = chartH - padY - frac * (chartH - padY * 2);
                    return (
                      <line
                        key={frac}
                        x1={padX}
                        x2={chartW - padX}
                        y1={y}
                        y2={y}
                        stroke="var(--border-subtle)"
                        strokeDasharray="4 4"
                      />
                    );
                  })}
                  {points.length > 1 && (
                    <polyline
                      fill="none"
                      stroke="var(--primary)"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={polylinePts}
                    />
                  )}
                  {points.map((p) => (
                    <g key={p.order_day}>
                      <circle cx={p.x} cy={p.y} r="5" fill="var(--honey)" stroke="var(--bg-card)" strokeWidth="2" />
                      <text x={p.x} y={p.y - 10} textAnchor="middle" fontSize="10" fontWeight="bold" fill="var(--text-primary)">
                        {p.order_count}
                      </text>
                      <text x={p.x} y={chartH + 10} textAnchor="middle" fontSize="9" fill="var(--text-muted)">
                        {p.order_day.slice(5)}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* 1. Daily Revenue Report */}
      <Card>
        <CardHeader
          title={L("Revenue of a Day", "إيرادات اليوم")}
          subtitle={L(
            "Where did the money of this day come from, and how much did the platform earn?",
            "إيرادات اليوم ده جت منين؟ وكام بالظبط عمولة المنصة؟"
          )}
          action={
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {["2026-09-01", "2026-09-02", new Date().toISOString().slice(0, 10)].map((d, i) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setReportDate(d)}
                  style={{
                    backgroundColor: reportDate === d ? "var(--primary)" : "var(--bg-soft)",
                    color: reportDate === d ? "#FFFFFF" : "var(--text-primary)",
                    borderColor: "var(--border-color)",
                  }}
                  className="btn-micro rounded-lg border px-2.5 py-1 font-bold cursor-pointer"
                >
                  {i === 2 ? L("Today", "النهاردة") : d}
                </button>
              ))}
              <input
                type="date"
                value={reportDate}
                onChange={(e) => setReportDate(e.target.value)}
                className="rounded-xl border px-2.5 py-1"
              />
            </div>
          }
        />
        <div className="p-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border p-4" style={{ backgroundColor: "var(--bg-soft)", borderColor: "var(--border-color)" }}>
              <p className="text-[11px] font-extrabold uppercase" style={{ color: "var(--text-muted)" }}>
                {L("Gross Product Sales", "إجمالي مبيعات المنتجات")}
              </p>
              <p className="mt-1 text-xl font-extrabold">
                <AnimatedCounter value={totalGross} decimals={2} suffix={` ${egp}`} />
              </p>
            </div>
            <div className="rounded-2xl border p-4" style={{ backgroundColor: "var(--bg-soft)", borderColor: "var(--border-color)" }}>
              <p className="text-[11px] font-extrabold uppercase" style={{ color: "var(--text-muted)" }}>
                {L("Delivery Fees Collected", "إجمالي رسوم التوصيل")}
              </p>
              <p className="mt-1 text-xl font-extrabold">
                <AnimatedCounter value={totalFees} decimals={2} suffix={` ${egp}`} />
              </p>
            </div>
            <div
              className="rounded-2xl border p-4"
              style={{
                backgroundColor: "var(--primary-soft)",
                borderColor: "var(--primary)",
                color: "var(--primary-text-on-soft)",
              }}
            >
              <p className="text-[11px] font-extrabold uppercase">
                {L("Platform Commission (10%)", "عمولة المنصة (10%)")}
              </p>
              <p className="mt-1 text-xl font-extrabold">
                <AnimatedCounter value={totalCommission} decimals={2} suffix={` ${egp}`} />
              </p>
            </div>
          </div>

          {dailyRevenue.length === 0 ? (
            <EmptyState
              icon={<DollarSign className="h-7 w-7" />}
              title={L(`No orders recorded on ${reportDate}`, `مفيش طلبات متسجّلة يوم ${reportDate}`)}
              description={L(
                "Pick another date (such as 2026-09-01 or 2026-09-02 from seed data) to inspect daily revenue.",
                "اختار تاريخ تاني (زي 2026-09-01 أو 2026-09-02 من البيانات التجريبية) عشان تشوف الإيرادات."
              )}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start text-sm">
                <thead className="border-b text-xs font-bold" style={{ borderColor: "var(--border-color)", color: "var(--text-muted)" }}>
                  <tr>
                    <th className="pb-3 pe-4 text-start">{L("Zone", "المنطقة")}</th>
                    <th className="pb-3 pe-4 text-start">{L("Business Type", "النوع")}</th>
                    <th className="pb-3 pe-4 text-start">{L("Sub-Orders", "الطلبات الفرعية")}</th>
                    <th className="pb-3 pe-4 text-start">{L("Gross Sales", "إجمالي المبيعات")}</th>
                    <th className="pb-3 pe-4 text-start">{L("Delivery Fees", "رسوم التوصيل")}</th>
                    <th className="pb-3 text-start">{L("Platform Commission", "عمولة المنصة")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: "var(--border-subtle)" }}>
                  {dailyRevenue.map((row, idx) => (
                    <tr key={`${row.zone_name}-${row.business_type}-${idx}`}>
                      <td className="py-3 pe-4 font-bold">{row.zone_name}</td>
                      <td className="py-3 pe-4">
                        <StatusBadge status={row.business_type} />
                      </td>
                      <td className="py-3 pe-4">{row.number_of_suborders}</td>
                      <td className="py-3 pe-4">{row.gross_sales.toFixed(2)} {egp}</td>
                      <td className="py-3 pe-4">{row.delivery_fees.toFixed(2)} {egp}</td>
                      <td className="py-3 font-extrabold" style={{ color: "var(--primary)" }}>
                        {row.platform_commission.toFixed(2)} {egp}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Card>

      {/* 2. Riders Insights */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader
            title={L("Top 5 Riders (Period)", "أفضل 5 مندوبين (في الفترة)")}
            subtitle={L("Who delivered the most orders in the chosen range?", "مين أكتر مندوبين خلّصوا توصيلات في الفترة دي؟")}
            action={
              <div className="flex items-center gap-1.5 text-xs">
                <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="rounded-lg border px-2 py-1" />
                <span>–</span>
                <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="rounded-lg border px-2 py-1" />
              </div>
            }
          />
          <div className="p-5">
            {topRiders.length === 0 ? (
              <EmptyState title={L("No completed deliveries in this period", "مفيش توصيلات مكتملة في الفترة دي")} />
            ) : (
              <div className="space-y-3">
                {topRiders.map((r) => (
                  <div
                    key={r.rider_id}
                    className="flex items-center justify-between rounded-2xl border px-4 py-3"
                    style={{ backgroundColor: "var(--bg-soft)", borderColor: "var(--border-color)" }}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-extrabold"
                        style={{ backgroundColor: "var(--honey-soft)", color: "var(--honey-text)" }}
                      >
                        #{r.rider_rank}
                      </span>
                      <span className="font-bold text-sm">{r.rider_name}</span>
                    </div>
                    <span className="text-sm font-extrabold" style={{ color: "var(--primary)" }}>
                      {formatDeliveries(r.completed_delivery_count, lang)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader
            title={L("All Riders Performance Summary", "ملخص أداء كل المندوبين")}
            subtitle={L("Compare completed deliveries and customer ratings across zones.", "قارن التوصيلات المكتملة وتقييمات العملاء لكل مندوب.")}
            action={
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  exportRowsToCsv(
                    "tayebat-riders.csv",
                    ["Rider", "Zone", "Completed Deliveries", "Avg Rating"],
                    riderSummary.map((r) => [r.rider_name, r.zone_name, r.completed_deliveries, r.avg_rating?.toFixed(2) ?? ""])
                  )
                }
              >
                <Download className="h-3.5 w-3.5" /> CSV
              </Button>
            }
          />
          <div className="overflow-x-auto p-5">
            <table className="w-full text-start text-sm">
              <thead className="border-b text-xs font-bold" style={{ borderColor: "var(--border-color)", color: "var(--text-muted)" }}>
                <tr>
                  <th className="pb-3 pe-4 text-start">{L("Rider", "المندوب")}</th>
                  <th className="pb-3 pe-4 text-start">{L("Zone", "المنطقة")}</th>
                  <th className="pb-3 pe-4 text-start">{L("Completed", "التوصيلات")}</th>
                  <th className="pb-3 text-start">{L("Avg Rating", "متوسط التقييم")}</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: "var(--border-subtle)" }}>
                {riderSummary.map((r) => (
                  <tr key={r.rider_id}>
                    <td className="py-3 pe-4 font-bold">{r.rider_name}</td>
                    <td className="py-3 pe-4" style={{ color: "var(--text-muted)" }}>{r.zone_name}</td>
                    <td className="py-3 pe-4 font-semibold">{formatDeliveries(r.completed_deliveries, lang)}</td>
                    <td className="py-3">
                      {r.avg_rating !== null ? (
                        <span className="inline-flex items-center gap-1 font-bold" style={{ color: "var(--honey-text)" }}>
                          <Star className="h-3.5 w-3.5" style={{ fill: "var(--honey)", color: "var(--honey)" }} />
                          {r.avg_rating.toFixed(2)}
                        </span>
                      ) : (
                        <span style={{ color: "var(--text-muted)" }}>{L("No ratings yet", "لسه مفيش تقييم")}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* 3. Market Insights */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            title={L("Top Selling Products", "المنتجات الأكثر مبيعاً")}
            subtitle={L("Horizontal bars show revenue share across top sellers.", "الأشرطة بتوضح حصة كل منتج من المبيعات.")}
            action={
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    exportRowsToCsv(
                      "tayebat-top-products.csv",
                      ["Product", "Business", "Type", "Units Sold", "Revenue"],
                      topProducts.map((p) => [p.product_name, p.business_name, p.business_type, p.units_sold, p.total_revenue.toFixed(2)])
                    )
                  }
                >
                  <Download className="h-3.5 w-3.5" /> CSV
                </Button>
                <TrendingUp className="h-5 w-5" style={{ color: "var(--primary)" }} />
              </div>
            }
          />
          <div className="p-5 space-y-2.5">
            {topProducts.map((p) => {
              const barPct = Math.round((p.total_revenue / maxProductRev) * 100);
              const isPharm = p.business_type === "Pharmacy";
              return (
                <div
                  key={p.product_id}
                  className="relative overflow-hidden rounded-xl border px-4 py-3"
                  style={{ borderColor: "var(--border-subtle)" }}
                >
                  <div
                    className="pointer-events-none absolute inset-y-0 start-0 animate-bar-grow opacity-15"
                    style={{
                      width: `${barPct}%`,
                      backgroundColor: isPharm ? "var(--pharmacy)" : "var(--primary)",
                    }}
                  />
                  <div className="relative flex flex-wrap items-center justify-between gap-2 text-sm">
                    <div className="flex items-center gap-2.5">
                      <span className="font-extrabold">{p.product_name}</span>
                      <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                        · {p.business_name}
                      </span>
                      <StatusBadge status={p.business_type} />
                    </div>
                    <div className="flex items-center gap-4 text-xs sm:text-sm">
                      <span className="font-semibold" style={{ color: "var(--text-muted)" }}>
                        {L(`${p.units_sold} sold`, `اتبع منها ${p.units_sold}`)}
                      </span>
                      <span
                        className="font-extrabold"
                        style={{ color: isPharm ? "var(--pharmacy)" : "var(--primary)" }}
                      >
                        {p.total_revenue.toFixed(2)} {egp}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader
            title={L("Business Ratings Summary", "ملخص تقييمات المتاجر")}
            subtitle={L("Which businesses do customers love or avoid?", "أنهي متاجر العملاء بيحبوها وأنهي متاجر محتاجة تحسين؟")}
            action={<Award className="h-5 w-5" style={{ color: "var(--honey)" }} />}
          />
          <div className="overflow-x-auto p-5">
            <table className="w-full text-start text-sm">
              <thead className="border-b text-xs font-bold" style={{ borderColor: "var(--border-color)", color: "var(--text-muted)" }}>
                <tr>
                  <th className="pb-3 pe-4 text-start">{L("Business", "المتجر")}</th>
                  <th className="pb-3 pe-4 text-start">{L("Avg Rating", "متوسط التقييم")}</th>
                  <th className="pb-3 text-start">{L("Reviews", "التقييمات")}</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: "var(--border-subtle)" }}>
                {businessRatings.map((b) => (
                  <tr key={b.business_id}>
                    <td className="py-3 pe-4 font-bold">{b.business_name}</td>
                    <td className="py-3 pe-4">
                      {b.avg_rating !== null ? (
                        <span className="inline-flex items-center gap-1 font-bold" style={{ color: "var(--honey-text)" }}>
                          <Star className="h-3.5 w-3.5" style={{ fill: "var(--honey)", color: "var(--honey)" }} />
                          {b.avg_rating.toFixed(2)}
                        </span>
                      ) : (
                        <span style={{ color: "var(--text-muted)" }}>{L("No reviews", "مفيش تقييمات")}</span>
                      )}
                    </td>
                    <td className="py-3" style={{ color: "var(--text-muted)" }}>{b.ratings_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}

export default function AdminInsightsPage() {
  return <RoleGuard allowedRole="Admin">{() => <InsightsContent />}</RoleGuard>;
}
