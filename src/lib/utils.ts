import { clsx } from "clsx";

export function cn(...parts: Array<string | false | null | undefined>) {
  return clsx(parts);
}

export function toTitleCase(value: string) {
  return value
    .split(" ")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function budgetValue(level: "free" | "$" | "$$" | "$$$") {
  const map = { free: 0, "$": 1, "$$": 2, "$$$": 3 } as const;
  return map[level];
}
