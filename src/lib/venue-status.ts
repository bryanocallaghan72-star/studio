/**
 * @fileOverview Central utility for venue status logic (Open Now, Closing Soon, etc.)
 * Supports real-time and "God Mode" mock dates.
 */

type ParsedTime = {
  minutes: number;
  meridiem: "am" | "pm";
};

export type VenueOpenStatus = {
  isOpen: boolean | null;
  label: string;
  source: "owned-hours" | "google-periods" | "force-open" | "unknown" | "closed";
  closesInMinutes?: number;
};

function getOwnedOpeningHours(venue: any): string | null {
  const hours =
    venue?.iykyk?.openingHours ??
    venue?.details?.openingHours ??
    venue?.ownerHours ??
    venue?.openingHoursText ??
    (typeof venue?.openingHours === "string" ? venue.openingHours : null);

  return typeof hours === "string" && hours.trim() ? hours.trim() : null;
}

function parseTime(input: string): ParsedTime | null {
  const match = input.trim().toLowerCase().match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/);
  if (!match) return null;

  let hour = Number(match[1]);
  const minute = match[2] ? Number(match[2]) : 0;
  const meridiem = match[3] as "am" | "pm";

  if (hour < 1 || hour > 12 || minute < 0 || minute > 59) return null;
  if (hour === 12) hour = 0;
  const minutes = hour * 60 + minute + (meridiem === "pm" ? 12 * 60 : 0);

  return { minutes, meridiem };
}

function parseHoursRange(hours: string): { open: number; close: number } | null {
  const normalized = hours
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .replace(/\([^)]*\)/g, "")
    .trim()
    .toLowerCase();

  if (!normalized || normalized === "varies") return null;
  if (normalized === "24/7" || normalized.includes("24 hours")) {
    return { open: 0, close: 24 * 60 };
  }

  const [rawOpen, rawClose] = normalized.split("-").map((part) => part.trim());
  if (!rawOpen || !rawClose) return null;

  const close = parseTime(rawClose);
  if (!close) return null;

  let open = parseTime(rawOpen);

  // Owner-entered hours often omit the first meridiem: "7 - 3pm".
  if (!open && !/(am|pm)$/i.test(rawOpen)) {
    const inferredOpen = `${rawOpen}${close.meridiem}`;
    open = parseTime(inferredOpen);

    if (open && open.minutes >= close.minutes) {
      const opposite = close.meridiem === "pm" ? "am" : "pm";
      open = parseTime(`${rawOpen}${opposite}`);
    }
  }

  if (!open) return null;
  return { open: open.minutes, close: close.minutes };
}

function isWithinRange(nowMinutes: number, openMinutes: number, closeMinutes: number) {
  if (openMinutes === closeMinutes) return true;
  if (closeMinutes > openMinutes) {
    return nowMinutes >= openMinutes && nowMinutes < closeMinutes;
  }

  return nowMinutes >= openMinutes || nowMinutes < closeMinutes;
}

function isOpenFromOwnedHours(hours: string, now: Date): boolean | null {
  const parsed = parseHoursRange(hours);
  if (!parsed) return null;

  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  return isWithinRange(nowMinutes, parsed.open, parsed.close);
}

function getMinutesUntilClose(hours: string, now: Date): number | undefined {
  const parsed = parseHoursRange(hours);
  if (!parsed) return undefined;

  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  if (!isWithinRange(nowMinutes, parsed.open, parsed.close)) return undefined;
  if (parsed.close === 24 * 60) return undefined;

  if (parsed.close > parsed.open) {
    return parsed.close - nowMinutes;
  }

  return nowMinutes < parsed.close
    ? parsed.close - nowMinutes
    : 24 * 60 - nowMinutes + parsed.close;
}

function isOpenFromGooglePeriods(venue: any, now: Date): boolean | null {
  const periods = venue?.openingHours?.periods;
  if (!Array.isArray(periods) || periods.length === 0) return null;

  const currentDay = now.getDay();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  return periods.some((period: any) => {
    const openDay = period?.open?.day;
    const openTime = period?.open?.time;
    const closeDay = period?.close?.day;
    const closeTime = period?.close?.time;

    if (typeof openDay !== "number" || typeof openTime !== "string") return false;
    if (!period.close) return true;
    if (typeof closeDay !== "number" || typeof closeTime !== "string") return false;

    const openMinutes = Number(openTime.slice(0, 2)) * 60 + Number(openTime.slice(2, 4));
    const closeMinutes = Number(closeTime.slice(0, 2)) * 60 + Number(closeTime.slice(2, 4));
    const absoluteNow = currentDay * 1440 + currentMinutes;
    const absoluteOpen = openDay * 1440 + openMinutes;
    let absoluteClose = closeDay * 1440 + closeMinutes;

    if (absoluteClose <= absoluteOpen) absoluteClose += 7 * 1440;
    const adjustedNow = absoluteNow < absoluteOpen && closeDay < openDay ? absoluteNow + 7 * 1440 : absoluteNow;

    return adjustedNow >= absoluteOpen && adjustedNow < absoluteClose;
  });
}

function getStatusLabel(isOpen: boolean | null, closesInMinutes?: number): string {
  if (isOpen === false) return "Closed";
  if (isOpen === null) return "Hours unknown";
  // Standing product decision: no "Closing soon" badges. closesInMinutes is
  // still returned for logging, but the label stays "Open now".
  return "Open now";
}

export function getVenueOpenStatus(venue: any, now: Date = new Date()): VenueOpenStatus {
  if (venue?.businessStatus && venue.businessStatus !== "OPERATIONAL") {
    return { isOpen: false, label: "Closed", source: "closed" };
  }

  if (venue?.forceOpen === true) {
    return { isOpen: true, label: "Open now", source: "force-open" };
  }

  if (venue?.forceOpen === false) {
    return { isOpen: false, label: "Closed", source: "closed" };
  }

  const ownedHours = getOwnedOpeningHours(venue);
  if (ownedHours) {
    const isOpen = isOpenFromOwnedHours(ownedHours, now);
    const closesInMinutes = isOpen === true ? getMinutesUntilClose(ownedHours, now) : undefined;
    return {
      isOpen,
      label: getStatusLabel(isOpen, closesInMinutes),
      source: "owned-hours",
      closesInMinutes,
    };
  }

  const googleOpen = isOpenFromGooglePeriods(venue, now);
  return {
    isOpen: googleOpen,
    label: getStatusLabel(googleOpen),
    source: googleOpen === null ? "unknown" : "google-periods",
  };
}

/**
 * Checks if a venue is open using iykyk/owner-owned hours first.
 *
 * Google Places data can stay factual infrastructure, but Flow's "open now"
 * promise should be driven by owned/verified venue data where available.
 */
export function isVenueOpen(venue: any, now: Date = new Date()): boolean | null {
  try {
    return getVenueOpenStatus(venue, now).isOpen;
  } catch (err) {
    console.warn("Venue status check failed for venue:", venue?.name, err);
    return null;
  }
}
