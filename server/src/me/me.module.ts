import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { CurrentEmployeeService } from './current-employee.service';
import { MeController } from './me.controller';

@Module({
  imports: [AuthModule],
  controllers: [MeController],
  providers: [CurrentEmployeeService],
  exports: [CurrentEmployeeService],
})
export class MeModule {}
