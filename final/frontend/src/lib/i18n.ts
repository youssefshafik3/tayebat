/**
 * Tayebat Egyptian Arabic Localization (عامية مصرية مهذبة واحترافية)
 * ---------------------------------------------------------------------------
 * Provides full Egyptian Arabic translations for:
 * - Navigation, roles, statuses, badges
 * - Product categories, cuisines, food styles, vehicle types, payment methods
 * - Milestone 2 API return-code success & error messages (`errorMessages.ts`)
 * - Ergonomic `L(en, ar)` inline bilingual helper used across all pages
 */

export type Language = "en" | "ar";

export const DICT: Record<string, { en: string; ar: string }> = {
  brandName: { en: "Tayebat", ar: "الطيبات" },
  brandTagline: {
    en: "Local Business Delivery & Fulfillment",
    ar: "منصة الطيبات لتوصيل المطاعم والصيدليات",
  },
  demoAccount: { en: "Demo account", ar: "حساب تجريبي" },
  sqlServer: { en: "SQL Server", ar: "خادم SQL" },
  logout: { en: "Log out", ar: "خروج" },
  password: { en: "Password", ar: "كلمة السر" },
  changePassword: { en: "Change Password", ar: "تغيير كلمة السر" },
  cancel: { en: "Cancel", ar: "إلغاء" },
  confirm: { en: "Confirm", ar: "تأكيد" },
  save: { en: "Save", ar: "حفظ" },
  search: { en: "Search", ar: "بحث" },
  reset: { en: "Reset", ar: "مسح الفلاتر" },
  exportCsv: { en: "Export CSV", ar: "تصدير CSV" },

  // Roles
  Customer: { en: "Customer", ar: "عميل" },
  Partner: { en: "Partner", ar: "شريك" },
  Rider: { en: "Rider", ar: "مندوب" },
  Admin: { en: "Admin", ar: "مدير" },
  "Super Admin": { en: "Super Admin", ar: "مدير عام" },
  "Zone Admin": { en: "Zone Admin", ar: "مدير منطقة" },

  // Nav (short, crisp labels)
  navDashboard: { en: "Dashboard", ar: "الرئيسية" },
  navGovernance: { en: "Governance", ar: "المتاجر والمديرين" },
  navCustomers: { en: "Vouchers", ar: "القسائم والحظر" },
  navZones: { en: "Zones", ar: "المناطق" },
  navInsights: { en: "Insights", ar: "التقارير" },
  navMyBusiness: { en: "Business", ar: "متجري" },
  navProducts: { en: "Products", ar: "المنتجات" },
  navSales: { en: "Performance", ar: "الأداء" },
  navDeliveries: { en: "Deliveries", ar: "التوصيلات" },
  navEarnings: { en: "Earnings", ar: "أرباحي" },
  navBrowse: { en: "Explore", ar: "تصفح" },
  navCart: { en: "Cart", ar: "السلة" },
  navOrders: { en: "Orders", ar: "طلباتي" },
  navFavorites: { en: "Favorites", ar: "المفضلة" },
  navAccount: { en: "Account", ar: "حسابي" },

  // Start page
  chooseAccountType: { en: "1. Choose Your Account Type", ar: "1. اختار نوع حسابك" },
  tryGuestDemo: { en: "Try a Demo Account", ar: "جرّب حساب تجريبي" },
  signIn: { en: "Sign In", ar: "تسجيل الدخول" },
  register: { en: "Register", ar: "حساب جديد" },
  loginOnly: { en: "Login Only", ar: "دخول بس" },

  // Customer Browse
  chooseService: {
    en: "What are you looking for today?",
    ar: "عايز تطلب إيه النهاردة؟",
  },
  restaurants: { en: "Restaurants", ar: "المطاعم" },
  restaurantsSub: {
    en: "Fresh meals, grills, pizza, sushi & desserts",
    ar: "أكل سخن، مشويات، بيتزا، سوشي وحلويات شرقية وغربية",
  },
  pharmacies: { en: "Pharmacies", ar: "الصيدليات" },
  pharmaciesSub: {
    en: "Medicines, vitamins, painkillers & personal care",
    ar: "أدوية، فيتامينات، مسكنات ومنتجات عناية شخصية",
  },
  recommendedForYou: { en: "Recommended For You", ar: "مقترح ليك مخصوص" },
  openNow: { en: "Open now", ar: "مفتوح دلوقتي" },
  closedNow: { en: "Closed", ar: "مقفول" },
  open24h: { en: "Open 24h", ar: "مفتوح 24 ساعة" },
  deliversToZone: { en: "Delivers to your zone", ar: "بيوصّل لمنطقتك" },
  otherZone: { en: "Other zone", ar: "منطقة تانية" },
  addToCart: { en: "Add to Cart", ar: "أضف للسلة" },
  openMenu: { en: "Open Menu", ar: "شوف المنيو" },
  openPharmacy: { en: "Open Pharmacy", ar: "ادخل الصيدلية" },
  quickJump: { en: "Quick Jump (Ctrl+K)", ar: "انتقال سريع (Ctrl+K)" },
  notifications: { en: "Alerts", ar: "التنبيهات" },
  printReceipt: { en: "Print Receipt", ar: "طباعة الفاتورة" },
};

