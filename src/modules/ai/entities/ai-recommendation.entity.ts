import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { SponsorAnalysis } from './sponsor-analysis.entity';

export type RecommendationActionType =
  | 'crm_task'
  | 'email_draft'
  | 'notification'
  | 'other';

@Entity('ai_recommendations')
export class AiRecommendation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'sponsor_analysis_id' })
  sponsorAnalysisId: string;

  @ManyToOne(() => SponsorAnalysis, (s) => s.recommendations, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'sponsor_analysis_id' })
  sponsorAnalysis: SponsorAnalysis;

  @Column({ length: 50 })
  actionType: RecommendationActionType;

  @Column({ type: 'text', nullable: true })
  title: string | null;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  /** Payload pour n8n (ex. sujet email, corps, tâche CRM) */
  @Column({ type: 'simple-json', nullable: true })
  payload: Record<string, unknown> | null;

  @Column({ default: false })
  executed: boolean;

  @Column({ name: 'executed_at', type: 'datetime', nullable: true })
  executedAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;
}
