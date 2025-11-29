import { PDFDocument, PDFFont, StandardFonts } from 'pdf-lib';
import { FONT_PATHS } from '../constants';
import * as fs from 'node:fs';

export type TFontName = keyof typeof FONT_PATHS | 'Helvetica';

export const splitTextToFit = (
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number
): { lines: string[]; width: number } => {
  const words = text.split(' ');
  const lines: string[] = [];
  let currentLine = '';
  let maxLineWidth = 0;

  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    const testWidth = font.widthOfTextAtSize(testLine, fontSize);

    if (testWidth <= maxWidth) {
      currentLine = testLine;
      if (testWidth > maxLineWidth) maxLineWidth = testWidth;
    } else {
      if (currentLine) lines.push(currentLine);
      currentLine = word;
    }
  }

  if (currentLine) {
    lines.push(currentLine);
    const currentWidth = font.widthOfTextAtSize(currentLine, fontSize);
    if (currentWidth > maxLineWidth) maxLineWidth = currentWidth;
  }

  return { lines, width: maxLineWidth };
};

export const getFont = async (
  pdfDoc: PDFDocument,
  fontName: TFontName,
  style: 'medium' | 'bold' | 'italic' | 'italicBold' = 'medium'
): Promise<PDFFont> => {
  if (
    fontName !== 'Helvetica' &&
    FONT_PATHS[fontName] &&
    FONT_PATHS[fontName][style]
  ) {
    const fontBytes = fs.readFileSync(FONT_PATHS[fontName][style]);
    return await pdfDoc.embedFont(fontBytes);
  }

  if (fontName === 'Helvetica') {
    switch (style) {
      case 'bold':
        return pdfDoc.embedFont(StandardFonts.HelveticaBold);
      case 'italic':
        return pdfDoc.embedFont(StandardFonts.HelveticaOblique);
      case 'italicBold':
        return pdfDoc.embedFont(StandardFonts.HelveticaBoldOblique);
      default:
        return pdfDoc.embedFont(StandardFonts.Helvetica);
    }
  }

  const fontBytes = fs.readFileSync(FONT_PATHS['Poppins'][style]);
  return await pdfDoc.embedFont(fontBytes);
};

export const getTextCurrentAndExtraParts = (
  text: string,
  font: PDFFont,
  fontSize: number,
  availableWidth: number
): { currentRowText: string; extraText: string } => {
  const result = splitTextToFit(text, font, fontSize, availableWidth);
  if (result.lines.length <= 1) {
    return { currentRowText: text, extraText: '' };
  }

  return {
    currentRowText: result.lines[0],
    extraText: result.lines
      .slice(1)
      .reduce((acc, line) => acc + ' ' + line, ''),
  };
};
