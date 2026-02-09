import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import configuration from './config/configuration';
import { AppController } from './app.controller';
import { UiController } from './ui.controller';
import { AuthModule } from './modules/auth/auth.module';
import { CompaniesModule } from './modules/companies/companies.module';
import { UsersModule } from './modules/users/users.module';
import { WorkflowsModule } from './modules/workflows/workflows.module';
import { AiModule } from './modules/ai/ai.module';
import { ExecutionLogsModule } from './modules/execution-logs/execution-logs.module';
import { DatabaseModule } from './database/database.module';
import { AdminModule } from './modules/admin/admin.module';
import { N8nModule } from './modules/n8n/n8n.module';

@Module({
  controllers: [AppController, UiController],
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [configuration] }),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 100,
      },
    ]),
    DatabaseModule,
    AuthModule,
    CompaniesModule,
    UsersModule,
    WorkflowsModule,
    AiModule,
    ExecutionLogsModule,
    AdminModule,
    N8nModule,
  ],
})
export class AppModule {}
