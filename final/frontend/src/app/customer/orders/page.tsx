"use client";

/**
 * Customer Orders, Animated Scooter Tracker, ETA, Printable Receipt, Cancel, Reorder & Feedback
 * Fully localized in English & polished Egyptian Arabic (RTL).
 */

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  ChevronDown,
  Clock,
  MessageSquare,
  Printer,
  RotateCcw,
  ShoppingBag,
  Star,
  XCircle,
} from "lucide-react";
import { RoleGuard } from "@/components/layout/RoleGuard";
import { api } from "@/lib/apiClient";
import { useFeedback } from "@/components/ui/FeedbackBanner";
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  LoadingState,
  Modal,
  PageHeader,
  StarRating,
  StatusBadge,
} from "@/components/ui/Primitives";
import { useThemeLang } from "@/components/providers/ThemeLanguageProvider";
import { ASSETS } from "@/lib/assetMap";
import type {
  CustomerAddress,
  CustomerOrderRow,
  OrderSubOrderRow,
  SubOrderStatus,
  ZoneDeliveryPerformanceRow,
} from "@/types/database";

const TRACKER_STEPS: SubOrderStatus[] = ["Placed", "Assigned", "Picked Up", "Delivered"];

function getStepProgress(status: SubOrderStatus): number {
  const idx = TRACKER_STEPS.indexOf(status);
  if (idx <= 0) return 8;
  if (idx === 1) return 38;
  if (idx === 2) return 72;
  return 100;
}

function estimateOrderArrival(
  order: CustomerOrderRow,
  subs: OrderSubOrderRow[],
  zonePerf: ZoneDeliveryPerformanceRow[],
  isAr: boolean
): string | null {
  if (order.status === "Delivered" || order.status === "Cancelled") return null;
  const activeSubs = subs.filter((s) => s.status !== "Delivered" && s.status !== "Cancelled");
  if (activeSubs.length === 0) return null;

  const zoneAvg = zonePerf.find((z) => z.zone_name === order.zone_name)?.avg_tracking_time ?? null;

  const estimates = activeSubs.map((s) => {
    const baseExpected = s.expected_delivery_time;
    const blended = zoneAvg !== null ? Math.round((baseExpected + zoneAvg) / 2) : baseExpected;
    return s.status === "Picked Up" ? Math.max(8, Math.round(blended * 0.5)) : blended;
  });

  const maxEst = Math.max(...estimates);
  if (isAr) {
    const basisAr =
      zoneAvg !== null
        ? `بناءً على وقت تجهيز المتجر ومتوسط التوصيل في ${order.zone_name} (${zoneAvg} دقيقة)`
        : `بناءً على وقت التجهيز المتوقع للمتجر`;
    return `الوصول المتوقع خلال حوالي ${maxEst} دقيقة (${basisAr})`;
  }
  const basis =
    zoneAvg !== null
      ? `based on business prep time & ${order.zone_name} avg delivery speed (${zoneAvg} min)`
      : `based on business expected delivery time`;
  return `Estimated arrival in ~${maxEst} min (${basis})`;
}

const MONTH_NAMES_EN = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const MONTH_NAMES_AR = [
  "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
  "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر",
];

function getMonthKey(orderDate: string): string {
  // Expected format: "YYYY-MM-DD HH:mm" or ISO string
  const match = orderDate.match(/^(\d{4})-(\d{2})/);
  return match ? `${match[1]}-${match[2]}` : "unknown";
}

function formatMonthLabel(monthKey: string, isAr: boolean): string {
  const match = monthKey.match(/^(\d{4})-(\d{2})$/);
  if (!match) return isAr ? "طلبات سابقة" : "Earlier Orders";
  const year = match[1];
  const monthIdx = Math.max(0, Math.min(11, Number(match[2]) - 1));
  return isAr
    ? `${MONTH_NAMES_AR[monthIdx]} ${year}`
    : `${MONTH_NAMES_EN[monthIdx]} ${year}`;
}

