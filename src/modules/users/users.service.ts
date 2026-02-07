import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private repo: Repository<User>,
  ) {}

  async findById(id: string): Promise<User | null> {
    return this.repo.findOne({ where: { id } });
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.repo.findOne({ where: { email: email.toLowerCase() } });
  }

  async findByCompany(companyId: string): Promise<User[]> {
    return this.repo.find({
      where: { companyId, active: true },
      order: { createdAt: 'DESC' },
    });
  }

  async create(data: {
    companyId: string;
    email: string;
    password: string;
    firstName?: string;
    lastName?: string;
  }): Promise<User> {
    const passwordHash = await bcrypt.hash(data.password, 10);
    const user = this.repo.create({
      companyId: data.companyId,
      email: data.email.toLowerCase(),
      passwordHash,
      firstName: data.firstName ?? null,
      lastName: data.lastName ?? null,
      active: true,
    });
    return this.repo.save(user);
  }
}
