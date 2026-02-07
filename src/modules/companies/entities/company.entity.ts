import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Deal } from '../../workflows/entities/deal.entity';
import { WorkflowExecutionLog } from '../../execution-logs/entities/workflow-execution-log.entity';
import { ApiKey } from '../../auth/entities/api-key.entity';

@Entity('companies')
export class Company {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 255, unique: true, nullable: true })
  slug: string | null;

  @Column({ default: true })
  active: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => User, (u) => u.company)
  users: User[];

  @OneToMany(() => Deal, (d) => d.company)
  deals: Deal[];

  @OneToMany(() => WorkflowExecutionLog, (l) => l.company)
  executionLogs: WorkflowExecutionLog[];

  @OneToMany(() => ApiKey, (k) => k.company)
  apiKeys: ApiKey[];
}
