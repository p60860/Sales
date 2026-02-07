import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import type { TypeOrmModuleOptions } from '@nestjs/typeorm/dist/interfaces/typeorm-options.interface';
import { Company } from '../modules/companies/entities/company.entity';
import { User } from '../modules/users/entities/user.entity';
import { Deal } from '../modules/workflows/entities/deal.entity';
import { SponsorAnalysis } from '../modules/ai/entities/sponsor-analysis.entity';
import { AiRecommendation } from '../modules/ai/entities/ai-recommendation.entity';
import { WorkflowExecutionLog } from '../modules/execution-logs/entities/workflow-execution-log.entity';
import { ApiKey } from '../modules/auth/entities/api-key.entity';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService): TypeOrmModuleOptions => {
        const dbType = config.get<'sqlite' | 'postgres'>('database.type');
        const isSqlite = dbType === 'sqlite';

        const base = {
          entities: [
            Company,
            User,
            Deal,
            SponsorAnalysis,
            AiRecommendation,
            WorkflowExecutionLog,
            ApiKey,
          ],
          synchronize: isSqlite || process.env.NODE_ENV !== 'production',
          logging: config.get('env') === 'development',
        };

        if (isSqlite) {
          return {
            ...base,
            type: 'better-sqlite3',
            database: config.get('database.path'),
          } as TypeOrmModuleOptions;
        }
        return {
          ...base,
          type: 'postgres',
          host: config.get('database.host'),
          port: config.get('database.port'),
          username: config.get('database.username'),
          password: config.get('database.password'),
          database: config.get('database.database'),
        } as TypeOrmModuleOptions;
      },
      inject: [ConfigService],
    }),
  ],
})
export class DatabaseModule {}
