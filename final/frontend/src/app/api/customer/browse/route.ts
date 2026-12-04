import { NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { okResponse, serverErrorResponse, unauthorizedResponse } from "@/lib/apiHelpers";
import { requireRole } from "@/lib/session";
import type { BusinessType } from "@/types/database";

export async function GET(req: NextRequest) {
  try {
    const user = await requireRole(["Customer"]);
    if (!user) return unauthorizedResponse("Customer access required.");

    const { searchParams } = new URL(req.url);
    const keyword = searchParams.get("q")?.trim() || "";
    const category = searchParams.get("category")?.trim() || "";
    const typeParam = searchParams.get("type")?.trim() || "";
    const businessType: BusinessType | "" =
      typeParam === "Restaurant" || typeParam === "Pharmacy" ? typeParam : "";
    const cuisine = searchParams.get("cuisine")?.trim() || "";
    const foodCategory = searchParams.get("foodCategory")?.trim() || "";

    const db = getDb();
    const [profile, categories, categoriesByType, favIds, recommended] = await Promise.all([
      db.getCustomerProfile(user.userId),
      db.getProductCategories(),
      db.getCategoriesByBusinessType(),
      db.getFavoriteIds(user.userId),
      db.getRecommendedProducts(user.userId),
    ]);

    let businesses;
    if (keyword) {
      businesses = await db.searchPlatform(user.userId, keyword);
    } else if (category && profile?.active_address_id) {
      businesses = await db.nearbyBusinessesByCategory(profile.active_address_id, category);
    } else {
      businesses = await db.browseActiveBusinesses(user.userId);
    }

    if (businessType) {
      businesses = businesses.filter((b) => b.business_type === businessType);
    }
    if (cuisine && (!businessType || businessType === "Restaurant")) {
      businesses = businesses.filter(
        (b) => (b.cuisine_type || "").toLowerCase() === cuisine.toLowerCase()
      );
    }
    if (foodCategory && (!businessType || businessType === "Restaurant")) {
      businesses = businesses.filter(
        (b) => (b.food_category || "").toLowerCase() === foodCategory.toLowerCase()
      );
    }

    return okResponse({
      profile,
      categories,
      categoriesByType,
      businesses,
      favoriteBusinessIds: favIds.businessIds,
      recommended,
    });
  } catch (err) {
    return serverErrorResponse(err);
  }
}
