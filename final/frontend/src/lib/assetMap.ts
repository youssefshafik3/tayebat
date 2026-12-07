import type { BusinessType, UserRole } from "@/types/database";

const BASE = "/assets/Logos-Icons";

export const ASSETS = {
  appLogo: `${BASE}/App Logo/Tayebat Bowl Logo.png`,
  startHero: `${BASE}/Big Pieces/Start page hero.jpg`,
  readmeBanner: `${BASE}/Big Pieces/Readme banner.jpg`,

  roleLogin: {
    Admin: `${BASE}/Big Pieces/Admin Login.png`,
    Customer: `${BASE}/Big Pieces/Customer login.png`,
    Partner: `${BASE}/Big Pieces/Partner login.png`,
    Rider: `${BASE}/Big Pieces/Rider Login.png`,
  } as Record<UserRole, string>,

  roleAvatar: {
    Admin: `${BASE}/Users logos/Admin.jpg`,
    Customer: `${BASE}/Users logos/Customer.jpg`,
    Partner: `${BASE}/Users logos/Partner.png`,
    Rider: `${BASE}/Users logos/Rider.png`,
  } as Record<UserRole, string>,

  businessType: {
    Restaurant: `${BASE}/Business Logos/Restaurant.png`,
    Pharmacy: `${BASE}/Business Logos/Pharmacy.jpg`,
  } as Record<BusinessType, string>,

  loading: {
    scooter: `${BASE}/Loading logo/Eco-Friendly Scooter Delivery Icon.png`,
    medicine: `${BASE}/Loading logo/Organic Medicine Bottle Logo.png`,
    pin: `${BASE}/Loading logo/Organic Tea Pin Logo.png`,
    bowl: `${BASE}/Loading logo/Steaming Bowl with Leaf Logo.png`,
  },

  moments: {
    delivered: `${BASE}/Moments/Delivered Stamp.jpg`,
    stars: `${BASE}/Moments/Stars (empty-filled).png`,
    thankYou: `${BASE}/Moments/Thank you.jpg`,
  },

  contents: {
    payment: `${BASE}/Contents/Payment.png`,
    voucher: `${BASE}/Contents/Voucher.jpg`,
    wallet: `${BASE}/Contents/Wallet.jpg`,
    productPlaceholder: `${BASE}/Contents/Product placeholder.png`,
    pharmacyProduct: `${BASE}/Contents/Pharmacy product.jpg`,
  },

  errors: {
    "-1": `${BASE}/Errors/Invalid input(-1).png`,
    "-2": `${BASE}/Errors/(-2)duplicate.jpg`,
    "-3": `${BASE}/Errors/Not allowed(-3).png`,
    "-4": `${BASE}/Errors/(-4)wrong status.jpg`,
    "-5": `${BASE}/Errors/Zone Mismatch(-5).jpg`,
    "-6": `${BASE}/Errors/Limit Exceeded(-6).png`,
    "-7": `${BASE}/Errors/(-7) payment cannot be made.png`,
    "-8": `${BASE}/Errors/(-8) no available rider.jpg`,
    "-9": `${BASE}/Errors/(-9) nothing to process.png`,
    "404": `${BASE}/Errors/404 and not found.jpg`,
  } as Record<string, string>,
};

export function getErrorAsset(code?: number): string | null {
  if (code === undefined || code === 0) return null;
  return ASSETS.errors[String(code)] ?? null;
}

export function getCategoryAsset(
  label: string,
  businessType?: BusinessType
): string {
  const s = (label || "").toLowerCase();
  if (s.includes("pizza")) return `${BASE}/Contents/pizza.png`;
  if (s.includes("italian")) return `${BASE}/Contents/Italian Food.png`;
  if (s.includes("egypt") || s.includes("main dish") || s.includes("koshary"))
    return `${BASE}/Contents/Egyptian food.jpg`;
  if (s.includes("fast food")) return `${BASE}/Contents/Fast Food.jpg`;
  if (s.includes("grill")) return `${BASE}/Contents/Grills.jpg`;
  if (s.includes("dessert") || s.includes("sweet")) return `${BASE}/Contents/Desserts.png`;
  if (s.includes("sushi") || s.includes("seafood") || s.includes("japanese"))
    return `${BASE}/Contents/Seafood.png`;
  if (s.includes("sandwich") || s.includes("syrian") || s.includes("lebanese"))
    return `${BASE}/Contents/Syrian-Lebanese Food.png`;
  if (s.includes("soup")) return `${BASE}/Loading logo/Steaming Bowl with Leaf Logo.png`;
  if (s.includes("painkiller") || s.includes("medicine"))
    return `${BASE}/Contents/Painkillers.png`;
  if (s.includes("vitamin")) return `${BASE}/Contents/Vitamens.jpg`;
  if (s.includes("hygiene") || s.includes("cosmetic") || s.includes("care"))
    return `${BASE}/Contents/Cosmetics-Hygiene.png`;
  if (businessType === "Pharmacy") return ASSETS.contents.pharmacyProduct;
  return ASSETS.contents.productPlaceholder;
}
