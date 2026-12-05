"use client";

/**
 * Partner Products & Promotions Manager (Requirement 3.4c)
 * Fully localized in English & polished Egyptian Arabic (RTL).
 */

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Download, Edit2, Package, Percent, Plus, Power } from "lucide-react";
import { RoleGuard } from "@/components/layout/RoleGuard";
import { api } from "@/lib/apiClient";
import { AlertBanner, useFeedback } from "@/components/ui/FeedbackBanner";
import {
  Button,
  Card,
  CardHeader,
  EmptyState,
  LoadingState,
  Modal,
  PageHeader,
  StatusBadge,
} from "@/components/ui/Primitives";
import { useThemeLang } from "@/components/providers/ThemeLanguageProvider";
import { getCategoryAsset } from "@/lib/assetMap";
import { exportRowsToCsv } from "@/lib/formatters";
import type { PartnerBusiness, PartnerProduct } from "@/types/database";

function PartnerProductsContent() {
  const { notifyResult, showError } = useFeedback();
  const { L, tStatus, tCategory, egp } = useThemeLang();

  const [business, setBusiness] = useState<PartnerBusiness | null>(null);
  const [products, setProducts] = useState<PartnerProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<PartnerProduct | null>(null);
  const [pName, setPName] = useState("");
  const [pDesc, setPDesc] = useState("");
  const [pCat, setPCat] = useState("");
  const [pPrice, setPPrice] = useState("");
  const [pAvailable, setPAvailable] = useState(true);

  const [promoTarget, setPromoTarget] = useState<PartnerProduct | null>(null);
  const [promoDiscount, setPromoDiscount] = useState("");

  const loadData = useCallback(async () => {
    const res = await api.get<{ business: PartnerBusiness | null; products: PartnerProduct[] }>(
      "/api/partner/products"
    );
    if (res.ok && res.data) {
      setBusiness(res.data.business);
      setProducts(res.data.products);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function openAddModal() {
    setEditingProduct(null);
    setPName("");
    setPDesc("");
    setPCat("");
    setPPrice("");
    setPAvailable(true);
    setProductModalOpen(true);
  }

  function openEditModal(p: PartnerProduct) {
    setEditingProduct(p);
    setPName(p.product_name);
    setPDesc(p.description || "");
    setPCat(p.category);
    setPPrice(String(p.price));
    setPAvailable(p.is_available);
    setProductModalOpen(true);
  }

  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    const numPrice = Number(pPrice);
    if (!pName.trim() || !pCat.trim() || Number.isNaN(numPrice) || numPrice <= 0) {
      showError(
        L(
          "Product name, category, and price greater than 0 are required.",
          "اسم المنتج والفئة وسعر أكبر من صفر مطلوبين."
        ),
        -1
      );
      return;
    }
    setBusy(true);
    const res = await api.post("/api/partner/products", {
      product_id: editingProduct?.product_id ?? null,
      name: pName.trim(),
      description: pDesc.trim() || null,
      category: pCat.trim(),
      price: numPrice,
      is_available: pAvailable,
    });
    setBusy(false);
    notifyResult(res);
    if (res.ok) {
      setProductModalOpen(false);
      loadData();
    }
  }

  async function handleToggle(p: PartnerProduct) {
    setBusy(true);
    const res = await api.post("/api/partner/products", {
      action: "toggle",
      product_id: p.product_id,
      is_available: !p.is_available,
    });
    setBusy(false);
    notifyResult(res);
    if (res.ok) loadData();
  }

  async function handleSavePromotion(discountValue: number) {
    if (!promoTarget) return;
    if (Number.isNaN(discountValue) || discountValue < 0 || discountValue > 0.5 * promoTarget.price) {
      showError(
        L(
          `Discount must be between 0 and ${(0.5 * promoTarget.price).toFixed(2)} EGP (50% of price).`,
          `قيمة الخصم لازم تكون بين 0 و ${(0.5 * promoTarget.price).toFixed(2)} ${egp} (بحد أقصى 50% من السعر).`
        ),
        -1
      );
      return;
    }
    setBusy(true);
    const res = await api.post("/api/partner/products", {
      action: "promotion",
      product_id: promoTarget.product_id,
      discount_amount: discountValue,
    });
    setBusy(false);
    notifyResult(res);
    if (res.ok) {
      setPromoTarget(null);
      loadData();
    }
  }

  if (loading) {
    return <LoadingState label={L("Loading your product catalog...", "بنحمّل قائمة منتجاتك...")} />;
  }

  if (!business) {
    return (
      <EmptyState
        icon={<Package className="h-8 w-8" />}
        title={L("Register a business first", "سجّل متجرك الأول")}
        description={L("You need a registered business before adding products.", "لازم يكون عندك متجر مسجّل قبل ما تضيف منتجات.")}
        action={
          <Link href="/partner">
            <Button>{L("Go to My Business", "روح لصفحة متجري")}</Button>
          </Link>
        }
      />
    );
  }

  const isPharmacy = business.business_type === "Pharmacy";

  return (
    <div className="space-y-6">
      <PageHeader
        title={L("Products & Promotions", "المنتجات والعروض")}
        description={L(
          `Manage items for ${business.business_name} (${business.status}).`,
          `أدر منتجات وعروض ${business.business_name} (${tStatus(business.status)}).`
        )}
        actions={
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                exportRowsToCsv(
                  `${business.business_name}-products.csv`,
                  ["Product", "Category", "Base Price", "Discount", "Final Price", "Available"],
                  products.map((p) => [
                    p.product_name,
                    p.category,
                    p.price.toFixed(2),
                    p.discount_amount.toFixed(2),
                    p.final_price.toFixed(2),
                    p.is_available ? "Yes" : "No",
                  ])
                )
              }
            >
              <Download className="h-3.5 w-3.5" /> CSV
            </Button>
            <Button
              onClick={openAddModal}
              variant={isPharmacy ? "pharmacy" : "primary"}
              disabled={business.status === "Suspended"}
            >
              <Plus className="h-4 w-4" /> {L("Add Product", "إضافة منتج")}
            </Button>
          </div>
        }
      />

      {business.status === "Suspended" && (
        <AlertBanner
          variant="warning"
          title={L("Business Suspended", "المتجر موقوف حالياً")}
          message={L(
            "You cannot add, edit, or activate products while your business is suspended.",
            "مش هتقدر تضيف أو تعدّل أو تفعل منتجات طول ما المتجر موقوف."
          )}
        />
      )}

      <Card>
        <CardHeader
          title={L(`Product Catalog (${products.length})`, `قائمة المنتجات (${products.length})`)}
          subtitle={L(
            "Toggle availability or set discounts up to 50% of the product price.",
            "فعّل أو أوقف توفر أي منتج، أو اعمل خصم لحد 50% من سعره."
          )}
        />
        <div className="p-5">
          {products.length === 0 ? (
            <EmptyState
              title={L("No products added yet", "لسه مفيش منتجات مضافة")}
              description={L(
                "Add your first product so customers can discover and order from your business.",
                "ضيف أول منتج عشان العملاء يقدروا يشوفوه ويطلبوه من متجرك."
              )}
              action={<Button onClick={openAddModal}>{L("Add First Product", "أضف أول منتج")}</Button>}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start text-sm">
                <thead className="border-b text-xs font-bold" style={{ borderColor: "var(--border-color)", color: "var(--text-muted)" }}>
                  <tr>
                    <th className="pb-3 pe-4 text-start">{L("Product", "المنتج")}</th>
                    <th className="pb-3 pe-4 text-start">{L("Category", "الفئة")}</th>
                    <th className="pb-3 pe-4 text-start">{L("Base Price", "السعر الأساسي")}</th>
                    <th className="pb-3 pe-4 text-start">{L("Discount", "الخصم")}</th>
                    <th className="pb-3 pe-4 text-start">{L("Final Price", "السعر النهائي")}</th>
                    <th className="pb-3 pe-4 text-start">{L("Status", "الحالة")}</th>
                    <th className="pb-3 text-end">{L("Actions", "إجراءات")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: "var(--border-subtle)" }}>
                  {products.map((p) => (
                    <tr key={p.product_id}>
                      <td className="py-3 pe-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={getCategoryAsset(p.category, business.business_type)}
                            alt={p.product_name}
                            className="h-10 w-10 rounded-xl object-cover border shrink-0"
                            style={{ borderColor: "var(--border-color)" }}
                          />
                          <div>
                            <div className="font-bold">{p.product_name}</div>
                            {p.description && (
                              <div className="text-xs" style={{ color: "var(--text-muted)" }}>
                                {p.description}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 pe-4" style={{ color: "var(--text-muted)" }}>
                        {tCategory(p.category)}
                      </td>
                      <td className="py-3 pe-4">{p.price.toFixed(2)} {egp}</td>
                      <td className="py-3 pe-4">
                        {p.discount_amount > 0 ? (
                          <span className="font-bold" style={{ color: "var(--honey-text)" }}>
                            -{p.discount_amount.toFixed(2)} {egp}
                          </span>
                        ) : (
                          <span style={{ color: "var(--text-muted)" }}>{L("None", "بدون خصم")}</span>
                        )}
                      </td>
                      <td
                        className="py-3 pe-4 font-extrabold"
                        style={{ color: isPharmacy ? "var(--pharmacy)" : "var(--primary)" }}
                      >
                        {p.final_price.toFixed(2)} {egp}
                      </td>
                      <td className="py-3 pe-4">
                        <StatusBadge status={p.is_available ? "Available" : "Unavailable"} />
                      </td>
                      <td className="py-3 text-end">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          <Button size="sm" variant="outline" onClick={() => openEditModal(p)}>
                            <Edit2 className="h-3.5 w-3.5" /> {L("Edit", "تعديل")}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setPromoTarget(p);
                              setPromoDiscount(String(p.discount_amount));
                            }}
                          >
                            <Percent className="h-3.5 w-3.5" /> {L("Promo", "خصم")}
                          </Button>
                          <Button
                            size="sm"
                            variant={p.is_available ? "ghost" : isPharmacy ? "pharmacy" : "primary"}
                            loading={busy}
                            onClick={() => handleToggle(p)}
                          >
                            <Power className="h-3.5 w-3.5" />
                            {p.is_available ? L("Deactivate", "إيقاف") : L("Reactivate", "تفعيل")}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Card>

      {/* Add / Edit Product Modal */}
      <Modal
        open={productModalOpen}
        onClose={() => setProductModalOpen(false)}
        title={
          editingProduct
            ? L(`Edit "${editingProduct.product_name}"`, `تعديل "${editingProduct.product_name}"`)
            : L("Add New Product", "إضافة منتج جديد")
        }
      >
        <form onSubmit={handleSaveProduct} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
              {L("Product Name *", "اسم المنتج *")}
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={pName}
              onChange={(e) => setPName(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
              {L("Description", "الوصف")}
            </label>
            <input
              type="text"
              maxLength={255}
              value={pDesc}
              onChange={(e) => setPDesc(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-sm"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                {L("Category *", "الفئة *")}
              </label>
              <input
                type="text"
                required
                maxLength={50}
                placeholder={
                  isPharmacy
                    ? L("e.g. Painkillers, Vitamins, Hygiene", "مثال: Painkillers, Vitamins")
                    : L("e.g. Main Dishes, Pizza, Desserts", "مثال: Main Dishes, Pizza, Desserts")
                }
                value={pCat}
                onChange={(e) => setPCat(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                {L("Price (EGP) *", `السعر (${egp}) *`)}
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={pPrice}
                onChange={(e) => setPPrice(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-sm"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={pAvailable}
              onChange={(e) => setPAvailable(e.target.checked)}
              className="h-4 w-4 rounded"
            />
            {L("Product is available for ordering", "المنتج متاح للطلب دلوقتي")}
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setProductModalOpen(false)}>
              {L("Cancel", "إلغاء")}
            </Button>
            <Button type="submit" loading={busy}>
              {L("Save Product", "حفظ المنتج")}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Promotion Modal */}
      <Modal
        open={Boolean(promoTarget)}
        onClose={() => setPromoTarget(null)}
        title={L(`Promotion for "${promoTarget?.product_name}"`, `خصم على "${promoTarget?.product_name}"`)}
      >
        {promoTarget && (
          <div className="space-y-4">
            <p className="text-sm" style={{ color: "var(--text-muted)" }}>
              {L("Base price:", "السعر الأساسي:")}{" "}
              <strong>
                {promoTarget.price.toFixed(2)} {egp}
              </strong>
              . {L("Maximum allowed discount (50%):", "أقصى خصم مسموح (50%):")}{" "}
              <strong>
                {(promoTarget.price * 0.5).toFixed(2)} {egp}
              </strong>
              .
            </p>
            <div>
              <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                {L("Discount Amount (EGP)", `قيمة الخصم (${egp})`)}
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={promoDiscount}
                onChange={(e) => setPromoDiscount(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-sm"
              />
            </div>
            <div className="flex flex-wrap justify-between gap-2 pt-2">
              <Button type="button" variant="outline" loading={busy} onClick={() => handleSavePromotion(0)}>
                {L("Remove Discount (0 EGP)", `إلغاء الخصم (0 ${egp})`)}
              </Button>
              <div className="flex gap-2">
                <Button type="button" variant="ghost" onClick={() => setPromoTarget(null)}>
                  {L("Cancel", "إلغاء")}
                </Button>
                <Button type="button" loading={busy} onClick={() => handleSavePromotion(Number(promoDiscount))}>
                  {L("Apply Discount", "تطبيق الخصم")}
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default function PartnerProductsPage() {
  return <RoleGuard allowedRole="Partner">{() => <PartnerProductsContent />}</RoleGuard>;
}
