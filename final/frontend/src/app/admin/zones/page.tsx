"use client";

/**
 * Admin Zones, Color-Intensity Heat Map & Zone Comparison (3.3b & 3.3c)
 * ---------------------------------------------------------------------------
 * - Zone comparison progress bars growing from zero (`animate-bar-grow`) with
 *   the strongest zone highlighted!
 * - Zone Color-Intensity Heat Map Grid (Bonus #20) across businesses, orders,
 *   commission, and speed.
 * - Proper singular/plural ("1 delivery" vs "2 deliveries").
 * - CSV export + Super Admin zone creation & fee editing.
 */

import React, { useCallback, useEffect, useState } from "react";
import { Award, Download, Flame, MapPin, Plus } from "lucide-react";
import { RoleGuard } from "@/components/layout/RoleGuard";
import { api } from "@/lib/apiClient";
import { useFeedback } from "@/components/ui/FeedbackBanner";
import {
  Button,
  Card,
  CardHeader,
  LoadingState,
  PageHeader,
} from "@/components/ui/Primitives";
import { useThemeLang } from "@/components/providers/ThemeLanguageProvider";
import { exportRowsToCsv, formatDeliveries } from "@/lib/formatters";
import type {
  AdminProfile,
  BusinessesPerZoneRow,
  Zone,
  ZoneDeliveryPerformanceRow,
  ZoneOrderReportRow,
} from "@/types/database";

