export const resetCooldownSeconds = 120;
export const resetCooldownCookie = "sz-client-reset-retry";
export const recoveryTokenCookie = "sz-client-recovery";
export const resetRequestMessage = "If an account exists for this email address, we’ve sent a reset link. Open the latest email to choose a new password.";

export function isRecoveryToken(value: string | null | undefined): value is string {
  return typeof value === "string" && /^(?:pkce_)?[a-f0-9]{48,128}$/i.test(value);
}

export function activeResetDeadline(value: string | undefined) {
  const deadline = Number(value);
  const now = Date.now();
  return Number.isSafeInteger(deadline) && deadline > now && deadline <= now + resetCooldownSeconds * 1000
    ? deadline
    : 0;
}