const STATUS_AR: Record<string, string> = {
  active: "نشط",
  pending: "قيد المراجعة",
  suspended: "موقوف",
  rejected: "مرفوض",
  delivered: "تم التوصيل",
  cancelled: "ملغي",
  placed: "تم الطلب",
  assigned: "اتعيّن مندوب",
  "picked up": "اتسلّم للمندوب",
  "in progress": "جاري التجهيز",
  available: "متاح",
  unavailable: "غير متاح",
  open: "مفتوح",
  "open now": "مفتوح دلوقتي",
  "open 24h": "مفتوح 24 ساعة",
  closed: "مقفول",
  unused: "متاحة للاستخدام",
  used: "مستخدمة",
  blacklisted: "محظور",
  healthy: "سليم",
  restaurant: "مطعم",
  pharmacy: "صيدلية",
  "super admin": "مدير عام",
  "zone admin": "مدير منطقة",
  admin: "مدير",
  customer: "عميل",
  partner: "شريك",
  rider: "مندوب",
};

const CATEGORY_AR: Record<string, string> = {
  all: "الكل",
  "main dishes": "أطباق رئيسية",
  desserts: "حلويات",
  pizza: "بيتزا",
  sushi: "سوشي",
  soups: "شوربة",
  grill: "مشويات",
  grills: "مشويات",
  sandwiches: "ساندوتشات",
  painkillers: "مسكنات",
  vitamins: "فيتامينات",
  hygiene: "عناية ونظافة",
  "fast food": "وجبات سريعة",
  seafood: "مأكولات بحرية",
  egyptian: "مصري",
  italian: "إيطالي",
  japanese: "ياباني",
  retail: "تجزئة",
  restaurant: "مطعم",
  pharmacy: "صيدلية",
};

const PAYMENT_AR: Record<string, string> = {
  cash: "كاش عند الاستلام",
  card: "بطاقة بنكية",
  wallet: "المحفظة",
};

const VEHICLE_AR: Record<string, string> = {
  motorcycle: "موتوسيكل",
  bicycle: "عجلة",
  car: "عربية",
  scooter: "سكوتر",
};

export function translateStatus(status: string, lang: Language): string {
  if (lang !== "ar") return status;
  return STATUS_AR[status.trim().toLowerCase()] ?? status;
}

export function translateCategory(cat: string, lang: Language): string {
  if (lang !== "ar") return cat;
  return CATEGORY_AR[cat.trim().toLowerCase()] ?? cat;
}

export function translatePaymentMethod(method: string | null | undefined, lang: Language): string {
  if (!method) return "—";
  if (lang !== "ar") return method;
  return PAYMENT_AR[method.trim().toLowerCase()] ?? method;
}

export function translateVehicle(v: string, lang: Language): string {
  if (lang !== "ar") return v;
  return VEHICLE_AR[v.trim().toLowerCase()] ?? v;
}

export function currencyLabel(lang: Language): string {
  return lang === "ar" ? "جنيه" : "EGP";
}