function ZonesContent() {
  const { notifyResult, showError } = useFeedback();
  const { lang } = useThemeLang();

  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [zones, setZones] = useState<Zone[]>([]);
  const [bizCounts, setBizCounts] = useState<BusinessesPerZoneRow[]>([]);
  const [delPerf, setDelPerf] = useState<ZoneDeliveryPerformanceRow[]>([]);
  const [orderReports, setOrderReports] = useState<ZoneOrderReportRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [fromDate, setFromDate] = useState("2026-09-01");
  const [toDate, setToDate] = useState(new Date().toISOString().slice(0, 10));

  const [newZoneName, setNewZoneName] = useState("");
  const [newZoneFee, setNewZoneFee] = useState("");
  const [feeEdits, setFeeEdits] = useState<Record<number, string>>({});

  const loadData = useCallback(async () => {
    const [profRes, insRes] = await Promise.all([
      api.get<AdminProfile>("/api/admin/profile"),
      api.get<{
        zones: Zone[];
        businessesPerZone: BusinessesPerZoneRow[];
        zoneDeliveryPerf: ZoneDeliveryPerformanceRow[];
        zoneOrderReports: ZoneOrderReportRow[];
      }>(`/api/admin/insights?from=${fromDate}&to=${toDate}`),
    ]);

    if (profRes.ok && profRes.data) setProfile(profRes.data);
    if (insRes.ok && insRes.data) {
      setZones(insRes.data.zones);
      setBizCounts(insRes.data.businessesPerZone);
      setDelPerf(insRes.data.zoneDeliveryPerf);
      setOrderReports(insRes.data.zoneOrderReports);
      const initialEdits: Record<number, string> = {};
      insRes.data.zones.forEach((z) => {
        initialEdits[z.zone_id] = String(z.delivery_fee);
      });
      setFeeEdits(initialEdits);
    }
    setLoading(false);
  }, [fromDate, toDate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const isSuperAdmin = profile?.role === "Super Admin";

  async function handleCreateZone(e: React.FormEvent) {
    e.preventDefault();
    const fee = Number(newZoneFee);
    if (!newZoneName.trim() || Number.isNaN(fee) || fee < 0) {
      showError("Provide a valid zone name and a delivery fee of 0 or greater.", -1);
      return;
    }
    setBusy(true);
    const res = await api.post("/api/admin/zones", {
      zone_name: newZoneName.trim(),
      delivery_fee: fee,
    });
    setBusy(false);
    notifyResult(res);
    if (res.ok) {
      setNewZoneName("");
      setNewZoneFee("");
      loadData();
    }
  }

  async function handleUpdateFee(zoneId: number) {
    const fee = Number(feeEdits[zoneId]);
    if (Number.isNaN(fee) || fee < 0) {
      showError("Enter a delivery fee of 0 or greater.", -1);
      return;
    }
    setBusy(true);
    const res = await api.post("/api/admin/zones", {
      action: "update_fee",
      zone_id: zoneId,
      new_fee: fee,
    });
    setBusy(false);
    notifyResult(res);
    if (res.ok) loadData();
  }

  if (loading) return <LoadingState label="Loading zones and comparison metrics..." />;

  const maxOrders = Math.max(1, ...orderReports.map((r) => r.number_of_orders));
  const maxCommission = Math.max(1, ...orderReports.map((r) => r.platform_commission));
  const maxBiz = Math.max(1, ...bizCounts.map((b) => b.business_count));

  const strongestZoneId =
    orderReports.length > 0
      ? [...orderReports].sort((a, b) => b.platform_commission - a.platform_commission || b.number_of_orders - a.number_of_orders)[0]
          ?.zone_id
      : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Zones, Heat Map & Comparison"
        description="Compare delivery zones by active businesses, order volume, delivery speed, and commission."
        actions={
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              exportRowsToCsv(
                "tayebat-zone-comparison.csv",
                ["Zone", "Delivery Fee", "Active Businesses", "Orders", "Avg Order Total", "Commission", "Avg Delivery Min"],
                zones.map((z) => {
                  const bz = bizCounts.find((b) => b.zone_id === z.zone_id);
                  const dp = delPerf.find((d) => d.zone_id === z.zone_id);
                  const rep = orderReports.find((r) => r.zone_id === z.zone_id);
                  return [
                    z.zone_name,
                    z.delivery_fee.toFixed(2),
                    bz?.business_count ?? 0,
                    rep?.number_of_orders ?? 0,
                    rep?.avg_order_total?.toFixed(2) ?? "",
                    (rep?.platform_commission ?? 0).toFixed(2),
                    dp?.avg_tracking_time ?? "",
                  ];
                })
              )
            }
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </Button>
        }
      />

      {/* Zone Color-Intensity Heat Map Grid (Bonus #20) */}
      <Card>
        <CardHeader
          title="Zone Performance Heat Map"
          subtitle="Color intensity indicates relative strength across businesses, orders, and platform commission."
          action={<Flame className="h-5 w-5" style={{ color: "var(--honey)" }} />}
        />
        <div className="grid gap-3.5 p-5 sm:grid-cols-2 lg:grid-cols-4">
          {zones.map((z) => {
            const bz = bizCounts.find((b) => b.zone_id === z.zone_id)?.business_count ?? 0;
            const rep = orderReports.find((r) => r.zone_id === z.zone_id);
            const orders = rep?.number_of_orders ?? 0;
            const comm = rep?.platform_commission ?? 0;
            const score = Math.round(
              ((bz / maxBiz) * 0.3 + (orders / maxOrders) * 0.4 + (comm / maxCommission) * 0.3) * 100
            );
            const isTop = z.zone_id === strongestZoneId && orders > 0;
            const alpha = Math.max(0.08, (score / 100) * 0.38);

            return (
              <div
                key={z.zone_id}
                style={{
                  backgroundColor: `color-mix(in srgb, var(--primary) ${Math.round(alpha * 100)}%, var(--bg-card))`,
                  borderColor: isTop ? "var(--honey)" : "var(--border-color)",
                }}
                className="rounded-2xl border-2 p-4 transition-transform hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-sm">{z.zone_name}</span>
                  {isTop ? (
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold"
                      style={{ backgroundColor: "var(--honey)", color: "#2B2118" }}
                    >
                      <Award className="h-3 w-3" /> Strongest
                    </span>
                  ) : (
                    <span className="text-xs font-extrabold" style={{ color: "var(--primary)" }}>
                      {score}%
                    </span>
                  )}
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-xl p-1.5" style={{ backgroundColor: "var(--bg-card)" }}>
                    <p className="font-extrabold">{bz}</p>
                    <p className="text-[10px]" style={{ color: "var(--text-muted)" }}>Stores</p>
                  </div>
                  <div className="rounded-xl p-1.5" style={{ backgroundColor: "var(--bg-card)" }}>
                    <p className="font-extrabold">{orders}</p>
                    <p className="text-[10px]" style={{ color: "var(--text-muted)" }}>Orders</p>
                  </div>
                  <div className="rounded-xl p-1.5" style={{ backgroundColor: "var(--bg-card)" }}>
                    <p className="font-extrabold">{comm.toFixed(0)}</p>
                    <p className="text-[10px]" style={{ color: "var(--text-muted)" }}>Comm.</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Zone Comparison Table & Growing Progress Bars */}
      <Card>
        <CardHeader
          title="Zone Comparison"
          subtitle="Which zone is strongest and which needs help?"
          action={
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <label className="font-semibold" style={{ color: "var(--text-muted)" }}>From:</label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="rounded-xl border px-2.5 py-1.5"
              />
              <label className="font-semibold" style={{ color: "var(--text-muted)" }}>To:</label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="rounded-xl border px-2.5 py-1.5"
              />
            </div>
          }
        />
        <div className="overflow-x-auto p-5">
          <table className="w-full text-start text-sm">
            <thead className="border-b text-xs font-bold" style={{ borderColor: "var(--border-color)", color: "var(--text-muted)" }}>
              <tr>
                <th className="pb-3 pe-4 text-start">Zone</th>
                <th className="pb-3 pe-4 text-start">Delivery Fee</th>
                <th className="pb-3 pe-4 text-start">Active Businesses</th>
                <th className="pb-3 pe-4 text-start">Orders (Range)</th>
                <th className="pb-3 pe-4 text-start">Avg Order Total</th>
                <th className="pb-3 pe-4 text-start">Platform Commission</th>
                <th className="pb-3 text-start">Avg Delivery Time</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: "var(--border-subtle)" }}>
              {zones.map((z) => {
                const bz = bizCounts.find((b) => b.zone_id === z.zone_id);
                const dp = delPerf.find((d) => d.zone_id === z.zone_id);
                const rep = orderReports.find((r) => r.zone_id === z.zone_id);
                const pct = Math.round(((rep?.number_of_orders ?? 0) / maxOrders) * 100);
                const isTop = z.zone_id === strongestZoneId && (rep?.number_of_orders ?? 0) > 0;

                return (
                  <tr
                    key={z.zone_id}
                    style={isTop ? { backgroundColor: "var(--honey-soft)" } : undefined}
                  >
                    <td className="py-3 px-2 font-extrabold">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-4 w-4" style={{ color: "var(--primary)" }} />
                        {z.zone_name}
                      </span>
                    </td>
                    <td className="py-3 pe-4">{z.delivery_fee.toFixed(2)} EGP</td>
                    <td className="py-3 pe-4">{bz?.business_count ?? 0}</td>
                    <td className="py-3 pe-4">
                      <div className="flex items-center gap-2">
                        <span className="w-6 font-extrabold">{rep?.number_of_orders ?? 0}</span>
                        <div className="h-2.5 w-28 rounded-full overflow-hidden" style={{ backgroundColor: "var(--bg-soft)" }}>
                          <div
                            className="h-full rounded-full animate-bar-grow"
                            style={{ width: `${pct}%`, backgroundColor: "var(--primary)" }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="py-3 pe-4">
                      {rep?.avg_order_total !== null && rep?.avg_order_total !== undefined
                        ? `${rep.avg_order_total.toFixed(2)} EGP`
                        : "—"}
                    </td>
                    <td className="py-3 pe-4 font-extrabold" style={{ color: "var(--primary)" }}>
                      {(rep?.platform_commission ?? 0).toFixed(2)} EGP
                    </td>
                    <td className="py-3">
                      {dp?.avg_tracking_time !== null && dp?.avg_tracking_time !== undefined
                        ? `${dp.avg_tracking_time} min (${formatDeliveries(dp.delivery_count, lang)})`
                        : "No deliveries yet"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Super Admin Zone Management */}
      {isSuperAdmin && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <CardHeader
              title="Create Delivery Zone (Super Admin)"
              subtitle="Add a new neighborhood and set its base delivery fee."
            />
            <form onSubmit={handleCreateZone} className="space-y-4 p-5">
              <div>
                <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                  Zone Name *
                </label>
                <input
                  type="text"
                  required
                  maxLength={50}
                  placeholder="e.g. Sheikh Zayed"
                  value={newZoneName}
                  onChange={(e) => setNewZoneName(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                  Delivery Fee (EGP) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={newZoneFee}
                  onChange={(e) => setNewZoneFee(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                />
              </div>
              <Button type="submit" loading={busy} className="w-full">
                <Plus className="h-4 w-4" /> Create Zone
              </Button>
            </form>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader
              title="Update Zone Delivery Fees (Super Admin)"
              subtitle="Adjust delivery fees per zone."
            />
            <div className="divide-y p-5" style={{ borderColor: "var(--border-subtle)" }}>
              {zones.map((z) => (
                <div key={z.zone_id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="text-sm font-bold">{z.zone_name}</p>
                    <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                      Current fee: {z.delivery_fee.toFixed(2)} EGP
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={feeEdits[z.zone_id] ?? ""}
                      onChange={(e) =>
                        setFeeEdits((prev) => ({ ...prev, [z.zone_id]: e.target.value }))
                      }
                      className="w-28 rounded-xl border px-3 py-1.5 text-sm"
                    />
                    <Button size="sm" loading={busy} onClick={() => handleUpdateFee(z.zone_id)}>
                      Save Fee
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

export default function AdminZonesPage() {
  return <RoleGuard allowedRole="Admin">{() => <ZonesContent />}</RoleGuard>;
}
