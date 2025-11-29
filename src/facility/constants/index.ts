export const apiOp = {
  createFacility: {
    description: 'Create Facility',
  },
  getAllFacilities: {
    description: 'Get all facilities with pagination and optional name filter',
  },
  getFacilityByName: {
    description: 'Get facilityByName',
  },
  deleteFacilityByName: {
    description: 'Delete a facility by Name',
  },
  updateFacilityByName: {
    description: 'Update a facility by Name',
  },
};

export interface IResponseMessage {
  message: string;
}

type FacilityResponseMsgKeys =
  | 'accountCreated'
  | 'changed'
  | 'deleted'
  | 'created';

type FacilityErrorMessages = 'addressNotFound' | 'notFound' | 'alreadyExist';

export const resMessages: Record<FacilityResponseMsgKeys, string> = {
  accountCreated: 'Facility has been successfully created.',
  created: 'Facility has been successfully created.',
  changed: 'Facility data has been updated successfully.',
  deleted: 'Facility has been successfully deleted.',
};

export const errMessages: Record<FacilityErrorMessages, string> = {
  notFound: 'Facility not found.',
  alreadyExist: 'A facility with this name already exists.',
  addressNotFound: 'Address not found',
};
