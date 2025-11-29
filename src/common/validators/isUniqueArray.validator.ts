import {
  registerDecorator,
  ValidationOptions,
  ValidationArguments,
} from 'class-validator';

export function IsUniqueArray(validationOptions?: ValidationOptions) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      name: 'isUniqueArray',
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      validator: {
        validate(value: any, _args: ValidationArguments) {
          if (!Array.isArray(value)) return false;
          const set = new Set(value);
          return set.size === value.length;
        },
        defaultMessage(_args: ValidationArguments) {
          return `${propertyName} must not contain duplicate values.`;
        },
      },
    });
  };
}
