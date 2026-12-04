"use client";

/**
 * Business Details & Product Ordering Page (Requirements 3.5d, 3.6a, 3.6b)
 * ---------------------------------------------------------------------------
 * - Pharmacy Teal (#1F5F5B) theme automatically applied when viewing a Pharmacy.
 * - Sticky category tabs for filtering the menu cleanly.
 * - Fixes "00:00 – 00:00" to "Open 24h" (BR-6).
 * - Quantity stepper (1–10) with limit notification + flying cart bounce feedback.
 */

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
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
  const { lang, triggerCartBounce } = useThemeLang();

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
  }, [loadData]);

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
      showError("You can order at most 10 of one product.", -6);
      return;
    }
    if (next < 1) return;
    setQuantities((prev) => ({ ...prev, [productId]: next }));
  }

  async function handleAddToCart(productId: number) {
    const qty = quantities[productId] ?? 1;
    if (qty < 1 || qty > 10) {
      showError("You can order between 1 and 10 of one product at a time.", -6);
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
    }
  }

  if (loading) return <LoadingState label="Loading business menu..." />;

  if (!details) {
    return (
      <EmptyState
        image={ASSETS.errors["404"]}
        title="Business not found"
        action={
          <Link href="/customer">
            <Button>Back to Explore</Button>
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
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" /> Back to Explore
          </Button>
        </Link>
        <Link href="/customer/cart">
          <Button size="sm" variant={isPharmacy ? "pharmacy" : "primary"}>
            <ShoppingCart className="h-4 w-4" /> Go to Cart & Checkout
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
                <StatusBadge status={details.is_open_now ? (hoursStr.includes("24") ? "Open 24h" : "Open now") : "Closed"} />
                <StatusBadge status={details.status} />
              </div>
              <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>
                {details.description || "Local business on Tayebat"}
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
            {isFavBusiness ? "Favorited" : "Add Favorite"}
          </Button>
        </div>

        <div className="p-5 flex flex-wrap gap-6 text-sm">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4" style={{ color: accent }} />
            <span>
              Zone: <strong>{details.zone_name}</strong>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4" style={{ color: accent }} />
            <span>
              Hours: <strong>{hoursStr}</strong> · Est. {details.expected_delivery_time} min
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Star className="h-4 w-4" style={{ fill: "var(--honey)", color: "var(--honey)" }} />
            <span>
              {details.avg_rating !== null
                ? `${details.avg_rating.toFixed(2)} / 5 (${formatReviews(details.number_of_ratings, lang)})`
                : "No reviews yet"}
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
          title="Zone Mismatch Notice"
          message={`This business is in ${details.zone_name}, while your active address is in ${profile?.active_zone}. Change your active address on your Account page before adding items here.`}
        />
      )}

      {!details.is_open_now && (
        <AlertBanner
          variant="warning"
          title="Currently Closed"
          message={`Operating hours are ${hoursStr}. Checkout will not succeed while a business is closed.`}
        />
      )}

      {/* Sticky Category Tabs for the Menu */}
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
                {cat}
              </button>
            );
          })}
        </div>
      )}

      {/* Available Products */}
      <div>
        <h2 className="mb-3 text-lg font-extrabold">
          {isPharmacy ? "Available Products" : "Menu Items"} ({visibleProducts.length})
        </h2>
        {visibleProducts.length === 0 ? (
          <EmptyState
            image={isPharmacy ? ASSETS.loading.medicine : ASSETS.loading.bowl}
            title="No available products"
            description="This business currently has no available items in this category or is not Active."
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
                            {p.category}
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
                          aria-label="Toggle favorite product"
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
                          {p.final_price.toFixed(2)} EGP
                        </span>
                        {p.discount_amount > 0 && (
                          <>
                            <span className="text-xs line-through" style={{ color: "var(--text-muted)" }}>
                              {p.price.toFixed(2)} EGP
                            </span>
                            <span
                              className="rounded-full px-2 py-0.5 text-[11px] font-bold"
                              style={{
                                backgroundColor: "var(--honey-soft)",
                                color: "var(--honey-text)",
                              }}
                            >
                              Save {p.discount_amount.toFixed(2)} EGP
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
                    {/* Quantity Stepper 1–10 */}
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
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-7 text-center text-xs font-extrabold">{qty}</span>
                      <button
                        type="button"
                        onClick={() => stepQty(p.product_id, 1)}
                        className="px-2.5 py-1.5 cursor-pointer hover:opacity-75"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <input
                      type="text"
                      maxLength={255}
                      placeholder="Optional note (e.g. extra sauce)"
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
                      <ShoppingCart className="h-3.5 w-3.5" /> Add
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default function CustomerBusinessDetailPage() {
  return <RoleGuard allowedRole="Customer">{() => <BusinessDetailContent />}</RoleGuard>;
}
