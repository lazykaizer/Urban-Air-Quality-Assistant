/** Metadata and fixed coordinates for a supported Indian city. */
export interface CityRecord {
  /** Canonical city display name used by the API and UI selector. */
  readonly name: string;
  /** Indian state or union territory name. */
  readonly state: string;
  /** WGS84 latitude in decimal degrees. */
  readonly lat: number;
  /** WGS84 longitude in decimal degrees. */
  readonly lon: number;
}

/**
 * Authoritative server-side table of 48 supported Indian cities (alphabetical).
 * Coordinates never come from client input, eliminating SSRF surface.
 */
export const CITIES: readonly CityRecord[] = Object.freeze([
  { name: "Agra", state: "Uttar Pradesh", lat: 27.1767, lon: 78.0081 },
  { name: "Ahmedabad", state: "Gujarat", lat: 23.0225, lon: 72.5714 },
  { name: "Aizawl", state: "Mizoram", lat: 23.7271, lon: 92.7176 },
  { name: "Ajmer", state: "Rajasthan", lat: 26.4499, lon: 74.6399 },
  { name: "Amritsar", state: "Punjab", lat: 31.634, lon: 74.8723 },
  { name: "Aurangabad", state: "Maharashtra", lat: 19.8762, lon: 75.3433 },
  { name: "Bengaluru", state: "Karnataka", lat: 12.9716, lon: 77.5946 },
  { name: "Bhopal", state: "Madhya Pradesh", lat: 23.2599, lon: 77.4126 },
  { name: "Bhubaneswar", state: "Odisha", lat: 20.2961, lon: 85.8245 },
  { name: "Chandigarh", state: "Chandigarh", lat: 30.7333, lon: 76.7794 },
  { name: "Chennai", state: "Tamil Nadu", lat: 13.0827, lon: 80.2707 },
  { name: "Coimbatore", state: "Tamil Nadu", lat: 11.0168, lon: 76.9558 },
  { name: "Dehradun", state: "Uttarakhand", lat: 30.3165, lon: 78.0322 },
  { name: "Delhi", state: "Delhi", lat: 28.6139, lon: 77.209 },
  { name: "Dhanbad", state: "Jharkhand", lat: 23.7957, lon: 86.4304 },
  { name: "Faridabad", state: "Haryana", lat: 28.4089, lon: 77.3178 },
  { name: "Ghaziabad", state: "Uttar Pradesh", lat: 28.6692, lon: 77.4538 },
  { name: "Gorakhpur", state: "Uttar Pradesh", lat: 26.7606, lon: 83.3732 },
  { name: "Gurugram", state: "Haryana", lat: 28.4595, lon: 77.0266 },
  { name: "Guwahati", state: "Assam", lat: 26.1445, lon: 91.7362 },
  { name: "Gwalior", state: "Madhya Pradesh", lat: 26.2183, lon: 78.1828 },
  { name: "Hyderabad", state: "Telangana", lat: 17.385, lon: 78.4867 },
  { name: "Imphal", state: "Manipur", lat: 24.817, lon: 93.9368 },
  { name: "Indore", state: "Madhya Pradesh", lat: 22.7196, lon: 75.8577 },
  { name: "Jabalpur", state: "Madhya Pradesh", lat: 23.1815, lon: 79.9864 },
  { name: "Jaipur", state: "Rajasthan", lat: 26.9124, lon: 75.7873 },
  { name: "Jalandhar", state: "Punjab", lat: 31.326, lon: 75.5762 },
  { name: "Jammu", state: "Jammu and Kashmir", lat: 32.7266, lon: 74.857 },
  { name: "Jodhpur", state: "Rajasthan", lat: 26.2389, lon: 73.0243 },
  { name: "Kanpur", state: "Uttar Pradesh", lat: 26.4499, lon: 80.3319 },
  { name: "Kochi", state: "Kerala", lat: 9.9312, lon: 76.2673 },
  { name: "Kolkata", state: "West Bengal", lat: 22.5726, lon: 88.3639 },
  { name: "Lucknow", state: "Uttar Pradesh", lat: 26.8467, lon: 80.9462 },
  { name: "Ludhiana", state: "Punjab", lat: 30.901, lon: 75.8573 },
  { name: "Madurai", state: "Tamil Nadu", lat: 9.9252, lon: 78.1198 },
  { name: "Meerut", state: "Uttar Pradesh", lat: 28.9845, lon: 77.7064 },
  { name: "Mumbai", state: "Maharashtra", lat: 19.076, lon: 72.8777 },
  { name: "Mysuru", state: "Karnataka", lat: 12.2958, lon: 76.6394 },
  { name: "Nagpur", state: "Maharashtra", lat: 21.1458, lon: 79.0882 },
  { name: "Nashik", state: "Maharashtra", lat: 19.9975, lon: 73.7898 },
  { name: "Noida", state: "Uttar Pradesh", lat: 28.5355, lon: 77.391 },
  { name: "Patna", state: "Bihar", lat: 25.5941, lon: 85.1376 },
  { name: "Pune", state: "Maharashtra", lat: 18.5204, lon: 73.8567 },
  { name: "Raipur", state: "Chhattisgarh", lat: 21.2514, lon: 81.6296 },
  { name: "Ranchi", state: "Jharkhand", lat: 23.3441, lon: 85.3096 },
  { name: "Surat", state: "Gujarat", lat: 21.1702, lon: 72.8311 },
  { name: "Thiruvananthapuram", state: "Kerala", lat: 8.5241, lon: 76.9366 },
  { name: "Varanasi", state: "Uttar Pradesh", lat: 25.3176, lon: 82.9739 },
]);

const CITY_BY_NAME = new Map<string, CityRecord>(
  CITIES.map((city) => [city.name, city]),
);

/** Non-empty tuple of supported city names for Zod enum validation. */
export const CITY_NAMES = CITIES.map((city) => city.name) as unknown as readonly [
  string,
  ...string[],
];

/**
 * Looks up a city record by exact canonical name.
 * Returns `undefined` when the city is not in the server table.
 */
export function findCity(name: string): CityRecord | undefined {
  return CITY_BY_NAME.get(name);
}
