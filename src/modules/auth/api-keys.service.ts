import { Injectable } from '@nestjs/common';
import { createHash, randomBytes } from 'crypto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ApiKey } from './entities/api-key.entity';

const PREFIX = 'sb_';
const KEY_BYTES = 32;

function hashKey(secret: string): string {
  return createHash('sha256').update(secret).digest('hex');
}

function prefix(secret: string): string {
  return secret.substring(0, 12);
}

@Injectable()
export class ApiKeysService {
  constructor(
    @InjectRepository(ApiKey)
    private repo: Repository<ApiKey>,
  ) {}

  async validateKey(rawKey: string): Promise<{ companyId: string } | null> {
    if (!rawKey.startsWith(PREFIX)) return null;
    const keyHash = hashKey(rawKey);
    const keyPrefix = prefix(rawKey);
    const key = await this.repo.findOne({
      where: { keyHash, keyPrefix, active: true },
      select: ['id', 'companyId'],
    });
    return key ? { companyId: key.companyId } : null;
  }

  /** Crée une nouvelle clé ; le secret en clair n’est retourné qu’une fois. */
  async create(companyId: string, name: string): Promise<{ secret: string }> {
    const secret = PREFIX + randomBytes(KEY_BYTES).toString('hex');
    const keyHash = hashKey(secret);
    const keyPrefix = prefix(secret);
    await this.repo.save({
      companyId,
      name,
      keyHash,
      keyPrefix,
      active: true,
    });
    return { secret };
  }
}
