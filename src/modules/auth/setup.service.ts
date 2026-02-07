import { Injectable, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Company } from '../companies/entities/company.entity';
import { CompaniesService } from '../companies/companies.service';
import { UsersService } from '../users/users.service';
import { ApiKeysService } from '../api-keys.service';

export interface SetupBody {
  companyName: string;
  email: string;
  password: string;
}

export interface SetupResult {
  message: string;
  companyId: string;
  email: string;
  apiKey: string;
  loginUrl: string;
}

@Injectable()
export class SetupService {
  constructor(
    @InjectRepository(Company)
    private companyRepo: Repository<Company>,
    private companiesService: CompaniesService,
    private usersService: UsersService,
    private apiKeysService: ApiKeysService,
  ) {}

  async setup(body: SetupBody): Promise<SetupResult> {
    const existing = await this.companyRepo.count();
    if (existing > 0) {
      throw new ConflictException(
        'L’application est déjà configurée. Utilisez POST /auth/login pour vous connecter.',
      );
    }

    const company = await this.companiesService.create({
      name: body.companyName,
      slug: body.companyName.toLowerCase().replace(/\s+/g, '-').slice(0, 50),
    });

    await this.usersService.create({
      companyId: company.id,
      email: body.email,
      password: body.password,
      firstName: 'Admin',
      lastName: 'User',
    });

    const { secret } = await this.apiKeysService.create(company.id, 'n8n default');

    return {
      message: 'Premier compte créé. Conservez l’API key : elle ne sera plus affichée.',
      companyId: company.id,
      email: body.email,
      apiKey: secret,
      loginUrl: '/auth/login',
    };
  }
}
