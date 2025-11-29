import { join } from 'node:path';

export const FONT_PATHS = {
  Poppins: {
    medium: join(
      process.cwd(),
      'public',
      'fonts',
      'Poppins',
      'Poppins-Light.ttf'
    ),
    bold: join(process.cwd(), 'public', 'fonts', 'Poppins', 'Poppins-Bold.ttf'),
    italic: join(
      process.cwd(),
      'public',
      'fonts',
      'Poppins',
      'Poppins-LightItalic.ttf'
    ),
    italicBold: join(
      process.cwd(),
      'public',
      'fonts',
      'Poppins',
      'Poppins-BoldItalic.ttf'
    ),
  },
  Roboto: {
    medium: join(
      process.cwd(),
      'public',
      'fonts',
      'Roboto',
      'Roboto-Medium.ttf'
    ),
    bold: join(process.cwd(), 'public', 'fonts', 'Roboto', 'Roboto-Bold.ttf'),
    italic: join(
      process.cwd(),
      'public',
      'fonts',
      'Roboto',
      'Roboto-MediumItalic.ttf'
    ),
    italicBold: join(
      process.cwd(),
      'public',
      'fonts',
      'Roboto',
      'Roboto-BoldItalic.ttf'
    ),
  },
};

export const PAGE_SIZE = [980, 1386] as const;
export const MARGINS = {
  top: 48,
  bottom: 48,
  left: 48,
  right: 48,
} as const;
export const MAX_CONTENT_WIDTH = PAGE_SIZE[0] - MARGINS.left - MARGINS.right;
export const LINE_SPACING_FACTOR = 0.5; // Updated to match Tiptap's line-height
export const DEFAULT_FONT_SIZE = 14; // Updated to match Tiptap's default font size
export const textFormats: {
  [ket: number]: 'medium' | 'bold' | 'italic' | 'italicBold' | 'underline';
} = {
  0: 'medium',
  1: 'bold',
  2: 'italic',
  3: 'italicBold',
  8: 'underline',
};
export const signatureFieldSizes = {
  SIGN_HEIGHT: 53,
  SIGN_WIDTH: 126,
};

export const BULLET_RADIUS_RATIO = 0.2;
export const NUMBER_SPACING_RATIO = 1.5;
export const BULLET_SPACING = 1;
export const NUMBER_PADDING = 1;
