"use client";

/**
 * Customer Home: Dedicated Restaurant vs. Pharmacy Explorer (3.5a, 3.6a, 3.6b)
 * ---------------------------------------------------------------------------
 * - Dedicated 2-card selector: Restaurants (Warm Olive/Honey) vs. Pharmacies
 *   (Exclusive Pharmacy Teal #1F5F5B) — no mixed list!
 * - Shows only categories belonging to the selected business type
 *   (backed by `Nearby_Businesses_By_Category`), plus cuisine & food-category
 *   chips for Restaurants.
 * - Live debounced search (`Search_Platform`) with highlighted matches.
 * - Open Now / Open 24h / Closed badges, animated favorite heart pop,
 *   "Recommended for you" carousel (`Recommended_Products`), and a dismissible
 *   first-time customer onboarding tour.
 */

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Clock,
  Compass,
  Heart,
  MapPin,
  Plus,
  Search,
  ShoppingCart,
  Sparkles,
  Star,
  Store,
  Wallet,
  X,
} from "lucide-react";
import { RoleGuard } from "@/components/layout/RoleGuard";
import { api } from "@/lib/apiClient";
import { AlertBanner, useFeedback } from "@/components/ui/FeedbackBanner";
import {
  AnimatedCounter,
  Button,
  Card,
  EmptyState,
  LoadingState,
  PageHeader,
  StatusBadge,
} from "@/components/ui/Primitives";
import { useThemeLang } from "@/components/providers/ThemeLanguageProvider";
import { ASSETS, getCategoryAsset } from "@/lib/assetMap";
import { formatOperatingHours, formatReviews } from "@/lib/formatters";
import type {
  BrowseBusinessItem,
  BusinessType,
  BusinessTypeCategories,
  CustomerProfile,
  RecommendedProductRow,
} from "@/types/database";

function HighlightMatch({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (!q) return <>{text}</>;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <mark
        className="rounded px-0.5 font-extrabold"
        style={{ backgroundColor: "var(--honey-soft)", color: "var(--honey-text)" }}
      >
        {text.slice(idx, idx + q.length)}
      </mark>
      {text.slice(idx + q.length)}
    </>
  );
}

