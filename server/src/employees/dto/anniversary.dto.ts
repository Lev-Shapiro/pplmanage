import { ApiProperty } from '@nestjs/swagger';
import { EmployeeDto } from './employee.dto';

export class AnniversaryDto {
  @ApiProperty({ type: EmployeeDto })
  employee!: EmployeeDto;

  @ApiProperty({ type: Number })
  years!: number;

  @ApiProperty({ type: String, example: '2026-07-14' })
  date!: string;
}
