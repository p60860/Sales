import { z } from "zod";

export const conditionSchema = z.object({
  field: z.string(),
  op: z.enum([
    "containsAny",
    "notIn",
    "in",
    "equals",
    "exists",
    "notEmpty",
  ]),
  value: z.any().optional(),
});

export const conditionsSchema = z.object({
  all: z.array(conditionSchema).optional(),
  any: z.array(conditionSchema).optional(),
});

export const actionsSchema = z.record(
  z.string(),
  z.array(
    z.object({
      type: z.string(),
      map: z.record(z.string(), z.any()).default({}),
    }),
  ),
);

export const ruleSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(2),
  enabled: z.boolean().default(true),
  sourceApp: z.string(),
  targetApp: z.string(),
  conditionsJson: conditionsSchema,
  actionsJson: actionsSchema,
});

export const gmailEventSchema = z.object({
  email: z.object({
    subject: z.string().optional(),
    from: z.string(),
    fromDomain: z.string().optional(),
    firstName: z.string().optional(),
    lastName: z.string().optional(),
    to: z.array(z.string()).optional(),
    cc: z.array(z.string()).optional(),
    body: z.string().optional(),
  }),
  meta: z
    .object({
      source: z.string().default("gmail"),
      messageId: z.string().optional(),
      receivedAt: z.string().optional(),
    })
    .optional(),
});

export type GmailEvent = z.infer<typeof gmailEventSchema>;
export type Conditions = z.infer<typeof conditionsSchema>;
export type Condition = z.infer<typeof conditionSchema>;
export type Actions = z.infer<typeof actionsSchema>;
