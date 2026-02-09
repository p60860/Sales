const templatePattern = /\{\{([^}]+)\}\}/g;

function nowPlusDays(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString();
}

function getByPath(obj: Record<string, unknown>, path: string) {
  return path.split(".").reduce<unknown>((acc, key) => {
    if (acc && typeof acc === "object" && key in (acc as Record<string, unknown>)) {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj);
}

export function resolveTemplate(value: unknown, context: Record<string, unknown>): unknown {
  if (typeof value === "string") {
    return value.replace(templatePattern, (_, raw) => {
      const trimmed = raw.trim();
      if (trimmed.startsWith("nowPlusDays(") && trimmed.endsWith(")")) {
        const number = Number(trimmed.slice("nowPlusDays(".length, -1));
        return Number.isNaN(number) ? "" : nowPlusDays(number);
      }
      const result = getByPath(context, trimmed);
      return result === undefined || result === null ? "" : String(result);
    });
  }
  if (Array.isArray(value)) {
    return value.map((item) => resolveTemplate(item, context));
  }
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>);
    return Object.fromEntries(entries.map(([k, v]) => [k, resolveTemplate(v, context)]));
  }
  return value;
}
