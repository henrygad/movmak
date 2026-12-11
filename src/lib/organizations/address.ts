export const NIGERIAN_STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno", "Cross River", "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu", "Federal Capital Territory", "Gombe", "Imo", "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi", "Kogi", "Kwara", "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo", "Plateau", "Rivers", "Sokoto", "Taraba", "Yobe", "Zamfara",
] as const;

export type NigerianOrganizationAddressInput = { country: string; state: string; lga: string; street: string; additional?: string };

export function formatNigerianOrganizationAddress(input: NigerianOrganizationAddressInput) {
  const country = input.country.trim();
  const state = input.state.trim();
  const lga = input.lga.trim();
  const street = input.street.trim();
  const additional = input.additional?.trim() ?? "";
  if (country !== "Nigeria") return { error: "Movmak V1 currently supports Nigerian organization addresses.", value: null };
  if (!NIGERIAN_STATES.includes(state as (typeof NIGERIAN_STATES)[number])) return { error: "Choose a valid Nigerian state.", value: null };
  if (lga.length < 2 || lga.length > 100) return { error: "Enter the Local Government Area (LGA).", value: null };
  if (street.length < 3 || street.length > 160) return { error: "Enter the street, building or estate address.", value: null };
  if (additional.length > 160) return { error: "Keep the additional address below 160 characters.", value: null };
  const value = [street, additional, `${lga} LGA`, state, country].filter(Boolean).join(", ");
  if (value.length > 500) return { error: "The complete address is too long.", value: null };
  return { error: null, value };
}
