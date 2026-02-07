import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Company } from '../../companies/entities/company.entity';

@Entity('api_keys')
export class ApiKey {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'company_id' })
  companyId: string;

  @ManyToOne(() => Company, (c) => c.apiKeys, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'company_id' })
  company: Company;

  /** Nom / usage (ex. "n8n production") */
  @Column({ length: 255 })
  name: string;

  /** Hash du secret (jamais stocker le secret en clair) */
  @Column({ name: 'key_hash', length: 255 })
  keyHash: string;

  /** Préfixe pour identifier la clé (ex. sb_live_xxx…) */
  @Column({ name: 'key_prefix', length: 20 })
  keyPrefix: string;

  @Column({ default: true })
  active: boolean;

  @CreateDateColumn()
  createdAt: Date;
}
