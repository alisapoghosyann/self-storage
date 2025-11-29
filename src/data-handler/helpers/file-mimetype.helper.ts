import { extname } from 'node:path';

export const getMimeTypeFromExtension = (fileName: string): string => {
  const ext = extname(fileName).toLowerCase();
  switch (ext) {
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.png':
      return 'image/png';
    case '.gif':
      return 'image/gif';
    case '.webp':
      return 'image/webp';
    case '.pdf':
      return 'application/pdf';
    case '.svg':
      return 'image/svg+xml';
    case '.avif':
      return 'image/avif';
    case '.apng':
      return 'image/apng';
    case '.7z':
      return 'application/x-7z-compressed';
    case '.json':
      return 'application/json';
    default:
      return 'application/octet-stream';
  }
};
