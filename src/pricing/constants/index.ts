export const resOk = {
  allUpdated: 'Pricing group and Pricing successfully updated.',
};

export const resErr = {
  notFound: 'Pricing not found',
  groupNotFound: 'Pricing not found',
  failedToDelete: (type: 'pricing' | 'pricingGroup', errorMessage?: string) => {
    return type === 'pricing'
      ? `Failed to soft delete associated pricing ${errorMessage || ':' + errorMessage}`
      : `Failed to soft delete pricing group: ${errorMessage || ':' + errorMessage}`;
  },
};

export const apiOp = {
  getAllPricing: {
    description: 'Get all pricing with pagination and optional name filter',
  },
  getMaxPrice: {
    description: 'Get all pricing with pagination and optional name filter',
  },
  getPricingById: {
    summary: 'Get pricing by ID',
    description: 'Allows the get a specific pricing using its unique ID.',
  },
  createPricing: {
    description: 'Create pricing',
  },
  editPricing: {
    description: 'Update a pricing by ID',
  },
  deletePricing: {
    description: 'Delete a pricing by ID',
  },
};
