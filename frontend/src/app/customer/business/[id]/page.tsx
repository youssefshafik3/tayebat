"use client";

/**
 * Business Details & Product Ordering Page (Requirements 3.5d, 3.6a, 3.6b)
 * Fully localized in English & polished Egyptian Arabic (RTL).
 */

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Globe,
  Heart,
  MapPin,
  Minus,
  Plus,
  ShoppingCart,
  Star,
} from "lucide-react";
import { RoleGuard } from "@/components/layout/RoleGuard";
import { api } from "@/lib/apiClient";
import { AlertBanner, useFeedback } from "@/components/ui/FeedbackBanner";
import {
  Button,
  Card,
  EmptyState,
  LoadingState,
  StatusBadge,
} from "@/components/ui/Primitives";
import { useThemeLang } from "@/components/providers/ThemeLanguageProvider";
import { ASSETS, getCategoryAsset } from "@/lib/assetMap";
import { formatOperatingHours, formatReviews } from "@/lib/formatters";
import type {
  BusinessDetails,
  CustomerProfile,
  PublicProduct,
} from "@/types/database";

function BusinessDetailContent() {
  const params = useParams<{ id: string }>();
  const businessId = params.id;
  const { notifyResult, showError } = useFeedback();
  const { lang, L, tCategory, egp, triggerCartBounce } = useThemeLang();

  const [details, setDetails] = useState<BusinessDetails | null>(null);
  const [products, setProducts] = useState<PublicProduct[]>([]);
  const [isFavBusiness, setIsFavBusiness] = useState(false);
  const [favProductIds, setFavProductIds] = useState<number[]>([]);
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [poppedId, setPoppedId] = useState<number | null>(null);

  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [cartSummary, setCartSummary] = useState<{ count: number; subtotal: number }>({
    count: 0,
    subtotal: 0,
  });

  const loadCartSummary = useCallback(async () => {
    const res = await api.get<{
      items?: { quantity: number }[];
      breakdown?: { subtotal: number };
    }>("/api/customer/cart");
    if (res.ok && res.data) {
      const count = (res.data.items ?? []).reduce((sum, i) => sum + (i.quantity ?? 0), 0);
      const subtotal = res.data.breakdown?.subtotal ?? 0;
      setCartSummary({ count, subtotal });
    }
  }, []);

  const loadData = useCallback(async () => {
    const res = await api.get<{
      details: BusinessDetails;
      products: PublicProduct[];
      isFavoriteBusiness: boolean;
      favoriteProductIds: number[];
      profile: CustomerProfile | null;
    }>(`/api/customer/businesses/${businessId}`);

    if (res.ok && res.data) {
      setDetails(res.data.details);
      setProducts(res.data.products);
      setIsFavBusiness(res.data.isFavoriteBusiness);
      setFavProductIds(res.data.favoriteProductIds);
      setProfile(res.data.profile);
    }
    setLoading(false);
  }, [businessId]);

  useEffect(() => {
    loadData();
    loadCartSummary();
  }, [loadData, loadCartSummary]);

  async function toggleFavorite(itemId: number, itemType: "Business" | "Product") {
    setPoppedId(itemId);
    setTimeout(() => setPoppedId(null), 420);
    const res = await api.post("/api/customer/favorites", {
      item_id: itemId,
      item_type: itemType,
    });
    notifyResult(res);
    if (res.ok) loadData();
  }

  function stepQty(productId: number, delta: number) {
    const cur = quantities[productId] ?? 1;
    const next = cur + delta;
    if (next > 10) {
      showError(
        L("You can order at most 10 of one product.", "أقصى كمية مسموحة هي 10 قطع من نفس المنتج."),
        -6
      );
      return;
    }
    if (next < 1) return;
    setQuantities((prev) => ({ ...prev, [productId]: next }));
  }

  async function handleAddToCart(productId: number) {
    const qty = quantities[productId] ?? 1;
    if (qty < 1 || qty > 10) {
      showError(
        L(
          "You can order between 1 and 10 of one product at a time.",
          "تقدر تطلب من 1 لحد 10 قطع بس من نفس المنتج."
        ),
        -6
      );
      return;
    }
    setBusyId(productId);
    const res = await api.post("/api/customer/cart", {
      action: "add",
      product_id: productId,
      quantity: qty,
      notes: notes[productId]?.trim() || null,
    });
    setBusyId(null);
    notifyResult(res);
    if (res.ok) {
      triggerCartBounce();
      loadCartSummary();
    }
  }

  if (loading) {
    return <LoadingState label={L("Loading business menu...", "بنحمّل قائمة المنتجات...")} />;
  }

  if (!details) {
    return (
      <EmptyState
        image={ASSETS.errors["404"]}
        title={L("Business not found", "المتجر ده مش موجود")}
        action={
          <Link href="/customer">
            <Button>{L("Back to Explore", "ارجع للتصفح")}</Button>
          </Link>
        }
      />
    );
  }

  const isPharmacy = details.business_type === "Pharmacy";
  const accent = isPharmacy ? "var(--pharmacy)" : "var(--primary)";
  const accentSoft = isPharmacy ? "var(--pharmacy-soft)" : "var(--primary-soft)";
  const accentText = isPharmacy ? "var(--pharmacy-text)" : "var(--primary-text-on-soft)";
  const hoursStr = formatOperatingHours(details.opening_hour, details.closing_hour, lang);

  const zoneMismatch =
    profile?.active_zone && details.zone_name && profile.active_zone !== details.zone_name;

  const categories = ["All", ...Array.from(new Set(products.map((p) => p.category)))];
  const visibleProducts =
    activeCategory === "All"
      ? products
      : products.filter((p) => p.category === activeCategory);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2">
        <Link href="/customer">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" /> {L("Back to Explore", "ارجع للتصفح")}
          </Button>
        </Link>
        <Link href="/customer/cart">
          <Button size="sm" variant={isPharmacy ? "pharmacy" : "primary"}>
            <ShoppingCart className="h-4 w-4" /> {L("Go to Cart & Checkout", "روح للسلة والدفع")}
          </Button>
        </Link>
      </div>

      {/* Business Hero Banner */}
      <Card
        className="overflow-hidden"
        style={{ borderColor: isPharmacy ? "var(--pharmacy-border)" : "var(--border-color)" }}
      >
        <div
          className="p-6 flex flex-wrap items-center justify-between gap-4 border-b"
          style={{
            backgroundColor: accentSoft,
            borderColor: "var(--border-subtle)",
          }}
        >
          <div className="flex items-center gap-4">
            <img
              src={isPharmacy ? ASSETS.businessType.Pharmacy : ASSETS.businessType.Restaurant}
              alt={details.business_name}
              className="h-16 w-16 rounded-2xl object-cover border shadow-sm"
              style={{ borderColor: accent }}
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold">{details.business_name}</h1>
                {details.business_type && <StatusBadge status={details.business_type} />}
                <StatusBadge
                  status={
                    details.is_open_now
                      ? hoursStr.includes("24")
                        ? "Open 24h"
                        : "Open now"
                      : "Closed"
                  }
                />
                <StatusBadge status={details.status} />
              </div>
              <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>
                {details.description || L("Local business on Tayebat", "متجر محلي على منصة الطيبات")}
              </p>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => toggleFavorite(details.business_id, "Business")}
            className={poppedId === details.business_id ? "animate-heart-pop" : ""}
          >
            <Heart
              className="h-4 w-4"
              style={{
                fill: isFavBusiness ? "var(--danger)" : "transparent",
                color: isFavBusiness ? "var(--danger)" : "currentColor",
              }}
            />
            {isFavBusiness ? L("Favorited", "في المفضلة") : L("Add Favorite", "أضف للمفضلة")}
          </Button>
        </div>

        <div className="p-5 flex flex-wrap gap-6 text-sm">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4" style={{ color: accent }} />
            <span>
              {L("Zone:", "المنطقة:")} <strong>{details.zone_name}</strong>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4" style={{ color: accent }} />
            <span>
              {L("Hours:", "المواعيد:")} <strong>{hoursStr}</strong> ·{" "}
              {L(`Est. ${details.expected_delivery_time} min`, `التوصيل المتوقع ${details.expected_delivery_time} دقيقة`)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Star className="h-4 w-4" style={{ fill: "var(--honey)", color: "var(--honey)" }} />
            <span>
              {details.avg_rating !== null
                ? `${details.avg_rating.toFixed(2)} / 5 (${formatReviews(details.number_of_ratings, lang)})`
                : L("No reviews yet", "لسه مفيش تقييمات")}
            </span>
          </div>
          {details.link_website && (
            <div className="flex items-center gap-2" style={{ color: "var(--text-muted)" }}>
              <Globe className="h-4 w-4" />
              <span>{details.link_website}</span>
            </div>
          )}
        </div>
      </Card>

      {zoneMismatch && (
        <AlertBanner
          variant="warning"
          title={L("Zone Mismatch Notice", "تنبيه: اختلاف منطقة التوصيل")}
          message={L(
            `This business is in ${details.zone_name}, while your active address is in ${profile?.active_zone}. Change your active address on your Account page before adding items here.`,
            `المكان ده في ${details.zone_name}، وعنوانك الحالي في ${profile?.active_zone}. غيّر عنوانك الحالي من صفحة حسابي قبل ما تضيف منتجات من هنا.`
          )}
        />
      )}

      {!details.is_open_now && (
        <AlertBanner
          variant="warning"
          title={L("Currently Closed", "المكان مقفول دلوقتي")}
          message={L(
            `Operating hours are ${hoursStr}. Checkout will not succeed while a business is closed.`,
            `مواعيد الشغل هي ${hoursStr}. مش هتقدر تكمل الطلب والمكان مقفول.`
          )}
        />
      )}

      {/* Sticky Category Tabs */}
      {categories.length > 1 && (
        <div
          className="sticky top-[62px] z-30 flex items-center gap-2 overflow-x-auto rounded-2xl border p-2 backdrop-blur-md shadow-xs"
          style={{
            backgroundColor: "color-mix(in srgb, var(--bg-card) 94%, transparent)",
            borderColor: "var(--border-color)",
          }}
        >
          {categories.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                style={{
                  backgroundColor: active ? accent : "transparent",
                  color: active ? "#FFFFFF" : "var(--text-muted)",
                }}
                className="btn-micro rounded-xl px-3.5 py-1.5 text-xs font-bold whitespace-nowrap cursor-pointer"
              >
                {tCategory(cat)}
              </button>
            );
          })}
        </div>
      )}

      {/* Available Products */}
      <div>
        <h2 className="mb-3 text-lg font-extrabold">
          {isPharmacy
            ? L("Available Products", "المنتجات المتاحة")
            : L("Menu Items", "قائمة الطعام")}{" "}
          ({visibleProducts.length})
        </h2>
        {visibleProducts.length === 0 ? (
          <EmptyState
            image={isPharmacy ? ASSETS.loading.medicine : ASSETS.loading.bowl}
            title={L("No available products", "مفيش منتجات متاحة دلوقتي")}
            description={L(
              "This business currently has no available items in this category or is not Active.",
              "المكان ده معندوش منتجات متاحة في الفئة دي حالياً أو مش نشط."
            )}
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {visibleProducts.map((p, idx) => {
              const isFav = favProductIds.includes(p.product_id);
              const qty = quantities[p.product_id] ?? 1;
              return (
                <Card
                  key={p.product_id}
                  style={{ animationDelay: `${idx * 45}ms` }}
                  className="animate-stagger p-5 flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5">
                    <img
                      src={getCategoryAsset(p.category, details.business_type)}
                      alt={p.product_name}
                      className="h-16 w-16 shrink-0 rounded-2xl object-cover border"
                      style={{ borderColor: "var(--border-color)" }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span
                            className="rounded-md px-2 py-0.5 text-[11px] font-bold"
                            style={{ backgroundColor: accentSoft, color: accentText }}
                          >
                            {tCategory(p.category)}
                          </span>
                          <h3 className="mt-1 text-base font-extrabold">{p.product_name}</h3>
                          {p.description && (
                            <p className="mt-0.5 text-xs" style={{ color: "var(--text-muted)" }}>
                              {p.description}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleFavorite(p.product_id, "Product")}
                          className={`rounded-lg p-1.5 cursor-pointer transition-transform hover:scale-110 ${
                            poppedId === p.product_id ? "animate-heart-pop" : ""
                          }`}
                          aria-label={L("Toggle favorite product", "إضافة أو إزالة من المفضلة")}
                        >
                          <Heart
                            className="h-5 w-5"
                            style={{
                              fill: isFav ? "var(--danger)" : "transparent",
                              color: isFav ? "var(--danger)" : "var(--text-muted)",
                            }}
                          />
                        </button>
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-baseline gap-2">
                        <span className="text-lg font-extrabold" style={{ color: accent }}>
                          {p.final_price.toFixed(2)} {egp}
                        </span>
                        {p.discount_amount > 0 && (
                          <>
                            <span className="text-xs line-through" style={{ color: "var(--text-muted)" }}>
                              {p.price.toFixed(2)} {egp}
                            </span>
                            <span
                              className="rounded-full px-2 py-0.5 text-[11px] font-bold"
                              style={{
                                backgroundColor: "var(--honey-soft)",
                                color: "var(--honey-text)",
                              }}
                            >
                              {L(
                                `Save ${p.discount_amount.toFixed(2)} EGP`,
                                `وفّر ${p.discount_amount.toFixed(2)} ${egp}`
                              )}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div
                    className="flex flex-wrap items-center gap-2 border-t pt-3"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    <div
                      className="inline-flex items-center rounded-xl border"
                      style={{
                        backgroundColor: "var(--bg-soft)",
                        borderColor: "var(--border-color)",
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => stepQty(p.product_id, -1)}
                        className="px-2.5 py-1.5 cursor-pointer hover:opacity-75"
                        aria-label={L("Decrease quantity", "تقليل الكمية")}
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-7 text-center text-xs font-extrabold">{qty}</span>
                      <button
                        type="button"
                        onClick={() => stepQty(p.product_id, 1)}
                        className="px-2.5 py-1.5 cursor-pointer hover:opacity-75"
                        aria-label={L("Increase quantity", "زيادة الكمية")}
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <input
                      type="text"
                      maxLength={255}
                      placeholder={L("Optional note (e.g. extra sauce)", "ملاحظة اختيارية (مثلاً: صلصة زيادة)")}
                      value={notes[p.product_id] ?? ""}
                      onChange={(e) =>
                        setNotes((prev) => ({ ...prev, [p.product_id]: e.target.value }))
                      }
                      className="flex-1 min-w-[140px] rounded-xl border px-3 py-1.5 text-sm"
                    />

                    <Button
                      size="sm"
                      variant={isPharmacy ? "pharmacy" : "primary"}
                      loading={busyId === p.product_id}
                      onClick={() => handleAddToCart(p.product_id)}
                    >
                      <ShoppingCart className="h-3.5 w-3.5" /> {L("Add", "أضف")}
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Floating Sticky Checkout Bar when customer has items in active cart */}
      {cartSummary.count > 0 && (
        <div className="no-print sticky bottom-4 z-30 mx-auto max-w-2xl pt-2 animate-modal-in">
          <div
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 shadow-xl backdrop-blur-md"
            style={{
              backgroundColor: accent,
              borderColor: isPharmacy ? "var(--pharmacy-border)" : "var(--primary-hover)",
              color: "#FFFFFF",
            }}
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 font-extrabold text-sm">
                {cartSummary.count}
              </span>
              <div>
                <p className="text-xs font-semibold opacity-90">
                  {cartSummary.count === 1
                    ? L("1 item in your cart", "منتج واحد في سلتك")
                    : L(`${cartSummary.count} items in your cart`, `${cartSummary.count} منتجات في سلتك`)}
                </p>
                <p className="text-base font-extrabold leading-tight">
                  {cartSummary.subtotal.toFixed(2)} {egp}
                </p>
              </div>
            </div>

            <Link
              href="/customer/cart"
              className="btn-micro inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs sm:text-sm font-extrabold shadow-xs"
              style={{ color: isPharmacy ? "#154542" : "#1F2B24" }}
            >
              <ShoppingCart className="h-4 w-4" />
              {L("View Cart & Checkout", "عرض السلة وإتمام الطلب")}
              <ArrowRight className="h-4 w-4 rtl:rotate-180" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CustomerBusinessDetailPage() {
  return <RoleGuard allowedRole="Customer">{() => <BusinessDetailContent />}</RoleGuard>;
}
