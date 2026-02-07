import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ApiKey } from './entities/api-key.entity';
import { Company } from '../companies/entities/company.entity';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { SetupService } from './setup.service';
import { JwtStrategy } from './strategies/jwt.strategy';
import { ApiKeysService } from './api-keys.service';
import { ApiKeyGuard } from './guards/api-key.guard';
import { JwtOrApiKeyGuard } from './guards/jwt-or-api-key.guard';
import { UsersModule } from '../users/users.module';
import { CompaniesModule } from '../companies/companies.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([ApiKey, Company]),
    CompaniesModule,
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => ({
        secret: config.get('jwt.secret'),
        signOptions: { expiresIn: config.get('jwt.expiresIn') },
      }),
      inject: [ConfigService],
    }),
    UsersModule,
  ],
  providers: [AuthService, SetupService, JwtStrategy, ApiKeysService, ApiKeyGuard, JwtOrApiKeyGuard],
  controllers: [AuthController],
  exports: [AuthService, JwtModule, ApiKeysService, ApiKeyGuard, JwtOrApiKeyGuard],
})
export class AuthModule {}
