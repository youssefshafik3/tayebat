"use client";

/**
 * Customer Account: Addresses, Masked Branded Cards, Wallet & Vouchers (3.5b & 3.5c)
 * Fully localized in English & polished Egyptian Arabic (RTL).
 */

import React, { useCallback, useEffect, useState } from "react";
import { Check, CreditCard, Edit2, LocateFixed, MapPin, Plus, Ticket, Trash2, Wallet } from "lucide-react";
import { RoleGuard } from "@/components/layout/RoleGuard";
import { api } from "@/lib/apiClient";
import { useFeedback } from "@/components/ui/FeedbackBanner";
import {
  AnimatedCounter,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  EmptyState,
  LoadingState,
  Modal,
  PageHeader,
  StatusBadge,
} from "@/components/ui/Primitives";
import { useThemeLang } from "@/components/providers/ThemeLanguageProvider";
import { ASSETS } from "@/lib/assetMap";
import type {
  CustomerAddress,
  CustomerCard,
  CustomerProfile,
  CustomerVoucher,
  Zone,
} from "@/types/database";

const CAIRO_ZONE_COORDS: Record<string, { lat: number; lng: number }> = {
  maadi: { lat: 29.9602, lng: 31.2569 },
  zamalek: { lat: 30.0609, lng: 31.2197 },
  "new cairo": { lat: 30.0074, lng: 31.4913 },
  heliopolis: { lat: 30.0866, lng: 31.3225 },
  "sheikh zayed": { lat: 30.0181, lng: 30.9718 },
  "6th of october": { lat: 29.9285, lng: 30.9188 },
  dokki: { lat: 30.0385, lng: 31.2119 },
  "nasr city": { lat: 30.0511, lng: 31.3656 },
};

function findNearestZone(lat: number, lng: number, zones: Zone[]): Zone | null {
  if (zones.length === 0) return null;
  let best: Zone | null = null;
  let bestDist = Number.POSITIVE_INFINITY;
  for (const z of zones) {
    const ref = CAIRO_ZONE_COORDS[z.zone_name.trim().toLowerCase()];
    if (!ref) continue;
    const dist = Math.hypot(lat - ref.lat, lng - ref.lng);
    if (dist < bestDist) {
      bestDist = dist;
      best = z;
    }
  }
  return best ?? zones[0];
}

