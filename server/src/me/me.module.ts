import { Module } from '@nestjs/common';
import { CurrentEmployeeService } from './current-employee.service';
import { MeController } from './me.controller';

@Module({
  controllers: [MeController],
  providers: [CurrentEmployeeService],
  exports: [CurrentEmployeeService],
})
export class MeModule {}
