export const emailPattern = String.raw`[^\s@]+@[^\s@]+\.[^\s@]+`;
export const passwordRules = "Use at least 8 characters, including a lowercase letter, an uppercase letter, a number and a symbol.";
export const passwordHint = "Enter matching passwords. Use at least 8 characters, including a lowercase letter, an uppercase letter, a number and a symbol, and no more than 72 bytes.";

export function isAccountEmail(value: string) {
  return value.length <= 254 && new RegExp(`^${emailPattern}$`, "u").test(value);
}

export function isAccountPassword(value: string) {
  return value.length >= 8 && new TextEncoder().encode(value).length <= 72 &&
    /[a-z]/.test(value) && /[A-Z]/.test(value) && /[0-9]/.test(value) &&
    Array.from(value).some((character) => "!@#$%^&*()_+-=[]{};'\\:\"|<>?,./`~".includes(character));
}
