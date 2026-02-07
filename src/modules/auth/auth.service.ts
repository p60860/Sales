import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';
import { JwtPayload } from '../../common/decorators/current-user.decorator';

export interface LoginDto {
  email: string;
  password: string;
}

export interface TokenResponse {
  accessToken: string;
  expiresIn: string;
  user: { id: string; email: string; companyId: string };
}

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  async login(dto: LoginDto): Promise<TokenResponse> {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      companyId: user.companyId,
    };
    const accessToken = this.jwtService.sign(payload);
    const expiresIn = this.jwtService.decode(accessToken) as { exp: number };
    return {
      accessToken,
      expiresIn: expiresIn?.exp ? String(expiresIn.exp) : '',
      user: {
        id: user.id,
        email: user.email,
        companyId: user.companyId,
      },
    };
  }
}
