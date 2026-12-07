"use client";

/**
 * Customer Favorites & Recommendations Page (Requirement 3.6b)
 * Fully localized in English & polished Egyptian Arabic (RTL).
 */

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Heart, Plus, ShoppingCart, Sparkles, Store } from "lucide-react";
import { RoleGuard } from "@/components/layout/RoleGuard";
import { api } from "@/lib/apiClient";
import { useFeedback } from "@/components/ui/FeedbackBanner";
import {
  Button,
  Card,
  CardHeader,
  EmptyState,
  LoadingState,
  PageHeader,
  StatusBadge,
} from "@/components/ui/Primitives";
import { useThemeLang } from "@/components/providers/ThemeLanguageProvider";
import { ASSETS, getCategoryAsset } from "@/lib/assetMap";
import type {
  BrowseBusinessItem,
  FavoriteProductRow,
  RecommendedProductRow,
} from "@/types/database";

function FavoritesContent() {
  const { notifyResult } = useFeedback();
  const { L, tCategory, egp, triggerCartBounce } = useThemeLang();

  const [favorites, setFavorites] = useState<FavoriteProductRow[]>([]);
  const [favoriteBusinesses, setFavoriteBusinesses] = useState<BrowseBusinessItem[]>([]);
  const [recommended, setRecommended] = useState<RecommendedProductRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState<number | null>(null);

  const loadData = useCallback(async () => {
    const res = await api.get<{
      favorites: FavoriteProductRow[];
      favoriteBusinesses: BrowseBusinessItem[];
      recommended: RecommendedProductRow[];
    }>("/api/customer/favorites");
    if (res.ok && res.data) {
      setFavorites(res.data.favorites);
      setFavoriteBusinesses(res.data.favoriteBusinesses);
      setRecommended(res.data.recommended);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleRemoveFavorite(itemId: number, itemType: "Business" | "Product") {
    const res = await api.post("/api/customer/favorites", {
      item_id: itemId,
      item_type: itemType,
    });
    notifyResult(res);
    if (res.ok) loadData();
  }

  async function quickAddToCart(productId: number) {
    setAddingId(productId);
    const res = await api.post("/api/customer/cart", {
      action: "add",
      product_id: productId,
      quantity: 1,
      notes: null,
    });
    setAddingId(null);
    notifyResult(res);
    if (res.ok) triggerCartBounce();
  }

  if (loading) {
    return (
      <LoadingState
        label={L("Loading your favorites and recommendations...", "بنحمّل مفضلاتك وترشيحاتك...")}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={L("Favorites & Personalized Picks", "المفضلة وترشيحات مخصوص ليك")}
        description={L(
          "Quick-order your saved items or explore recommended products in your active zone.",
          "اطلب حاجاتك المفضلة بضغطة واحدة أو استكشف منتجات مرشحة ليك في منطقتك."
        )}
        actions={
          <Link href="/customer/cart">
            <Button size="sm">
              <ShoppingCart className="h-4 w-4" /> {L("View Cart", "عرض السلة")}
            </Button>
          </Link>
        }
      />

      {/* Recommended Products */}
      <Card>
        <CardHeader
          title={L("Recommended For You", "مقترح ليك مخصوص")}
          subtitle={L(
            "Products in your active zone matching categories you enjoy that you haven't tried yet.",
            "منتجات في منطقتك من الفئات اللي بتحبها ولسه مجربتهاش."
          )}
          action={<Sparkles className="h-5 w-5" style={{ color: "var(--honey)" }} />}
        />
        <div className="p-5">
          {recommended.length === 0 ? (
            <EmptyState
              title={L("No recommendations yet", "لسه مفيش ترشيحات")}
              description={L(
                "Place an order so Tayebat can recommend new products in your favorite categories.",
                "اعمل طلب واحد عشان الطيبات يرشّحلك منتجات جديدة من ذوقك."
              )}
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {recommended.map((p, idx) => (
                <div
                  key={p.product_id}
                  style={{
                    animationDelay: `${idx * 50}ms`,
                    backgroundColor: "var(--bg-soft)",
                    borderColor: "var(--border-color)",
                  }}
                  className="animate-stagger flex flex-col justify-between rounded-2xl border p-4"
                >
                  <div className="flex items-start gap-3">
                    <img
                      src={getCategoryAsset(p.category)}
                      alt={p.product_name}
                      className="h-14 w-14 shrink-0 rounded-xl object-cover border"
                      style={{ borderColor: "var(--border-color)" }}
                    />
                    <div className="min-w-0">
                      <span
                        className="rounded-md px-2 py-0.5 text-[10px] font-bold"
                        style={{
                          backgroundColor: "var(--honey-soft)",
                          color: "var(--honey-text)",
                        }}
                      >
                        {tCategory(p.category)}
                      </span>
                      <h3 className="mt-1 font-extrabold text-sm truncate">{p.product_name}</h3>
                      <p className="text-xs truncate" style={{ color: "var(--text-muted)" }}>
                        {p.business_name}
                      </p>
                    </div>
                  </div>
                  <div
                    className="mt-4 flex items-center justify-between border-t pt-3"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    <span className="font-extrabold text-sm" style={{ color: "var(--primary)" }}>
                      {p.final_price.toFixed(2)} {egp}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        loading={addingId === p.product_id}
                        onClick={() => quickAddToCart(p.product_id)}
                      >
                        <Plus className="h-3.5 w-3.5" /> {L("Add", "أضف")}
                      </Button>
                      {p.business_id && (
                        <Link href={`/customer/business/${p.business_id}`}>
                          <Button size="sm" variant="outline">
                            {L("Menu", "المنيو")}
                          </Button>
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Favorite Products */}
        <Card>
          <CardHeader
            title={L(`Favorite Products (${favorites.length})`, `منتجاتي المفضلة (${favorites.length})`)}
          />
          <div className="p-5">
            {favorites.length === 0 ? (
              <EmptyState
                icon={<Heart className="h-7 w-7" />}
                title={L("No favorite products yet", "مفيش منتجات في المفضلة لسه")}
              />
            ) : (
              <div className="divide-y" style={{ borderColor: "var(--border-subtle)" }}>
                {favorites.map((fp) => (
                  <div
                    key={fp.product_id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div>
                      <p className="font-bold text-sm">{fp.product_name}</p>
                      <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                        {fp.business_name}
                      </p>
                      <div className="mt-1">
                        <StatusBadge status={fp.is_orderable ? "Available" : "Unavailable"} />
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {fp.is_orderable && (
                        <Button
                          size="sm"
                          loading={addingId === fp.product_id}
                          onClick={() => quickAddToCart(fp.product_id)}
                        >
                          <ShoppingCart className="h-3.5 w-3.5" /> {L("Add", "أضف")}
                        </Button>
                      )}
                      {fp.business_id && (
                        <Link href={`/customer/business/${fp.business_id}`}>
                          <Button size="sm" variant="outline">
                            {L("View", "عرض")}
                          </Button>
                        </Link>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleRemoveFavorite(fp.product_id, "Product")}
                      >
                        {L("Remove", "حذف")}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>

        {/* Favorite Businesses */}
        <Card>
          <CardHeader
            title={L(
              `Favorite Businesses (${favoriteBusinesses.length})`,
              `متاجري المفضلة (${favoriteBusinesses.length})`
            )}
          />
          <div className="p-5">
            {favoriteBusinesses.length === 0 ? (
              <EmptyState
                icon={<Store className="h-7 w-7" />}
                title={L("No favorite businesses yet", "مفيش متاجر في المفضلة لسه")}
              />
            ) : (
              <div className="divide-y" style={{ borderColor: "var(--border-subtle)" }}>
                {favoriteBusinesses.map((fb) => {
                  const isPharm = fb.business_type === "Pharmacy";
                  return (
                    <div
                      key={fb.business_id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={isPharm ? ASSETS.businessType.Pharmacy : ASSETS.businessType.Restaurant}
                          alt={fb.business_name}
                          className="h-10 w-10 rounded-xl object-cover border"
                          style={{ borderColor: isPharm ? "var(--pharmacy)" : "var(--border-color)" }}
                        />
                        <div>
                          <p className="font-bold text-sm">{fb.business_name}</p>
                          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                            {fb.zone_name}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Link href={`/customer/business/${fb.business_id}`}>
                          <Button size="sm" variant={isPharm ? "pharmacy" : "outline"}>
                            {L("Open", "دخول")}
                          </Button>
                        </Link>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleRemoveFavorite(fb.business_id, "Business")}
                        >
                          {L("Remove", "حذف")}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

export default function CustomerFavoritesPage() {
  return <RoleGuard allowedRole="Customer">{() => <FavoritesContent />}</RoleGuard>;
}
