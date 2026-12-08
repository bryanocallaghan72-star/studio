import type { Venue } from "@/types/venue";

export const VIBE_FILTERS = [
  "All",
  "Local Favourite",
  "Sunset Ritual",
  "Buzzing",
  "Hidden Gem",
  "Morning Reset",
  "Date Night",
  "Group Energy",
] as const;

export type VibeFilter = (typeof VIBE_FILTERS)[number];

export type FlowSubCategory =
  | "All"
  | "Brunch"
  | "Food"
  | "Drinks"
  | "Nightlife"
  | "Vibes"
  | "Active";

export const FLOW_SUBCATEGORY_MAP: Record<"morning" | "day" | "golden" | "night", FlowSubCategory[]> = {
  morning: ["All", "Brunch", "Active"],
  day: ["All", "Brunch", "Food", "Vibes", "Active"],
  golden: ["All", "Food", "Drinks", "Vibes"],
  night: ["All", "Drinks", "Nightlife"],
};

export const FLOW_CATEGORY_ALIASES: Record<string, FlowSubCategory> = {
  "Aesthetic Brunch": "Brunch",
  Brunch: "Brunch",
  "Cafe & Matcha": "Brunch",
  "Viral Matcha": "Brunch",
  Cocktails: "Drinks",
  "Cocktail Bar": "Drinks",
  "Beachfront Bar": "Drinks",
  Restaurants: "Food",
  Sushi: "Food",
  "Sushi & Sake": "Food",
  "Social Dining": "Food",
  Nightlife: "Nightlife",
  "Italo Disco Dining": "Nightlife",
  Vibes: "Vibes",
  "Beach Club Vibe": "Vibes",
  "Iconic View": "Vibes",
  "Health & Fitness": "Active",
  Surf: "Active",
  Retail: "Vibes",
};

const STRUCTURAL_DISPLAY_TAGS = new Set([
  "Restaurants",
  "Vibes",
  "Retail",
  "Health & Fitness",
]);

export const MOOD_BUCKETS: Record<string, string[]> = {
  social: ["social", "buzzing", "lively", "groups", "group energy", "group friendly", "late night"],
  chill: ["relaxed", "quiet", "intimate", "cosy", "cozy", "hidden gem", "local favourite", "neighbourhood spot"],
  cosy: ["relaxed", "quiet", "intimate", "cosy", "cozy", "hidden gem", "local favourite", "neighbourhood spot"],
  outdoor: ["beachside", "beachfront", "alfresco", "ocean views", "views", "sunny", "outdoor dining", "post-surf", "sunset ritual"],
  food: ["brunch", "coffee", "cocktails", "wine bar", "date night", "sushi", "italian", "dinner", "lunch"],
  active: ["active", "wellness", "pilates", "yoga", "barre", "surf", "surfing", "healthy eats", "smoothies"],
  "local favourite": ["local favourite", "local fav", "local", "post-surf", "community", "neighbourhood gem", "neighbourhood spot"],
  "sunset ritual": ["sunset ritual", "sunset", "ocean views", "views", "beachfront", "cocktails", "date night", "wine", "wine bar"],
  buzzing: ["buzzing", "packed", "social", "lively", "group energy", "group friendly", "high voltage", "high-energy", "high energy", "post-surf"],
  "hidden gem": ["hidden gem", "neighbourhood gem", "intimate", "quiet", "cosy", "cozy"],
  "morning reset": ["morning reset", "wellness", "pilates", "yoga", "barre", "coffee", "brunch", "healthy", "healthy eats", "smoothies", "grab-and-go"],
  "date night": ["date night", "cocktails", "hidden gem", "intimate", "italian", "wine", "wine bar", "modern dining", "sunset ritual"],
  "group energy": ["group energy", "group friendly", "groups", "social", "lively", "courtyard", "shared plates", "community"],
};

function cleanTag(tag: string) {
  return tag.trim().replace(/\s+/g, " ");
}

export function getVenueVibeTags(venue: Partial<Venue> | any | null | undefined): string[] {
  if (!venue) return [];

  const tags = [
    ...(venue.iykyk?.vibeTags ?? []),
    ...(venue.details?.vibeTags ?? []),
    ...(venue.vibeTags ?? []),
    venue.details?.currentVibe,
    venue.category,
    venue.details?.category,
    venue.iykyk?.category,
  ];

  return Array.from(
    new Set(
      tags
        .filter((tag): tag is string => Boolean(tag))
        .map(cleanTag)
        .filter(Boolean)
    )
  );
}

export function getVenueDisplayVibeTags(venue: Partial<Venue> | any | null | undefined, displayCategory?: string): string[] {
  return getVenueVibeTags(venue).filter((tag) => {
    if (tag === displayCategory) return false;
    return !STRUCTURAL_DISPLAY_TAGS.has(tag);
  });
}

export function venueMatchesVibeFilter(venueOrTags: Partial<Venue> | string[], filter: VibeFilter | string): boolean {
  if (filter === "All") return true;

  const tags = Array.isArray(venueOrTags) ? venueOrTags : getVenueVibeTags(venueOrTags);
  const normalizedTags = tags.map((tag) => tag.toLowerCase());
  const bucket = MOOD_BUCKETS[filter.toLowerCase()] ?? [filter.toLowerCase()];

  return normalizedTags.some((tag) => bucket.some((bucketTag) => tag === bucketTag || tag.includes(bucketTag)));
}

export function getVenueFlowCategory(venue: Partial<Venue>): FlowSubCategory {
  const category = venue.iykyk?.category ?? venue.details?.category ?? venue.category ?? "Vibes";
  return FLOW_CATEGORY_ALIASES[category] ?? "Vibes";
}

export function venueMatchesFlowSubCategory(venue: Partial<Venue>, subCategory: FlowSubCategory): boolean {
  if (subCategory === "All") return true;

  const baseCategory = getVenueFlowCategory(venue);
  if (baseCategory === subCategory) return true;

  return getVenueVibeTags(venue).some((tag) => FLOW_CATEGORY_ALIASES[tag] === subCategory);
}
