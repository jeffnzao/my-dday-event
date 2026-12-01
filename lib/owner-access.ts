export type OwnerAccessState = "loading" | "unauthenticated" | "owner";

export function ownerAccessFromSession(status: number, payload: unknown): Exclude<OwnerAccessState, "loading"> {
  if (!payload || typeof payload !== "object") return "unauthenticated";
  const session = payload as Record<string, unknown>;
  return status === 200 && session.access === "owner" && session.owner === true
    ? "owner"
    : "unauthenticated";
}
