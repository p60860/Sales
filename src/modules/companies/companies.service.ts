import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Company } from './entities/company.entity';

@Injectable()
export class CompaniesService {
  constructor(
    @InjectRepository(Company)
    private repo: Repository<Company>,
  ) {}

  async findById(id: string): Promise<Company | null> {
    return this.repo.findOne({ where: { id } });
  }

  async create(data: { name: string; slug?: string }): Promise<Company> {
    const company = this.repo.create({
      name: data.name,
      slug: data.slug ?? null,
      active: true,
    });
    return this.repo.save(company);
  }
}
