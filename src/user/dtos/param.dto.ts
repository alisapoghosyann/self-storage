import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsNotEmpty, IsNumber, IsOptional } from 'class-validator';

export class CompanyIdDto {
  @ApiProperty({ type: Number, example: 1 })
  @IsNumber()
  @IsNotEmpty()
  @Type(() => Number)
  companyId!: number;
}

export class UserAndCompanyIdDto {
  @ApiProperty({ type: Number, example: 1 })
  @IsNotEmpty()
  @Transform(({ value }) =>
    typeof value === 'string' && !Number.isNaN(Number(value))
      ? Number(value)
      : false
  )
  userId!: number;

  @ApiProperty({ type: Number, example: 1 })
  @IsNotEmpty()
  @Transform(({ value }) =>
    typeof value === 'string' && !Number.isNaN(Number(value))
      ? Number(value)
      : false
  )
  companyId!: number;
}

export class NotRequiredUserAndCompanyIdDto {
  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' && !Number.isNaN(Number(value))
      ? Number(value)
      : undefined
  )
  userId?: number;

  @ApiProperty({ type: Number, example: 1 })
  @IsNotEmpty()
  @Transform(({ value }) =>
    typeof value === 'string' && !Number.isNaN(Number(value))
      ? Number(value)
      : false
  )
  companyId!: number;
}

export class UserIdParamDto {
  @ApiProperty({ type: Number, example: 1 })
  @IsNotEmpty()
  @Transform(({ value }) =>
    typeof value === 'string' && !Number.isNaN(Number(value))
      ? Number(value)
      : false
  )
  userId!: number;
}
