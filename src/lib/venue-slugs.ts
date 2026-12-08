type VenueSlugLike = {
  slug?: string;
  name?: string;
  iykyk?: {
    title?: string;
  };
  googleCache?: {
    displayName?: string;
  };
};

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function getVenueDisplayName(venue: VenueSlugLike | null | undefined) {
  return venue?.iykyk?.title ?? venue?.googleCache?.displayName ?? venue?.name ?? venue?.slug ?? "";
}

export function getCanonicalVenueSlug(venue: VenueSlugLike | null | undefined) {
  const displayNameSlug = slugify(getVenueDisplayName(venue));
  return displayNameSlug || slugify(venue?.slug ?? "");
}

export function routeSlugMatchesVenue(venue: VenueSlugLike | null | undefined, routeSlug?: string | null) {
  if (!venue || !routeSlug) return false;

  const normalizedRouteSlug = slugify(routeSlug);
  const storedSlug = slugify(venue.slug ?? "");
  const canonicalSlug = getCanonicalVenueSlug(venue);

  return normalizedRouteSlug === storedSlug || normalizedRouteSlug === canonicalSlug;
}
