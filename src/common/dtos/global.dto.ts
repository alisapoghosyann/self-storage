import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsArray, IsNumber, IsOptional } from 'class-validator';
import { parseFacilityIdQuery } from '../helpers/parseToNumbers.helper';

export class FacilityIdsDto {
  @ApiProperty({
    example: [1, 2, 3],
    isArray: true,
    type: Number,
  })
  @IsArray()
  @Transform(({ value }) => {
    return parseFacilityIdQuery(value);
  })
  @IsNumber({}, { each: true })
  facilityIds!: number[];
}
