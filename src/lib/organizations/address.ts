export const NIGERIAN_STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno", "Cross River", "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu", "Federal Capital Territory", "Gombe", "Imo", "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi", "Kogi", "Kwara", "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo", "Plateau", "Rivers", "Sokoto", "Taraba", "Yobe", "Zamfara",
] as const;

type AddressInput = { street: string; landmark?: string; area: string; city: string; state: string; postalCode?: string };

export function formatNigerianOrganizationAddress(input: AddressInput) {
  const street = input.street.trim();
  const landmark = input.landmark?.trim() ?? "";
  const area = input.area.trim();
  const city = input.city.trim();
  const state = input.state.trim();
  const postalCode = input.postalCode?.trim() ?? "";
  if (street.length < 3 || street.length > 160) return { error: "Enter the street, building or estate address.", value: null };
  if (landmark.length > 120) return { error: "Keep the landmark or additional address below 120 characters.", value: null };
  if (area.length < 2 || area.length > 100) return { error: "Enter the area, district or estate name.", value: null };
  if (city.length < 2 || city.length > 100) return { error: "Enter the city or town.", value: null };
  if (!NIGERIAN_STATES.includes(state as (typeof NIGERIAN_STATES)[number])) return { error: "Choose a valid Nigerian state.", value: null };
  if (postalCode && !/^\d{6}$/.test(postalCode)) return { error: "A Nigerian postal code must contain six digits.", value: null };
  const value = [street, landmark, area, city, `${state}${postalCode ? ` ${postalCode}` : ""}`, "Nigeria"].filter(Boolean).join(", ");
  if (value.length > 500) return { error: "The complete address is too long.", value: null };
  return { error: null, value };
}
