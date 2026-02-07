import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WorkflowExecutionLog } from './entities/workflow-execution-log.entity';
import { ExecutionLogsController } from './execution-logs.controller';
import { ExecutionLogsService } from './execution-logs.service';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([WorkflowExecutionLog]),
    AuthModule,
  ],
  controllers: [ExecutionLogsController],
  providers: [ExecutionLogsService],
  exports: [ExecutionLogsService],
})
export class ExecutionLogsModule {}
