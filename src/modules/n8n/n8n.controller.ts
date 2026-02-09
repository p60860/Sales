import { Body, Controller, Post, ForbiddenException } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { IsObject, IsOptional, IsString, IsUrl } from 'class-validator';
import { Public } from '../../common/decorators/public.decorator';

class N8nTestBodyDto {
  @IsUrl({ require_tld: false })
  url!: string;

  @IsOptional()
  @IsObject()
  payload?: Record<string, unknown>;

  @IsOptional()
  @IsString()
  method?: string;
}

@ApiTags('n8n')
@Controller('n8n')
export class N8nController {
  @Public()
  @Post('test')
  @ApiOperation({ summary: 'Proxy test call to n8n webhook (dev only)' })
  async test(@Body() body: N8nTestBodyDto) {
    const allowed =
      process.env.ALLOW_N8N_PROXY === 'true' || process.env.NODE_ENV !== 'production';
    if (!allowed) {
      throw new ForbiddenException('n8n proxy is disabled in this environment.');
    }

    const method = (body.method || 'POST').toUpperCase();
    const response = await fetch(body.url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: method === 'GET' ? undefined : JSON.stringify(body.payload ?? {}),
    });

    const text = await response.text();
    return {
      status: response.status,
      ok: response.ok,
      body: text,
    };
  }
}