function CustomerHomeContent() {
  const { notifyResult } = useFeedback();
  const { lang, t, triggerCartBounce } = useThemeLang();

  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [selectedType, setSelectedType] = useState<BusinessType>("Restaurant");
  const [categoriesByType, setCategoriesByType] = useState<BusinessTypeCategories>({
    Restaurant: [],
    Pharmacy: [],
    cuisines: [],
    foodCategories: [],
  });
  const [businesses, setBusinesses] = useState<BrowseBusinessItem[]>([]);
  const [favBizIds, setFavBizIds] = useState<number[]>([]);
  const [recommended, setRecommended] = useState<RecommendedProductRow[]>([]);
  const [poppedHeartId, setPoppedHeartId] = useState<number | null>(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedCuisine, setSelectedCuisine] = useState("");
  const [selectedFoodCat, setSelectedFoodCat] = useState("");
  const [loading, setLoading] = useState(true);
  const [fetching, setFetching] = useState(false);

  // First-time customer onboarding tour
  const [tourStep, setTourStep] = useState<number | null>(null);
  const firstLoadRef = useRef(true);

  useEffect(() => {
    try {
      if (!localStorage.getItem("tayebat_customer_tour_done")) {
        setTourStep(0);
      }
    } catch {
      // ignore
    }
  }, []);

  function dismissTour() {
    setTourStep(null);
    try {
      localStorage.setItem("tayebat_customer_tour_done", "1");
    } catch {
      // ignore
    }
  }

  // Debounce live search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm.trim());
    }, 280);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const loadBrowse = useCallback(
    async (
      type: BusinessType,
      q: string,
      cat: string,
      cuisine: string,
      foodCat: string
    ) => {
      if (!firstLoadRef.current) setFetching(true);
      const params = new URLSearchParams();
      params.set("type", type);
      if (q) params.set("q", q);
      if (cat) params.set("category", cat);
      if (type === "Restaurant" && cuisine) params.set("cuisine", cuisine);
      if (type === "Restaurant" && foodCat) params.set("foodCategory", foodCat);

      const res = await api.get<{
        profile: CustomerProfile | null;
        categoriesByType: BusinessTypeCategories;
        businesses: BrowseBusinessItem[];
        favoriteBusinessIds: number[];
        recommended: RecommendedProductRow[];
      }>(`/api/customer/browse?${params.toString()}`);

      if (res.ok && res.data) {
        setProfile(res.data.profile);
        setCategoriesByType(res.data.categoriesByType);
        setBusinesses(res.data.businesses);
        setFavBizIds(res.data.favoriteBusinessIds);
        setRecommended(res.data.recommended ?? []);
      }
      firstLoadRef.current = false;
      setLoading(false);
      setFetching(false);
    },
    []
  );

  useEffect(() => {
    loadBrowse(selectedType, debouncedSearch, selectedCategory, selectedCuisine, selectedFoodCat);
  }, [selectedType, debouncedSearch, selectedCategory, selectedCuisine, selectedFoodCat, loadBrowse]);

  function handleSelectType(nextType: BusinessType) {
    if (nextType === selectedType) return;
    setSelectedType(nextType);
    setSelectedCategory("");
    setSelectedCuisine("");
    setSelectedFoodCat("");
    setSearchTerm("");
    setDebouncedSearch("");
  }

  function handleCategoryClick(cat: string) {
    const next = selectedCategory === cat ? "" : cat;
    setSelectedCategory(next);
    setSearchTerm("");
    setDebouncedSearch("");
  }

  async function toggleFavBusiness(businessId: number) {
    setPoppedHeartId(businessId);
    setTimeout(() => setPoppedHeartId(null), 450);
    const res = await api.post("/api/customer/favorites", {
      item_id: businessId,
      item_type: "Business",
    });
    notifyResult(res);
    if (res.ok) {
      loadBrowse(selectedType, debouncedSearch, selectedCategory, selectedCuisine, selectedFoodCat);
    }
  }

  async function quickAddRecommended(productId: number) {
    const res = await api.post("/api/customer/cart", {
      action: "add",
      product_id: productId,
      quantity: 1,
      notes: null,
    });
    notifyResult(res);
    if (res.ok) triggerCartBounce();
  }

  if (loading) {
    return (
      <LoadingState
        label="Loading restaurants & pharmacies near you..."
        variant={selectedType === "Pharmacy" ? "medicine" : "bowl"}
      />
    );
  }

  const isPharmacy = selectedType === "Pharmacy";
  const activeAccent = isPharmacy ? "var(--pharmacy)" : "var(--primary)";
  const activeSoft = isPharmacy ? "var(--pharmacy-soft)" : "var(--primary-soft)";
  const activeTextOnSoft = isPharmacy ? "var(--pharmacy-text)" : "var(--primary-text-on-soft)";
  const activeBorder = isPharmacy ? "var(--pharmacy-border)" : "var(--primary)";

  const typeCategories = isPharmacy
    ? categoriesByType.Pharmacy
    : categoriesByType.Restaurant;

  const tourSteps = [
    {
      title: "1. Choose Restaurants or Pharmacies",
      desc: "Switch between Restaurants and Pharmacies at the top to see dedicated categories and tailored styling.",
    },
    {
      title: "2. Filter by Category or Live Search",
      desc: "Click any category chip (backed by Nearby_Businesses_By_Category) or type to live-search active businesses in your zone.",
    },
    {
      title: "3. Build Your Cart & Track Live ETAs",
      desc: "Apply vouchers with instant savings previews at checkout and watch your rider on the live order stepper!",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${lang === "ar" ? "أهلاً بك،" : "Welcome,"} ${profile?.customer_name ?? "Customer"}`}
        description={
          lang === "ar"
            ? "اختر بين المطاعم والصيدليات واكتشف الفئات المتاحة في منطقتك."
            : "Choose between local Restaurants and Pharmacies, then explore tailored categories in your zone."
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/customer/cart">
              <Button size="sm" variant={isPharmacy ? "pharmacy" : "primary"}>
                <ShoppingCart className="h-4 w-4" /> {t("navCart")}
              </Button>
            </Link>
            <Link href="/customer/account">
              <Button size="sm" variant="outline">
                <MapPin className="h-4 w-4" /> Change Address
              </Button>
            </Link>
          </div>
        }
      />

      {/* First-time Onboarding Tour */}
      {tourStep !== null && (
        <div
          className="animate-modal-in flex flex-wrap items-center justify-between gap-4 rounded-2xl border px-5 py-4"
          style={{
            backgroundColor: "var(--honey-soft)",
            borderColor: "var(--honey-border)",
            color: "var(--honey-text)",
          }}
        >
          <div className="flex items-start gap-3">
            <Compass className="mt-0.5 h-5 w-5 shrink-0" style={{ color: "var(--honey)" }} />
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider opacity-80">
                Quick Tour · Step {tourStep + 1} of {tourSteps.length}
              </p>
              <p className="text-sm font-bold mt-0.5">{tourSteps[tourStep].title}</p>
              <p className="text-xs mt-0.5 opacity-90">{tourSteps[tourStep].desc}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {tourStep < tourSteps.length - 1 ? (
              <Button size="sm" variant="secondary" onClick={() => setTourStep(tourStep + 1)}>
                Next Tip
              </Button>
            ) : (
              <Button size="sm" onClick={dismissTour}>
                Got it!
              </Button>
            )}
            <button
              type="button"
              onClick={dismissTour}
              className="rounded-lg p-1.5 opacity-70 hover:opacity-100 cursor-pointer"
              aria-label="Skip tour"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {profile?.account_status === "Blacklisted" && (
        <AlertBanner
          variant="error"
          code={-3}
          title="Account Blacklisted"
          message="Your account is currently blacklisted, so creating new carts or checking out is disabled. Contact platform support."
        />
      )}

      {/* Customer Status Strip: Active Address + Animated Wallet Balance */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <img
              src={ASSETS.loading.pin}
              alt="Active location"
              className="h-11 w-11 rounded-xl object-cover border"
              style={{ borderColor: "var(--border-color)" }}
            />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                Active Delivery Address
              </p>
              <p className="text-sm font-extrabold">
                {profile?.active_address
                  ? `${profile.active_address} (${profile.active_zone})`
                  : "No active address selected"}
              </p>
            </div>
          </div>
          <Link
            href="/customer/account"
            className="text-xs font-bold hover:underline whitespace-nowrap"
            style={{ color: "var(--primary)" }}
          >
            Manage
          </Link>
        </Card>

        <Card className="p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <img
              src={ASSETS.contents.wallet}
              alt="Wallet"
              className="h-11 w-11 rounded-xl object-cover border"
              style={{ borderColor: "var(--border-color)" }}
            />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                Wallet Balance
              </p>
              <p className="text-base font-extrabold flex items-center gap-1">
                <Wallet className="h-4 w-4" style={{ color: "var(--honey)" }} />
                <AnimatedCounter value={profile?.wallet_balance ?? 0} decimals={2} suffix=" EGP" />
              </p>
            </div>
          </div>
          <StatusBadge status={profile?.account_status ?? "Active"} />
        </Card>
      </div>

      {/* DEDICATED 2-CARD SELECTOR: RESTAURANTS vs. PHARMACIES (No mixed list) */}
      <div className="space-y-2.5">
        <p className="text-xs font-extrabold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
          {t("chooseService")}
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          {/* Restaurants Card */}
          <button
            type="button"
            onClick={() => handleSelectType("Restaurant")}
            style={{
              backgroundColor: !isPharmacy ? "var(--primary-soft)" : "var(--bg-card)",
              borderColor: !isPharmacy ? "var(--primary)" : "var(--border-color)",
            }}
            className={`group relative overflow-hidden rounded-2xl border-2 p-4 text-start transition-all cursor-pointer ${
              !isPharmacy ? "shadow-md scale-[1.01]" : "opacity-85 hover:opacity-100"
            }`}
          >
            <div className="flex items-center gap-4">
              <img
                src={ASSETS.businessType.Restaurant}
                alt="Restaurants"
                className="h-16 w-16 shrink-0 rounded-2xl object-cover border shadow-xs transition-transform group-hover:scale-105"
                style={{ borderColor: !isPharmacy ? "var(--primary)" : "var(--border-color)" }}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-extrabold" style={{ color: "var(--text-primary)" }}>
                    {t("restaurants")}
                  </h2>
                  {!isPharmacy && (
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                      style={{ backgroundColor: "var(--primary)" }}
                    >
                      Selected
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs leading-snug" style={{ color: "var(--text-muted)" }}>
                  {t("restaurantsSub")}
                </p>
                <p className="mt-1.5 text-[11px] font-bold" style={{ color: "var(--primary-text-on-soft)" }}>
                  {categoriesByType.Restaurant.length} food categories available
                </p>
              </div>
            </div>
          </button>

          {/* Pharmacies Card (Exclusive Teal #1F5F5B Theme!) */}
          <button
            type="button"
            onClick={() => handleSelectType("Pharmacy")}
            style={{
              backgroundColor: isPharmacy ? "var(--pharmacy-soft)" : "var(--bg-card)",
              borderColor: isPharmacy ? "var(--pharmacy)" : "var(--border-color)",
            }}
            className={`group relative overflow-hidden rounded-2xl border-2 p-4 text-start transition-all cursor-pointer ${
              isPharmacy ? "shadow-md scale-[1.01]" : "opacity-85 hover:opacity-100"
            }`}
          >
            <div className="flex items-center gap-4">
              <img
                src={ASSETS.businessType.Pharmacy}
                alt="Pharmacies"
                className="h-16 w-16 shrink-0 rounded-2xl object-cover border shadow-xs transition-transform group-hover:scale-105"
                style={{ borderColor: isPharmacy ? "var(--pharmacy)" : "var(--border-color)" }}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-extrabold" style={{ color: "var(--text-primary)" }}>
                    {t("pharmacies")}
                  </h2>
                  {isPharmacy && (
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                      style={{ backgroundColor: "var(--pharmacy)" }}
                    >
                      Selected
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs leading-snug" style={{ color: "var(--text-muted)" }}>
                  {t("pharmaciesSub")}
                </p>
                <p className="mt-1.5 text-[11px] font-bold" style={{ color: "var(--pharmacy-text)" }}>
                  {categoriesByType.Pharmacy.length} pharmacy categories available
                </p>
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* Type-Specific Live Search & Category Filters */}
      <Card
        className="p-5 space-y-4 transition-colors"
        style={{ borderColor: isPharmacy ? "var(--pharmacy-border)" : "var(--border-color)" }}
      >
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[220px]">
            <Search
              className="absolute start-3.5 top-1/2 -translate-y-1/2 h-4 w-4"
              style={{ color: activeAccent }}
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                if (e.target.value.trim()) setSelectedCategory("");
              }}
              placeholder={
                isPharmacy
                  ? `Live search pharmacies in ${profile?.active_zone || "your zone"} (e.g. Seif Pharmacy)...`
                  : `Live search restaurants in ${profile?.active_zone || "your zone"} (e.g. Koshary, Pizza)...`
              }
              className="w-full rounded-xl border ps-10 pe-4 py-2.5 text-sm"
            />
          </div>
          {(searchTerm || selectedCategory || selectedCuisine || selectedFoodCat) && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setSearchTerm("");
                setDebouncedSearch("");
                setSelectedCategory("");
                setSelectedCuisine("");
                setSelectedFoodCat("");
              }}
            >
              {t("reset")}
            </Button>
          )}
        </div>

        {/* Dedicated Product Categories for Selected Business Type (Nearby_Businesses_By_Category) */}
        <div>
          <p className="mb-2.5 text-xs font-extrabold uppercase tracking-wider" style={{ color: activeTextOnSoft }}>
            {isPharmacy ? "Pharmacy Product Categories" : "Restaurant Product Categories"}
          </p>
          <div className="flex flex-wrap gap-2">
            {typeCategories.map((cat, idx) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleCategoryClick(cat)}
                  style={{
                    animationDelay: `${idx * 40}ms`,
                    backgroundColor: active ? activeAccent : "var(--bg-soft)",
                    borderColor: active ? activeAccent : "var(--border-color)",
                    color: active ? "#FFFFFF" : "var(--text-primary)",
                  }}
                  className="animate-stagger btn-micro inline-flex items-center gap-2 rounded-full border ps-1.5 pe-3.5 py-1 text-xs font-bold cursor-pointer"
                >
                  <img
                    src={getCategoryAsset(cat, selectedType)}
                    alt={cat}
                    className="h-6 w-6 rounded-full object-cover border border-white/40"
                  />
                  <span>{cat}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Restaurant-only Cuisine & Food Category Chips */}
        {!isPharmacy && (categoriesByType.cuisines.length > 0 || categoriesByType.foodCategories.length > 0) && (
          <div
            className="pt-3 border-t flex flex-wrap items-center gap-x-6 gap-y-2.5"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            {categoriesByType.cuisines.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold uppercase me-1" style={{ color: "var(--text-muted)" }}>
                  Cuisine:
                </span>
                {categoriesByType.cuisines.map((c) => {
                  const active = selectedCuisine === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setSelectedCuisine(active ? "" : c)}
                      style={{
                        backgroundColor: active ? "var(--honey)" : "var(--bg-card)",
                        borderColor: active ? "var(--honey)" : "var(--border-color)",
                        color: active ? "#2B2118" : "var(--text-primary)",
                      }}
                      className="btn-micro rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer"
                    >
                      {c}
                    </button>
                  );
                })}
              </div>
            )}

            {categoriesByType.foodCategories.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold uppercase me-1" style={{ color: "var(--text-muted)" }}>
                  Style:
                </span>
                {categoriesByType.foodCategories.map((fc) => {
                  const active = selectedFoodCat === fc;
                  return (
                    <button
                      key={fc}
                      type="button"
                      onClick={() => setSelectedFoodCat(active ? "" : fc)}
                      style={{
                        backgroundColor: active ? "var(--primary-soft)" : "var(--bg-card)",
                        borderColor: active ? "var(--primary)" : "var(--border-color)",
                        color: active ? "var(--primary-text-on-soft)" : "var(--text-primary)",
                      }}
                      className="btn-micro rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer"
                    >
                      {fc}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Businesses Grid */}
      <div className={fetching ? "opacity-65 transition-opacity" : "transition-opacity"}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-extrabold flex items-center gap-2">
            <span>{isPharmacy ? t("pharmacies") : t("restaurants")}</span>
            <span
              className="rounded-full px-2.5 py-0.5 text-xs font-bold"
              style={{ backgroundColor: activeSoft, color: activeTextOnSoft }}
            >
              {businesses.length}
            </span>
          </h2>
          {selectedCategory && (
            <span className="text-xs font-semibold" style={{ color: "var(--text-muted)" }}>
              Category: <strong>{selectedCategory}</strong>
            </span>
          )}
        </div>

        {businesses.length === 0 ? (
          <EmptyState
            image={isPharmacy ? ASSETS.loading.medicine : ASSETS.loading.bowl}
            title={`No matching active ${isPharmacy ? "pharmacies" : "restaurants"} found`}
            description={
              debouncedSearch
                ? `Name search returns active ${isPharmacy ? "pharmacies" : "restaurants"} inside your active zone (${profile?.active_zone || "none"}). Try another keyword or browse by category.`
                : `No active ${isPharmacy ? "pharmacies" : "restaurants"} match the current filter. Try clearing your filter or switching your active address.`
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {businesses.map((b, idx) => {
              const isFav = favBizIds.includes(b.business_id);
              const hoursLabel = formatOperatingHours(b.opening_hour, b.closing_hour, lang);
              const thumb = isPharmacy
                ? ASSETS.businessType.Pharmacy
                : getCategoryAsset(b.food_category || b.cuisine_type || b.business_name, "Restaurant");

              return (
                <Card
                  key={b.business_id}
                  style={{ animationDelay: `${idx * 50}ms` }}
                  className={`animate-stagger flex flex-col justify-between overflow-hidden ${
                    isPharmacy ? "biz-card-pharmacy" : "biz-card"
                  }`}
                >
                  <div>
                    {/* Visual Header Strip */}
                    <div className="relative h-32 w-full overflow-hidden border-b" style={{ borderColor: "var(--border-subtle)" }}>
                      <img
                        src={thumb}
                        alt={b.business_name}
                        className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />

                      {/* Open Now / Open 24h / Closed badge */}
                      <div className="absolute top-2.5 start-2.5 flex items-center gap-1.5">
                        {b.is_open_now !== undefined && (
                          <StatusBadge
                            status={
                              b.is_open_now
                                ? hoursLabel.includes("24")
                                  ? t("open24h")
                                  : t("openNow")
                                : t("closedNow")
                            }
                          />
                        )}
                        {isPharmacy && <StatusBadge status="Pharmacy" />}
                      </div>

                      {/* Animated Heart Favorite Button */}
                      <button
                        type="button"
                        onClick={() => toggleFavBusiness(b.business_id)}
                        className={`absolute top-2.5 end-2.5 rounded-full bg-white/90 p-2 shadow-sm cursor-pointer transition-transform hover:scale-110 ${
                          poppedHeartId === b.business_id ? "animate-heart-pop" : ""
                        }`}
                        aria-label="Toggle favorite business"
                      >
                        <Heart
                          className="h-4 w-4 transition-colors"
                          style={{
                            fill: isFav ? "#C4572F" : "transparent",
                            color: isFav ? "#C4572F" : "#6C5D4F",
                          }}
                        />
                      </button>

                      {/* Business Name on Banner */}
                      <div className="absolute bottom-2.5 inset-x-3">
                        <h3 className="text-base font-extrabold text-white drop-shadow-xs truncate">
                          <HighlightMatch text={b.business_name} query={debouncedSearch} />
                        </h3>
                        <p className="text-[11px] text-white/85 truncate">
                          {isPharmacy
                            ? `${b.pharmacy_type || "Retail"} Pharmacy`
                            : [b.cuisine_type, b.food_category].filter(Boolean).join(" · ") || "Restaurant"}{" "}
                          · {b.zone_name || profile?.active_zone}
                        </p>
                      </div>
                    </div>

                    {/* Metadata Badges */}
                    <div className="p-4 space-y-2.5">
                      {b.description && (
                        <p className="text-xs line-clamp-2" style={{ color: "var(--text-muted)" }}>
                          {b.description}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        {b.same_zone ? (
                          <span
                            className="rounded-full border px-2.5 py-0.5 font-bold"
                            style={{
                              backgroundColor: activeSoft,
                              borderColor: activeBorder,
                              color: activeTextOnSoft,
                            }}
                          >
                            {t("deliversToZone")}
                          </span>
                        ) : (
                          <span
                            className="rounded-full border px-2.5 py-0.5 font-bold"
                            style={{
                              backgroundColor: "var(--honey-soft)",
                              borderColor: "var(--honey-border)",
                              color: "var(--honey-text)",
                            }}
                          >
                            {t("otherZone")} ({b.zone_name})
                          </span>
                        )}

                        {b.avg_rating !== null && b.avg_rating !== undefined ? (
                          <span className="inline-flex items-center gap-1 font-bold" style={{ color: "var(--honey-text)" }}>
                            <Star
                              className="h-3.5 w-3.5"
                              style={{ fill: "var(--honey)", color: "var(--honey)" }}
                            />
                            {b.avg_rating.toFixed(1)} ({formatReviews(b.ratings_count ?? 0, lang)})
                          </span>
                        ) : (
                          <span style={{ color: "var(--text-muted)" }}>New</span>
                        )}
                      </div>

                      <div className="flex items-center justify-between text-xs pt-1" style={{ color: "var(--text-muted)" }}>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {b.expected_delivery_time
                            ? `~${b.expected_delivery_time} min`
                            : b.zone_avg_delivery_time
                            ? `~${b.zone_avg_delivery_time} min zone avg`
                            : hoursLabel}
                        </span>
                        <span className="font-semibold">{hoursLabel}</span>
                      </div>
                    </div>
                  </div>

                  <div className="px-4 pb-4 pt-2 border-t" style={{ borderColor: "var(--border-subtle)" }}>
                    <Link href={`/customer/business/${b.business_id}`}>
                      <Button
                        className="w-full"
                        size="sm"
                        variant={isPharmacy ? "pharmacy" : "primary"}
                      >
                        <Store className="h-3.5 w-3.5" />
                        {isPharmacy ? t("openPharmacy") : t("openMenu")}
                      </Button>
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Recommended For You Carousel (Recommended_Products - Req 3.6b) */}
      {recommended.length > 0 && (
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold flex items-center gap-2">
                <Sparkles className="h-4 w-4" style={{ color: "var(--honey)" }} />
                {t("recommendedForYou")}
              </h2>
              <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                Personalized picks in {profile?.active_zone || "your zone"} based on categories you love.
              </p>
            </div>
            <Link
              href="/customer/favorites"
              className="text-xs font-bold hover:underline"
              style={{ color: "var(--primary)" }}
            >
              View all
            </Link>
          </div>

          <div className="flex gap-3.5 overflow-x-auto pb-2 snap-x">
            {recommended.map((p) => (
              <div
                key={p.product_id}
                className="snap-start min-w-[230px] max-w-[250px] shrink-0 rounded-2xl border p-3.5 flex flex-col justify-between gap-3 transition-transform hover:-translate-y-0.5"
                style={{
                  backgroundColor: "var(--bg-soft)",
                  borderColor: "var(--border-color)",
                }}
              >
                <div className="flex items-start gap-3">
                  <img
                    src={getCategoryAsset(p.category)}
                    alt={p.product_name}
                    className="h-12 w-12 shrink-0 rounded-xl object-cover border"
                    style={{ borderColor: "var(--border-color)" }}
                  />
                  <div className="min-w-0">
                    <span
                      className="rounded-md px-1.5 py-0.5 text-[10px] font-bold"
                      style={{
                        backgroundColor: "var(--honey-soft)",
                        color: "var(--honey-text)",
                      }}
                    >
                      {p.category}
                    </span>
                    <p className="mt-1 text-sm font-bold truncate">{p.product_name}</p>
                    <p className="text-[11px] truncate" style={{ color: "var(--text-muted)" }}>
                      {p.business_name}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2 border-t" style={{ borderColor: "var(--border-subtle)" }}>
                  <span className="text-sm font-extrabold" style={{ color: "var(--primary)" }}>
                    {p.final_price.toFixed(2)} EGP
                  </span>
                  <Button size="sm" onClick={() => quickAddRecommended(p.product_id)}>
                    <Plus className="h-3.5 w-3.5" /> Add
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

export default function CustomerHomePage() {
  return <RoleGuard allowedRole="Customer">{() => <CustomerHomeContent />}</RoleGuard>;
}
