"use client";

/**
 * Admin Zones, Color-Intensity Heat Map & Zone Comparison (3.3b & 3.3c)
 * Fully localized in English & polished Egyptian Arabic (RTL).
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
  const { lang, L, egp } = useThemeLang();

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
      showError(
        L("Provide a valid zone name and a delivery fee of 0 or greater.", "اكتب اسم المنطقة ورسوم توصيل 0 أو أكتر."),
        -1
      );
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
      showError(L("Enter a delivery fee of 0 or greater.", "اكتب رسوم توصيل 0 أو أكتر."), -1);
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

  if (loading) {
    return <LoadingState label={L("Loading zones and comparison metrics...", "بنحمّل بيانات ومقارنة المناطق...")} />;
  }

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
        title={L("Zones, Heat Map & Comparison", "المناطق وخريطة الأداء والمقارنة")}
        description={L(
          "Compare delivery zones by active businesses, order volume, delivery speed, and commission.",
          "قارن مناطق التوصيل من حيث المتاجر النشطة، وعدد الطلبات، وسرعة التوصيل، وعمولة المنصة."
        )}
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
            <Download className="h-3.5 w-3.5" /> {L("Export CSV", "تصدير CSV")}
          </Button>
        }
      />

      {/* Zone Heat Map */}
      <Card>
        <CardHeader
          title={L("Zone Performance Heat Map", "خريطة قوة المناطق")}
          subtitle={L(
            "Color intensity indicates relative strength across businesses, orders, and platform commission.",
            "درجة اللون بتوضّح قوة كل منطقة من حيث المتاجر والطلبات وعمولة المنصة."
          )}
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
                      <Award className="h-3 w-3" /> {L("Strongest", "الأقوى")}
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
                    <p className="text-[10px]" style={{ color: "var(--text-muted)" }}>{L("Stores", "متاجر")}</p>
                  </div>
                  <div className="rounded-xl p-1.5" style={{ backgroundColor: "var(--bg-card)" }}>
                    <p className="font-extrabold">{orders}</p>
                    <p className="text-[10px]" style={{ color: "var(--text-muted)" }}>{L("Orders", "طلبات")}</p>
                  </div>
                  <div className="rounded-xl p-1.5" style={{ backgroundColor: "var(--bg-card)" }}>
                    <p className="font-extrabold">{comm.toFixed(0)}</p>
                    <p className="text-[10px]" style={{ color: "var(--text-muted)" }}>{L("Comm.", "عمولة")}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Zone Comparison Table */}
      <Card>
        <CardHeader
          title={L("Zone Comparison", "مقارنة المناطق")}
          subtitle={L("Which zone is strongest and which needs help?", "أنهي منطقة الأقوى وأنهي منطقة محتاجة دعم؟")}
          action={
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <label className="font-semibold" style={{ color: "var(--text-muted)" }}>{L("From:", "من:")}</label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="rounded-xl border px-2.5 py-1.5"
              />
              <label className="font-semibold" style={{ color: "var(--text-muted)" }}>{L("To:", "إلى:")}</label>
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
                <th className="pb-3 pe-4 text-start">{L("Zone", "المنطقة")}</th>
                <th className="pb-3 pe-4 text-start">{L("Delivery Fee", "رسوم التوصيل")}</th>
                <th className="pb-3 pe-4 text-start">{L("Active Businesses", "المتاجر النشطة")}</th>
                <th className="pb-3 pe-4 text-start">{L("Orders (Range)", "الطلبات (الفترة)")}</th>
                <th className="pb-3 pe-4 text-start">{L("Avg Order Total", "متوسط قيمة الطلب")}</th>
                <th className="pb-3 pe-4 text-start">{L("Platform Commission", "عمولة المنصة")}</th>
                <th className="pb-3 text-start">{L("Avg Delivery Time", "متوسط وقت التوصيل")}</th>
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
                  <tr key={z.zone_id} style={isTop ? { backgroundColor: "var(--honey-soft)" } : undefined}>
                    <td className="py-3 px-2 font-extrabold">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-4 w-4" style={{ color: "var(--primary)" }} />
                        {z.zone_name}
                      </span>
                    </td>
                    <td className="py-3 pe-4">
                      {z.delivery_fee.toFixed(2)} {egp}
                    </td>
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
                        ? `${rep.avg_order_total.toFixed(2)} ${egp}`
                        : "—"}
                    </td>
                    <td className="py-3 pe-4 font-extrabold" style={{ color: "var(--primary)" }}>
                      {(rep?.platform_commission ?? 0).toFixed(2)} {egp}
                    </td>
                    <td className="py-3">
                      {dp?.avg_tracking_time !== null && dp?.avg_tracking_time !== undefined
                        ? `${dp.avg_tracking_time} ${L("min", "دقيقة")} (${formatDeliveries(dp.delivery_count, lang)})`
                        : L("No deliveries yet", "مفيش توصيلات لسه")}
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
              title={L("Create Delivery Zone (Super Admin)", "إضافة منطقة توصيل جديدة (مدير عام)")}
              subtitle={L("Add a new neighborhood and set its base delivery fee.", "ضيف حي أو منطقة جديدة وحدد رسوم توصيلها.")}
            />
            <form onSubmit={handleCreateZone} className="space-y-4 p-5">
              <div>
                <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                  {L("Zone Name *", "اسم المنطقة *")}
                </label>
                <input
                  type="text"
                  required
                  maxLength={50}
                  placeholder={L("e.g. Sheikh Zayed", "مثال: الشيخ زايد")}
                  value={newZoneName}
                  onChange={(e) => setNewZoneName(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                  {L("Delivery Fee (EGP) *", `رسوم التوصيل (${egp}) *`)}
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
                <Plus className="h-4 w-4" /> {L("Create Zone", "إضافة المنطقة")}
              </Button>
            </form>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader
              title={L("Update Zone Delivery Fees (Super Admin)", "تعديل رسوم توصيل المناطق (مدير عام)")}
              subtitle={L("Adjust delivery fees per zone.", "حدّث رسوم التوصيل لكل منطقة.")}
            />
            <div className="divide-y p-5" style={{ borderColor: "var(--border-subtle)" }}>
              {zones.map((z) => (
                <div key={z.zone_id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="text-sm font-bold">{z.zone_name}</p>
                    <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                      {L("Current fee:", "الرسوم الحالية:")} {z.delivery_fee.toFixed(2)} {egp}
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
                      {L("Save Fee", "حفظ الرسوم")}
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
