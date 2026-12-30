export const PASSWORD_MIN_LENGTH = 6;
export const PASSWORD_MAX_LENGTH = 15;
export const PASSWORD_POLICY_MESSAGE =
  "Use 6–15 characters and include at least one number.";

/** Shared client/server password policy for all credential-setting flows. */
export function isValidPassword(value: unknown): value is string {
  return typeof value === "string"
    && value.length >= PASSWORD_MIN_LENGTH
    && value.length <= PASSWORD_MAX_LENGTH
    && /\d/.test(value);
}
