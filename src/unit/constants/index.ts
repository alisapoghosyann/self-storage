export const resMessages = {
  retrieved: 'The resource was successfully retrieved.',
  deleted: 'The resource was successfully deleted.',
  changed: 'The resource was successfully updated.',
};

export const errMessages = {
  notFound: 'The requested resource was not found.',
  sizeNotFound: 'The requested unit size was not found.',
  facilityNotFound: 'Facility not found',
  failedToDelete: 'Failed to delete the resource. Please try again.',
};

export const apiOp = {
  getAllUnits: {
    summary: 'Retrieve all units',
    description: 'Get all units with pagination and optional name filter',
  },
  createUnit: {
    summary: 'Create a new unit',
    description: 'Create unit',
  },
  updateUnit: {
    summary: 'Update a specific unit',
    description: 'Update a unit by ID',
  },
  deleteUnit: {
    summary: 'Remove a unit',
    description: 'Delete a unit by ID',
  },
  getUnitSizes: {
    summary: 'Retrieve all unit sizes',
    description: 'Get all unit sizes with pagination and optional name filter',
  },
  getUnitSizeById: {
    summary: 'Get unit size by ID',
    description: 'Allows the get a specific unit size using its unique ID.',
  },
  createUnitSize: {
    summary: 'Create a new unit size',
    description: 'Create unit size',
  },
  updateUnitSize: {
    summary: 'Update a specific unit size',
    description: 'Update a unit size by ID',
  },
  deleteUnitSize: {
    summary: 'Remove a unit size',
    description: 'Delete a unit size by ID',
  },
  getUnitById: {
    summary: 'Get unit by ID',
    description: 'Allows the get a specific unit using its unique ID.',
  },
  getUnitDimensions: {
    summary: 'Retrieve all unit dimensions',
    description:
      'Fetch a paginated list of all unit dimensions with an optional filter by name.',
  },
  getUnitDimensionsById: {
    summary: 'Retrieve unit dimensions by ID',
    description:
      'Fetch details of a specific unit dimension using its unique identifier.',
  },
  createUnitDimensions: {
    summary: 'Create a new unit dimension',
    description: 'Add a new unit dimension by providing its relevant details.',
  },
  updateUnitDimensions: {
    summary: 'Update an existing unit dimension',
    description:
      'Modify the details of a specific unit dimension using its unique identifier.',
  },
  deleteUnitDimensions: {
    summary: 'Delete a unit dimension',
    description:
      'Remove a unit dimension permanently using its unique identifier.',
  },
};
