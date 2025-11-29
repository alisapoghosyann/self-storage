export const apiQuery = {
  facilityIds: {
    name: 'facilityIds',
    required: false,
    description: 'Filter by facility ids',
    type: 'array',
    items: {
      type: 'number',
    },
    example: [1, 2],
  },
};

export enum StagesEnum {
  FACILITY = 'Facility',
  PRICING = 'Pricing',
  USER = 'User',
  PERMISSION = 'Permission',
  UNIT = 'Unit',
  UNIT_SIZE = 'Unit Size',
  UNIT_DIMENSIONS = 'Unit Dimensions',
  TENANT = 'Tenant',
  RENTAL = 'Rental',
  PACKAGE = 'Package',
  FILTER = 'Filter',
  INSURANCE = 'Insurance',
  MERCHANDISE = 'Merchandise',
}
