import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import { Deal } from '../../workflows/entities/deal.entity';
import { AiRecommendation } from './ai-recommendation.entity';

@Entity('sponsor_analyses')
export class SponsorAnalysis {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'deal_id' })
  dealId: string;

  @ManyToOne(() => Deal, (d) => d.sponsorAnalyses, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'deal_id' })
  deal: Deal;

  /** Identifiant du contact détecté comme power sponsor (nom, email, id CRM…) */
  @Column({ name: 'power_sponsor_id', type: 'varchar', length: 255, nullable: true })
  powerSponsorId: string | null;

  @Column({ name: 'power_sponsor_label', type: 'varchar', length: 500, nullable: true })
  powerSponsorLabel: string | null;

  /** Score ou niveau de confiance (0–1 ou label) */
  @Column({ type: 'decimal', precision: 5, scale: 4, nullable: true })
  confidence: number | null;

  /** Version du prompt / règle utilisée pour reproductibilité */
  @Column({ name: 'prompt_version', length: 50, default: 'v1' })
  promptVersion: string;

  @Column({ type: 'simple-json', nullable: true })
  rawResponse: Record<string, unknown> | null;

  @CreateDateColumn()
  createdAt: Date;

  @OneToMany(() => AiRecommendation, (r) => r.sponsorAnalysis)
  recommendations: AiRecommendation[];
}
