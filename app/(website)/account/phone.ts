import { getCountries, getCountryCallingCode, isSupportedCountry, parsePhoneNumberFromString } from "libphonenumber-js/min";

export const defaultPhoneRegion = "ZA";

const displayNames = new Intl.DisplayNames("en-ZA", { type: "region" });
export const phoneRegions = getCountries().map((region) => ({
  region,
  diallingCode: `+${getCountryCallingCode(region)}`,
  name: displayNames.of(region) ?? region,
})).sort((a, b) => a.name.localeCompare(b.name, "en-ZA"));

export function accountPhone(input: string, region: string) {
  if (!input || input.length > 40 || !isSupportedCountry(region)) return null;
  const number = parsePhoneNumberFromString(input, { defaultCountry: region, extract: false });
  if (!number?.isValid() || number.countryCallingCode !== getCountryCallingCode(region) ||
    (number.country && number.country !== region)) return null;
  return number.number;
}