/** Exact & fallback Egyptian Arabic translations for API / Milestone 2 return messages */
const SERVER_MSG_AR: Record<string, string> = {
  "Signed in successfully.": "تم تسجيل الدخول بنجاح، منوّر الطيبات!",
  "Signed out successfully.": "تم تسجيل الخروج بنجاح.",
  "Logged out successfully.": "تم تسجيل الخروج بنجاح.",
  "Wrong username or password.": "اسم المستخدم أو كلمة السر غلط، اتأكد منهم وحاول تاني.",
  "Wrong username or password, or your account is not active. Double-check your credentials and try again.":
    "اسم المستخدم أو كلمة السر غلط، أو الحساب مش نشط. اتأكد من بياناتك وحاول تاني.",
  "Your customer account was created! You can now sign in.":
    "حسابك كعميل اتعمل بنجاح! تقدر تسجّل دخول دلوقتي.",
  "Your partner account was created! Sign in to register and manage your business.":
    "حسابك كشريك اتعمل بنجاح! سجّل دخول عشان تضيف متجرك وتديره.",
  "Your rider account was created! Sign in to start accepting deliveries.":
    "حسابك كمندوب اتعمل بنجاح! سجّل دخول وابدأ استقبل طلبات التوصيل.",
  "Your password has been updated.": "تم تحديث كلمة السر بنجاح.",
  "New admin account created successfully.": "تم إنشاء حساب المدير الجديد بنجاح.",
  "Zone Admin assigned to the selected zone.": "تم تعيين مدير المنطقة على المنطقة المختارة بنجاح.",
  "Business approved and is now Active on the platform.": "تمت الموافقة على المتجر وبقى نشط على المنصة دلوقتي.",
  "Business application was rejected. The partner can update and re-submit it.":
    "تم رفض طلب المتجر، ويقدر الشريك يعدّل البيانات ويقدم تاني.",
  "Business suspended. Its products were hidden and pending sub-orders were cancelled and refunded.":
    "تم إيقاف المتجر، واتخفت منتجاته واتلغت الطلبات اللي لسه متستلمتش واتردت فلوسها للعملاء.",
  "Business has been reinstated to Active status.": "تم إعادة تفعيل المتجر ورجع نشط تاني بنجاح.",
  "New delivery zone created.": "تم إضافة منطقة التوصيل الجديدة بنجاح.",
  "Zone delivery fee updated.": "تم تحديث رسوم التوصيل للمنطقة بنجاح.",
  "Voucher issued to the customer.": "تم إصدار القسيمة للعميل بنجاح.",
  "Customer has been blacklisted, unused vouchers removed, and eligible orders cancelled/refunded.":
    "تم حظر العميل، واتمسحت قسايمه غير المستخدمة واتلغت الطلبات المؤهلة واتردت فلوسها.",
  "Customer blacklist lifted; their account is Active again.":
    "تم رفع الحظر عن العميل وحسابه رجع نشط تاني.",
  "Business submitted for admin approval (status: Pending).":
    "تم تقديم بيانات متجرك للمراجعة (الحالة: قيد المراجعة).",
  "Business information updated.": "تم تحديث بيانات متجرك بنجاح.",
  "Product saved successfully.": "تم حفظ المنتج بنجاح.",
  "Product availability updated.": "تم تحديث حالة توفر المنتج بنجاح.",
  "Product discount updated.": "تم تحديث خصم المنتج بنجاح.",
  "Your availability status was updated.": "تم تحديث حالة جاهزيتك للتوصيل بنجاح.",
  "Delivery marked as Picked Up.": "تم تسجيل استلام الطلب من المتجر بنجاح.",
  "Delivery marked as Delivered! Great job.": "تم تسليم الطلب بنجاح! تسلم إيدك.",
  "New address added and set as your active address.":
    "تم إضافة العنوان الجديد وتعيينه كعنوانك الحالي.",
  "Address updated.": "تم تعديل العنوان بنجاح.",
  "Address deleted.": "تم حذف العنوان بنجاح.",
  "Active delivery address switched.": "تم تغيير عنوان التوصيل الحالي بنجاح.",
  "Payment card saved (only the last 4 digits are displayed for security).":
    "تم حفظ البطاقة بنجاح (بنعرض آخر 4 أرقام بس حفاظاً على أمانك).",
  "Active cart created for your current delivery address.":
    "تم إنشاء سلة جديدة لعنوان التوصيل الحالي بتاعك.",
  "Product added to your cart.": "تمت إضافة المنتج للسلة بنجاح.",
  "Item removed from your cart.": "تم شيل المنتج من السلة.",
  "Order placed successfully! Riders have been assigned.":
    "طلبك اتأكّد بنجاح وتم تعيين المندوبين!",
  "Order cancelled and eligible payment refunded.":
    "تم إلغاء الطلب ورد المبلغ المستحق.",
  "Available items were added to a new active cart for that address!":
    "المنتجات المتاحة اتضافت لسلة جديدة للعنوان اللي اخترته!",
  "Thank you! Your business review has been submitted.":
    "شكراً ليك! تقييمك للمتجر اتسجّل بنجاح.",
  "Thank you! Your rider rating has been recorded.":
    "شكراً ليك! تقييمك للمندوب اتسجّل بنجاح.",
  "Favorites updated.": "تم تحديث المفضلة بنجاح.",
  "This business does not deliver to your active address. Change your active address or choose another business.":
    "المتجر ده مش بيوصّل لعنوانك الحالي. غيّر عنوانك النشط أو اختار متجر في منطقتك.",
  "You can order at most 10 of one product. Lower the quantity.":
    "أقصى كمية مسموحة هي 10 قطع من نفس المنتج. قلّل الكمية شوية.",
  "Your account is blacklisted, so you cannot check out. Contact support.":
    "حسابك محظور حالياً ومش هتقدر تكمل الطلب. تواصل مع الدعم الفني.",
  "Your account is blacklisted, so you cannot create a cart.":
    "حسابك محظور حالياً ومش هتقدر تعمل سلة جديدة.",
  "No rider is available in your zone right now. Try again in a few minutes.":
    "مفيش مندوب متاح في منطقتك دلوقتي. جرّب تاني كمان دقايق.",
  "Your cart is empty. Add products before checking out.":
    "سلتك فاضية! ضيف منتجات الأول قبل ما تكمل الطلب.",
  "Payment cannot be made: either your wallet balance is not enough or your selected card is expired/missing. Choose another method or add a valid card.":
    "الدفع ما تمش: يا إما رصيد المحفظة مش كفاية، يا إما البطاقة منتهية أو مش موجودة. اختار طريقة دفع تانية أو ضيف بطاقة سارية.",
  "The discount must be between 0 and 50% of the product's price. Enter a smaller amount.":
    "الخصم لازم يكون بين 0 و 50% من سعر المنتج. اكتب قيمة أقل.",
  "This promo code already exists. Choose another code.":
    "كود الخصم ده موجود قبل كده، اختار كود تاني.",
  "This order cannot be cancelled because it is already cancelled or a part of it was already picked up or delivered.":
    "مش هينفع تلغي الطلب ده عشان اتلغى قبل كده أو فيه جزء منه اتسلّم للمندوب فعلاً.",
  "This address cannot be deleted because it is linked to an existing cart or order.":
    "مش هينفع تمسح العنوان ده عشان مرتبط بسلة أو طلب موجود.",
  "This address cannot be edited while it has an order that is Placed or In Progress.":
    "مش هينفع تعدّل العنوان ده وفيه طلب شغال عليه دلوقتي.",
  "Only the admin who originally placed this blacklist can lift it.":
    "المدير اللي عمل الحظر ده بس هو اللي يقدر يرفعه.",
  "Only a Super Admin can reinstate a suspended business.":
    "المدير العام بس هو اللي يقدر يرجّع متجر موقوف.",
  "Only a Super Admin can create new admin accounts.":
    "المدير العام بس هو اللي يقدر ينشئ حسابات مديرين جدد.",
  "Only a Super Admin can assign or move Zone Admins.":
    "المدير العام بس هو اللي يقدر ينقل أو يعيّن مديري المناطق.",
  "Only a Super Admin can create delivery zones.":
    "المدير العام بس هو اللي يقدر يضيف مناطق توصيل جديدة.",
  "Only a Super Admin can change zone delivery fees.":
    "المدير العام بس هو اللي يقدر يغيّر رسوم التوصيل للمناطق.",
  "Please fill in all password fields.": "املا كل خانات كلمة السر من فضلك.",
  "New password and confirmation do not match.": "كلمة السر الجديدة وتأكيدها مش متطابقين.",
};

