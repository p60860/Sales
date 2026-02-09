import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminController } from './admin.controller';
import { Company } from '../companies/entities/company.entity';
import { User } from '../users/entities/user.entity';
import { ApiKey } from '../auth/entities/api-key.entity';
import { Deal } from '../workflows/entities/deal.entity';
import { WorkflowExecutionLog } from '../execution-logs/entities/workflow-execution-log.entity';
import { AiRecommendation } from '../ai/entities/ai-recommendation.entity';
import { SponsorAnalysis } from '../ai/entities/sponsor-analysis.entity';
import { CompaniesModule } from '../companies/companies.module';
import { UsersModule } from '../users/users.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Company,
      User,
      ApiKey,
      Deal,
      WorkflowExecutionLog,
      AiRecommendation,
      SponsorAnalysis,
    ]),
    CompaniesModule,
    UsersModule,
    AuthModule,
  ],
  controllers: [AdminController],
})
export class AdminModule {}
