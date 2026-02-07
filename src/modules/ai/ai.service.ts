import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SponsorAnalysis } from './entities/sponsor-analysis.entity';
import { AiRecommendation } from './entities/ai-recommendation.entity';
import {
  getPrompt,
  DEFAULT_PROMPT_VERSION,
} from './prompts/versions';
import {
  SponsorAnalysisResponse,
  validateSponsorResponse,
} from './schemas/sponsor-response.schema';

@Injectable()
export class AiService {
  private apiKey: string;
  private baseUrl: string;
  private model: string;

  constructor(
    private config: ConfigService,
    @InjectRepository(SponsorAnalysis)
    private analysisRepo: Repository<SponsorAnalysis>,
    @InjectRepository(AiRecommendation)
    private recommendationRepo: Repository<AiRecommendation>,
  ) {
    this.apiKey = this.config.get('ai.apiKey', '');
    this.baseUrl = this.config.get('ai.baseUrl', '');
    this.model = this.config.get('ai.model', '');
  }

  async analyzeDeal(
    companyId: string,
    dealId: string,
    payload: Record<string, unknown>,
    options?: { promptVersion?: string },
  ): Promise<{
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
  }> {
    const version = options?.promptVersion ?? DEFAULT_PROMPT_VERSION;
    const prompt = getPrompt(version);
    const userMessage = prompt.userTemplate.replace(
      '{{payload}}',
      JSON.stringify(payload, null, 2),
    );

    const rawResponse = await this.callLlm(prompt.system, userMessage);
    const parsed = this.parseJsonResponse(rawResponse);
    if (!validateSponsorResponse(parsed)) {
      throw new Error('AI response did not match expected schema');
    }

    const analysis = this.analysisRepo.create({
      dealId,
      powerSponsorId: parsed.powerSponsorId ?? null,
      powerSponsorLabel: parsed.powerSponsorLabel ?? null,
      confidence: parsed.confidence ?? null,
      promptVersion: version,
      rawResponse: parsed as unknown as Record<string, unknown>,
    });
    const savedAnalysis = await this.analysisRepo.save(analysis);

    const recs: AiRecommendation[] = [];
    for (const r of parsed.recommendations) {
      const rec = this.recommendationRepo.create({
        sponsorAnalysisId: savedAnalysis.id,
        actionType: r.actionType,
        title: r.title ?? null,
        description: r.description ?? null,
        payload: r.payload ?? null,
        executed: false,
      });
      recs.push(await this.recommendationRepo.save(rec));
    }

    return {
      dealId,
      analysisId: savedAnalysis.id,
      powerSponsorId: savedAnalysis.powerSponsorId,
      powerSponsorLabel: savedAnalysis.powerSponsorLabel,
      confidence: savedAnalysis.confidence != null ? Number(savedAnalysis.confidence) : null,
      promptVersion: version,
      recommendations: recs.map((rec) => ({
        id: rec.id,
        actionType: rec.actionType,
        title: rec.title,
        description: rec.description,
        payload: rec.payload,
      })),
    };
  }

  private async callLlm(system: string, user: string): Promise<string> {
    if (!this.apiKey) {
      return JSON.stringify({
        powerSponsorId: null,
        powerSponsorLabel: null,
        confidence: 0,
        recommendations: [],
      });
    }
    const url = `${this.baseUrl.replace(/\/$/, '')}/chat/completions`;
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
        temperature: 0.2,
      }),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`LLM API error ${res.status}: ${text}`);
    }
    const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const content = data.choices?.[0]?.message?.content ?? '';
    return content.trim();
  }

  private parseJsonResponse(raw: string): unknown {
    const cleaned = raw.replace(/^```json\s*/i, '').replace(/\s*```\s*$/i, '').trim();
    return JSON.parse(cleaned) as unknown;
  }

  async getRecommendationsForDeal(
    companyId: string,
    dealId: string,
  ): Promise<{
    dealId: string;
    analyses: Array<{
      id: string;
      powerSponsorId: string | null;
      powerSponsorLabel: string | null;
      confidence: number | null;
      promptVersion: string;
      createdAt: string;
      recommendations: Array<{
        id: string;
        actionType: string;
        title: string | null;
        description: string | null;
        payload: Record<string, unknown> | null;
        executed: boolean;
        executedAt: string | null;
      }>;
    }>;
  }> {
    const analyses = await this.analysisRepo.find({
      where: { dealId, deal: { companyId } },
      relations: ['deal', 'recommendations'],
      order: { createdAt: 'DESC' },
    });
    return {
      dealId,
      analyses: analyses.map((a) => ({
        id: a.id,
        powerSponsorId: a.powerSponsorId,
        powerSponsorLabel: a.powerSponsorLabel,
        confidence: a.confidence != null ? Number(a.confidence) : null,
        promptVersion: a.promptVersion,
        createdAt: a.createdAt.toISOString(),
        recommendations: a.recommendations.map((r) => ({
          id: r.id,
          actionType: r.actionType,
          title: r.title,
          description: r.description,
          payload: r.payload,
          executed: r.executed,
          executedAt: r.executedAt?.toISOString() ?? null,
        })),
      })),
    };
  }
}
