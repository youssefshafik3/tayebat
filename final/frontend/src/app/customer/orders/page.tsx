"use client";

/**
 * Customer Orders, Animated Scooter Tracker, ETA, Printable Receipt, Cancel, Reorder & Feedback
 * ---------------------------------------------------------------------------
 * Requirements 3.6c, 3.6d, 3.6e + additional_notes.txt:
 * - Animated Order Tracker: Placed → Assigned → Picked Up → Delivered with a
 *   filling line and a moving scooter icon along it!
 * - Estimated arrival predicted from business expected_delivery_time +
 *   ZoneDeliveryPerformance.
 * - Printable Receipt modal for any order (`window.print()`).
 * - Cancel Order with ConfirmDialog showing exact refund amount.
 * - Reorder button on every past order.
 * - Star-rating widget for business feedback and rider rating.
 */

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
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
  zonePerf: ZoneDeliveryPerformanceRow[]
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
  const basis =
    zoneAvg !== null
      ? `based on business prep time & ${order.zone_name} avg delivery speed (${zoneAvg} min)`
      : `based on business expected delivery time`;
  return `Estimated arrival in ~${maxEst} min (${basis})`;
}

function CustomerOrdersContent() {
  const router = useRouter();
  const { notifyResult, showError } = useFeedback();

  const [orders, setOrders] = useState<CustomerOrderRow[]>([]);
  const [subOrdersByOrder, setSubOrdersByOrder] = useState<Record<number, OrderSubOrderRow[]>>({});
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [zonePerf, setZonePerf] = useState<ZoneDeliveryPerformanceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  // Modals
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
      setReorderTarget(null);
      router.push("/customer/cart");
    }
  }

  async function handleSubmitFeedback(e: React.FormEvent) {
    e.preventDefault();
    if (!feedbackSub || !fbHeadline.trim()) {
      showError("Please enter a review headline.", -1);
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

  if (loading) return <LoadingState label="Loading your order history..." variant="scooter" />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Orders & Live Tracking"
        description="Watch your rider's progress, check predicted ETAs, print receipts, reorder, cancel, or leave reviews."
      />

      {orders.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="h-8 w-8" />}
          title="No orders placed yet"
          description="Explore restaurants and pharmacies and place your first order."
        />
      ) : (
        <div className="space-y-5">
          {orders.map((order, idx) => {
            const subs = subOrdersByOrder[order.order_id] ?? [];
            const etaText = estimateOrderArrival(order, subs, zonePerf);
            const canCancel =
              order.status !== "Cancelled" &&
              !subs.some((s) => s.status === "Picked Up" || s.status === "Delivered");

            return (
              <Card
                key={order.order_id}
                style={{ animationDelay: `${idx * 50}ms` }}
                className="animate-stagger overflow-hidden"
              >
                {/* Order Header */}
                <div
                  className="flex flex-wrap items-center justify-between gap-4 border-b px-5 py-4"
                  style={{
                    backgroundColor: "var(--bg-soft)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h2 className="text-base font-extrabold">Order #{order.order_id}</h2>
                      <StatusBadge status={order.status} />
                    </div>
                    <p className="mt-0.5 text-xs" style={{ color: "var(--text-muted)" }}>
                      {order.order_date} · Zone: <strong>{order.zone_name}</strong> · Paid via{" "}
                      <strong>{order.payment_method || "—"}</strong>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="text-end me-1">
                      <p className="text-sm font-extrabold">{order.total_amount.toFixed(2)} EGP</p>
                      {order.discount_amount > 0 && (
                        <p className="text-[11px] font-semibold" style={{ color: "var(--primary)" }}>
                          Saved {order.discount_amount.toFixed(2)} EGP
                        </p>
                      )}
                      {order.refunded_amount > 0 && (
                        <p className="text-[11px] font-semibold" style={{ color: "var(--danger)" }}>
                          Refunded: {order.refunded_amount.toFixed(2)} EGP
                        </p>
                      )}
                    </div>

                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setReceiptOrder(order)}
                      title="Printable Receipt"
                    >
                      <Printer className="h-3.5 w-3.5" /> Receipt
                    </Button>

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setReorderTarget(order)}
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Reorder
                    </Button>

                    {canCancel && (
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => setCancelTarget(order)}
                      >
                        <XCircle className="h-3.5 w-3.5" /> Cancel
                      </Button>
                    )}
                  </div>
                </div>

                {/* Live ETA Strip */}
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

                {/* Sub-Orders with Animated Scooter Stepper */}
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
                                  alt="Delivered"
                                  className="h-6 w-6 rounded-full object-cover border"
                                  style={{ borderColor: "var(--primary)" }}
                                />
                              )}
                            </div>
                            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                              Items: {s.total_price.toFixed(2)} EGP + Delivery:{" "}
                              {s.delivery_fee.toFixed(2)} EGP
                              {s.rider_name && ` · Rider: ${s.rider_name}`}
                            </p>
                            <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                              {s.assigned_at && `Assigned: ${s.assigned_at}`}
                              {s.picked_up_at && ` · Picked up: ${s.picked_up_at}`}
                              {s.delivered_at && ` · Delivered: ${s.delivered_at}`}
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
                                  Feedback submitted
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
                                  <MessageSquare className="h-3.5 w-3.5" /> Leave Feedback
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
                                  Rider: {s.rider_rating}/5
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
                                  <Star className="h-3.5 w-3.5" /> Rate Rider
                                </Button>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Animated Order Journey Stepper with Moving Scooter */}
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
                                alt="Delivery scooter"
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
                                      i === 0
                                        ? "text-start"
                                        : i === 3
                                        ? "text-end"
                                        : "text-center"
                                    }
                                    style={{
                                      color: done ? "var(--primary)" : "var(--text-muted)",
                                    }}
                                  >
                                    {st}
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

      {/* Printable Order Receipt Modal (Bonus #23) */}
      <Modal
        open={Boolean(receiptOrder)}
        onClose={() => setReceiptOrder(null)}
        title={`Order Receipt #${receiptOrder?.order_id}`}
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
                  <p className="font-extrabold text-sm">Tayebat Delivery Platform</p>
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
                      Status: {s.status} {s.rider_name ? `· Rider: ${s.rider_name}` : ""}
                    </p>
                  </div>
                  <div className="text-end text-xs">
                    <p className="font-bold">{s.total_price.toFixed(2)} EGP</p>
                    <p style={{ color: "var(--text-muted)" }}>+{s.delivery_fee.toFixed(2)} delivery</p>
                  </div>
                </div>
              ))}
            </div>

            <div
              className="rounded-xl p-3.5 space-y-1 text-sm"
              style={{ backgroundColor: "var(--bg-soft)" }}
            >
              {receiptOrder.discount_amount > 0 && (
                <div className="flex justify-between" style={{ color: "var(--primary)" }}>
                  <span>Voucher Discount</span>
                  <span>-{receiptOrder.discount_amount.toFixed(2)} EGP</span>
                </div>
              )}
              {receiptOrder.refunded_amount > 0 && (
                <div className="flex justify-between" style={{ color: "var(--danger)" }}>
                  <span>Refunded</span>
                  <span>-{receiptOrder.refunded_amount.toFixed(2)} EGP</span>
                </div>
              )}
              <div className="flex justify-between font-extrabold text-base pt-1">
                <span>Total Paid ({receiptOrder.payment_method || "—"})</span>
                <span>{receiptOrder.total_amount.toFixed(2)} EGP</span>
              </div>
            </div>

            <div className="no-print flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setReceiptOrder(null)}>
                Close
              </Button>
              <Button onClick={() => window.print()}>
                <Printer className="h-4 w-4" /> Print Receipt
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Cancel Order Confirm Dialog (Req 3.1f & 3.6d showing refund amount) */}
      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onCancel={() => setCancelTarget(null)}
        onConfirm={handleConfirmCancel}
        title={`Cancel Order #${cancelTarget?.order_id}?`}
        consequence={
          cancelTarget
            ? `All pending parts of this order will be cancelled. ${
                cancelTarget.payment_method === "Cash"
                  ? `Cash payment of ${Math.max(
                      0,
                      cancelTarget.total_amount - cancelTarget.refunded_amount
                    ).toFixed(2)} EGP will be voided.`
                  : `${Math.max(
                      0,
                      cancelTarget.total_amount - cancelTarget.refunded_amount
                    ).toFixed(2)} EGP will be refunded to your wallet.`
              }`
            : ""
        }
        confirmLabel="Cancel Order"
        loading={busy}
      />

      {/* Reorder Modal */}
      <Modal
        open={Boolean(reorderTarget)}
        onClose={() => setReorderTarget(null)}
        title={`Reorder Order #${reorderTarget?.order_id}`}
      >
        <form onSubmit={handleReorder} className="space-y-4">
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>
            Choose which delivery address should receive this reorder (must be in{" "}
            <strong>{reorderTarget?.zone_name}</strong> and have no active cart yet).
          </p>
          <div>
            <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
              Delivery Address *
            </label>
            <select
              value={reorderAddrId}
              onChange={(e) => setReorderAddrId(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-sm"
            >
              {addresses.map((a) => (
                <option key={a.address_id} value={a.address_id}>
                  {a.description} ({a.zone_name}){a.is_active ? " — Active" : ""}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setReorderTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={busy}>
              Create Reorder Cart
            </Button>
          </div>
        </form>
      </Modal>

      {/* Submit Feedback Modal */}
      <Modal
        open={Boolean(feedbackSub)}
        onClose={() => setFeedbackSub(null)}
        title={`Review "${feedbackSub?.business_name}"`}
      >
        <form onSubmit={handleSubmitFeedback} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
              Rating *
            </label>
            <StarRating value={fbRating} onChange={setFbRating} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
              Headline *
            </label>
            <input
              type="text"
              required
              maxLength={100}
              placeholder="e.g. Hot and delicious!"
              value={fbHeadline}
              onChange={(e) => setFbHeadline(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
              Details (optional)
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
              Cancel
            </Button>
            <Button type="submit" loading={busy}>
              Submit Review
            </Button>
          </div>
        </form>
      </Modal>

      {/* Rate Rider Modal */}
      <Modal
        open={Boolean(rateRiderSub)}
        onClose={() => setRateRiderSub(null)}
        title={`Rate Rider (${rateRiderSub?.rider_name ?? "Delivery"})`}
      >
        <form onSubmit={handleRateRider} className="space-y-4">
          <div>
            <label className="mb-2 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
              How was your delivery experience? *
            </label>
            <StarRating value={riderStars} onChange={setRiderStars} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setRateRiderSub(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={busy}>
              Save Rider Rating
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
