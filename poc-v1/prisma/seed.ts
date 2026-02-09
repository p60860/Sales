import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.rule.create({
    data: {
      name: "Hot lead -> HubSpot + Slack",
      enabled: true,
      sourceApp: "gmail",
      targetApp: "hubspot",
      conditionsJson: {
        all: [
          { field: "email.subject", op: "containsAny", value: ["demo", "pricing", "devis"] },
          { field: "email.fromDomain", op: "notIn", value: ["gmail.com", "yahoo.com"] },
        ],
      },
      actionsJson: {
        hubspot: [
          {
            type: "upsertContact",
            map: {
              email: "{{email.from}}",
              firstname: "{{email.firstName}}",
              lastname: "{{email.lastName}}",
            },
          },
          {
            type: "createTask",
            map: {
              title: "Follow-up: {{email.subject}}",
              due: "{{nowPlusDays(1)}}",
            },
          },
        ],
        slack: [
          {
            type: "postMessage",
            map: {
              channel: "#sales-test",
              text: "New HOT lead: {{email.from}} | {{email.subject}}",
            },
          },
        ],
      },
    },
  });
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
