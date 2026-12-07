import { AuctionRules, PlayerCategory } from "@/types";

// Season data — change these each season.
export const SEASON = {
  league: "Samriddhi Champions League",
  short: "SCL",
  season: 7,
  year: 2027,
  // Match day. The auction is held separately, on a date still to be set.
  eventDate: "17 Jan 2027",
  // ISO match day; ages on the registration form are worked out as of this date
  eventDay: "2027-01-17",
  // As printed on the season emblem
  emblemDate: "17th Jan, 2027",
};

// The society's buildings, as used by the registration form
export const SOCIETY = {
  wings: ["A-Wing", "B-Wing", "C-Wing", "D-Wing"],
  floors: 20,
  flatsPerFloor: 8,
};

export const REGISTRATION = {
  // Set to true to take new registrations again
  open: false,
  fee: 1000,
  tshirtSizes: ["XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL", "Other"],
  minAge: 8,
  maxAge: 80,
};

const LAKH = 100000;
const TEAMS_COUNT = 6;

// SCL Season 7 rules, from the committee's "Auction Rules & Regulations" sheet.
export const AUCTION_RULES: AuctionRules = {
  totalTeams: TEAMS_COUNT,
  teamPurse: 225 * LAKH, // ₹2.25 Cr
  minPlayers: 11,
  maxPlayers: 11,
  // Exact squad composition: 1 Marquee, 2 Platinum, 4 Diamond, 4 Gold
  categoryLimits: {
    MARQUEE: { min: 1, max: 1 },
    PLATINUM: { min: 2, max: 2 },
    DIAMOND: { min: 4, max: 4 },
    GOLD: { min: 4, max: 4 },
  },
  minBidAmount: {
    MARQUEE: 20 * LAKH,
    PLATINUM: 15 * LAKH,
    DIAMOND: 10 * LAKH,
    GOLD: 8 * LAKH,
  },
  // Each raise of the placard adds ₹1 L
  bidStep: 1 * LAKH,
  // Owner-cum-player purse deduction, made before the auction starts.
  // The sheet lists Gold as "N/A"; the committee treats it as the ₹8 L base price.
  ownerDeduction: {
    MARQUEE: 60 * LAKH, // 3× base
    PLATINUM: 30 * LAKH, // 2× base
    DIAMOND: 20 * LAKH, // 2× base
    GOLD: 8 * LAKH, // base
  },
};

// Season 7 teams, in auction-console order (keys 1–6). Logos live in public/images/teams.
export const TEAMS = [
  { id: "team-1", name: "MI SAMRIDDHI PALTAN", logo: "/images/teams/mi-samriddhi-paltan.jpg" },
  { id: "team-2", name: "SIDDHIVINAYAK ROYAL HUNTERS", logo: "/images/teams/siddhivinayak-royal-hunters.jpg" },
  { id: "team-3", name: "SHER-E-PUNJAB", logo: "/images/teams/sher-e-punjab.jpg" },
  { id: "team-4", name: "TEAM LAGAAN RCB", logo: "/images/teams/team-lagaan-rcb.jpg" },
  { id: "team-5", name: "CSK TRIMURTI TIGERS", logo: "/images/teams/csk-trimurti-tigers.jpg" },
  { id: "team-6", name: "MARATHA ROYALS", logo: "/images/teams/maratha-royals.jpg" },
];

/** Logo for a stored team, matched by id or, failing that, by name. */
export function teamLogo(team: { id: string; name: string }): string | undefined {
  return (TEAMS.find(t => t.id === team.id && t.name === team.name) ?? TEAMS.find(t => t.name === team.name))?.logo;
}

/** Squad order, top to bottom, used everywhere categories are listed. */
export const CATEGORY_ORDER: PlayerCategory[] = ["MARQUEE", "PLATINUM", "DIAMOND", "GOLD"];

export function isCurrentCategory(value: unknown): value is PlayerCategory {
  return CATEGORY_ORDER.includes(value as PlayerCategory);
}

/**
 * Category identity. `ink` is the category colour (text on night / fill behind
 * night text); `wash` is the same colour at low strength for filled squad lines.
 */
export const CATEGORY_META: Record<
  PlayerCategory,
  { label: string; ink: string; wash: string; text: string; fill: string }
> = {
  MARQUEE: {
    label: "Marquee",
    ink: "var(--cat-marquee)",
    wash: "rgba(255, 90, 168, 0.16)",
    text: "text-cat-marquee",
    fill: "bg-cat-marquee",
  },
  PLATINUM: {
    label: "Platinum",
    ink: "var(--cat-platinum)",
    wash: "rgba(195, 204, 232, 0.13)",
    text: "text-cat-platinum",
    fill: "bg-cat-platinum",
  },
  DIAMOND: {
    label: "Diamond",
    ink: "var(--cat-diamond)",
    wash: "rgba(95, 212, 245, 0.14)",
    text: "text-cat-diamond",
    fill: "bg-cat-diamond",
  },
  GOLD: {
    label: "Gold",
    ink: "var(--cat-gold)",
    wash: "rgba(245, 197, 66, 0.15)",
    text: "text-cat-gold",
    fill: "bg-cat-gold",
  },
};
