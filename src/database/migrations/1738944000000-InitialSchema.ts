import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1738944000000 implements MigrationInterface {
  name = 'InitialSchema1738944000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "companies" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "name" character varying(255) NOT NULL,
        "slug" character varying(255),
        "active" boolean NOT NULL DEFAULT true,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_companies_slug" UNIQUE ("slug"),
        CONSTRAINT "PK_companies" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "company_id" uuid NOT NULL,
        "email" character varying(255) NOT NULL,
        "passwordHash" character varying(255) NOT NULL,
        "firstName" character varying(255),
        "lastName" character varying(255),
        "active" boolean NOT NULL DEFAULT true,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_users_email" UNIQUE ("email"),
        CONSTRAINT "PK_users" PRIMARY KEY ("id"),
        CONSTRAINT "FK_users_company" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "api_keys" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "company_id" uuid NOT NULL,
        "name" character varying(255) NOT NULL,
        "key_hash" character varying(255) NOT NULL,
        "key_prefix" character varying(20) NOT NULL,
        "active" boolean NOT NULL DEFAULT true,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_api_keys" PRIMARY KEY ("id"),
        CONSTRAINT "FK_api_keys_company" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "deals" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "company_id" uuid NOT NULL,
        "external_id" character varying(255),
        "title" character varying(500),
        "value" numeric(12,2),
        "stage" character varying(50),
        "payload" jsonb,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_deals" PRIMARY KEY ("id"),
        CONSTRAINT "FK_deals_company" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "sponsor_analyses" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "deal_id" uuid NOT NULL,
        "power_sponsor_id" character varying(255),
        "power_sponsor_label" character varying(500),
        "confidence" numeric(5,4),
        "prompt_version" character varying(50) NOT NULL DEFAULT 'v1',
        "raw_response" jsonb,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_sponsor_analyses" PRIMARY KEY ("id"),
        CONSTRAINT "FK_sponsor_analyses_deal" FOREIGN KEY ("deal_id") REFERENCES "deals"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "ai_recommendations" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "sponsor_analysis_id" uuid NOT NULL,
        "action_type" character varying(50) NOT NULL,
        "title" text,
        "description" text,
        "payload" jsonb,
        "executed" boolean NOT NULL DEFAULT false,
        "executed_at" TIMESTAMP WITH TIME ZONE,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_ai_recommendations" PRIMARY KEY ("id"),
        CONSTRAINT "FK_ai_recommendations_sponsor_analysis" FOREIGN KEY ("sponsor_analysis_id") REFERENCES "sponsor_analyses"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "workflow_execution_logs" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "company_id" uuid NOT NULL,
        "workflow_id" character varying(255),
        "deal_id" uuid,
        "status" character varying(50) NOT NULL,
        "error_message" text,
        "metadata" jsonb,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_workflow_execution_logs" PRIMARY KEY ("id"),
        CONSTRAINT "FK_workflow_execution_logs_company" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "workflow_execution_logs"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "ai_recommendations"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "sponsor_analyses"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "deals"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "api_keys"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "users"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "companies"`);
  }
}
