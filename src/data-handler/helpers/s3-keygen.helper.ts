import { envVar } from '@/config';

export const getS3Url = (key: string) =>
  `https://${envVar.S3.storageInfo.bucket}.s3.${envVar.S3.storageInfo.region}.amazonaws.com/${key}`;

export const generateKeyForS3 = (
  filteredName: string,
  type: 'file' | 'verified-docs' | 'template'
) => {
  switch (type) {
    case 'file':
      return `${envVar.S3.objects.files}/${filteredName}`;
    case 'template':
      return `${envVar.S3.objects.docs}/${filteredName}`;
    case 'verified-docs':
      return `${envVar.S3.objects.verifiedDocs}/${filteredName}`;
  }
};

export const getS3FileUrl = (fileName: string) => {
  return getS3Url(generateKeyForS3(fileName, 'file'));
};
