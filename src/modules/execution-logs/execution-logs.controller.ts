import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiSecurity } from '@nestjs/swagger';
import { ExecutionLogsService, CreateLogDto } from './execution-logs.service';
import { JwtOrApiKeyGuard } from '../auth/guards/jwt-or-api-key.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CompanyId } from '../../common/decorators/company-id.decorator';

class CreateLogBodyDto {
  workflowId?: string;
  dealId?: string;
  status!: string;
  errorMessage?: string;
  metadata?: Record<string, unknown>;
}

@ApiTags('Execution Logs')
@Controller('execution-logs')
@UseGuards(JwtOrApiKeyGuard, TenantGuard)
@ApiSecurity('Bearer')
@ApiSecurity('api-key')
export class ExecutionLogsController {
  constructor(private executionLogsService: ExecutionLogsService) {}

  @Post()
  @ApiOperation({
    summary: 'Log workflow execution or error (called by n8n or backend)',
  })
  async create(
    @CompanyId() companyId: string,
    @Body() body: CreateLogBodyDto,
  ) {
    const dto: CreateLogDto = {
      workflowId: body.workflowId,
      dealId: body.dealId,
      status: body.status,
      errorMessage: body.errorMessage,
      metadata: body.metadata,
    };
    return this.executionLogsService.create(companyId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List execution logs for the tenant' })
  async list(
    @CompanyId() companyId: string,
    @Query('limit') limit?: string,
    @Query('dealId') dealId?: string,
  ) {
    return this.executionLogsService.findByCompany(companyId, {
      limit: limit ? parseInt(limit, 10) : undefined,
      dealId,
    });
  }
}
