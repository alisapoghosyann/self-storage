import { registerDecorator, ValidationOptions } from 'class-validator';
import { PricingPeriodEnum, PricingPlatformEnum } from '../dtos/pricing.dto';

export function IsValidPricingItems(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isValidPricingItems',
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      validator: {
        validate(value: any) {
          if (!Array.isArray(value)) {
            return false;
          }

          if (value.length > 4) {
            return false;
          }

          // Check for unique combinations
          const combinations = new Set();
          for (const item of value) {
            const key = `${item.pricingPlatform}-${item.pricingPeriod}`;
            if (combinations.has(key)) {
              return false; // Duplicate combination found
            }
            combinations.add(key);
          }

          // Check all combinations are valid
          const validCombinations = [
            `${PricingPlatformEnum.Web}-${PricingPeriodEnum.Monthly}`,
            `${PricingPlatformEnum.Web}-${PricingPeriodEnum.Annual}`,
            `${PricingPlatformEnum.Store}-${PricingPeriodEnum.Monthly}`,
            `${PricingPlatformEnum.Store}-${PricingPeriodEnum.Annual}`,
          ];

          for (const key of combinations) {
            if (!validCombinations.includes(key as string)) {
              return false;
            }
          }

          return true;
        },
        defaultMessage() {
          return `Pricing items must have maximum 4 items with unique combinations of platform and period (Web-Monthly, Web-Annual, Store-Monthly, Store-Annual)`;
        },
      },
    });
  };
}
