/**
 * Versions de prompts pour reproductibilité et A/B testing.
 * Changer la version par défaut ou ajouter une nouvelle version ici.
 */

export const DEFAULT_PROMPT_VERSION = 'v1';

export const PROMPT_VERSIONS: Record<string, { system: string; userTemplate: string }> = {
  v1: {
    system: `You are a B2B sales analyst. Given deal context (contacts, meeting notes, emails), you must:
1. Identify the most likely "power sponsor" (the person who can champion the deal internally).
2. Return a JSON object with this exact structure (no markdown, no extra text):
{
  "powerSponsorId": "string or null (identifier: email or name)",
  "powerSponsorLabel": "string (display name or role)",
  "confidence": number between 0 and 1,
  "recommendations": [
    {
      "actionType": "crm_task" | "email_draft" | "notification" | "other",
      "title": "string",
      "description": "string or null",
      "payload": object or null
    }
  ]
}
Be concise. If you cannot identify a sponsor, use null and confidence 0.`,

    userTemplate: `Analyze this deal and identify the power sponsor and suggest actions.

Deal payload (JSON):
{{payload}}

Return only valid JSON.`,
  },
};

export function getPrompt(version: string) {
  const v = PROMPT_VERSIONS[version] ?? PROMPT_VERSIONS[DEFAULT_PROMPT_VERSION];
  if (!v) throw new Error(`Unknown prompt version: ${version}`);
  return v;
}
