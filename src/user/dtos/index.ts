import { BadRequestException } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsNotEmpty, IsNumber, IsOptional } from 'class-validator';

export class UserIdDto {
  @ApiProperty({ type: Number })
  @IsNumber()
  @IsNotEmpty()
  @Transform(({ value }) => {
    const data = Number(value);

    if (Number.isNaN(data)) {
      throw new BadRequestException('Rental id must be number');
    }

    return data;
  })
  @Type(() => Number)
  userId!: number;
}

export class OptionalUserIdDto {
  @ApiPropertyOptional({ type: Number })
  @IsOptional()
  @Transform(({ value }) => {
    if (
      value === undefined ||
      value === null ||
      value === '' ||
      value === 'undefined'
    )
      return undefined;

    const data = Number(value);
    if (Number.isNaN(data)) {
      throw new BadRequestException('User id must be a number');
    }
    return data;
  })
  @IsNumber()
  userId?: number;
}
