"use client";

/**
 * Rider Performance: Earnings, Ratings & Delivery History (Requirement 3.4g)
 * ---------------------------------------------------------------------------
 * Animated KPI counters, singular/plural formatting, growing rating bars, CSV export.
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
import { exportRowsToCsv, pluralize } from "@/lib/formatters";
import type {
  RiderDeliveryHistoryRow,
  RiderEarnings,
  RiderRatingSummary,
} from "@/types/database";

function RiderPerformanceContent() {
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

  if (loading) return <LoadingState label="Loading your rider performance..." variant="scooter" />;

  const deliveredWithTime = history.filter((h) => h.tracking_time !== null);
  const avgSpeed =
    deliveredWithTime.length > 0
      ? deliveredWithTime.reduce((sum, h) => sum + (h.tracking_time ?? 0), 0) /
        deliveredWithTime.length
      : null;

  const totalRatings = Math.max(1, ratings?.ratings_count ?? 0);
  const starRows = [
    { label: "5 stars", count: ratings?.five_star ?? 0 },
    { label: "4 stars", count: ratings?.four_star ?? 0 },
    { label: "3 stars", count: ratings?.three_star ?? 0 },
    { label: "2 stars", count: ratings?.two_star ?? 0 },
    { label: "1 star", count: ratings?.one_star ?? 0 },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Earnings, Speed & Ratings"
        description="Track how much you earned, how fast you deliver, and how customers rate you."
        actions={
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <label className="font-bold" style={{ color: "var(--text-muted)" }}>From:</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="rounded-xl border px-2.5 py-1.5"
            />
            <label className="font-bold" style={{ color: "var(--text-muted)" }}>To:</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="rounded-xl border px-2.5 py-1.5"
            />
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

      {/* Animated KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5 animate-stagger">
          <div className="flex items-center justify-between" style={{ color: "var(--text-muted)" }}>
            <span className="text-[11px] font-extrabold uppercase">Completed Deliveries</span>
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
            <span className="text-[11px] font-extrabold uppercase">My Earnings (80% of fees)</span>
            <DollarSign className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-extrabold">
            <AnimatedCounter value={earnings?.total_earnings ?? 0} decimals={2} suffix=" EGP" />
          </p>
          <p className="mt-0.5 text-xs opacity-85">
            Total fees: {(earnings?.total_delivery_fees ?? 0).toFixed(2)} EGP
          </p>
        </Card>

        <Card className="p-5 animate-stagger">
          <div className="flex items-center justify-between" style={{ color: "var(--text-muted)" }}>
            <span className="text-[11px] font-extrabold uppercase">Average Speed</span>
            <Clock className="h-4 w-4" style={{ color: "var(--pharmacy)" }} />
          </div>
          <p className="mt-2 text-2xl font-extrabold">
            {avgSpeed !== null ? <AnimatedCounter value={avgSpeed} decimals={1} suffix=" min" /> : "—"}
          </p>
        </Card>

        <Card className="p-5 animate-stagger">
          <div className="flex items-center justify-between" style={{ color: "var(--text-muted)" }}>
            <span className="text-[11px] font-extrabold uppercase">Average Rating</span>
            <Star className="h-4 w-4" style={{ fill: "var(--honey)", color: "var(--honey)" }} />
          </div>
          <p className="mt-2 text-2xl font-extrabold">
            {ratings?.avg_rating !== null && ratings?.avg_rating !== undefined
              ? `${ratings.avg_rating.toFixed(2)} / 5`
              : "No ratings"}
          </p>
          <p className="mt-0.5 text-xs" style={{ color: "var(--text-muted)" }}>
            {pluralize(ratings?.ratings_count ?? 0, "rating")}
          </p>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-4">
          <CardHeader title="Rating Breakdown" subtitle="Customer ratings across all deliveries." />
          <div className="space-y-3 p-5">
            {starRows.map((row) => {
              const pct = ratings?.ratings_count ? Math.round((row.count / totalRatings) * 100) : 0;
              return (
                <div key={row.label} className="flex items-center gap-3 text-xs">
                  <span className="w-14 font-semibold" style={{ color: "var(--text-muted)" }}>
                    {row.label}
                  </span>
                  <div className="h-2.5 flex-1 rounded-full overflow-hidden" style={{ backgroundColor: "var(--bg-soft)" }}>
                    <div
                      className="h-full rounded-full animate-bar-grow"
                      style={{ width: `${pct}%`, backgroundColor: "var(--honey)" }}
                    />
                  </div>
                  <span className="w-8 text-end font-extrabold">{row.count}</span>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="lg:col-span-8">
          <CardHeader
            title={`Delivery History (${history.length})`}
            subtitle="Delivered and cancelled assignments in the selected period."
          />
          <div className="overflow-x-auto p-5">
            {history.length === 0 ? (
              <EmptyState title="No delivery history in this period" />
            ) : (
              <table className="w-full text-start text-sm">
                <thead className="border-b text-xs font-bold" style={{ borderColor: "var(--border-color)", color: "var(--text-muted)" }}>
                  <tr>
                    <th className="pb-3 pe-4 text-start">Order</th>
                    <th className="pb-3 pe-4 text-start">Business</th>
                    <th className="pb-3 pe-4 text-start">Status</th>
                    <th className="pb-3 pe-4 text-start">Assigned</th>
                    <th className="pb-3 pe-4 text-start">Delivered</th>
                    <th className="pb-3 text-start">Duration</th>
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
                        {h.tracking_time !== null ? `${h.tracking_time} min` : "—"}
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