function CustomerOrdersContent() {
  const router = useRouter();
  const { notifyResult, showError } = useFeedback();
  const { L, isAr, tStatus, tPay, egp, triggerCartBounce } = useThemeLang();

  const [orders, setOrders] = useState<CustomerOrderRow[]>([]);
  const [subOrdersByOrder, setSubOrdersByOrder] = useState<Record<number, OrderSubOrderRow[]>>({});
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [zonePerf, setZonePerf] = useState<ZoneDeliveryPerformanceRow[]>([]);
  const [selectedMonth, setSelectedMonth] = useState<string>("All");
  const [collapsedMonths, setCollapsedMonths] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [cancelTarget, setCancelTarget] = useState<CustomerOrderRow | null>(null);
  const [reorderTarget, setReorderTarget] = useState<CustomerOrderRow | null>(null);
  const [reorderAddrId, setReorderAddrId] = useState("");
  const [feedbackSub, setFeedbackSub] = useState<OrderSubOrderRow | null>(null);
  const [fbHeadline, setFbHeadline] = useState("");
  const [fbDesc, setFbDesc] = useState("");
  const [fbRating, setFbRating] = useState(5);
  const [rateRiderSub, setRateRiderSub] = useState<OrderSubOrderRow | null>(null);
  const [riderStars, setRiderStars] = useState(5);
  const [receiptOrder, setReceiptOrder] = useState<CustomerOrderRow | null>(null);

  const loadData = useCallback(async () => {
    const res = await api.get<{
      orders: CustomerOrderRow[];
      subOrdersByOrder: Record<number, OrderSubOrderRow[]>;
      addresses: CustomerAddress[];
      zonePerf: ZoneDeliveryPerformanceRow[];
    }>("/api/customer/orders");

    if (res.ok && res.data) {
      setOrders(res.data.orders);
      setSubOrdersByOrder(res.data.subOrdersByOrder);
      setAddresses(res.data.addresses);
      setZonePerf(res.data.zonePerf);
      const active = res.data.addresses.find((a) => a.is_active) ?? res.data.addresses[0];
      if (active && !reorderAddrId) setReorderAddrId(String(active.address_id));
    }
    setLoading(false);
  }, [reorderAddrId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleConfirmCancel() {
    if (!cancelTarget) return;
    setBusy(true);
    const res = await api.post("/api/customer/orders", {
      action: "cancel",
      order_id: cancelTarget.order_id,
    });
    setBusy(false);
    notifyResult(res);
    if (res.ok) {
      setCancelTarget(null);
      loadData();
    }
  }

  async function handleReorder(e: React.FormEvent) {
    e.preventDefault();
    if (!reorderTarget || !reorderAddrId) return;
    setBusy(true);
    const res = await api.post("/api/customer/orders", {
      action: "reorder",
      order_id: reorderTarget.order_id,
      address_id: Number(reorderAddrId),
    });
    setBusy(false);
    notifyResult(res);
    if (res.ok) {
      triggerCartBounce();
      setReorderTarget(null);
      router.push("/customer/cart");
    }
  }

  async function handleSubmitFeedback(e: React.FormEvent) {
    e.preventDefault();
    if (!feedbackSub || !fbHeadline.trim()) {
      showError(L("Please enter a review headline.", "من فضلك اكتب عنوان للتقييم."), -1);
      return;
    }
    setBusy(true);
    const res = await api.post("/api/customer/orders", {
      action: "feedback",
      suborder_id: feedbackSub.suborder_id,
      headline: fbHeadline.trim(),
      description: fbDesc.trim() || null,
      rating: fbRating,
    });
    setBusy(false);
    notifyResult(res);
    if (res.ok) {
      setFeedbackSub(null);
      setFbHeadline("");
      setFbDesc("");
      setFbRating(5);
      loadData();
    }
  }

  async function handleRateRider(e: React.FormEvent) {
    e.preventDefault();
    if (!rateRiderSub) return;
    setBusy(true);
    const res = await api.post("/api/customer/orders", {
      action: "rate_rider",
      suborder_id: rateRiderSub.suborder_id,
      rider_rating: riderStars,
    });
    setBusy(false);
    notifyResult(res);
    if (res.ok) {
      setRateRiderSub(null);
      setRiderStars(5);
      loadData();
    }
  }

  if (loading) {
    return (
      <LoadingState
        label={L("Loading your order history...", "بنجيبلك سجل طلباتك...")}
        variant="scooter"
      />
    );
  }

  // Organize orders into groups by the month they were placed (newest month first)
  const monthMap = new Map<string, CustomerOrderRow[]>();
  for (const order of orders) {
    const key = getMonthKey(order.order_date);
    const list = monthMap.get(key) ?? [];
    list.push(order);
    monthMap.set(key, list);
  }
  const monthGroups = Array.from(monthMap.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([key, groupOrders]) => ({
      key,
      label: formatMonthLabel(key, isAr),
      orders: groupOrders,
      totalSpent: groupOrders
        .filter((o) => o.status !== "Cancelled")
        .reduce((sum, o) => sum + o.total_amount, 0),
    }));

  const visibleGroups =
    selectedMonth === "All"
      ? monthGroups
      : monthGroups.filter((g) => g.key === selectedMonth);

  return (
    <div className="space-y-6">
      <PageHeader
        title={L("My Orders & Live Tracking", "طلباتي ومتابعة التوصيل")}
        description={L(
          "Organized by month — track your rider's progress, predicted ETAs, print receipts, reorder, cancel, or leave reviews.",
          "مرتّبة بالشهر — تابع خط سير المندوب، ووقت الوصول المتوقع، واطبع الفاتورة، أو اطلب تاني وقيّم تجربتك."
        )}
      />

      {/* Month Filter Bar */}
      {monthGroups.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedMonth("All")}
            style={{
              backgroundColor: selectedMonth === "All" ? "var(--primary)" : "var(--bg-card)",
              borderColor: selectedMonth === "All" ? "var(--primary)" : "var(--border-color)",
              color: selectedMonth === "All" ? "#FFFFFF" : "var(--text-primary)",
            }}
            className="btn-micro inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold cursor-pointer"
          >
            <Calendar className="h-3.5 w-3.5" />
            <span>{L(`All Months (${orders.length})`, `كل الشهور (${orders.length})`)}</span>
          </button>

          {monthGroups.map((g) => {
            const active = selectedMonth === g.key;
            return (
              <button
                key={g.key}
                type="button"
                onClick={() => setSelectedMonth(active ? "All" : g.key)}
                style={{
                  backgroundColor: active ? "var(--primary)" : "var(--bg-card)",
                  borderColor: active ? "var(--primary)" : "var(--border-color)",
                  color: active ? "#FFFFFF" : "var(--text-primary)",
                }}
                className="btn-micro inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold cursor-pointer"
              >
                <span>{g.label}</span>
                <span
                  className="rounded-full px-1.5 py-0.2 text-[10px]"
                  style={{
                    backgroundColor: active ? "rgba(255,255,255,0.22)" : "var(--bg-soft)",
                  }}
                >
                  {g.orders.length}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {orders.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="h-8 w-8" />}
          title={L("No orders placed yet", "لسه معملتش أي طلبات")}
          description={L(
            "Explore restaurants and pharmacies and place your first order.",
            "تصفح المطاعم والصيدليات واعمل أول طلب ليك على الطيبات."
          )}
        />
      ) : (
        <div className="space-y-8">
          {visibleGroups.map((group) => {
            const isCollapsed = Boolean(collapsedMonths[group.key]);
            return (
              <section key={group.key} className="space-y-4">
                {/* Month Group Header */}
                <button
                  type="button"
                  onClick={() =>
                    setCollapsedMonths((prev) => ({
                      ...prev,
                      [group.key]: !prev[group.key],
                    }))
                  }
                  className="flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-start cursor-pointer transition-colors"
                  style={{
                    backgroundColor: "var(--bg-card)",
                    borderColor: "var(--border-color)",
                  }}
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className="flex h-9 w-9 items-center justify-center rounded-xl"
                      style={{
                        backgroundColor: "var(--primary-soft)",
                        color: "var(--primary)",
                      }}
                    >
                      <Calendar className="h-4 w-4" />
                    </div>
                    <div>
                      <h2 className="text-base font-extrabold">{group.label}</h2>
                      <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                        {L(
                          `${group.orders.length} ${group.orders.length === 1 ? "order" : "orders"}`,
                          group.orders.length === 1 ? "طلب واحد" : `${group.orders.length} طلبات`
                        )}{" "}
                        · {L("Month total:", "إجمالي الشهر:")}{" "}
                        <strong>
                          {group.totalSpent.toFixed(2)} {egp}
                        </strong>
                      </p>
                    </div>
                  </div>
                  <ChevronDown
                    className="h-4 w-4 transition-transform duration-200"
                    style={{
                      color: "var(--text-muted)",
                      transform: isCollapsed ? "rotate(-90deg)" : "rotate(0deg)",
                    }}
                  />
                </button>

                {!isCollapsed && (
                  <div className="space-y-4">
                    {group.orders.map((order, idx) => {
                      const subs = subOrdersByOrder[order.order_id] ?? [];
                      const etaText = estimateOrderArrival(order, subs, zonePerf, isAr);
                      const canCancel =
                        order.status !== "Cancelled" &&
                        !subs.some((s) => s.status === "Picked Up" || s.status === "Delivered");

                      return (
                        <Card
                          key={order.order_id}
                          style={{ animationDelay: `${idx * 50}ms` }}
                          className="animate-stagger overflow-hidden"
                        >
                          <div
                            className="flex flex-wrap items-center justify-between gap-4 border-b px-5 py-4"
                            style={{
                              backgroundColor: "var(--bg-soft)",
                              borderColor: "var(--border-subtle)",
                            }}
                          >
                            <div>
                              <div className="flex items-center gap-2.5">
                                <h3 className="text-base font-extrabold">
                                  {L(`Order #${order.order_id}`, `طلب رقم #${order.order_id}`)}
                                </h3>
                                <StatusBadge status={order.status} />
                              </div>
                              <p className="mt-0.5 text-xs" style={{ color: "var(--text-muted)" }}>
                                {order.order_date} · {L("Zone:", "المنطقة:")} <strong>{order.zone_name}</strong> ·{" "}
                                {L("Paid via", "الدفع:")} <strong>{tPay(order.payment_method)}</strong>
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2.5">
                              <div className="text-end me-1">
                                <p className="text-sm font-extrabold">
                                  {order.total_amount.toFixed(2)} {egp}
                                </p>
                                {order.discount_amount > 0 && (
                                  <p className="text-[11px] font-semibold" style={{ color: "var(--primary)" }}>
                                    {L(
                                      `Saved ${order.discount_amount.toFixed(2)} EGP`,
                                      `وفّرت ${order.discount_amount.toFixed(2)} ${egp}`
                                    )}
                                  </p>
                                )}
                                {order.refunded_amount > 0 && (
                                  <p className="text-[11px] font-semibold" style={{ color: "var(--danger)" }}>
                                    {L(
                                      `Refunded: ${order.refunded_amount.toFixed(2)} EGP`,
                                      `تم رد: ${order.refunded_amount.toFixed(2)} ${egp}`
                                    )}
                                  </p>
                                )}
                              </div>

                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setReceiptOrder(order)}
                                title={L("Printable Receipt", "طباعة الفاتورة")}
                              >
                                <Printer className="h-3.5 w-3.5" /> {L("Receipt", "الفاتورة")}
                              </Button>

                              <Button size="sm" variant="outline" onClick={() => setReorderTarget(order)}>
                                <RotateCcw className="h-3.5 w-3.5" /> {L("Reorder", "اطلب تاني")}
                              </Button>

                              {canCancel && (
                                <Button size="sm" variant="danger" onClick={() => setCancelTarget(order)}>
                                  <XCircle className="h-3.5 w-3.5" /> {L("Cancel", "إلغاء")}
                                </Button>
                              )}
                            </div>
                          </div>

                          {etaText && (
                            <div
                              className="flex items-center gap-2.5 border-b px-5 py-2.5 text-xs font-bold"
                              style={{
                                backgroundColor: "var(--honey-soft)",
                                borderColor: "var(--honey-border)",
                                color: "var(--honey-text)",
                              }}
                            >
                              <Clock className="h-4 w-4 shrink-0" />
                              <span>{etaText}</span>
                            </div>
                          )}

                          <div className="divide-y p-5" style={{ borderColor: "var(--border-subtle)" }}>
                            {subs.map((s) => {
                              const isCancelled = s.status === "Cancelled";
                              const progress = getStepProgress(s.status);
                              const stepIdx = TRACKER_STEPS.indexOf(s.status);

                              return (
                                <div key={s.suborder_id} className="py-4 first:pt-0 last:pb-0 space-y-3.5">
                                  <div className="flex flex-wrap items-center justify-between gap-4">
                                    <div className="space-y-1">
                                      <div className="flex items-center gap-2">
                                        <span className="font-extrabold text-sm">{s.business_name}</span>
                                        <StatusBadge status={s.status} />
                                        {s.status === "Delivered" && (
                                          <img
                                            src={ASSETS.moments.delivered}
                                            alt={L("Delivered", "تم التوصيل")}
                                            className="h-6 w-6 rounded-full object-cover border"
                                            style={{ borderColor: "var(--primary)" }}
                                          />
                                        )}
                                      </div>
                                      <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                                        {L("Items:", "المنتجات:")} {s.total_price.toFixed(2)} {egp} +{" "}
                                        {L("Delivery:", "التوصيل:")} {s.delivery_fee.toFixed(2)} {egp}
                                        {s.rider_name && ` · ${L("Rider:", "المندوب:")} ${s.rider_name}`}
                                      </p>
                                      <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                                        {s.assigned_at && `${L("Assigned:", "التعيين:")} ${s.assigned_at}`}
                                        {s.picked_up_at && ` · ${L("Picked up:", "الاستلام:")} ${s.picked_up_at}`}
                                        {s.delivered_at && ` · ${L("Delivered:", "التسليم:")} ${s.delivered_at}`}
                                      </p>
                                    </div>

                                    {s.status === "Delivered" && (
                                      <div className="flex flex-wrap items-center gap-2">
                                        {s.has_feedback ? (
                                          <span
                                            className="rounded-xl px-2.5 py-1 text-xs font-bold"
                                            style={{
                                              backgroundColor: "var(--primary-soft)",
                                              color: "var(--primary-text-on-soft)",
                                            }}
                                          >
                                            {L("Feedback submitted", "تم إرسال التقييم")}
                                          </span>
                                        ) : (
                                          <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => {
                                              setFeedbackSub(s);
                                              setFbRating(5);
                                            }}
                                          >
                                            <MessageSquare className="h-3.5 w-3.5" />{" "}
                                            {L("Leave Feedback", "قيّم المتجر")}
                                          </Button>
                                        )}

                                        {s.rider_rating !== null ? (
                                          <span
                                            className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-bold"
                                            style={{
                                              backgroundColor: "var(--honey-soft)",
                                              color: "var(--honey-text)",
                                            }}
                                          >
                                            <Star
                                              className="h-3.5 w-3.5"
                                              style={{ fill: "var(--honey)", color: "var(--honey)" }}
                                            />
                                            {L("Rider:", "المندوب:")} {s.rider_rating}/5
                                          </span>
                                        ) : (
                                          <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => {
                                              setRateRiderSub(s);
                                              setRiderStars(5);
                                            }}
                                          >
                                            <Star className="h-3.5 w-3.5" /> {L("Rate Rider", "قيّم المندوب")}
                                          </Button>
                                        )}
                                      </div>
                                    )}
                                  </div>

                                  {!isCancelled && (
                                    <div className="pt-3 pb-1">
                                      <div className="relative h-2 rounded-full" style={{ backgroundColor: "var(--bg-soft)" }}>
                                        <div
                                          className="h-full rounded-full transition-all duration-700 ease-out"
                                          style={{
                                            width: `${progress}%`,
                                            backgroundColor: "var(--primary)",
                                          }}
                                        />
                                        <img
                                          src={ASSETS.loading.scooter}
                                          alt={L("Delivery scooter", "مندوب التوصيل")}
                                          className="absolute -top-3.5 h-8 w-8 rounded-full object-cover border-2 shadow-sm transition-all duration-700 ease-out"
                                          style={{
                                            insetInlineStart: `calc(${progress}% - 16px)`,
                                            borderColor: "var(--primary)",
                                            backgroundColor: "var(--bg-card)",
                                          }}
                                        />
                                      </div>
                                      <div className="mt-2.5 grid grid-cols-4 text-[11px] font-bold">
                                        {TRACKER_STEPS.map((st, i) => {
                                          const done = i <= stepIdx;
                                          return (
                                            <span
                                              key={st}
                                              className={
                                                i === 0 ? "text-start" : i === 3 ? "text-end" : "text-center"
                                              }
                                              style={{
                                                color: done ? "var(--primary)" : "var(--text-muted)",
                                              }}
                                            >
                                              {tStatus(st)}
                                            </span>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* Printable Order Receipt Modal */}
      <Modal
        open={Boolean(receiptOrder)}
        onClose={() => setReceiptOrder(null)}
        title={L(`Order Receipt #${receiptOrder?.order_id}`, `فاتورة الطلب #${receiptOrder?.order_id}`)}
      >
        {receiptOrder && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: "var(--border-subtle)" }}>
              <div className="flex items-center gap-2.5">
                <img
                  src={ASSETS.appLogo}
                  alt="Tayebat"
                  className="h-10 w-10 rounded-xl object-cover border"
                  style={{ borderColor: "var(--border-color)" }}
                />
                <div>
                  <p className="font-extrabold text-sm">
                    {L("Tayebat Delivery Platform", "منصة الطيبات للتوصيل")}
                  </p>
                  <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                    {receiptOrder.order_date} · {receiptOrder.zone_name}
                  </p>
                </div>
              </div>
              <StatusBadge status={receiptOrder.status} />
            </div>

            <div className="space-y-2 text-sm">
              {(subOrdersByOrder[receiptOrder.order_id] ?? []).map((s) => (
                <div
                  key={s.suborder_id}
                  className="flex justify-between border-b pb-2"
                  style={{ borderColor: "var(--border-subtle)" }}
                >
                  <div>
                    <p className="font-bold">{s.business_name}</p>
                    <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                      {L("Status:", "الحالة:")} {tStatus(s.status)}{" "}
                      {s.rider_name ? `· ${L("Rider:", "المندوب:")} ${s.rider_name}` : ""}
                    </p>
                  </div>
                  <div className="text-end text-xs">
                    <p className="font-bold">
                      {s.total_price.toFixed(2)} {egp}
                    </p>
                    <p style={{ color: "var(--text-muted)" }}>
                      +{s.delivery_fee.toFixed(2)} {L("delivery", "توصيل")}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-xl p-3.5 space-y-1 text-sm" style={{ backgroundColor: "var(--bg-soft)" }}>
              {receiptOrder.discount_amount > 0 && (
                <div className="flex justify-between" style={{ color: "var(--primary)" }}>
                  <span>{L("Voucher Discount", "خصم القسيمة")}</span>
                  <span>
                    -{receiptOrder.discount_amount.toFixed(2)} {egp}
                  </span>
                </div>
              )}
              {receiptOrder.refunded_amount > 0 && (
                <div className="flex justify-between" style={{ color: "var(--danger)" }}>
                  <span>{L("Refunded", "المبلغ المسترد")}</span>
                  <span>
                    -{receiptOrder.refunded_amount.toFixed(2)} {egp}
                  </span>
                </div>
              )}
              <div className="flex justify-between font-extrabold text-base pt-1">
                <span>
                  {L("Total Paid", "الإجمالي المدفوع")} ({tPay(receiptOrder.payment_method)})
                </span>
                <span>
                  {receiptOrder.total_amount.toFixed(2)} {egp}
                </span>
              </div>
            </div>

            <div className="no-print flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setReceiptOrder(null)}>
                {L("Close", "إغلاق")}
              </Button>
              <Button onClick={() => window.print()}>
                <Printer className="h-4 w-4" /> {L("Print Receipt", "طباعة الفاتورة")}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Cancel Order Confirm Dialog */}
      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onCancel={() => setCancelTarget(null)}
        onConfirm={handleConfirmCancel}
        title={L(`Cancel Order #${cancelTarget?.order_id}?`, `تأكيد إلغاء الطلب #${cancelTarget?.order_id}؟`)}
        consequence={
          cancelTarget
            ? cancelTarget.payment_method === "Cash"
              ? L(
                  `All pending parts of this order will be cancelled. Cash payment of ${Math.max(
                    0,
                    cancelTarget.total_amount - cancelTarget.refunded_amount
                  ).toFixed(2)} EGP will be voided.`,
                  `كل الأجزاء المعلقة من الطلب هتتلغي، ومبلغ الكاش (${Math.max(
                    0,
                    cancelTarget.total_amount - cancelTarget.refunded_amount
                  ).toFixed(2)} ${egp}) هيتلغي.`
                )
              : L(
                  `All pending parts of this order will be cancelled. ${Math.max(
                    0,
                    cancelTarget.total_amount - cancelTarget.refunded_amount
                  ).toFixed(2)} EGP will be refunded to your wallet.`,
                  `كل الأجزاء المعلقة من الطلب هتتلغي، وهيتم رد ${Math.max(
                    0,
                    cancelTarget.total_amount - cancelTarget.refunded_amount
                  ).toFixed(2)} ${egp} لمحفظتك فوراً.`
                )
            : ""
        }
        confirmLabel={L("Cancel Order", "تأكيد الإلغاء")}
        loading={busy}
      />

      {/* Reorder Modal */}
      <Modal
        open={Boolean(reorderTarget)}
        onClose={() => setReorderTarget(null)}
        title={L(`Reorder Order #${reorderTarget?.order_id}`, `اطلب تاني (طلب #${reorderTarget?.order_id})`)}
      >
        <form onSubmit={handleReorder} className="space-y-4">
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>
            {L(
              `Choose which delivery address should receive this reorder (must be in ${reorderTarget?.zone_name} and have no active cart yet).`,
              `اختار عنوان التوصيل اللي عايز الطلب يوصلك عليه (لازم يكون في ${reorderTarget?.zone_name} ومفيش عليه سلة نشطة دلوقتي).`
            )}
          </p>
          <div>
            <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
              {L("Delivery Address *", "عنوان التوصيل *")}
            </label>
            <select
              value={reorderAddrId}
              onChange={(e) => setReorderAddrId(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-sm"
            >
              {addresses.map((a) => (
                <option key={a.address_id} value={a.address_id}>
                  {a.description} ({a.zone_name}){a.is_active ? L(" — Active", " — الحالي") : ""}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setReorderTarget(null)}>
              {L("Cancel", "إلغاء")}
            </Button>
            <Button type="submit" loading={busy}>
              {L("Create Reorder Cart", "إنشاء سلة بالطلب ده")}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Submit Feedback Modal */}
      <Modal
        open={Boolean(feedbackSub)}
        onClose={() => setFeedbackSub(null)}
        title={L(`Review "${feedbackSub?.business_name}"`, `تقييم "${feedbackSub?.business_name}"`)}
      >
        <form onSubmit={handleSubmitFeedback} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
              {L("Rating *", "التقييم *")}
            </label>
            <StarRating value={fbRating} onChange={setFbRating} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
              {L("Headline *", "عنوان التقييم *")}
            </label>
            <input
              type="text"
              required
              maxLength={100}
              placeholder={L("e.g. Hot and delicious!", "مثال: الأكل وصل سخن وجميل جداً!")}
              value={fbHeadline}
              onChange={(e) => setFbHeadline(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
              {L("Details (optional)", "تفاصيل أكتر (اختياري)")}
            </label>
            <textarea
              rows={3}
              maxLength={500}
              value={fbDesc}
              onChange={(e) => setFbDesc(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setFeedbackSub(null)}>
              {L("Cancel", "إلغاء")}
            </Button>
            <Button type="submit" loading={busy}>
              {L("Submit Review", "إرسال التقييم")}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Rate Rider Modal */}
      <Modal
        open={Boolean(rateRiderSub)}
        onClose={() => setRateRiderSub(null)}
        title={L(
          `Rate Rider (${rateRiderSub?.rider_name ?? "Delivery"})`,
          `تقييم المندوب (${rateRiderSub?.rider_name ?? "التوصيل"})`
        )}
      >
        <form onSubmit={handleRateRider} className="space-y-4">
          <div>
            <label className="mb-2 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
              {L("How was your delivery experience? *", "إيه رأيك في تجربة التوصيل؟ *")}
            </label>
            <StarRating value={riderStars} onChange={setRiderStars} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setRateRiderSub(null)}>
              {L("Cancel", "إلغاء")}
            </Button>
            <Button type="submit" loading={busy}>
              {L("Save Rider Rating", "حفظ التقييم")}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default function CustomerOrdersPage() {
  return <RoleGuard allowedRole="Customer">{() => <CustomerOrdersContent />}</RoleGuard>;
}
