/**
 * Schéma de validation pour la réponse LLM (sponsor + recommandations).
 * Utilisé pour valider le JSON retourné par le modèle.
 */

export const sponsorAnalysisResponseSchema = {
  type: 'object',
  required: ['recommendations'],
  properties: {
    powerSponsorId: { type: ['string', 'null'] },
    powerSponsorLabel: { type: ['string', 'null'] },
    confidence: { type: ['number', 'null'], minimum: 0, maximum: 1 },
    recommendations: {
      type: 'array',
      items: {
        type: 'object',
        required: ['actionType'],
        properties: {
          actionType: {
            type: 'string',
            enum: ['crm_task', 'email_draft', 'notification', 'other'],
          },
          title: { type: ['string', 'null'] },
          description: { type: ['string', 'null'] },
          payload: { type: ['object', 'null'] },
        },
      },
    },
  },
} as const;

export type SponsorAnalysisResponse = {
  powerSponsorId: string | null;
  powerSponsorLabel: string | null;
  confidence: number | null;
  recommendations: Array<{
    actionType: 'crm_task' | 'email_draft' | 'notification' | 'other';
    title: string | null;
    description: string | null;
    payload: Record<string, unknown> | null;
  }>;
};

/** Validation simple (sans lib externe) pour éviter une dépendance ajax. En prod on peut utiliser ajv. */
export function validateSponsorResponse(obj: unknown): obj is SponsorAnalysisResponse {
  if (!obj || typeof obj !== 'object') return false;
  const o = obj as Record<string, unknown>;
  if (!Array.isArray(o.recommendations)) return false;
  for (const r of o.recommendations) {
    if (!r || typeof r !== 'object') return false;
    const rec = r as Record<string, unknown>;
    const actionType = rec.actionType;
    if (
      actionType !== 'crm_task' &&
      actionType !== 'email_draft' &&
      actionType !== 'notification' &&
      actionType !== 'other'
    ) {
      return false;
    }
  }
  return true;
}
