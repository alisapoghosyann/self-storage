import { BadRequestException } from '@nestjs/common';

export const parseFacilityIdQuery = (val: any): number[] => {
  const rawValues = typeof val === 'string' ? val.split(',') : val;

  if (!Array.isArray(rawValues)) {
    throw new BadRequestException(
      'facilityIds must be an array or comma-separated numbers'
    );
  }

  const parsed = rawValues.map((v) => {
    const num = Number(v);
    if (Number.isNaN(num)) {
      throw new BadRequestException('All facilityIds must be valid numbers');
    }
    return num;
  });

  return parsed;
};
