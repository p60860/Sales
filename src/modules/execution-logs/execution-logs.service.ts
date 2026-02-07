import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WorkflowExecutionLog } from './entities/workflow-execution-log.entity';

export interface CreateLogDto {
  workflowId?: string;
  dealId?: string;
  status: string;
  errorMessage?: string;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class ExecutionLogsService {
  constructor(
    @InjectRepository(WorkflowExecutionLog)
    private repo: Repository<WorkflowExecutionLog>,
  ) {}

  async create(companyId: string, dto: CreateLogDto): Promise<WorkflowExecutionLog> {
    const log = this.repo.create({
      companyId,
      workflowId: dto.workflowId ?? null,
      dealId: dto.dealId ?? null,
      status: dto.status,
      errorMessage: dto.errorMessage ?? null,
      metadata: dto.metadata ?? null,
    });
    return this.repo.save(log);
  }

  async findByCompany(
    companyId: string,
    options?: { limit?: number; dealId?: string },
  ): Promise<WorkflowExecutionLog[]> {
    const qb = this.repo
      .createQueryBuilder('log')
      .where('log.companyId = :companyId', { companyId })
      .orderBy('log.createdAt', 'DESC')
      .take(options?.limit ?? 50);
    if (options?.dealId) {
      qb.andWhere('log.dealId = :dealId', { dealId: options.dealId });
    }
    return qb.getMany();
  }
}
