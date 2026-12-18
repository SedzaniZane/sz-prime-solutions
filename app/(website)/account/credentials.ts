export const emailPattern = String.raw`[^\s@]+@[^\s@]+\.[^\s@]+`;
export const passwordRules = "Use at least 12 characters, including a letter, a number and a symbol.";
export const passwordHint = "Enter matching passwords. Use at least 12 characters, including a letter, a number and a symbol, and no more than 72 bytes.";

export function isAccountEmail(value: string) {
  return value.length <= 254 && new RegExp(`^${emailPattern}$`, "u").test(value);
}

export function isAccountPassword(value: string) {
  return value.length >= 12 && new TextEncoder().encode(value).length <= 72 &&
    /\p{L}/u.test(value) && /[0-9]/.test(value) && /[\p{P}\p{S}]/u.test(value);
}
