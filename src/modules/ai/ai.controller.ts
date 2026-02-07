import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiSecurity } from '@nestjs/swagger';
import { AiService } from './ai.service';
import { JwtOrApiKeyGuard } from '../auth/guards/jwt-or-api-key.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CompanyId } from '../../common/decorators/company-id.decorator';

@ApiTags('AI')
@Controller('ai')
@UseGuards(JwtOrApiKeyGuard, TenantGuard)
@ApiSecurity('Bearer')
@ApiSecurity('api-key')
export class AiController {
  constructor(private aiService: AiService) {}

  @Get('recommendations')
  @ApiOperation({
    summary: 'Get AI decisions (sponsor status + actions) for a deal',
  })
  async getRecommendations(
    @CompanyId() companyId: string,
    @Query('dealId') dealId: string,
  ) {
    if (!dealId) {
      return { dealId: null, analyses: [] };
    }
    return this.aiService.getRecommendationsForDeal(companyId, dealId);
  }
}
