export const resetCooldownSeconds = 120;
export const resetCooldownCookie = "sz-client-reset-retry";
export const resetRequestMessage = "If an account exists for this email address, we’ve sent a reset link. Check your inbox or spam folder, then open the link in this browser.";

export function activeResetDeadline(value: string | undefined) {
  const deadline = Number(value);
  const now = Date.now();
  return Number.isSafeInteger(deadline) && deadline > now && deadline <= now + resetCooldownSeconds * 1000
    ? deadline
    : 0;
}
