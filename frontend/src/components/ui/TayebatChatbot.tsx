"use client";

/**
 * Tayebat Assistant — Built-in Role-Aware Bilingual Chatbot
 * ---------------------------------------------------------------------------
 * - Works 100% offline with zero external API keys (safe for grading & demos).
 * - Tailored to all 4 authenticated roles (Customer, Partner, Rider, Admin)
 *   plus Guest visitors on the Start Page.
 * - Reads live data from existing Milestone 2 API routes (never bypasses or
 *   duplicates Milestone 2 business logic).
 * - Supports English and polished Egyptian Arabic (RTL), quick-reply chips,
 *   typing indicator, and one-click navigation links.
 */

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  MessageCircle,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { api } from "@/lib/apiClient";
import { useThemeLang } from "@/components/providers/ThemeLanguageProvider";
import { ASSETS } from "@/lib/assetMap";
import type {
  ActiveDelivery,
  BrowseBusinessItem,
  BusinessFeedbackOverview,
  BusinessSalesRow,
  CartItemRow,
  CustomerOrderRow,
  CustomerProfile,
  CustomerVoucher,
  OrderReconciliationIssue,
  PartnerBusiness,
  PartnerProduct,
  PendingBusinessApproval,
  PlatformHealthSnapshot,
  RecommendedProductRow,
  RiderEarnings,
  RiderProfile,
  RiderRatingSummary,
  UserRole,
} from "@/types/database";

type ChatRole = UserRole | "Guest";

interface ChatAction {
  label: string;
  href: string;
}

interface ChatMessage {
  id: string;
  sender: "bot" | "user";
  text: string;
  actions?: ChatAction[];
}

interface QuickChip {
  id: string;
  labelEn: string;
  labelAr: string;
  promptEn: string;
  promptAr: string;
}

const QUICK_CHIPS: Record<ChatRole, QuickChip[]> = {
  Customer: [
    {
      id: "order",
      labelEn: "Where is my order?",
      labelAr: "فين طلبي؟",
      promptEn: "Where is my latest order?",
      promptAr: "فين آخر طلب ليا؟",
    },
    {
      id: "cart",
      labelEn: "My cart & total",
      labelAr: "إيه في السلة؟",
      promptEn: "What is in my cart right now?",
      promptAr: "إيه الموجود في السلة دلوقتي؟",
    },
    {
      id: "wallet",
      labelEn: "Wallet & vouchers",
      labelAr: "المحفظة والقسائم",
      promptEn: "Check my wallet balance and vouchers",
      promptAr: "رصيد المحفظة والقسائم بتاعتي كام؟",
    },
    {
      id: "restaurants",
      labelEn: "Restaurants near me",
      labelAr: "مطاعم في منطقتي",
      promptEn: "Show active restaurants in my zone",
      promptAr: "ورّيني المطاعم النشطة في منطقتي",
    },
    {
      id: "pharmacies",
      labelEn: "Pharmacies near me",
      labelAr: "صيدليات في منطقتي",
      promptEn: "Show active pharmacies in my zone",
      promptAr: "ورّيني الصيدليات النشطة في منطقتي",
    },
    {
      id: "recommend",
      labelEn: "Recommend something",
      labelAr: "اقترحلي حاجة",
      promptEn: "Recommend products for me",
      promptAr: "اقترحلي منتجات حلوة",
    },
  ],
  Partner: [
    {
      id: "biz-status",
      labelEn: "My business status",
      labelAr: "حالة متجري",
      promptEn: "What is my business status?",
      promptAr: "حالة متجري إيه دلوقتي؟",
    },
    {
      id: "biz-products",
      labelEn: "Products & promos",
      labelAr: "منتجاتي والخصومات",
      promptEn: "Summarize my products and discounts",
      promptAr: "إيه ملخص منتجاتي والخصومات؟",
    },
    {
      id: "biz-sales",
      labelEn: "Sales & ratings",
      labelAr: "مبيعاتي وتقييماتي",
      promptEn: "How are my sales and ratings?",
      promptAr: "مبيعاتي وتقييمات العملاء إيه؟",
    },
  ],
  Rider: [
    {
      id: "rider-active",
      labelEn: "Active deliveries",
      labelAr: "توصيلاتي الحالية",
      promptEn: "What are my active deliveries?",
      promptAr: "عندي توصيلات إيه دلوقتي؟",
    },
    {
      id: "rider-avail",
      labelEn: "My availability",
      labelAr: "حالة جاهزيتي",
      promptEn: "Check my rider profile and availability",
      promptAr: "حالتي متاح للتوصيل ولا لأ؟",
    },
    {
      id: "rider-earn",
      labelEn: "Earnings & rating",
      labelAr: "أرباحي وتقييمي",
      promptEn: "How much did I earn and what is my rating?",
      promptAr: "أرباحي وتقييمي كام؟",
    },
  ],
  Admin: [
    {
      id: "admin-health",
      labelEn: "Platform health",
      labelAr: "حالة المنصة النهاردة",
      promptEn: "Is the platform healthy today?",
      promptAr: "حالة المنصة النهاردة إيه وهل فيه فروقات؟",
    },
    {
      id: "admin-pending",
      labelEn: "Pending approvals",
      labelAr: "متاجر مستنية موافقة",
      promptEn: "Are there any pending business approvals?",
      promptAr: "هل فيه متاجر مستنية الموافقة؟",
    },
    {
      id: "admin-nav",
      labelEn: "Quick shortcuts",
      labelAr: "اختصارات سريعة",
      promptEn: "Show admin shortcuts and tips",
      promptAr: "ورّيني اختصارات لوحة الإدارة",
    },
  ],
  Guest: [
    {
      id: "guest-how",
      labelEn: "How Tayebat works",
      labelAr: "إزاي الطيبات بيشتغل؟",
      promptEn: "How does Tayebat work?",
      promptAr: "إزاي منصة الطيبات بتشتغل؟",
    },
    {
      id: "guest-demo",
      labelEn: "Demo accounts",
      labelAr: "حسابات تجريبية",
      promptEn: "Which demo account should I try?",
      promptAr: "أجرّب أنهي حساب تجريبي؟",
    },
    {
      id: "guest-zones",
      labelEn: "Zones & delivery fees",
      labelAr: "المناطق ورسوم التوصيل",
      promptEn: "How do delivery zones and fees work?",
      promptAr: "المناطق ورسوم التوصيل بتتحسب إزاي؟",
    },
    {
      id: "guest-partner",
      labelEn: "Join as Partner/Rider",
      labelAr: "التسجيل كشريك أو مندوب",
      promptEn: "How do I register as a Partner or Rider?",
      promptAr: "إزاي أسجّل كشريك أو مندوب؟",
    },
  ],
};

