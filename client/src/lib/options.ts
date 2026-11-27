/** Display entry for one of the 48 supported Indian cities. */
export interface CityOption {
  readonly name: string;
  readonly state: string;
}

/** Household persona driving personalised day-plan advice. */
export type HouseholdProfile = "parent" | "senior" | "professional" | "student";

/** Supported commute mode identifiers. */
export type CommuteModeId =
  | "car"
  | "motorbike"
  | "auto"
  | "bus"
  | "metro"
  | "cycle"
  | "walk"
  | "wfh";

/** Metadata and typical emissions factor for one commute mode. */
export interface CommuteModeOption {
  readonly id: CommuteModeId;
  readonly label: string;
  /** Estimated kg CO₂ per passenger-kilometre (0 for zero-emission modes). */
  readonly kgCo2PerKm: number;
}

/** One-tap sample household preset shown in the header. */
export interface SamplePreset {
  readonly id: string;
  readonly label: string;
  readonly city: string;
  readonly profile: HouseholdProfile;
  readonly hasKids: boolean;
  readonly hasSeniors: boolean;
  readonly commuteMode: CommuteModeId;
  readonly commuteKm: number;
  readonly hasPurifier: boolean;
  readonly hasPlants: boolean;
}

/** Alphabetical list of 48 supported Indian cities (kept in lockstep with `server/src/cities.ts`). */
export const CITIES: readonly CityOption[] = Object.freeze([
  { name: "Agra", state: "Uttar Pradesh" },
  { name: "Ahmedabad", state: "Gujarat" },
  { name: "Aizawl", state: "Mizoram" },
  { name: "Ajmer", state: "Rajasthan" },
  { name: "Amritsar", state: "Punjab" },
  { name: "Aurangabad", state: "Maharashtra" },
  { name: "Bengaluru", state: "Karnataka" },
  { name: "Bhopal", state: "Madhya Pradesh" },
  { name: "Bhubaneswar", state: "Odisha" },
  { name: "Chandigarh", state: "Chandigarh" },
  { name: "Chennai", state: "Tamil Nadu" },
  { name: "Coimbatore", state: "Tamil Nadu" },
  { name: "Dehradun", state: "Uttarakhand" },
  { name: "Delhi", state: "Delhi" },
  { name: "Dhanbad", state: "Jharkhand" },
  { name: "Faridabad", state: "Haryana" },
  { name: "Ghaziabad", state: "Uttar Pradesh" },
  { name: "Gorakhpur", state: "Uttar Pradesh" },
  { name: "Gurugram", state: "Haryana" },
  { name: "Guwahati", state: "Assam" },
  { name: "Gwalior", state: "Madhya Pradesh" },
  { name: "Hyderabad", state: "Telangana" },
  { name: "Imphal", state: "Manipur" },
  { name: "Indore", state: "Madhya Pradesh" },
  { name: "Jabalpur", state: "Madhya Pradesh" },
  { name: "Jaipur", state: "Rajasthan" },
  { name: "Jalandhar", state: "Punjab" },
  { name: "Jammu", state: "Jammu and Kashmir" },
  { name: "Jodhpur", state: "Rajasthan" },
  { name: "Kanpur", state: "Uttar Pradesh" },
  { name: "Kochi", state: "Kerala" },
  { name: "Kolkata", state: "West Bengal" },
  { name: "Lucknow", state: "Uttar Pradesh" },
  { name: "Ludhiana", state: "Punjab" },
  { name: "Madurai", state: "Tamil Nadu" },
  { name: "Meerut", state: "Uttar Pradesh" },
  { name: "Mumbai", state: "Maharashtra" },
  { name: "Mysuru", state: "Karnataka" },
  { name: "Nagpur", state: "Maharashtra" },
  { name: "Nashik", state: "Maharashtra" },
  { name: "Noida", state: "Uttar Pradesh" },
  { name: "Patna", state: "Bihar" },
  { name: "Pune", state: "Maharashtra" },
  { name: "Raipur", state: "Chhattisgarh" },
  { name: "Ranchi", state: "Jharkhand" },
  { name: "Surat", state: "Gujarat" },
  { name: "Thiruvananthapuram", state: "Kerala" },
  { name: "Varanasi", state: "Uttar Pradesh" },
]);

/** Supported household profile options. */
export const PROFILE_OPTIONS: readonly {
  readonly id: HouseholdProfile;
  readonly label: string;
  readonly hint: string;
}[] = Object.freeze([
  { id: "parent", label: "Parent / family", hint: "Includes school-run & child play timing" },
  { id: "senior", label: "Senior citizen", hint: "Conservative respiratory & walk thresholds" },
  { id: "professional", label: "Working commuter", hint: "Focuses on commute windows & masks" },
  { id: "student", label: "Student", hint: "Campus travel & outdoor sport safety" },
]);

/** Supported commute modes ordered by emission intensity. */
export const COMMUTE_MODES: readonly CommuteModeOption[] = Object.freeze([
  { id: "car", label: "Private car", kgCo2PerKm: 0.17 },
  { id: "auto", label: "Auto-rickshaw / cab", kgCo2PerKm: 0.11 },
  { id: "motorbike", label: "Two-wheeler", kgCo2PerKm: 0.08 },
  { id: "bus", label: "City bus", kgCo2PerKm: 0.05 },
  { id: "metro", label: "Metro / local rail", kgCo2PerKm: 0.03 },
  { id: "cycle", label: "Bicycle", kgCo2PerKm: 0 },
  { id: "walk", label: "Walk", kgCo2PerKm: 0 },
  { id: "wfh", label: "Work / study from home", kgCo2PerKm: 0 },
]);

/** Three one-tap household presets in the header. */
export const SAMPLE_PRESETS: readonly SamplePreset[] = Object.freeze([
  {
    id: "delhi-parent",
    label: "Delhi parent",
    city: "Delhi",
    profile: "parent",
    hasKids: true,
    hasSeniors: false,
    commuteMode: "car",
    commuteKm: 12,
    hasPurifier: true,
    hasPlants: true,
  },
  {
    id: "mumbai-senior",
    label: "Mumbai senior",
    city: "Mumbai",
    profile: "senior",
    hasKids: false,
    hasSeniors: true,
    commuteMode: "walk",
    commuteKm: 2,
    hasPurifier: false,
    hasPlants: true,
  },
  {
    id: "kolkata-pro",
    label: "Kolkata professional",
    city: "Kolkata",
    profile: "professional",
    hasKids: false,
    hasSeniors: false,
    commuteMode: "motorbike",
    commuteKm: 10,
    hasPurifier: false,
    hasPlants: false,
  },
]);

/** Returns the canonical city name if `input` matches a supported city ignoring case and outer whitespace. */
export function matchCityExact(input: string): string | null {
  const trimmed = input.trim().toLowerCase();
  if (trimmed.length === 0) return null;
  const hit = CITIES.find((city) => city.name.toLowerCase() === trimmed);
  return hit?.name ?? null;
}
