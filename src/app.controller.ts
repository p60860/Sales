import { Controller, Get } from '@nestjs/common';
import { Public } from './common/decorators/public.decorator';

@Controller()
export class AppController {
  @Public()
  @Get()
  root() {
    return {
      name: 'Sales Brain API',
      version: '0.1',
      docs: '/api/docs',
      config: 'Voir docs/CONFIGURATION.md pour la marche à suivre.',
      message: 'Documentation : http://localhost:3000/api/docs — Premier démarrage : POST /auth/setup',
    };
  }
}
