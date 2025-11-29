import { UserIdDto } from '@/user/dtos';
import { CompanyIdDto, IsUniqueArray } from '@/common';
import { ApiProperty, IntersectionType } from '@nestjs/swagger';
import { ArrayNotEmpty, IsArray, IsNumber, IsString } from 'class-validator';

export class FacilityPermissionsDto extends CompanyIdDto {
  @ApiProperty({ type: String, example: 'Crimson' })
  @IsString()
  facilityName!: string;

  @ApiProperty({ type: Number, example: 1 })
  @IsNumber()
  facilityId!: number;

  @ApiProperty({
    type: Number,
    isArray: true,
    example: [1, 2],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsUniqueArray({ message: 'permissions must contain unique values only' })
  permissions!: number[];
}

export class CreatePermissionDto extends IntersectionType(
  FacilityPermissionsDto,
  UserIdDto
) {}
