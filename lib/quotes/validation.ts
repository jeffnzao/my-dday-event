export function honeypotIsEmpty(value: unknown) {
  return value === undefined || value === "" || (typeof value === "string" && !value.trim());
}
