import { Controller, Get, Redirect } from '@nestjs/common';
import { Public } from './common/decorators/public.decorator';

@Controller()
export class UiController {
  @Public()
  @Get('ui')
  @Redirect('/ui/index.html')
  root() {
    return;
  }
}
