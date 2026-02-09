import { Actions, Condition, Conditions, GmailEvent } from "./validation";
import { resolveTemplate } from "./template";

function getByPath(obj: Record<string, unknown>, path: string): unknown {
  return path.split(".").reduce<unknown>((acc, key) => {
    if (acc && typeof acc === "object" && key in (acc as Record<string, unknown>)) {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj);
}

function containsAny(value: unknown, expected: unknown): boolean {
  if (typeof value !== "string" || !Array.isArray(expected)) return false;
  return expected.some((item) => typeof item === "string" && value.toLowerCase().includes(item.toLowerCase()));
}

function isIn(value: unknown, expected: unknown): boolean {
  if (!Array.isArray(expected)) return false;
  return expected.includes(value);
}

function equals(value: unknown, expected: unknown): boolean {
  return value === expected;
}

function exists(value: unknown): boolean {
  return value !== undefined && value !== null;
}

function notEmpty(value: unknown): boolean {
  if (typeof value === "string") return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  return value !== undefined && value !== null;
}

export function evaluateCondition(condition: Condition, context: Record<string, unknown>): boolean {
  const value = getByPath(context, condition.field);
  switch (condition.op) {
    case "containsAny":
      return containsAny(value, condition.value);
    case "notIn":
      return !isIn(value, condition.value);
    case "in":
      return isIn(value, condition.value);
    case "equals":
      return equals(value, condition.value);
    case "exists":
      return exists(value);
    case "notEmpty":
      return notEmpty(value);
    default:
      return false;
  }
}

export function evaluateConditions(conditions: Conditions, context: Record<string, unknown>): boolean {
  const all = conditions.all ?? [];
  const any = conditions.any ?? [];
  const allPass = all.every((cond) => evaluateCondition(cond, context));
  const anyPass = any.length === 0 ? true : any.some((cond) => evaluateCondition(cond, context));
  return allPass && anyPass;
}

export function buildActions(actions: Actions, event: GmailEvent) {
  const context = {
    email: event.email,
    meta: event.meta ?? {},
  };
  return resolveTemplate(actions, context);
}
