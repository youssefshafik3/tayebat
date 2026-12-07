"use client";

/**
 * Customer Cart & Checkout Page (Requirements 3.5d & 3.5e)
 * Fully localized in English & polished Egyptian Arabic (RTL).
 */

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  CreditCard,
  Minus,
  Plus,
  ShoppingCart,
  Sparkles,
  Ticket,
  Trash2,
  Wallet,
} from "lucide-react";
import { RoleGuard } from "@/components/layout/RoleGuard";
import { api } from "@/lib/apiClient";
import { useFeedback } from "@/components/ui/FeedbackBanner";
import {
  AnimatedCounter,
  Button,
  Card,
  CardHeader,
  EmptyState,
  LoadingState,
  Modal,
  PageHeader,
} from "@/components/ui/Primitives";
import { useThemeLang } from "@/components/providers/ThemeLanguageProvider";
import { ASSETS, getCategoryAsset } from "@/lib/assetMap";
import type {
  CartItemRow,
  CustomerCard,
  CustomerProfile,
  CustomerVoucher,
  PaymentMethod,
  RecommendedProductRow,
} from "@/types/database";

interface CartBreakdown {
  businesses: { business_id: number; business_name: string; subtotal: number; delivery_fee: number }[];
  subtotal: number;
  zoneFeePerBusiness: number;
  deliveryFeesTotal: number;
  voucherDiscount: number;
  finalTotal: number;
}

const CONFETTI_COLORS = ["#5B6B2F", "#E0A526", "#1F5F5B", "#C4572F", "#3DB57A"];

