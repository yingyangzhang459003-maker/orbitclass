export type StarterSpeciesId = "cat" | "pony" | "monkey";

export type StarterSpeciesSpec = {
  id: StarterSpeciesId;
  name: string;
  tagline: string;
  costPoints: number;
  deskImageUrl: string;
  standImageUrl: string;
};

export const STARTER_SPECIES: readonly StarterSpeciesSpec[] = [
  {
    id: "cat",
    name: "Mochi Cat",
    tagline: "Calm and focused study companion",
    costPoints: 0,
    deskImageUrl: "/assets/classroom/animals/cat-desk.png?v=1",
    standImageUrl: "/assets/classroom/animals/cat-stand.png?v=1",
  },
  {
    id: "pony",
    name: "Sunny Pony",
    tagline: "Energetic problem-solver",
    costPoints: 0,
    deskImageUrl: "/assets/classroom/animals/pony-desk.png?v=1",
    standImageUrl: "/assets/classroom/animals/pony-stand.png?v=1",
  },
  {
    id: "monkey",
    name: "Pip Monkey",
    tagline: "Curious and fast learner",
    costPoints: 30,
    deskImageUrl: "/assets/classroom/animals/monkey-desk.png?v=1",
    standImageUrl: "/assets/classroom/animals/monkey-stand.png?v=1",
  },
] as const;

export const STARTER_SPECIES_MAP = new Map<string, StarterSpeciesSpec>(
  STARTER_SPECIES.map((s) => [s.id, s]),
);

export type AccessorySlot = "head" | "neck" | "back" | "hand" | "aura";

export type StarterAccessorySpec = {
  id: string;
  name: string;
  slot: AccessorySlot;
  costPoints: number;
  assetKey: string;
  backAssetKey?: string;
  description: string;
};

export const STARTER_ACCESSORIES: readonly StarterAccessorySpec[] = [
  {
    id: "acc_glasses",
    name: "Scholar Glasses",
    slot: "head",
    costPoints: 20,
    assetKey: "acc_glasses",
    description: "Classic round study frames",
  },
  {
    id: "acc_star_scarf",
    name: "Starlight Scarf",
    slot: "neck",
    costPoints: 30,
    assetKey: "acc_star_scarf_front",
    backAssetKey: "acc_star_scarf_back",
    description: "Warm woven study scarf",
  },
  {
    id: "acc_scroll_ribbon",
    name: "Honor Ribbon",
    slot: "back",
    costPoints: 40,
    assetKey: "acc_scroll_ribbon",
    description: "Flowing golden honor sash",
  },
  {
    id: "acc_compass_prop",
    name: "Compass Badge",
    slot: "hand",
    costPoints: 45,
    assetKey: "acc_compass_prop",
    description: "Explorer desk compass",
  },
  {
    id: "acc_orbit_ring",
    name: "Orbit Ring",
    slot: "aura",
    costPoints: 60,
    assetKey: "acc_orbit_ring_front",
    backAssetKey: "acc_orbit_ring_back",
    description: "Signature OrbitClass halo",
  },
] as const;

export const STARTER_ACCESSORY_MAP = new Map<string, StarterAccessorySpec>(
  STARTER_ACCESSORIES.map((a) => [a.id, a]),
);

export type DeskTierSpec = {
  level: number;
  name: string;
  costPoints: number;
  cloudOnly?: boolean;
};

export const DESK_TIERS: readonly DeskTierSpec[] = [
  { level: 1, name: "Pine Starter Desk", costPoints: 0 },
  { level: 2, name: "Oak Study Desk", costPoints: 50 },
  { level: 3, name: "Maple Scholar Desk", costPoints: 120, cloudOnly: true },
  { level: 4, name: "Starlight Observatory Desk", costPoints: 220, cloudOnly: true },
  { level: 5, name: "Grand Academy Desk", costPoints: 360, cloudOnly: true },
] as const;

export type HolidayId =
  | "christmas"
  | "new_year"
  | "lunar_new_year"
  | "easter"
  | "earth_day"
  | "mothers_day"
  | "childrens_day"
  | "teachers_day"
  | "halloween"
  | "thanksgiving";

export type HolidayThemeSpec = {
  id: HolidayId;
  name: string;
  emoji: string;
  windowLabel: string;
  availableInCommunity: boolean;
  hideWaterCooler: boolean;
  hasSnow: boolean;
};

