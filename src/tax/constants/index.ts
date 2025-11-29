export const apiOp = {
  getAllTaxs: {
    summary: 'Retrieve all tax data',
    description: 'Retrieve all tax data by entered query params',
  },
  getTaxById: {
    summary: 'Retrieve tax data by entered Id',
    description: 'Retrieve tax data by entered Id',
  },
  updateTaxById: {
    summary: 'Modify tax data',
    description: 'Change tax by entered id and data',
  },
  deleteTaxById: {
    summary: 'Delete tax by id',
    description: 'Delete tax by entered Id',
  },
  createNewTax: {
    summary: 'Create new tax',
    description: 'Create new tax by entered data',
  },
};

export const errMessages = {
  notFound: 'Tax not found',
  failedToDelete: 'Failed to delete Tax',
};
