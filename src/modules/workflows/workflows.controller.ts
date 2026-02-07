import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiSecurity } from '@nestjs/swagger';
import { WorkflowsService, AnalyzeDealInput, AnalyzeDealResult } from './workflows.service';
import { JwtOrApiKeyGuard } from '../auth/guards/jwt-or-api-key.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CompanyId } from '../../common/decorators/company-id.decorator';

class AnalyzeDealBodyDto {
  dealId?: string;
  externalId?: string;
  title?: string;
  value?: number;
  stage?: string;
  payload?: Record<string, unknown>;
  promptVersion?: string;
}

@ApiTags('Workflows')
@Controller('workflows')
@UseGuards(JwtOrApiKeyGuard, TenantGuard)
@ApiSecurity('Bearer')
@ApiSecurity('api-key')
export class WorkflowsController {
  constructor(private workflowsService: WorkflowsService) {}

  @Post('analyze')
  @ApiOperation({
    summary: 'Analyze a deal (n8n or app). Detects power sponsor and returns AI recommendations.',
  })
  async analyze(
    @CompanyId() companyId: string,
    @Body() body: AnalyzeDealBodyDto,
  ): Promise<AnalyzeDealResult> {
    const input: AnalyzeDealInput = {
      dealId: body.dealId,
      externalId: body.externalId,
      title: body.title,
      value: body.value,
      stage: body.stage,
      payload: body.payload,
      promptVersion: body.promptVersion,
    };
    return this.workflowsService.analyzeDeal(companyId, input);
  }
}