/**
 * Community Edition ships the full 6-slot holiday skin engine + 1 complete sample theme (Christmas).
 * The remaining 9 international & school holiday packs auto-switch in OrbitClass Cloud.
 */
export const HOLIDAY_THEMES: readonly HolidayThemeSpec[] = [
  {
    id: "christmas",
    name: "Christmas",
    emoji: "🎄",
    windowLabel: "Dec 20 – Dec 26",
    availableInCommunity: true,
    hideWaterCooler: true,
    hasSnow: true,
  },
  { id: "new_year", name: "New Year", emoji: "🎆", windowLabel: "Dec 31 – Jan 2", availableInCommunity: false, hideWaterCooler: true, hasSnow: false },
  { id: "lunar_new_year", name: "Lunar New Year", emoji: "🏮", windowLabel: "Lunar Jan 1", availableInCommunity: false, hideWaterCooler: true, hasSnow: false },
  { id: "easter", name: "Easter", emoji: "🥚", windowLabel: "Spring Sunday", availableInCommunity: false, hideWaterCooler: true, hasSnow: false },
  { id: "earth_day", name: "Earth Day", emoji: "🌍", windowLabel: "Apr 22", availableInCommunity: false, hideWaterCooler: true, hasSnow: false },
  { id: "mothers_day", name: "Mother's Day", emoji: "💐", windowLabel: "2nd Sun of May", availableInCommunity: false, hideWaterCooler: true, hasSnow: false },
  { id: "childrens_day", name: "Children's Day", emoji: "🎈", windowLabel: "Jun 1 / Nov 20", availableInCommunity: false, hideWaterCooler: true, hasSnow: false },
  { id: "teachers_day", name: "Teachers' Day", emoji: "🌻", windowLabel: "Oct 5 / Sep 10", availableInCommunity: false, hideWaterCooler: true, hasSnow: false },
  { id: "halloween", name: "Halloween", emoji: "🎃", windowLabel: "Oct 31", availableInCommunity: false, hideWaterCooler: true, hasSnow: false },
  { id: "thanksgiving", name: "Thanksgiving", emoji: "🍁", windowLabel: "4th Thu of Nov", availableInCommunity: false, hideWaterCooler: true, hasSnow: false },
] as const;

export function resolveCommunityHoliday(
  serviceDate: string,
  mode: string,
): HolidayThemeSpec | null {
  if (mode === "off") return null;
  if (mode === "christmas") return HOLIDAY_THEMES[0];
  if (mode === "auto") {
    const match = /^\d{4}-(\d{2})-(\d{2})$/.exec(serviceDate);
    if (match) {
      const month = Number(match[1]);
      const day = Number(match[2]);
      if (month === 12 && day >= 20 && day <= 26) {
        return HOLIDAY_THEMES[0];
      }
    }
  }
  return null;
}

export function formatStudentDisplayName(
  firstName: string,
  lastName: string,
  maskOnDisplay: boolean,
): string {
  const first = firstName.trim();
  const last = lastName.trim();
  if (!last) return first;
  if (!maskOnDisplay) return `${first} ${last}`;
  return `${first} ${last.charAt(0).toUpperCase()}.`;
}

export const SEAT_LABELS = [
  "A1", "A2", "A3", "A4", "A5",
  "B1", "B2", "B3", "B4", "B5",
  "C1", "C2", "C3", "C4", "C5",
  "D1", "D2", "D3", "D4", "D5",
] as const;

export const TASK_KEYS = [
  { key: "dictationDone", short: "D", label: "Dictation" },
  { key: "recitationDone", short: "R", label: "Recitation" },
  { key: "homeworkDone", short: "H", label: "Homework" },
  { key: "practiceDone", short: "P", label: "Practice" },
] as const;

export const GITHUB_REPO_URL = "https://github.com/yingyangzhang459003-maker/orbitclass";
export const CLOUD_EARLY_ACCESS_URL =
  "https://github.com/yingyangzhang459003-maker/orbitclass/issues/new?template=cloud-early-access.yml";
export const GITHUB_DISCUSSIONS_URL =
  "https://github.com/yingyangzhang459003-maker/orbitclass/discussions";