function hasAny(text: string, words: string[]): boolean {
  return words.some((w) => text.includes(w));
}

export function TayebatChatbot({
  role,
  displayName,
}: {
  role: ChatRole;
  displayName?: string;
}) {
  const { L, isAr, tStatus, egp } = useThemeLang();

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  function buildWelcome(): ChatMessage {
    const first = displayName?.split(" ")[0];
    if (role === "Customer") {
      return {
        id: "welcome",
        sender: "bot",
        text: isAr
          ? `أهلاً بيك${first ? ` يا ${first}` : ""}! أنا مساعد الطيبات. أقدر أتابعلك طلباتك، أشيكلك على السلة والمحفظة والقسائم، أو أرشّحلك مطاعم وصيدليات في منطقتك.`
          : `Hi${first ? ` ${first}` : ""}! I'm the Tayebat Assistant. Ask me about your latest order, cart, wallet & vouchers, or restaurants & pharmacies in your zone.`,
      };
    }
    if (role === "Partner") {
      return {
        id: "welcome",
        sender: "bot",
        text: isAr
          ? `أهلاً بيك${first ? ` يا ${first}` : ""}! أقدر أراجعلك حالة متجرك، ملخص منتجاتك وعروضك، ومبيعاتك وتقييمات العملاء.`
          : `Hi${first ? ` ${first}` : ""}! I can check your business approval status, summarize your products & promos, or pull up your sales & ratings.`,
      };
    }
    if (role === "Rider") {
      return {
        id: "welcome",
        sender: "bot",
        text: isAr
          ? `أهلاً بيك${first ? ` يا ${first}` : ""}! اسألني عن توصيلاتك الحالية، حالة جاهزيتك، أو أرباحك وتقييمك.`
          : `Hi${first ? ` ${first}` : ""}! Ask me about your active deliveries, availability status, or your earnings & customer rating.`,
      };
    }
    if (role === "Admin") {
      return {
        id: "welcome",
        sender: "bot",
        text: isAr
          ? `أهلاً بيك${first ? ` يا ${first}` : ""}! أقدر أجيبلك حالة المنصة النهاردة، تنبيهات مطابقة الطلبات، أو المتاجر المستنية الموافقة.`
          : `Hello${first ? ` ${first}` : ""}! I can check live platform health, order reconciliation alerts, or pending business approvals.`,
      };
    }
    return {
      id: "welcome",
      sender: "bot",
      text: isAr
        ? "أهلاً بيك في الطيبات! اسألني إزاي تسجّل، أو أنهي حساب تجريبي تجرب بيه، أو أي سؤال عن المطاعم والصيدليات والتوصيل."
        : "Welcome to Tayebat! Ask me how the platform works, which demo account to try, or any question about ordering, zones, or joining as a Partner or Rider.",
    };
  }

  useEffect(() => {
    setMessages([buildWelcome()]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, isAr]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, typing, open]);

  async function resolveBotReply(raw: string): Promise<{ text: string; actions?: ChatAction[] }> {
    const q = raw.toLowerCase().trim();

    // Greetings
    if (hasAny(q, ["hello", "hi ", "hey", "salam", "سلام", "اهلا", "أهلا", "ازيك", "إزيك", "صباح", "مساء"]) && q.length < 25) {
      return {
        text: isAr
          ? "أهلاً بيك! قولّي محتاج مساعدة في إيه أو اختار أي سؤال سريع من تحت."
          : "Hello! How can I help you today? Feel free to type a question or tap one of the quick chips below.",
      };
    }

    // ---------------- CUSTOMER INTENTS ----------------
    if (role === "Customer") {
      if (hasAny(q, ["order", "track", "eta", "deliver", "طلب", "فين", "توصيل", "وصل"])) {
        const res = await api.get<{ orders: CustomerOrderRow[] }>("/api/customer/orders");
        if (res.ok && res.data && res.data.orders.length > 0) {
          const latest = res.data.orders[0];
          return {
            text: isAr
              ? `آخر طلب ليك هو طلب رقم #${latest.order_id} (${latest.order_date}) وحالته دلوقتي «${tStatus(latest.status)}» بإجمالي ${latest.total_amount.toFixed(2)} ${egp} في منطقة ${latest.zone_name}. عندك إجمالي ${res.data.orders.length} طلبات مرتّبين بالشهر.`
              : `Your latest order is #${latest.order_id} (${latest.order_date}) — status: ${latest.status}, total ${latest.total_amount.toFixed(2)} EGP in ${latest.zone_name}. You have ${res.data.orders.length} total order(s) organized by month.`,
            actions: [{ label: L("Track My Orders", "تابع طلباتي"), href: "/customer/orders" }],
          };
        }
        return {
          text: isAr
            ? "لسه معندكش طلبات مسجّلة. تقدر تتصفح المطاعم والصيدليات وتعمل أول طلب دلوقتي!"
            : "You haven't placed any orders yet. Explore restaurants and pharmacies in your zone to place your first order!",
          actions: [{ label: L("Explore Stores", "تصفح المتاجر"), href: "/customer" }],
        };
      }

      if (hasAny(q, ["cart", "checkout", "basket", "سلة", "السلة", "سلتك", "دفع"])) {
        const res = await api.get<{
          cartId: number | null;
          items: CartItemRow[];
          breakdown: { finalTotal: number };
        }>("/api/customer/cart");
        if (res.ok && res.data) {
          const qty = res.data.items.reduce((s, i) => s + i.quantity, 0);
          if (qty === 0) {
            return {
              text: isAr
                ? "سلتك فاضية دلوقتي. ضيف منتجات من أي مطعم أو صيدلية في منطقتك (بحد أقصى 10 قطع لكل منتج)."
                : "Your active cart is currently empty. Add items from any restaurant or pharmacy in your zone (up to 10 per product).",
              actions: [{ label: L("Browse Now", "تصفح دلوقتي"), href: "/customer" }],
            };
          }
          return {
            text: isAr
              ? `عندك ${qty} قطعة في سلتك الحالية بإجمالي ${res.data.breakdown.finalTotal.toFixed(2)} ${egp} (شامل رسوم التوصيل). تقدر تطبق قسيمة خصم وتكمل الدفع من صفحة السلة.`
              : `You have ${qty} item(s) in your active cart totaling ${res.data.breakdown.finalTotal.toFixed(2)} EGP (including delivery fees). Ready to apply a voucher and check out?`,
            actions: [{ label: L("Open Cart & Checkout", "افتح السلة والدفع"), href: "/customer/cart" }],
          };
        }
      }

      if (hasAny(q, ["wallet", "voucher", "promo", "coupon", "discount", "card", "محفظة", "رصيد", "قسيم", "خصم", "كوبون", "بطاق"])) {
        const res = await api.get<{
          profile: CustomerProfile | null;
          vouchers: CustomerVoucher[];
        }>("/api/customer/cart");
        if (res.ok && res.data) {
          const bal = res.data.profile?.wallet_balance ?? 0;
          const vs = res.data.vouchers;
          const vList =
            vs.length > 0
              ? vs
                  .map((v) =>
                    v.is_percentage ? `${v.promo_code} (${v.amount}%)` : `${v.promo_code} (${v.amount} ${egp})`
                  )
                  .join(" · ")
              : L("none right now", "مفيش حالياً");
          return {
            text: isAr
              ? `رصيد محفظتك الحالي هو ${bal.toFixed(2)} ${egp}. وقسائم الخصم المتاحة ليك (${vs.length}): ${vList}.`
              : `Your wallet balance is ${bal.toFixed(2)} EGP. Available unused vouchers (${vs.length}): ${vList}.`,
            actions: [
              { label: L("Account & Cards", "حسابي والبطاقات"), href: "/customer/account" },
              { label: L("Use in Cart", "استخدمها في السلة"), href: "/customer/cart" },
            ],
          };
        }
      }

      if (hasAny(q, ["pharm", "medicine", "vitamin", "pain", "صيدل", "دوا", "أدوي", "مسكن", "فيتامين"])) {
        const res = await api.get<{
          profile: CustomerProfile | null;
          businesses: BrowseBusinessItem[];
        }>("/api/customer/browse?type=Pharmacy");
        if (res.ok && res.data) {
          const sameZone = res.data.businesses.filter((b) => b.same_zone);
          const list = sameZone.length > 0 ? sameZone : res.data.businesses;
          if (list.length === 0) {
            return {
              text: isAr
                ? "مفيش صيدليات نشطة متاحة حالياً في منطقتك."
                : "No active pharmacies are listed in your zone right now.",
            };
          }
          const names = list.map((b) => b.business_name).join("، ");
          return {
            text: isAr
              ? `الصيدليات المتاحة (${res.data.profile?.active_zone || "منطقتك"}): ${names}. اضغط تحت عشان تدخل الصيدلية مباشرة:`
              : `Active pharmacies (${res.data.profile?.active_zone || "your zone"}): ${names}. Jump right in:`,
            actions: list.slice(0, 2).map((b) => ({
              label: b.business_name,
              href: `/customer/business/${b.business_id}`,
            })),
          };
        }
      }

      if (hasAny(q, ["restaur", "food", "pizza", "koshary", "sushi", "grill", "eat", "مطعم", "مطاعم", "أكل", "اكل", "بيتزا", "كشري", "مشوي"])) {
        const res = await api.get<{
          profile: CustomerProfile | null;
          businesses: BrowseBusinessItem[];
        }>("/api/customer/browse?type=Restaurant");
        if (res.ok && res.data) {
          const sameZone = res.data.businesses.filter((b) => b.same_zone);
          const list = sameZone.length > 0 ? sameZone : res.data.businesses;
          const names = list.slice(0, 4).map((b) => b.business_name).join(" · ");
          return {
            text: isAr
              ? `المطاعم النشطة اللي بتوصّل لمنطقتك (${res.data.profile?.active_zone || ""}): ${names}. اختار مطعم من هنا أو تصفح بالفئات:`
              : `Active restaurants delivering to ${res.data.profile?.active_zone || "your zone"}: ${names}. Open a menu below:`,
            actions: list.slice(0, 2).map((b) => ({
              label: b.business_name,
              href: `/customer/business/${b.business_id}`,
            })),
          };
        }
      }

      if (hasAny(q, ["recommend", "suggest", "pick", "اقترح", "ترشيح", "رشح", "حلو"])) {
        const res = await api.get<{ recommended: RecommendedProductRow[] }>("/api/customer/browse?type=Restaurant");
        const recs = res.ok && res.data ? res.data.recommended : [];
        if (recs.length > 0) {
          const picks = recs
            .slice(0, 3)
            .map((p) => `${p.product_name} (${p.business_name} · ${p.final_price.toFixed(0)} ${egp})`)
            .join(" | ");
          return {
            text: isAr
              ? `بناءً على طلباتك السابقة، بنرشّحلك تجرب: ${picks}.`
              : `Based on your past favorites, we recommend trying: ${picks}.`,
            actions: [{ label: L("See All Picks", "شوف كل الترشيحات"), href: "/customer/favorites" }],
          };
        }
        return {
          text: isAr
            ? "جرّب تتصفح المطاعم والصيدليات في صفحتك الرئيسية — أول ما تعمل طلب، هنجهزلك ترشيحات مخصوصة لذوقك!"
            : "Explore restaurants and pharmacies on your home page — once you place an order, we'll tailor recommendations to your taste!",
          actions: [{ label: L("Explore", "تصفح"), href: "/customer" }],
        };
      }

      if (hasAny(q, ["address", "location", "gps", "zone", "عنوان", "موقع", "منطق"])) {
        return {
          text: isAr
            ? "تقدر تضيف عنوان جديد أو تستخدم «موقعي الحالي» (GPS) وتبدّل عنوان التوصيل النشط في أي وقت من صفحة حسابي."
            : "You can add a new address, use 'Current Location' (GPS) to auto-detect your zone, or switch your active delivery address anytime on your Account page.",
          actions: [{ label: L("Manage Addresses", "إدارة العناوين"), href: "/customer/account" }],
        };
      }

      if (hasAny(q, ["cancel", "refund", "الغاء", "إلغاء", "الغي", "استرد", "فلوس"])) {
        return {
          text: isAr
            ? "تقدر تلغي أي طلب طالما المندوب لسه مستلموش من المتجر. لو دافع بالبطاقة أو المحفظة، المبلغ بيرجع فوراً لمحفظتك، وقسيمة الخصم بترجعلك تاني."
            : "You can cancel any order as long as no part has been picked up by a rider yet. Card and Wallet payments are refunded straight to your wallet balance, and your voucher is restored.",
          actions: [{ label: L("Go to My Orders", "روح لطلباتي"), href: "/customer/orders" }],
        };
      }
    }

    // ---------------- PARTNER INTENTS ----------------
    if (role === "Partner") {
      if (hasAny(q, ["status", "business", "hour", "approve", "حالة", "متجر", "مواعيد", "موافق"])) {
        const res = await api.get<{ business: PartnerBusiness | null }>("/api/partner/business");
        const biz = res.ok ? res.data?.business : null;
        if (!biz) {
          return {
            text: isAr
              ? "لسه مسجّلتش متجرك على الطيبات. املا نموذج تسجيل المتجر في صفحتك الرئيسية عشان يتراجع ويتفعل."
              : "You haven't registered a business yet. Fill out the business registration form on your Partner Home page to get started.",
            actions: [{ label: L("Register Business", "سجّل متجرك"), href: "/partner" }],
          };
        }
        return {
          text: isAr
            ? `متجرك «${biz.business_name}» (${tStatus(biz.business_type)}) في منطقة ${biz.zone_name} حالته دلوقتي «${tStatus(biz.status)}»${biz.suspension_reason ? ` (سبب الإيقاف: ${biz.suspension_reason})` : ""}.`
            : `Your business "${biz.business_name}" (${biz.business_type}) in ${biz.zone_name} is currently ${biz.status}${biz.suspension_reason ? ` (reason: ${biz.suspension_reason})` : ""}.`,
          actions: [{ label: L("Business Profile", "ملف المتجر"), href: "/partner" }],
        };
      }

      if (hasAny(q, ["product", "promo", "discount", "menu", "منتج", "خصم", "عرض", "منيو"])) {
        const res = await api.get<{ products: PartnerProduct[] }>("/api/partner/products");
        const prods = res.ok && res.data ? res.data.products : [];
        const avail = prods.filter((p) => p.is_available).length;
        const discounted = prods.filter((p) => p.discount_amount > 0).length;
        return {
          text: isAr
            ? `عندك ${prods.length} منتج (${avail} متاح و${discounted} عليهم خصم). تقدر تضيف منتجات جديدة أو تعمل خصم لحد 50% من صفحة المنتجات.`
            : `You have ${prods.length} product(s) (${avail} available, ${discounted} with active discounts). You can add items or set promos up to 50% off on your Products page.`,
          actions: [{ label: L("Manage Products", "إدارة المنتجات"), href: "/partner/products" }],
        };
      }

      if (hasAny(q, ["sale", "revenue", "rating", "feedback", "review", "مبيع", "إيراد", "تقييم", "أداء"])) {
        const today = new Date().toISOString().slice(0, 10);
        const res = await api.get<{
          sales: BusinessSalesRow[];
          feedback: BusinessFeedbackOverview | null;
        }>(`/api/partner/performance?from=2026-09-01&to=${today}`);
        if (res.ok && res.data) {
          const rev = res.data.sales.reduce((s, r) => s + r.revenue_per_product, 0);
          const units = res.data.sales.reduce((s, r) => s + r.units_sold, 0);
          const avg = res.data.feedback?.avg_rating;
          return {
            text: isAr
              ? `إجمالي مبيعاتك المسجّلة: ${rev.toFixed(2)} ${egp} (${units} قطعة مباعة)، ومتوسط تقييم العملاء: ${avg !== null && avg !== undefined ? `${avg.toFixed(2)} / 5` : "لسه مفيش تقييمات"}.`
              : `Your recorded sales total ${rev.toFixed(2)} EGP (${units} units sold), with an average customer rating of ${avg !== null && avg !== undefined ? `${avg.toFixed(2)} / 5` : "no ratings yet"}.`,
            actions: [{ label: L("View Full Report", "عرض التقرير الكامل"), href: "/partner/performance" }],
          };
        }
      }
    }

    // ---------------- RIDER INTENTS ----------------
    if (role === "Rider") {
      if (hasAny(q, ["deliver", "active", "pickup", "next", "توصيل", "طلب", "حالي", "جاي"])) {
        const res = await api.get<ActiveDelivery[]>("/api/rider/deliveries");
        const dels = res.ok && res.data ? res.data : [];
        if (dels.length === 0) {
          return {
            text: isAr
              ? "معندكش توصيلات نشطة دلوقتي. اتأكد إن حالتك «متاح» عشان الطلبات الجديدة في منطقتك توصلك."
              : "You have no active deliveries right now. Make sure your availability is set to Available so zone orders can be assigned to you.",
            actions: [{ label: L("Active Deliveries", "التوصيلات الحالية"), href: "/rider" }],
          };
        }
        const summary = dels
          .slice(0, 2)
          .map((d) => `#${d.order_id} (${d.business_name} → ${d.customer_name} · ${tStatus(d.status)})`)
          .join(" | ");
        return {
          text: isAr
            ? `عندك ${dels.length} توصيلة نشطة دلوقتي: ${summary}. افتح صفحة التوصيلات عشان تسجّل الاستلام أو التسليم.`
            : `You have ${dels.length} active delivery assignment(s): ${summary}. Open Active Deliveries to update their progress.`,
          actions: [{ label: L("Manage Deliveries", "إدارة التوصيلات"), href: "/rider" }],
        };
      }

      if (hasAny(q, ["avail", "online", "offline", "profile", "متاح", "جاهز", "حالت"])) {
        const res = await api.get<RiderProfile>("/api/rider/profile");
        if (res.ok && res.data) {
          return {
            text: isAr
              ? `حالتك دلوقتي «${res.data.is_available ? "متاح للتوصيل" : "غير متاح"}» في منطقة ${res.data.zone_name}. تقدر تغيّرها في أي وقت بضغطة واحدة.`
              : `Your status is currently ${res.data.is_available ? "Available (Online)" : "Unavailable (Offline)"} in ${res.data.zone_name}.`,
            actions: [{ label: L("Rider Home", "صفحة المندوب"), href: "/rider" }],
          };
        }
      }

      if (hasAny(q, ["earn", "money", "rating", "speed", "أرباح", "ارباح", "كسب", "تقييم", "سرع"])) {
        const today = new Date().toISOString().slice(0, 10);
        const res = await api.get<{
          earnings: RiderEarnings;
          ratingSummary: RiderRatingSummary;
        }>(`/api/rider/performance?from=2026-09-01&to=${today}`);
        if (res.ok && res.data) {
          const earn = res.data.earnings;
          const rt = res.data.ratingSummary;
          return {
            text: isAr
              ? `أرباحك (80% من رسوم التوصيل): ${earn.total_earnings.toFixed(2)} ${egp} من ${earn.completed_deliveries} توصيلة مكتملة. ومتوسط تقييمك: ${rt.avg_rating !== null ? `${rt.avg_rating.toFixed(2)} / 5` : "لسه مفيش تقييمات"}.`
              : `Your earnings (80% of fees): ${earn.total_earnings.toFixed(2)} EGP across ${earn.completed_deliveries} completed delivery(ies). Average rating: ${rt.avg_rating !== null ? `${rt.avg_rating.toFixed(2)} / 5` : "no ratings yet"}.`,
            actions: [{ label: L("Earnings & History", "الأرباح والسجل"), href: "/rider/performance" }],
          };
        }
      }
    }

    // ---------------- ADMIN INTENTS ----------------
    if (role === "Admin") {
      if (hasAny(q, ["health", "reconcil", "mismatch", "today", "healthy", "حالة", "منصة", "مطابق", "فروق", "النهاردة"])) {
        const res = await api.get<{
          health: PlatformHealthSnapshot;
          reconciliation: OrderReconciliationIssue[];
        }>("/api/admin/dashboard");
        if (res.ok && res.data) {
          const h = res.data.health;
          const mis = res.data.reconciliation.length;
          return {
            text: isAr
              ? `حالة المنصة: ${h.active_businesses} متجر نشط، ${h.available_riders} مندوب متاح، ${h.orders_today} طلب النهاردة، و${mis === 0 ? "حسابات الطلبات متطابقة 100%" : `فيه ${mis} تحذير فرق في إجمالي الطلبات!`}.`
              : `Platform snapshot: ${h.active_businesses} active businesses, ${h.available_riders} available riders, ${h.orders_today} orders today, and ${mis === 0 ? "all order totals reconcile cleanly" : `${mis} order reconciliation mismatch(es) requiring attention!`}.`,
            actions: [{ label: L("Open Dashboard", "افتح الرئيسية"), href: "/admin" }],
          };
        }
      }

      if (hasAny(q, ["pending", "approv", "business", "suspend", "متجر", "موافق", "معلق", "إيقاف"])) {
        const res = await api.get<{ pending: PendingBusinessApproval[] }>("/api/admin/businesses");
        const list = res.ok && res.data ? res.data.pending : [];
        if (list.length === 0) {
          return {
            text: isAr
              ? "مفيش متاجر مستنية الموافقة دلوقتي — كل الطلبات اتراجعت!"
              : "All clear — there are currently no pending business applications waiting for approval.",
            actions: [{ label: L("Governance", "إدارة المتاجر"), href: "/admin/governance" }],
          };
        }
        const names = list.map((b) => `${b.business_name} (${b.zone_name})`).join("، ");
        return {
          text: isAr
            ? `فيه ${list.length} متجر مستني الموافقة: ${names}. تقدر توافق أو ترفض مباشرة من صفحة المتاجر والمديرين.`
            : `There are ${list.length} pending application(s): ${names}. Review and approve/reject them on Governance.`,
          actions: [{ label: L("Review Pending", "مراجعة الطلبات"), href: "/admin/governance" }],
        };
      }

      if (hasAny(q, ["shortcut", "jump", "zone", "insight", "revenue", "اختصار", "منطق", "تقرير", "إيراد"])) {
        return {
          text: isAr
            ? "تقدر تضغط Ctrl+K في أي وقت للانتقال السريع بين كل صفحات الإدارة، أو اختار القسم مباشرة من تحت:"
            : "Tip: press Ctrl+K anytime to jump between Admin workspaces, or open a section directly below:",
          actions: [
            { label: L("Zones & Heat Map", "المناطق والخريطة"), href: "/admin/zones" },
            { label: L("Revenue & Market", "الإيرادات والسوق"), href: "/admin/insights" },
            { label: L("Vouchers & Blacklist", "القسائم والحظر"), href: "/admin/customers" },
          ],
        };
      }
    }

    // ---------------- GUEST / GENERAL FAQ FALLBACKS ----------------
    if (hasAny(q, ["demo", "test", "account", "login", "تجريب", "حساب", "دخول"])) {
      return {
        text: isAr
          ? "تقدر تجرب فوراً بحساب العميل (ahmed.salem / Pass@017) أو المدير العام (mona.hassan / Pass@001) أو الشريك (tarek.fouad / Pass@004) أو المندوب (ali.ibrahim / Pass@012) — اضغط مرتين على أي حساب تجريبي للدخول المباشر!"
          : "Try any seeded account on the Start Page — e.g. Customer (ahmed.salem / Pass@017), Super Admin (mona.hassan / Pass@001), Partner (tarek.fouad / Pass@004), or Rider (ali.ibrahim / Pass@012). Double-click any chip to sign in instantly!",
      };
    }

    if (hasAny(q, ["zone", "fee", "deliver", "منطق", "رسوم", "توصيل"])) {
      return {
        text: isAr
          ? "الطيبات بيغطي المعادي (20 جنيه)، الزمالك (25 جنيه)، القاهرة الجديدة (30 جنيه)، ومصر الجديدة (15 جنيه) — والمدير العام يقدر يضيف مناطق جديدة في أي وقت."
          : "Tayebat currently delivers across Maadi (20 EGP), Zamalek (25 EGP), New Cairo (30 EGP), and Heliopolis (15 EGP) — and Super Admins can add new zones anytime.",
      };
    }

    if (hasAny(q, ["partner", "rider", "register", "join", "شريك", "مندوب", "تسجيل"])) {
      return {
        text: isAr
          ? "الشركاء والمندوبون يقدروا يعملوا حساب جديد من الصفحة الرئيسية. الشريك بيسجّل متجره وبعد موافقة الإدارة يبدأ يبيع، والمندوب بيفعّل حالته «متاح» وبياخد 80% من رسوم كل توصيلة مكتملة."
          : "Partners and Riders can register directly on the Start Page. Partners submit their store for admin approval, and Riders toggle Available to receive zone deliveries and earn 80% of delivery fees.",
      };
    }

    if (hasAny(q, ["how", "work", "tayebat", "إزاي", "ازاي", "طيبات", "فكرة"])) {
      return {
        text: isAr
          ? "الطيبات منصة توصيل للمطاعم والصيدليات فيها 4 بوابات مخصصة (عميل، شريك، مندوب، مدير). العميل يختار بين المطاعم والصيدليات، يجمع سلة من أكتر من مكان في منطقته، ويطبق قسائم خصم ويتابع المندوب لحظة بلحظة!"
          : "Tayebat connects local Restaurants and Pharmacies with Customers, Partners, Riders, and Admins. Customers choose between Restaurants & Pharmacies, build multi-store carts in their zone, apply vouchers, and track live ETAs!",
      };
    }

    return {
      text: isAr
        ? "سؤال جميل! جرّب تسألني عن طلباتك أو السلة أو المحفظة أو المطاعم والصيدليات أو حالة المنصة، أو اضغط على أي اختصار سريع من تحت."
        : "I'm here to help! Try tapping one of the quick suggestions below, or ask me about orders, cart, vouchers, restaurants, pharmacies, deliveries, or platform health.",
    };
  }

  async function sendQuestion(question: string) {
    const clean = question.trim();
    if (!clean || typing) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: "user",
      text: clean,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setTyping(true);

    try {
      const [reply] = await Promise.all([
        resolveBotReply(clean),
        new Promise((r) => setTimeout(r, 280)),
      ]);
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: "bot",
          text: reply.text,
          actions: reply.actions,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: "bot",
          text: L(
            "Sorry, I couldn't fetch that right now. Please try again in a moment.",
            "معلش، ما قدرتش أجيب البيانات دلوقتي. جرّب تاني بعد ثواني."
          ),
        },
      ]);
    } finally {
      setTyping(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    sendQuestion(input);
  }

  const chips = QUICK_CHIPS[role];

  return (
    <div className="no-print fixed bottom-5 end-5 z-40 flex flex-col items-end gap-3">
      {/* Chat Window */}
      {open && (
        <div
          className="animate-modal-in flex w-[min(92vw,375px)] flex-col overflow-hidden rounded-3xl border shadow-2xl"
          style={{
            backgroundColor: "var(--bg-raised)",
            borderColor: "var(--border-color)",
            maxHeight: "540px",
          }}
        >
          {/* Chat Header */}
          <div
            className="flex items-center justify-between gap-2 px-4 py-3 text-white"
            style={{ backgroundColor: "var(--primary)" }}
          >
            <div className="flex items-center gap-2.5">
              <div className="relative">
                <img
                  src={ASSETS.appLogo}
                  alt="Tayebat"
                  className="h-9 w-9 rounded-xl object-cover border border-white/40"
                />
                <span className="absolute -bottom-0.5 -end-0.5 h-2.5 w-2.5 rounded-full bg-emerald-300 ring-2 ring-white/80" />
              </div>
              <div>
                <p className="text-sm font-extrabold leading-tight flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5" />
                  {L("Tayebat Assistant", "مساعد الطيبات")}
                </p>
                <p className="text-[11px] text-white/85">
                  {L("Instant help & live account info", "مساعدة فورية ومعلومات حسابك لحظياً")}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setMessages([buildWelcome()])}
                title={L("Reset conversation", "بدء محادثة جديدة")}
                className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white cursor-pointer"
                aria-label={L("Reset conversation", "بدء محادثة جديدة")}
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title={L("Close assistant", "إغلاق المساعد")}
                className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white cursor-pointer"
                aria-label={L("Close assistant", "إغلاق المساعد")}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages Feed */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3"
            style={{ backgroundColor: "var(--bg-card)", minHeight: "220px", maxHeight: "300px" }}
          >
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.sender === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className="max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed shadow-xs"
                  style={
                    m.sender === "user"
                      ? { backgroundColor: "var(--primary)", color: "#FFFFFF" }
                      : {
                          backgroundColor: "var(--bg-soft)",
                          color: "var(--text-primary)",
                          border: "1px solid var(--border-subtle)",
                        }
                  }
                >
                  {m.text}
                </div>
                {m.actions && m.actions.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {m.actions.map((act) => (
                      <Link
                        key={act.href + act.label}
                        href={act.href}
                        onClick={() => setOpen(false)}
                        className="btn-micro inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-bold"
                        style={{
                          backgroundColor: "var(--primary-soft)",
                          borderColor: "var(--primary)",
                          color: "var(--primary-text-on-soft)",
                        }}
                      >
                        <span>{act.label}</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {typing && (
              <div className="flex items-start">
                <div
                  className="inline-flex items-center gap-1 rounded-2xl border px-3.5 py-2.5"
                  style={{
                    backgroundColor: "var(--bg-soft)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <span className="h-1.5 w-1.5 rounded-full animate-bounce" style={{ backgroundColor: "var(--primary)" }} />
                  <span className="h-1.5 w-1.5 rounded-full animate-bounce" style={{ backgroundColor: "var(--primary)", animationDelay: "120ms" }} />
                  <span className="h-1.5 w-1.5 rounded-full animate-bounce" style={{ backgroundColor: "var(--primary)", animationDelay: "240ms" }} />
                </div>
              </div>
            )}
          </div>

          {/* Quick Suggestion Chips */}
          <div
            className="border-t px-3 py-2 flex gap-1.5 overflow-x-auto"
            style={{
              backgroundColor: "var(--bg-soft)",
              borderColor: "var(--border-subtle)",
            }}
          >
            {chips.map((c) => (
              <button
                key={c.id}
                type="button"
                disabled={typing}
                onClick={() => sendQuestion(isAr ? c.promptAr : c.promptEn)}
                className="btn-micro shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                style={{
                  backgroundColor: "var(--bg-card)",
                  borderColor: "var(--border-color)",
                  color: "var(--text-primary)",
                }}
              >
                {isAr ? c.labelAr : c.labelEn}
              </button>
            ))}
          </div>

          {/* Message Input */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t p-3"
            style={{
              backgroundColor: "var(--bg-raised)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={L("Ask me anything...", "اكتب سؤالك هنا...")}
              className="flex-1 rounded-xl border px-3 py-2 text-xs sm:text-sm"
            />
            <button
              type="submit"
              disabled={!input.trim() || typing}
              className="btn-micro flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white cursor-pointer disabled:opacity-45"
              style={{ backgroundColor: "var(--primary)" }}
              aria-label={L("Send message", "إرسال")}
            >
              <Send className="h-4 w-4 rtl:rotate-180" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Launcher Pill */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="btn-micro group flex items-center gap-2 rounded-full border px-3.5 py-2.5 text-white shadow-xl cursor-pointer"
        style={{
          backgroundColor: "var(--primary)",
          borderColor: "rgba(255,255,255,0.22)",
        }}
        aria-label={L("Toggle Tayebat Assistant", "فتح أو إغلاق مساعد الطيبات")}
      >
        <div className="relative flex items-center justify-center">
          {open ? (
            <X className="h-4 w-4" />
          ) : (
            <>
              <MessageCircle className="h-4 w-4" />
              <span className="absolute -top-0.5 -end-0.5 h-2 w-2 rounded-full bg-[#F2B84B]" />
            </>
          )}
        </div>
        <span className="text-xs font-extrabold whitespace-nowrap">
          {open ? L("Close", "إغلاق") : L("Assistant", "المساعد")}
        </span>
      </button>
    </div>
  );
}