const GENERIC_CODE_AR: Record<number, string> = {
  0: "تم تنفيذ العملية بنجاح.",
  [-1]: "فيه بيانات مش مظبوطة، راجع الخانات المطلوبة وحاول تاني.",
  [-2]: "البيان ده متسجّل قبل كده، اختار قيمة مختلفة وحاول تاني.",
  [-3]: "مش مسموحلك تعمل الإجراء ده بصلاحيات حسابك الحالية.",
  [-4]: "حالة العنصر دلوقتي مش بتسمح بالإجراء ده.",
  [-5]: "فيه اختلاف في منطقة التوصيل، غيّر عنوانك الحالي أو اختار متجر في منطقتك.",
  [-6]: "تجاوزت الحد الأقصى المسموح بيه، قلّل الكمية وحاول تاني.",
  [-7]: "ما قدرناش نكمل الدفع بالطريقة دي، راجع المحفظة أو البطاقة أو اختار طريقة تانية.",
  [-8]: "مفيش مندوب متاح في منطقتك دلوقتي، جرّب تاني كمان شوية.",
  [-9]: "مفيش عناصر لتنفيذ الطلب، ضيف منتج متاح الأول.",
};

export function translateServerMessage(message: string, code: number | undefined, lang: Language): string {
  if (lang !== "ar") return message;
  // Already Arabic? Keep it!
  if (/[\u0600-\u06FF]/.test(message)) return message;
  if (SERVER_MSG_AR[message]) return SERVER_MSG_AR[message];
  const voucherMatch = message.match(/^The voucher (.+) was issued to (.+)\.$/i);
  if (voucherMatch) {
    return `تم إصدار القسيمة ${voucherMatch[1]} للعميل ${voucherMatch[2]} بنجاح.`;
  }
  if (code !== undefined && GENERIC_CODE_AR[code]) return GENERIC_CODE_AR[code];
  return message;
}
