import { describe, it, expect } from "vitest";
import { buildActions, evaluateConditions } from "../rule-engine";
import { Conditions, GmailEvent } from "../validation";

const sampleEvent: GmailEvent = {
  email: {
    subject: "Pricing request for Q2",
    from: "alice@acme.com",
    fromDomain: "acme.com",
    firstName: "Alice",
    lastName: "Doe",
  },
};

describe("rule engine", () => {
  it("matches containsAny + notIn", () => {
    const conditions: Conditions = {
      all: [
        { field: "email.subject", op: "containsAny", value: ["pricing"] },
        { field: "email.fromDomain", op: "notIn", value: ["gmail.com"] },
      ],
    };
    expect(evaluateConditions(conditions, sampleEvent)).toBe(true);
  });

  it("fails when subject does not match", () => {
    const conditions: Conditions = {
      all: [{ field: "email.subject", op: "containsAny", value: ["demo"] }],
    };
    expect(evaluateConditions(conditions, sampleEvent)).toBe(false);
  });

  it("supports any conditions", () => {
    const conditions: Conditions = {
      any: [
        { field: "email.fromDomain", op: "equals", value: "acme.com" },
        { field: "email.fromDomain", op: "equals", value: "example.com" },
      ],
    };
    expect(evaluateConditions(conditions, sampleEvent)).toBe(true);
  });

  it("supports exists and notEmpty", () => {
    const conditions: Conditions = {
      all: [
        { field: "email.from", op: "exists" },
        { field: "email.subject", op: "notEmpty" },
      ],
    };
    expect(evaluateConditions(conditions, sampleEvent)).toBe(true);
  });

  it("renders action templates", () => {
    const actions = {
      hubspot: [
        {
          type: "createTask",
          map: {
            title: "Follow-up: {{email.subject}}",
            due: "{{nowPlusDays(1)}}",
          },
        },
      ],
    };
    const rendered = buildActions(actions, sampleEvent) as {
      hubspot: { map: { title: string; due: string } }[];
    };
    expect(rendered.hubspot[0].map.title).toContain("Pricing request");
    expect(rendered.hubspot[0].map.due).toMatch(/T/);
  });
});
