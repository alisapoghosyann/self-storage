import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
} from 'class-validator';

export function IsAtLeastOneDefined(
  propertyNames: string[],
  validationOptions?: ValidationOptions
) {
  return function (object: any, propertyName: string) {
    registerDecorator({
      name: 'isAtLeastOneDefined',
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      validator: {
        validate(_: any, args: ValidationArguments) {
          const obj = args.object as Record<string, any>;

          const result = propertyNames.some((key) => {
            const val = obj[key];
            return val !== undefined && val !== null && !Number.isNaN(val);
          });

          return result;
        },
        defaultMessage(args: ValidationArguments) {
          return `At least one of [${propertyNames.join(', ')}] must be defined and a valid number.`;
        },
      },
    });
  };
}
