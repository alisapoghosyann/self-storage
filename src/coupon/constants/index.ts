export const apiOp = {
  getAllCoupons: {
    summary: 'Retrieve all fee data',
    description: 'Retrieve all Fee data by entered query params',
  },
  getCouponById: {
    summary: 'Retrieve Coupon data by entered Id',
    description: 'Retrieve Coupon data by entered Id',
  },
  updateCouponById: {
    summary: 'Modify Coupon data',
    description: 'Change Coupon by entered id and data',
  },
  deleteCouponById: {
    summary: 'Delete Coupon by id',
    description: 'Delete Coupon by entered Id',
  },
  createNewCoupon: {
    summary: 'Create new Coupon',
    description: 'Create new Coupon by entered data',
  },
};

export const errMessages = {
  notFound: 'Coupon not found',
  failedToDelete: 'Failed to delete Coupon',
};
