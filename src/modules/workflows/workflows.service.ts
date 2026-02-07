import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Deal } from './entities/deal.entity';
import { AiService } from '../ai/ai.service';

export interface AnalyzeDealInput {
  dealId?: string;
  externalId?: string;
  title?: string;
  value?: number;
  stage?: string;
  /** Données pour l’IA : résumé, contacts, notes de réunion */
  payload?: Record<string, unknown>;
  /** Version du prompt (ex. v1, v2) pour reproductibilité */
  promptVersion?: string;
}

export interface AnalyzeDealResult {
  dealId: string;
  analysisId: string;
  powerSponsorId: string | null;
  powerSponsorLabel: string | null;
  confidence: number | null;
  promptVersion: string;
  recommendations: Array<{
    id: string;
    actionType: string;
    title: string | null;
    description: string | null;
    payload: Record<string, unknown> | null;
  }>;
}

@Injectable()
export class WorkflowsService {
  constructor(
    @InjectRepository(Deal)
    private dealRepo: Repository<Deal>,
    private aiService: AiService,
  ) {}

  async findDealByCompanyAndId(
    companyId: string,
    dealId: string,
  ): Promise<Deal | null> {
    return this.dealRepo.findOne({
      where: { id: dealId, companyId },
    });
  }

  async findOrCreateDeal(
    companyId: string,
    input: AnalyzeDealInput,
  ): Promise<Deal> {
    if (input.dealId) {
      const existing = await this.dealRepo.findOne({
        where: { id: input.dealId, companyId },
      });
      if (existing) {
        if (input.payload) {
          existing.payload = { ...existing.payload, ...input.payload } as Record<string, unknown>;
          await this.dealRepo.save(existing);
        }
        return existing;
      }
    }
    if (input.externalId) {
      const byExternal = await this.dealRepo.findOne({
        where: { externalId: input.externalId, companyId },
      });
      if (byExternal) {
        if (input.payload || input.title || input.stage || input.value != null) {
          if (input.payload) byExternal.payload = { ...byExternal.payload, ...input.payload } as Record<string, unknown>;
          if (input.title != null) byExternal.title = input.title;
          if (input.stage != null) byExternal.stage = input.stage;
          if (input.value != null) byExternal.value = input.value;
          await this.dealRepo.save(byExternal);
        }
        return byExternal;
      }
    }

    const deal = this.dealRepo.create({
      companyId,
      externalId: input.externalId ?? null,
      title: input.title ?? null,
      value: input.value ?? null,
      stage: input.stage ?? null,
      payload: input.payload ?? null,
    });
    return this.dealRepo.save(deal);
  }

  async analyzeDeal(
    companyId: string,
    input: AnalyzeDealInput,
  ): Promise<AnalyzeDealResult> {
    const deal = await this.findOrCreateDeal(companyId, input);
    return this.aiService.analyzeDeal(companyId, deal.id, deal.payload ?? {}, {
      promptVersion: input.promptVersion,
    });
  }
}