function CartContent() {
  const router = useRouter();
  const { notifyResult, showError } = useFeedback();
  const { L, isAr, tPay, egp, triggerCartBounce } = useThemeLang();

  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [cartId, setCartId] = useState<number | null>(null);
  const [items, setItems] = useState<CartItemRow[]>([]);
  const [cards, setCards] = useState<CustomerCard[]>([]);
  const [vouchers, setVouchers] = useState<CustomerVoucher[]>([]);
  const [voucherPreviews, setVoucherPreviews] = useState<Record<number, number>>({});
  const [recommended, setRecommended] = useState<RecommendedProductRow[]>([]);
  const [breakdown, setBreakdown] = useState<CartBreakdown | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [removingId, setRemovingId] = useState<number | null>(null);

  const [selectedVoucherId, setSelectedVoucherId] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("Cash");
  const [selectedCardId, setSelectedCardId] = useState<string>("");
  const [successOpen, setSuccessOpen] = useState(false);

  const loadCart = useCallback(
    async (voucherIdStr: string) => {
      const q = voucherIdStr ? `?voucher_id=${voucherIdStr}` : "";
      const res = await api.get<{
        profile: CustomerProfile | null;
        cartId: number | null;
        items: CartItemRow[];
        cards: CustomerCard[];
        vouchers: CustomerVoucher[];
        voucherPreviews?: Record<number, number>;
        recommended?: RecommendedProductRow[];
        breakdown: CartBreakdown;
      }>(`/api/customer/cart${q}`);

      if (res.ok && res.data) {
        setProfile(res.data.profile);
        setCartId(res.data.cartId);
        setItems(res.data.items);
        setCards(res.data.cards);
        setVouchers(res.data.vouchers);
        setVoucherPreviews(res.data.voucherPreviews ?? {});
        setRecommended(res.data.recommended ?? []);
        setBreakdown(res.data.breakdown);
        if (res.data.cards.length > 0 && !selectedCardId) {
          setSelectedCardId(String(res.data.cards[0].card_id));
        }
      }
      setLoading(false);
    },
    [selectedCardId]
  );

  useEffect(() => {
    loadCart(selectedVoucherId);
  }, [loadCart, selectedVoucherId]);

  async function handleCreateCart() {
    setBusy(true);
    const res = await api.post("/api/customer/cart", { action: "create" });
    setBusy(false);
    notifyResult(res);
    if (res.ok) loadCart(selectedVoucherId);
  }

  async function handleStepQuantity(item: CartItemRow, delta: number) {
    const nextQty = item.quantity + delta;
    if (nextQty > 10) {
      showError(
        L(
          "You can order at most 10 of one product. Lower the quantity.",
          "أقصى كمية مسموحة هي 10 قطع من نفس المنتج. قلّل الكمية شوية."
        ),
        -6
      );
      return;
    }
    if (nextQty <= 0) {
      await handleRemoveItem(item.product_id);
      return;
    }
    setBusy(true);
    const res = await api.post("/api/customer/cart", {
      action: "set_quantity",
      product_id: item.product_id,
      quantity: nextQty,
    });
    setBusy(false);
    if (!res.ok) notifyResult(res);
    else {
      triggerCartBounce();
      loadCart(selectedVoucherId);
    }
  }

  async function handleRemoveItem(productId: number) {
    setRemovingId(productId);
    setTimeout(async () => {
      setBusy(true);
      const res = await api.post("/api/customer/cart", {
        action: "remove",
        product_id: productId,
      });
      setBusy(false);
      setRemovingId(null);
      notifyResult(res);
      if (res.ok) {
        triggerCartBounce();
        loadCart(selectedVoucherId);
      }
    }, 240);
  }

  async function handleQuickAdd(productId: number) {
    setBusy(true);
    const res = await api.post("/api/customer/cart", {
      action: "add",
      product_id: productId,
      quantity: 1,
      notes: null,
    });
    setBusy(false);
    notifyResult(res);
    if (res.ok) {
      triggerCartBounce();
      loadCart(selectedVoucherId);
    }
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (paymentMethod === "Card" && !selectedCardId) {
      showError(
        L(
          "Please select a saved card or add a card on your Account page first.",
          "اختار بطاقة محفوظة أو ضيف بطاقة جديدة من صفحة حسابي الأول."
        ),
        -1
      );
      return;
    }
    setBusy(true);
    const res = await api.post("/api/customer/cart", {
      action: "checkout",
      voucher_id: selectedVoucherId ? Number(selectedVoucherId) : null,
      payment_method: paymentMethod,
      card_id: paymentMethod === "Card" ? Number(selectedCardId) : null,
    });
    setBusy(false);
    if (res.ok) {
      triggerCartBounce();
      setSuccessOpen(true);
    } else {
      notifyResult(res);
    }
  }

  if (loading) return <LoadingState label={L("Loading your cart...", "بنجهّز سلتك...")} />;

  const paymentMethods: PaymentMethod[] = ["Cash", "Card", "Wallet"];
  const activePayIdx = paymentMethods.indexOf(paymentMethod);

  return (
    <div className="space-y-6">
      <PageHeader
        title={L("My Cart & Checkout", "سلتي وإتمام الطلب")}
        description={
          profile?.active_address
            ? L(
                `Active Address: ${profile.active_address} (${profile.active_zone})`,
                `عنوان التوصيل الحالي: ${profile.active_address} (${profile.active_zone})`
              )
            : L("Set an active address before creating a cart.", "اختار عنوان توصيل حالي قبل ما تعمل سلة.")
        }
        actions={
          <Link href="/customer">
            <Button variant="outline" size="sm">
              {L("Explore More", "تصفح أكتر")}
            </Button>
          </Link>
        }
      />

      {!cartId ? (
        <EmptyState
          image={ASSETS.loading.bowl}
          title={L("No active cart for this address", "مفيش سلة نشطة للعنوان ده")}
          description={L(
            "Create an active cart for your current delivery address, or add a product from any restaurant or pharmacy.",
            "اعمل سلة جديدة لعنوان التوصيل الحالي بتاعك، أو ضيف أي منتج من المطاعم والصيدليات."
          )}
          action={
            <Button onClick={handleCreateCart} loading={busy}>
              <Plus className="h-4 w-4" />{" "}
              {L("Create Cart for Active Address", "إنشاء سلة للعنوان الحالي")}
            </Button>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Left Panel */}
          <div className="lg:col-span-7 space-y-6">
            <Card>
              <CardHeader
                title={L(`Cart Items (${items.length})`, `منتجات السلة (${items.length})`)}
                subtitle={L(
                  "Adjust quantities (max 10 per product) or remove items before checkout.",
                  "عدّل الكميات (بحد أقصى 10 لكل منتج) أو شيل أي منتج قبل تأكيد الطلب."
                )}
              />
              <div className="p-5">
                {items.length === 0 ? (
                  <EmptyState
                    image={ASSETS.loading.bowl}
                    title={L("Your cart is empty", "سلتك فاضية دلوقتي")}
                    description={L(
                      "Browse restaurants and pharmacies in your zone or quick-add from suggestions below.",
                      "تصفح المطاعم والصيدليات في منطقتك أو ضيف على طول من الاقتراحات تحت."
                    )}
                    action={
                      <Link href="/customer">
                        <Button size="sm">{L("Explore Businesses", "تصفح المتاجر")}</Button>
                      </Link>
                    }
                  />
                ) : (
                  <div className="divide-y" style={{ borderColor: "var(--border-subtle)" }}>
                    {items.map((item) => (
                      <div
                        key={item.product_id}
                        className={`flex flex-wrap items-center justify-between gap-4 py-3.5 transition-all ${
                          removingId === item.product_id ? "animate-slide-out" : ""
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-sm">{item.product_name}</p>
                          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                            {L("From:", "من:")} <strong>{item.business_name}</strong> ·{" "}
                            {item.unit_price.toFixed(2)} {egp} {L("each", "للقطعة")}
                          </p>
                          {item.notes && (
                            <p className="mt-0.5 text-xs italic" style={{ color: "var(--text-muted)" }}>
                              {L("Note:", "ملاحظة:")} {item.notes}
                            </p>
                          )}
                          {!item.is_available && (
                            <p className="mt-1 text-xs font-bold" style={{ color: "var(--danger)" }}>
                              {L(
                                "Currently unavailable — remove before checkout",
                                "المنتج ده غير متاح حالياً — شيله من السلة قبل التأكيد"
                              )}
                            </p>
                          )}
                          {item.quantity >= 10 && (
                            <p className="mt-1 text-[11px] font-semibold" style={{ color: "var(--honey-text)" }}>
                              {L(
                                "Maximum limit of 10 reached for this product.",
                                "وصلت للحد الأقصى (10 قطع) من المنتج ده."
                              )}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-3">
                          <div
                            className="inline-flex items-center rounded-xl border"
                            style={{
                              backgroundColor: "var(--bg-soft)",
                              borderColor: "var(--border-color)",
                            }}
                          >
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleStepQuantity(item, -1)}
                              className="px-2.5 py-1.5 cursor-pointer hover:opacity-75 disabled:opacity-40"
                              aria-label={L("Decrease quantity", "تقليل الكمية")}
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-7 text-center text-xs font-extrabold">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleStepQuantity(item, 1)}
                              className="px-2.5 py-1.5 cursor-pointer hover:opacity-75 disabled:opacity-40"
                              aria-label={L("Increase quantity", "زيادة الكمية")}
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <span className="min-w-[76px] text-end font-extrabold text-sm">
                            {item.line_total.toFixed(2)} {egp}
                          </span>

                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={busy}
                            onClick={() => handleRemoveItem(item.product_id)}
                            aria-label={L("Remove item", "حذف المنتج")}
                          >
                            <Trash2 className="h-4 w-4" style={{ color: "var(--danger)" }} />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Card>

            {/* Suggested Products filling empty space */}
            <Card className="p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4" style={{ color: "var(--honey)" }} />
                  <h3 className="text-sm font-extrabold">
                    {L("Add Something Extra?", "تحب تضيف حاجة كمان؟")}
                  </h3>
                </div>
                <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                  {L(
                    `Available in ${profile?.active_zone || "your zone"}`,
                    `متاح في ${profile?.active_zone || "منطقتك"}`
                  )}
                </span>
              </div>

              {recommended.length > 0 ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {recommended.slice(0, 4).map((p) => (
                    <div
                      key={p.product_id}
                      className="flex items-center justify-between gap-3 rounded-xl border p-3"
                      style={{
                        backgroundColor: "var(--bg-soft)",
                        borderColor: "var(--border-color)",
                      }}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={getCategoryAsset(p.category)}
                          alt={p.product_name}
                          className="h-10 w-10 shrink-0 rounded-lg object-cover border"
                          style={{ borderColor: "var(--border-color)" }}
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold truncate">{p.product_name}</p>
                          <p className="text-[11px] truncate" style={{ color: "var(--text-muted)" }}>
                            {p.business_name} · {p.final_price.toFixed(2)} {egp}
                          </p>
                        </div>
                      </div>
                      <Button size="sm" variant="outline" loading={busy} onClick={() => handleQuickAdd(p.product_id)}>
                        <Plus className="h-3.5 w-3.5" /> {L("Add", "أضف")}
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex items-center gap-4 rounded-xl border p-4" style={{ backgroundColor: "var(--bg-soft)", borderColor: "var(--border-subtle)" }}>
                  <img
                    src={ASSETS.contents.payment}
                    alt={L("Safe checkout", "دفع آمن")}
                    className="h-16 w-16 rounded-xl object-cover border"
                    style={{ borderColor: "var(--border-color)" }}
                  />
                  <div>
                    <p className="text-sm font-bold">
                      {L("Multi-store Cart Support", "اطلب من أكتر من مكان في سلة واحدة")}
                    </p>
                    <p className="text-xs mt-0.5 leading-relaxed" style={{ color: "var(--text-muted)" }}>
                      {L(
                        `You can combine items from multiple restaurants and pharmacies in ${profile?.active_zone} in a single checkout. Each store gets its own tracked delivery!`,
                        `تقدر تجمع طلباتك من أكتر من مطعم أو صيدلية في ${profile?.active_zone} في طلب واحد، وكل مكان هيتابع توصيله مندوب مخصوص!`
                      )}
                    </p>
                  </div>
                </div>
              )}
            </Card>
          </div>

          {/* Right Panel: Summary & Checkout */}
          <Card className="lg:col-span-5">
            <CardHeader
              title={L("Order Summary & Checkout", "ملخص الطلب والدفع")}
              subtitle={L(
                "See exactly what you will pay and why before confirming.",
                "اعرف بالظبط هتدفع كام وليه قبل ما تأكّد طلبك."
              )}
            />
            <form onSubmit={handleCheckout} className="space-y-5 p-5">
              {breakdown && breakdown.businesses.length > 0 && (
                <div
                  className="rounded-2xl border p-4 space-y-2.5 text-sm"
                  style={{
                    backgroundColor: "var(--bg-soft)",
                    borderColor: "var(--border-color)",
                  }}
                >
                  <p className="text-[11px] font-extrabold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                    {L("Price Breakdown", "تفاصيل الحساب")}
                  </p>
                  {breakdown.businesses.map((bg, idx) => (
                    <div
                      key={bg.business_id}
                      style={{
                        animationDelay: `${idx * 65}ms`,
                        borderColor: "var(--border-subtle)",
                      }}
                      className="animate-stagger space-y-1 border-b pb-2"
                    >
                      <div className="flex justify-between">
                        <span className="font-bold">
                          {L(`${bg.business_name} items`, `طلبات ${bg.business_name}`)}
                        </span>
                        <span className="font-semibold">
                          {bg.subtotal.toFixed(2)} {egp}
                        </span>
                      </div>
                      <div className="flex justify-between text-xs" style={{ color: "var(--text-muted)" }}>
                        <span>
                          {L(`Delivery fee (${profile?.active_zone})`, `رسوم التوصيل (${profile?.active_zone})`)}
                        </span>
                        <span>
                          {bg.delivery_fee.toFixed(2)} {egp}
                        </span>
                      </div>
                    </div>
                  ))}

                  <div className="flex justify-between pt-1" style={{ color: "var(--text-muted)" }}>
                    <span>{L("Items Subtotal", "إجمالي المنتجات")}</span>
                    <span>
                      {breakdown.subtotal.toFixed(2)} {egp}
                    </span>
                  </div>
                  <div className="flex justify-between" style={{ color: "var(--text-muted)" }}>
                    <span>
                      {L(
                        `Delivery Fees (${breakdown.businesses.length} ${breakdown.businesses.length === 1 ? "business" : "businesses"} × ${breakdown.zoneFeePerBusiness.toFixed(2)} EGP)`,
                        `رسوم التوصيل (${breakdown.businesses.length} × ${breakdown.zoneFeePerBusiness.toFixed(2)} ${egp})`
                      )}
                    </span>
                    <span>
                      {breakdown.deliveryFeesTotal.toFixed(2)} {egp}
                    </span>
                  </div>
                  {breakdown.voucherDiscount > 0 && (
                    <div
                      className="flex justify-between font-bold animate-page-enter"
                      style={{ color: "var(--primary)" }}
                    >
                      <span>{L("Voucher Discount", "خصم القسيمة")}</span>
                      <span>
                        -<AnimatedCounter value={breakdown.voucherDiscount} decimals={2} suffix={` ${egp}`} />
                      </span>
                    </div>
                  )}
                  <div
                    className="flex justify-between border-t pt-2.5 text-base font-extrabold"
                    style={{ borderColor: "var(--border-color)" }}
                  >
                    <span>{L("Total to Pay", "الإجمالي النهائي")}</span>
                    <span style={{ color: "var(--primary)" }}>
                      <AnimatedCounter value={breakdown.finalTotal} decimals={2} suffix={` ${egp}`} />
                    </span>
                  </div>
                </div>
              )}

              {/* Vouchers */}
              <div className="space-y-2">
                <label className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                  <Ticket className="h-3.5 w-3.5" style={{ color: "var(--honey)" }} />
                  {L(`Vouchers (${vouchers.length} available)`, `قسائم الخصم (${vouchers.length} متاحة)`)}
                </label>
                {vouchers.length === 0 ? (
                  <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                    {L("No unused vouchers available right now.", "مفيش قسائم خصم متاحة لحسابك دلوقتي.")}
                  </p>
                ) : (
                  <div className="grid gap-2">
                    {vouchers.map((v) => {
                      const active = selectedVoucherId === String(v.voucher_id);
                      const savings = voucherPreviews[v.voucher_id] ?? 0;
                      return (
                        <button
                          key={v.voucher_id}
                          type="button"
                          onClick={() =>
                            setSelectedVoucherId(active ? "" : String(v.voucher_id))
                          }
                          style={{
                            backgroundColor: active ? "var(--primary-soft)" : "var(--bg-card)",
                            borderColor: active ? "var(--primary)" : "var(--border-color)",
                          }}
                          className="btn-micro flex items-center justify-between gap-3 rounded-xl border p-2.5 text-start cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5">
                            <img
                              src={ASSETS.contents.voucher}
                              alt={L("Voucher", "قسيمة خصم")}
                              className="h-9 w-9 rounded-lg object-cover border"
                              style={{ borderColor: "var(--border-color)" }}
                            />
                            <div>
                              <p className="font-mono text-xs font-extrabold">{v.promo_code}</p>
                              <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                                {v.is_percentage
                                  ? L(`${v.amount}% off`, `خصم ${v.amount}%`)
                                  : L(`${v.amount.toFixed(0)} EGP off`, `خصم ${v.amount.toFixed(0)} ${egp}`)}{" "}
                                · {L(`exp ${v.expiry_date}`, `سارية حتى ${v.expiry_date}`)}
                              </p>
                            </div>
                          </div>
                          <div className="text-end">
                            {savings > 0 && (
                              <span
                                className="block rounded-full px-2 py-0.5 text-[11px] font-extrabold"
                                style={{
                                  backgroundColor: active ? "var(--primary)" : "var(--honey-soft)",
                                  color: active ? "#FFFFFF" : "var(--honey-text)",
                                }}
                              >
                                {L(`Save ${savings.toFixed(2)} EGP`, `وفّر ${savings.toFixed(2)} ${egp}`)}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Sliding Payment Method Selector */}
              <div className="space-y-2.5">
                <label className="block text-xs font-extrabold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                  {L("Payment Method *", "طريقة الدفع *")}
                </label>
                <div
                  className="relative grid grid-cols-3 rounded-xl p-1 border"
                  style={{
                    backgroundColor: "var(--bg-soft)",
                    borderColor: "var(--border-color)",
                  }}
                >
                  <div
                    className="pointer-events-none absolute top-1 bottom-1 w-[calc(33.333%-4px)] rounded-lg shadow-xs transition-transform duration-200 ease-out"
                    style={{
                      backgroundColor: "var(--primary)",
                      transform: `translateX(${(isAr ? -1 : 1) * activePayIdx * 100}%)`,
                      insetInlineStart: "4px",
                    }}
                  />
                  {paymentMethods.map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className="relative z-10 py-2 text-xs font-bold cursor-pointer transition-colors"
                      style={{
                        color: paymentMethod === method ? "#FFFFFF" : "var(--text-primary)",
                      }}
                    >
                      {tPay(method)}
                    </button>
                  ))}
                </div>

                {paymentMethod === "Wallet" && (
                  <p className="flex items-center gap-1.5 text-xs" style={{ color: "var(--text-muted)" }}>
                    <Wallet className="h-3.5 w-3.5" style={{ color: "var(--honey)" }} />
                    {L("Available wallet balance:", "رصيدك المتاح في المحفظة:")}{" "}
                    <strong>
                      {(profile?.wallet_balance ?? 0).toFixed(2)} {egp}
                    </strong>
                  </p>
                )}

                {paymentMethod === "Card" && (
                  <div className="space-y-2">
                    <label className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: "var(--text-muted)" }}>
                      <CreditCard className="h-3.5 w-3.5" style={{ color: "var(--primary)" }} />
                      {L("Select Saved Card (last 4 digits)", "اختار بطاقة محفوظة (آخر 4 أرقام)")}
                    </label>
                    {cards.length === 0 ? (
                      <p className="text-xs" style={{ color: "var(--danger)" }}>
                        {L("You have no saved cards.", "معندكش بطاقات محفوظة.")}{" "}
                        <Link href="/customer/account" className="underline font-bold">
                          {L("Add a card first", "ضيف بطاقة الأول")}
                        </Link>
                        .
                      </p>
                    ) : (
                      <select
                        value={selectedCardId}
                        onChange={(e) => setSelectedCardId(e.target.value)}
                        className="w-full rounded-xl border px-3 py-2 text-sm"
                      >
                        {cards.map((c) => (
                          <option key={c.card_id} value={c.card_id}>
                            •••• {c.last_four_digits} ({c.card_holder_name} · {L("exp", "تنتهي")}{" "}
                            {c.expiration_date})
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                )}
              </div>

              <Button
                type="submit"
                size="lg"
                loading={busy}
                disabled={items.length === 0}
                className="w-full"
              >
                <ShoppingCart className="h-4 w-4" />
                {L(
                  `Confirm & Place Order (${(breakdown?.finalTotal ?? 0).toFixed(2)} EGP)`,
                  `تأكيد وإتمام الطلب (${(breakdown?.finalTotal ?? 0).toFixed(2)} ${egp})`
                )}
              </Button>
            </form>
          </Card>
        </div>
      )}

      {/* Order Success Celebration Modal */}
      <Modal
        open={successOpen}
        onClose={() => {
          setSuccessOpen(false);
          router.push("/customer/orders");
        }}
        title={L("Order Placed Successfully!", "طلبك اتأكّد بنجاح!")}
      >
        <div className="relative overflow-hidden py-4 text-center space-y-4">
          <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-around">
            {Array.from({ length: 14 }).map((_, i) => (
              <span
                key={i}
                className="h-2.5 w-2.5 rounded-sm animate-confetti"
                style={{
                  backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                  animationDelay: `${(i % 5) * 90}ms`,
                }}
              />
            ))}
          </div>

          <div
            className="mx-auto flex h-16 w-16 items-center justify-center rounded-full"
            style={{ backgroundColor: "var(--primary-soft)" }}
          >
            <svg viewBox="0 0 36 36" className="h-10 w-10">
              <path
                d="M8 19 L15 26 L28 11"
                fill="none"
                stroke="var(--primary)"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="animate-draw-check"
              />
            </svg>
          </div>

          <img
            src={ASSETS.moments.thankYou}
            alt={L("Thank you", "شكراً ليك")}
            className="mx-auto h-32 w-full max-w-xs rounded-2xl object-cover border shadow-xs"
            style={{ borderColor: "var(--border-color)" }}
          />

          <div>
            <h3 className="text-lg font-extrabold">
              {L("Thank you for ordering with Tayebat!", "شكراً لثقتك في الطيبات!")}
            </h3>
            <p className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>
              {L(
                "Riders have been automatically assigned in your zone. Track your live delivery progress and ETA now.",
                "تم تعيين المندوبين في منطقتك تلقائياً. تقدر تتابع حالة طلبك ووقت الوصول دلوقتي."
              )}
            </p>
          </div>

          <Button
            className="w-full"
            onClick={() => {
              setSuccessOpen(false);
              router.push("/customer/orders");
            }}
          >
            <Check className="h-4 w-4" /> {L("Track My Order", "تابع طلبي دلوقتي")}
          </Button>
        </div>
      </Modal>
    </div>
  );
}

export default function CustomerCartPage() {
  return <RoleGuard allowedRole="Customer">{() => <CartContent />}</RoleGuard>;
}