function CustomerAccountContent() {
  const { notifyResult, showError, showSuccess } = useFeedback();
  const { L, lang, egp } = useThemeLang();

  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [cards, setCards] = useState<CustomerCard[]>([]);
  const [vouchers, setVouchers] = useState<CustomerVoucher[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [addrInputMode, setAddrInputMode] = useState<"new" | "current">("new");
  const [locating, setLocating] = useState(false);
  const [detectedCoords, setDetectedCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [newAddrDesc, setNewAddrDesc] = useState("");
  const [newAddrZoneId, setNewAddrZoneId] = useState("");

  const [editAddr, setEditAddr] = useState<CustomerAddress | null>(null);
  const [editDesc, setEditDesc] = useState("");
  const [editZoneId, setEditZoneId] = useState("");
  const [deleteAddr, setDeleteAddr] = useState<CustomerAddress | null>(null);

  const [cardNo, setCardNo] = useState("");
  const [cardHolder, setCardHolder] = useState("");
  const [cardExpiry, setCardExpiry] = useState("2030-12-31");

  const loadData = useCallback(async () => {
    const [addrRes, cardRes, cartRes] = await Promise.all([
      api.get<{ addresses: CustomerAddress[]; zones: Zone[] }>("/api/customer/addresses"),
      api.get<CustomerCard[]>("/api/customer/cards"),
      api.get<{ profile: CustomerProfile | null; vouchers: CustomerVoucher[] }>("/api/customer/cart"),
    ]);

    if (addrRes.ok && addrRes.data) {
      setAddresses(addrRes.data.addresses);
      setZones(addrRes.data.zones);
      if (addrRes.data.zones.length > 0 && !newAddrZoneId) {
        setNewAddrZoneId(String(addrRes.data.zones[0].zone_id));
      }
    }
    if (cardRes.ok && cardRes.data) setCards(cardRes.data);
    if (cartRes.ok && cartRes.data) {
      setProfile(cartRes.data.profile);
      setVouchers(cartRes.data.vouchers);
    }
    setLoading(false);
  }, [newAddrZoneId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function handleDetectCurrentLocation() {
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      showError(
        L(
          "Your browser does not support location detection. Please enter your address manually.",
          "المتصفح مش بيدعم تحديد الموقع تلقائياً. اكتب عنوانك يدوي من فضلك."
        ),
        -1
      );
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(5));
        const lng = Number(pos.coords.longitude.toFixed(5));
        setDetectedCoords({ lat, lng });

        const nearest = findNearestZone(lat, lng, zones);
        if (nearest) {
          setNewAddrZoneId(String(nearest.zone_id));
        }

        let resolvedLabel = "";
        try {
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), 4000);
          const resp = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=${lang}`,
            { signal: ctrl.signal }
          );
          clearTimeout(timer);
          if (resp.ok) {
            const data = await resp.json();
            const addr = data?.address;
            const parts = [
              addr?.road || addr?.neighbourhood || addr?.suburb,
              addr?.house_number,
              addr?.city_district || addr?.city || addr?.town,
            ].filter(Boolean);
            if (parts.length > 0) {
              resolvedLabel = parts.join(", ").slice(0, 140);
            }
          }
        } catch {
          // Graceful fallback if offline or geocoder unavailable
        }

        const fallbackLabel = L(
          `Current Location${nearest ? ` — ${nearest.zone_name}` : ""} (${lat}, ${lng})`,
          `موقعي الحالي${nearest ? ` — ${nearest.zone_name}` : ""} (${lat}, ${lng})`
        );
        setNewAddrDesc(resolvedLabel || fallbackLabel);
        setLocating(false);
        showSuccess(
          L(
            "Current location detected! Review the details and click Save Address.",
            "تم تحديد موقعك الحالي بنجاح! راجع التفاصيل واضغط حفظ العنوان."
          )
        );
      },
      () => {
        setLocating(false);
        showError(
          L(
            "Location permission was denied or unavailable. Enable location access or type your address manually.",
            "ما قدرناش نوصل لموقعك الحالي. فعّل صلاحية الموقع في المتصفح أو اكتب العنوان يدوي."
          ),
          -1
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  async function handleAddAddress(e: React.FormEvent) {
    e.preventDefault();
    if (!newAddrDesc.trim() || !newAddrZoneId) {
      showError(
        L("Enter an address description and choose a delivery zone.", "اكتب تفاصيل العنوان واختار منطقة التوصيل."),
        -1
      );
      return;
    }
    setBusy(true);
    const res = await api.post("/api/customer/addresses", {
      description: newAddrDesc.trim(),
      zone_id: Number(newAddrZoneId),
    });
    setBusy(false);
    notifyResult(res);
    if (res.ok) {
      setNewAddrDesc("");
      setDetectedCoords(null);
      loadData();
    }
  }

  async function handleSetActive(addressId: number) {
    setBusy(true);
    const res = await api.post("/api/customer/addresses", {
      action: "set_active",
      address_id: addressId,
    });
    setBusy(false);
    notifyResult(res);
    if (res.ok) loadData();
  }

  async function handleUpdateAddress(e: React.FormEvent) {
    e.preventDefault();
    if (!editAddr || !editDesc.trim()) {
      showError(L("Enter an address description.", "اكتب وصف العنوان من فضلك."), -1);
      return;
    }
    setBusy(true);
    const res = await api.post("/api/customer/addresses", {
      action: "Update",
      address_id: editAddr.address_id,
      description: editDesc.trim(),
      zone_id: Number(editZoneId),
    });
    setBusy(false);
    notifyResult(res);
    if (res.ok) {
      setEditAddr(null);
      loadData();
    }
  }

  async function handleDeleteAddress() {
    if (!deleteAddr) return;
    setBusy(true);
    const res = await api.post("/api/customer/addresses", {
      action: "Delete",
      address_id: deleteAddr.address_id,
    });
    setBusy(false);
    notifyResult(res);
    if (res.ok) {
      setDeleteAddr(null);
      loadData();
    }
  }

  async function handleAddCard(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = cardNo.replace(/\s+/g, "");
    if (!/^\d{16}$/.test(cleaned)) {
      showError(
        L("Card number must be exactly 16 digits (numbers only).", "رقم البطاقة لازم يكون 16 رقم بالظبط (أرقام بس)."),
        -1
      );
      return;
    }
    if (!cardHolder.trim() || !cardExpiry) {
      showError(
        L("Cardholder name and expiration date are required.", "اسم صاحب البطاقة وتاريخ الانتهاء مطلوبين."),
        -1
      );
      return;
    }
    if (cardExpiry < new Date().toISOString().slice(0, 10)) {
      showError(L("Expiration date cannot be in the past.", "تاريخ انتهاء البطاقة ماينفعش يكون قديم."), -1);
      return;
    }
    setBusy(true);
    const res = await api.post("/api/customer/cards", {
      card_no: cleaned,
      card_holder_name: cardHolder.trim(),
      expiration_date: cardExpiry,
    });
    setBusy(false);
    notifyResult(res);
    if (res.ok) {
      setCardNo("");
      setCardHolder("");
      loadData();
    }
  }

  if (loading) {
    return <LoadingState label={L("Loading your addresses and cards...", "بنجيب عناوينك وبطاقاتك...")} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={L("Addresses, Cards & Vouchers", "العناوين والبطاقات وقسائم الخصم")}
        description={L(
          "Manage your delivery locations, masked payment cards, wallet balance, and promotional vouchers.",
          "أدر عناوين التوصيل بتاعتك، وبطاقات الدفع المحفوظة، ورصيد المحفظة، وقسائم الخصم المتاحة."
        )}
        actions={
          profile && (
            <div
              className="flex items-center gap-2.5 rounded-2xl border px-4 py-2"
              style={{
                backgroundColor: "var(--honey-soft)",
                borderColor: "var(--honey-border)",
                color: "var(--honey-text)",
              }}
            >
              <Wallet className="h-4 w-4" />
              <span className="text-xs font-bold">{L("Wallet:", "المحفظة:")}</span>
              <span className="text-sm font-extrabold">
                <AnimatedCounter value={profile.wallet_balance} decimals={2} suffix={` ${egp}`} />
              </span>
            </div>
          )
        }
      />

      {/* Addresses Section */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            title={L(`My Saved Addresses (${addresses.length})`, `عناويني المحفوظة (${addresses.length})`)}
            subtitle={L(
              "Choose your active delivery address or edit/delete unused addresses.",
              "اختار عنوان التوصيل الحالي أو عدّل وامسح العناوين التانية."
            )}
          />
          <div className="p-5">
            {addresses.length === 0 ? (
              <EmptyState title={L("No addresses saved yet", "مفيش عناوين محفوظة لسه")} />
            ) : (
              <div className="divide-y" style={{ borderColor: "var(--border-subtle)" }}>
                {addresses.map((a) => (
                  <div
                    key={a.address_id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
                  >
                    <div className="flex items-start gap-3">
                      <MapPin
                        className="mt-0.5 h-5 w-5"
                        style={{ color: a.is_active ? "var(--primary)" : "var(--text-muted)" }}
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm">{a.description}</span>
                          {a.is_active && <StatusBadge status="Active" />}
                        </div>
                        <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                          {L("Zone:", "المنطقة:")} {a.zone_name}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {!a.is_active && (
                        <Button
                          size="sm"
                          variant="outline"
                          loading={busy}
                          onClick={() => handleSetActive(a.address_id)}
                        >
                          <Check className="h-3.5 w-3.5" /> {L("Set Active", "تعيين كحالي")}
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setEditAddr(a);
                          setEditDesc(a.description);
                          setEditZoneId(String(a.zone_id));
                        }}
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setDeleteAddr(a)}>
                        <Trash2 className="h-3.5 w-3.5" style={{ color: "var(--danger)" }} />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader
            title={L("Add New Address", "إضافة عنوان جديد")}
            subtitle={L(
              "Enter a new location or use your current GPS location.",
              "اكتب عنوان جديد أو استخدم موقعك الحالي مباشرة."
            )}
          />
          <form onSubmit={handleAddAddress} className="space-y-4 p-5">
            {/* Location Mode Switcher: New Location vs. Current Location */}
            <div
              className="grid grid-cols-2 rounded-xl border p-1"
              style={{
                backgroundColor: "var(--bg-soft)",
                borderColor: "var(--border-color)",
              }}
            >
              <button
                type="button"
                onClick={() => setAddrInputMode("new")}
                style={
                  addrInputMode === "new"
                    ? { backgroundColor: "var(--primary)", color: "#FFFFFF" }
                    : { color: "var(--text-muted)" }
                }
                className="flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold cursor-pointer transition-colors"
              >
                <MapPin className="h-3.5 w-3.5" />
                {L("New Location", "عنوان جديد")}
              </button>
              <button
                type="button"
                onClick={() => setAddrInputMode("current")}
                style={
                  addrInputMode === "current"
                    ? { backgroundColor: "var(--primary)", color: "#FFFFFF" }
                    : { color: "var(--text-muted)" }
                }
                className="flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold cursor-pointer transition-colors"
              >
                <LocateFixed className="h-3.5 w-3.5" />
                {L("Current Location", "موقعي الحالي")}
              </button>
            </div>

            {addrInputMode === "current" && (
              <div
                className="rounded-xl border p-3.5 space-y-2.5 animate-page-enter"
                style={{
                  backgroundColor: "var(--primary-soft)",
                  borderColor: "var(--primary)",
                }}
              >
                <p className="text-xs font-semibold" style={{ color: "var(--primary-text-on-soft)" }}>
                  {L(
                    "Detect your live GPS coordinates and match the closest delivery zone automatically.",
                    "حدّد موقعك الحالي تلقائياً وهنختارلك أقرب منطقة توصيل وتقدر تعدّل التفاصيل قبل الحفظ."
                  )}
                </p>
                <Button
                  type="button"
                  size="sm"
                  loading={locating}
                  onClick={handleDetectCurrentLocation}
                  className="w-full"
                >
                  <LocateFixed className="h-3.5 w-3.5" />
                  {locating
                    ? L("Detecting your location...", "بنحدد موقعك دلوقتي...")
                    : L("Use My Current Location", "استخدم موقعي الحالي")}
                </Button>
                {detectedCoords && (
                  <p dir="ltr" className="text-[11px] font-mono text-center opacity-80" style={{ color: "var(--primary-text-on-soft)" }}>
                    GPS: {detectedCoords.lat}, {detectedCoords.lng}
                  </p>
                )}
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                {L("Street & Building Details *", "الشارع ورقم العمارة والشقة *")}
              </label>
              <input
                type="text"
                required
                maxLength={150}
                placeholder={
                  addrInputMode === "current"
                    ? L("Click 'Use My Current Location' or edit detected address", "اضغط 'استخدم موقعي الحالي' أو عدّل العنوان")
                    : L("e.g. Street 9 Building 14, Apt 3", "مثال: شارع 9 عمارة 14، شقة 3")
                }
                value={newAddrDesc}
                onChange={(e) => setNewAddrDesc(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                {L("Delivery Zone *", "منطقة التوصيل *")}
              </label>
              <select
                value={newAddrZoneId}
                onChange={(e) => setNewAddrZoneId(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-sm"
              >
                {zones.map((z) => (
                  <option key={z.zone_id} value={z.zone_id}>
                    {z.zone_name} ({z.delivery_fee} {egp} {L("fee", "توصيل")})
                  </option>
                ))}
              </select>
            </div>
            <Button type="submit" loading={busy} className="w-full">
              <Plus className="h-4 w-4" /> {L("Save Address", "حفظ العنوان")}
            </Button>
          </form>
        </Card>
      </div>

      {/* Branded Masked Cards & Vouchers */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            title={L(`Saved Cards (${cards.length})`, `بطاقاتي المحفوظة (${cards.length})`)}
            subtitle={L(
              "Only the last 4 digits of any card number are ever shown.",
              "لأمانك، بنعرض آخر 4 أرقام بس من أي بطاقة."
            )}
          />
          <div className="p-5 space-y-5">
            {cards.length === 0 ? (
              <EmptyState title={L("No saved payment cards", "مفيش بطاقات دفع محفوظة")} />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {cards.map((c, idx) => {
                  const gradient =
                    idx % 2 === 0
                      ? "linear-gradient(135deg, #2B2118 0%, #5B6B2F 100%)"
                      : "linear-gradient(135deg, #153533 0%, #1F5F5B 100%)";
                  return (
                    <div
                      key={c.card_id}
                      style={{ background: gradient }}
                      className="relative overflow-hidden rounded-2xl p-5 text-white shadow-md transition-transform hover:-translate-y-0.5"
                    >
                      <div className="flex items-center justify-between">
                        <div className="h-7 w-10 rounded-md bg-gradient-to-br from-[#F2D78A] to-[#B4861C] opacity-90" />
                        <span className="text-[11px] font-extrabold tracking-widest uppercase text-white/85 flex items-center gap-1">
                          <CreditCard className="h-3.5 w-3.5" />
                          {L("TAYEBAT PAY", "بطاقة الطيبات")}
                        </span>
                      </div>

                      <p dir="ltr" className="mt-5 font-mono text-base tracking-[0.2em]">
                        •••• •••• •••• {c.last_four_digits}
                      </p>

                      <div className="mt-4 flex items-end justify-between text-xs">
                        <div>
                          <p className="text-[9px] uppercase tracking-wider text-white/60">
                            {L("Cardholder", "حامل البطاقة")}
                          </p>
                          <p className="font-bold text-white">{c.card_holder_name}</p>
                        </div>
                        <div className="text-end">
                          <p className="text-[9px] uppercase tracking-wider text-white/60">
                            {L("Expires", "تنتهي في")}
                          </p>
                          <p className="font-mono font-semibold text-white">{c.expiration_date}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <form
              onSubmit={handleAddCard}
              className="rounded-2xl border p-4 space-y-3"
              style={{
                backgroundColor: "var(--bg-soft)",
                borderColor: "var(--border-color)",
              }}
            >
              <p className="text-xs font-extrabold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                {L("Add a New 16-Digit Card", "إضافة بطاقة جديدة (16 رقم)")}
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold" style={{ color: "var(--text-muted)" }}>
                    {L("16-Digit Card Number *", "رقم البطاقة (16 رقم) *")}
                  </label>
                  <input
                    type="password"
                    required
                    maxLength={16}
                    placeholder={L("16 digits", "16 رقم")}
                    value={cardNo}
                    onChange={(e) => setCardNo(e.target.value)}
                    className="w-full rounded-xl border px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold" style={{ color: "var(--text-muted)" }}>
                    {L("Cardholder Name *", "الاسم على البطاقة *")}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={cardHolder}
                    onChange={(e) => setCardHolder(e.target.value)}
                    className="w-full rounded-xl border px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-end gap-3">
                <div className="flex-1 min-w-[160px]">
                  <label className="mb-1 block text-xs font-semibold" style={{ color: "var(--text-muted)" }}>
                    {L("Expiration Date *", "تاريخ الانتهاء *")}
                  </label>
                  <input
                    type="date"
                    required
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    className="w-full rounded-xl border px-3 py-2 text-sm"
                  />
                </div>
                <Button type="submit" loading={busy}>
                  <Plus className="h-4 w-4" /> {L("Save Card", "حفظ البطاقة")}
                </Button>
              </div>
            </form>
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader
            title={L(`My Available Vouchers (${vouchers.length})`, `قسائمي المتاحة (${vouchers.length})`)}
            subtitle={L("Unused vouchers eligible for checkout.", "قسائم غير مستخدمة وتقدر تطبقها وقت الدفع.")}
          />
          <div className="p-5">
            {vouchers.length === 0 ? (
              <EmptyState icon={<Ticket className="h-7 w-7" />} title={L("No available vouchers", "مفيش قسائم متاحة حالياً")} />
            ) : (
              <div className="space-y-3">
                {vouchers.map((v) => (
                  <div
                    key={v.voucher_id}
                    className="flex items-center justify-between gap-3 rounded-2xl border p-3.5"
                    style={{
                      backgroundColor: "var(--primary-soft)",
                      borderColor: "var(--primary)",
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={ASSETS.contents.voucher}
                        alt={L("Voucher", "قسيمة")}
                        className="h-10 w-10 rounded-xl object-cover border"
                        style={{ borderColor: "var(--primary)" }}
                      />
                      <div>
                        <p className="font-mono text-sm font-extrabold" style={{ color: "var(--primary-text-on-soft)" }}>
                          {v.promo_code}
                        </p>
                        <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                          {L("Expires", "سارية حتى")} {v.expiry_date}
                        </p>
                      </div>
                    </div>
                    <span
                      className="rounded-xl px-2.5 py-1 text-xs font-extrabold border"
                      style={{
                        backgroundColor: "var(--bg-card)",
                        borderColor: "var(--primary)",
                        color: "var(--primary)",
                      }}
                    >
                      {v.is_percentage
                        ? L(`${v.amount}% OFF`, `خصم ${v.amount}%`)
                        : L(`${v.amount.toFixed(0)} EGP OFF`, `خصم ${v.amount.toFixed(0)} ${egp}`)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Edit Address Modal */}
      <Modal open={Boolean(editAddr)} onClose={() => setEditAddr(null)} title={L("Edit Address", "تعديل العنوان")}>
        <form onSubmit={handleUpdateAddress} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
              {L("Address Description *", "تفاصيل العنوان *")}
            </label>
            <input
              type="text"
              required
              maxLength={150}
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
              {L("Zone *", "المنطقة *")}
            </label>
            <select
              value={editZoneId}
              onChange={(e) => setEditZoneId(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-sm"
            >
              {zones.map((z) => (
                <option key={z.zone_id} value={z.zone_id}>
                  {z.zone_name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setEditAddr(null)}>
              {L("Cancel", "إلغاء")}
            </Button>
            <Button type="submit" loading={busy}>
              {L("Save Changes", "حفظ التعديلات")}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Address ConfirmDialog */}
      <ConfirmDialog
        open={Boolean(deleteAddr)}
        onCancel={() => setDeleteAddr(null)}
        onConfirm={handleDeleteAddress}
        title={L(`Delete "${deleteAddr?.description}"?`, `حذف العنوان "${deleteAddr?.description}"؟`)}
        consequence={L(
          "This saved address will be permanently removed. If it was your active address, another saved address will become active.",
          "العنوان ده هيتحذف نهائياً. لو كان ده عنوانك الحالي، عنوان تاني محفوظ هيبقى العنوان الحالي."
        )}
        confirmLabel={L("Delete Address", "حذف العنوان")}
        loading={busy}
      />
    </div>
  );
}

export default function CustomerAccountPage() {
  return <RoleGuard allowedRole="Customer">{() => <CustomerAccountContent />}</RoleGuard>;
}
