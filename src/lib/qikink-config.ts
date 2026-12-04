export type QikinkEnv = "live" | "sandbox";

/**
 * Fail safe: only an explicit "live" value selects Qikink's live API.
 * Missing or mistyped values use the sandbox instead.
 */
export function resolveQikinkEnv(value: string | undefined): QikinkEnv {
  return value === "live" ? "live" : "sandbox";
}

export function qikinkBaseUrl(mode: QikinkEnv): string {
  return mode === "live"
    ? "https://api.qikink.com"
    : "https://sandbox.qikink.com";
}

/** The admin test-order tool must never be allowed to submit to live Qikink. */
export function canCreateQikinkTestOrder(value: string | undefined): boolean {
  return value === "sandbox";
}
