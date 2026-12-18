export const titles = ["Mr", "Ms", "Mrs", "Mx", "Dr", "Prof"];
export const genders = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "prefer_not_to_say", label: "Prefer not to say" },
];

export const provinces = ["Eastern Cape", "Free State", "Gauteng", "KwaZulu-Natal", "Limpopo", "Mpumalanga", "North West", "Northern Cape", "Western Cape"] as const;

export const contactFields = [
  { name: "mobile_phone", label: "Cell phone", type: "tel", autoComplete: "tel", maxLength: 24 },
  { name: "alternate_phone", label: "Alternate cell phone", type: "tel", autoComplete: "section-alternate tel", maxLength: 24 },
  { name: "address_line_1", label: "Address line 1", type: "text", autoComplete: "address-line1", maxLength: 120 },
  { name: "address_line_2", label: "Address line 2", type: "text", autoComplete: "address-line2", maxLength: 120 },
  { name: "city", label: "Town or city", type: "text", autoComplete: "address-level2", maxLength: 100 },
  { name: "province", label: "Province", type: "text", autoComplete: "address-level1", maxLength: 100 },
  { name: "postal_code", label: "Postal code", type: "text", autoComplete: "postal-code", maxLength: 16 },
] as const;

export type Profile = Partial<Record<(typeof contactFields)[number]["name"], string | null>> & {
  title?: string | null;
  gender?: string | null;
  date_of_birth?: string | null;
  marketing_email?: boolean;
};

export function todayInSouthAfrica() {
  const parts = new Intl.DateTimeFormat("en-ZA", { timeZone: "Africa/Johannesburg", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  return ["year", "month", "day"].map((type) => parts.find((part) => part.type === type)?.value).join("-");
}
