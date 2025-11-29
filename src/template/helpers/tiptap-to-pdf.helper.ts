import { grayscale, PDFDocument, PDFFont, RGB, rgb } from 'pdf-lib';
import * as fontkit from 'fontkit';
import { HttpException, Logger } from '@nestjs/common';
import {
  MAX_CONTENT_WIDTH,
  PAGE_SIZE,
  MARGINS,
  textFormats,
  signatureFieldSizes,
  DEFAULT_FONT_SIZE,
  NUMBER_PADDING,
  BULLET_SPACING,
  BULLET_RADIUS_RATIO,
  LINE_SPACING_FACTOR,
} from '../constants';
import type {
  TipTapDocument,
  Node,
  Attrs,
  Mark,
} from '../interfaces/tiptap.type';
import {
  getFont,
  getTextCurrentAndExtraParts,
  TFontName,
} from './text-font.helper';
import { parseCssString } from './parse-css.helper';
import { warn } from 'console';

interface PdfParams {
  xPos: number;
  yPos: number;
  signature: {
    x: number;
    y: number;
    height: number;
    width: number;
    page: number;
  };
  fontSize: number;
  currentPage: any;
  pageCount: number;
  form: any;
  maxWidth: number;
}

interface IRow {
  lineMaxHeight?: number;
  elements?: (IRowElem | IListElem | ICellElem)[];
  isLineBreak: boolean;
  lineWidth?: number;
  listType?: 'number' | 'dots';
  alignment?: 'left' | 'center' | 'right' | 'justify';
  indent?: number;
  isTableRow?: boolean;
}

interface IListElem {
  type: 'listitem';
  listRows: IRow[];
}

interface ICellElem {
  type: 'cell';
  listRows: IRow[];
  colWidth: number;
  isHeader: boolean;
}

interface IRowElem {
  type: 'signatureField' | 'text' | 'image';
  data?: any;
  fontSize?: number;
  color?: RGB;
  font?: PDFFont;
  width?: number;
  height?: number;
  underline?: boolean;
  mimeType?: string;
}

const getNumberFromString = (str: string): number | null => {
  if (!str) return null;
  const match = str.match(/-?\d+\.?\d*/);
  return match ? parseFloat(match[0]) : null;
};

const addSignatureField = (
  pdfParams: PdfParams,
  xPosition: number,
  yPosition: number,
  rowMaxHeight: number
): number => {
  const SIGNATURE_Y_OFFSET = 30;
  const signatureField = pdfParams.form.createTextField('signature');
  signatureField.addToPage(pdfParams.currentPage, {
    x: xPosition,
    y: yPosition - SIGNATURE_Y_OFFSET,
    width: pdfParams.signature.width,
    height: pdfParams.signature.height,
  });

  pdfParams.signature.page = pdfParams.pageCount;
  pdfParams.signature.x = xPosition;
  pdfParams.signature.y = yPosition - SIGNATURE_Y_OFFSET;

  return Math.max(rowMaxHeight, signatureFieldSizes.SIGN_HEIGHT);
};

const calculateXPosition = (
  pdfParams: PdfParams,
  lineWidth: number,
  alignment: 'left' | 'center' | 'right' | 'justify' | null
): number => {
  // QUESTION -> CHECK AGAIN
  if (pdfParams.xPos !== MARGINS.left) return pdfParams.xPos;
  if (alignment === 'center')
    return (pdfParams.maxWidth - lineWidth) / 2 + MARGINS.left;
  if (alignment === 'right')
    return pdfParams.maxWidth - lineWidth + MARGINS.left;
  return pdfParams.xPos;
};

const createRow = (
  elements: (IRowElem | IListElem | ICellElem)[],
  maxHeight: number,
  alignment: 'left' | 'center' | 'right' | 'justify' | null,
  isLineBreak: boolean = false
): IRow => ({
  lineMaxHeight: maxHeight,
  elements: [...elements],
  isLineBreak,
  lineWidth: elements.reduce(
    (acc, el) =>
      acc +
      (el.type === 'text' || el.type === 'image' || el.type === 'signatureField'
        ? el.width || 0
        : 0),
    0
  ),
  alignment: alignment || 'left',
});

const processRowElements = async (
  elements: Node[],
  pdfParams: PdfParams,
  rows: IRow[],
  options: {
    isList?: boolean;
    indent?: number;
    listType?: 'number' | 'dots';
    alignment?: 'left' | 'center' | 'right' | 'justify' | null;
  },
  tenantData: any
) => {
  const targetRows: IRow[] = options.isList ? [] : rows;
  let singleRowElements: IRowElem[] = [];
  let availableWidth = MAX_CONTENT_WIDTH - (options.indent || 0);
  let rowMaxHeight = DEFAULT_FONT_SIZE;
  let currentText = '';
  let currentStyle: {
    font: PDFFont;
    size: number;
    color: RGB;
    underline: boolean;
  } | null = null;

  const flushCurrentText = () => {
    if (currentText && currentStyle) {
      let summaryTextLength = currentStyle.font.widthOfTextAtSize(
        currentText,
        currentStyle.size
      );
      while (summaryTextLength > availableWidth && currentText.length > 0) {
        const { currentRowText, extraText } = getTextCurrentAndExtraParts(
          currentText,
          currentStyle.font,
          currentStyle.size,
          availableWidth
        );
        let trimmedExtraText = extraText.trimStart();
        const currentTextLength = currentStyle.font.widthOfTextAtSize(
          currentRowText,
          currentStyle.size
        );
        singleRowElements.push({
          type: 'text',
          data: currentRowText,
          fontSize: currentStyle.size,
          width: currentTextLength,
          font: currentStyle.font,
          color: currentStyle.color,
          underline: currentStyle.underline,
        });
        targetRows.push(
          createRow(
            singleRowElements,
            rowMaxHeight,
            options.alignment || 'left'
          )
        );
        singleRowElements = [];
        currentText = trimmedExtraText;
        summaryTextLength = currentStyle.font.widthOfTextAtSize(
          currentText,
          currentStyle.size
        );

        // CHECK
        availableWidth = MAX_CONTENT_WIDTH - (options.indent || 0);
        rowMaxHeight = DEFAULT_FONT_SIZE;
      }
      if (currentText.length > 0) {
        const currentTextWidth = currentStyle.font.widthOfTextAtSize(
          currentText,
          currentStyle.size
        );
        singleRowElements.push({
          type: 'text',
          data: currentText,
          fontSize: currentStyle.size,
          color: currentStyle.color,
          width: currentTextWidth,
          font: currentStyle.font,
          underline: currentStyle.underline,
        });

        availableWidth -= currentTextWidth;
        rowMaxHeight = Math.max(rowMaxHeight, currentStyle.size);
      }

      currentText = '';
      currentStyle = null;
    }
  };

  for (const element of elements) {
    if (element.type === 'hardBreak') {
      flushCurrentText();
      if (singleRowElements.length > 0) {
        targetRows.push(
          createRow(
            singleRowElements,
            // CHECK
            rowMaxHeight + 6,
            options.alignment || 'left'
          )
        );
        singleRowElements = [];
        rowMaxHeight = DEFAULT_FONT_SIZE;
      }
      targetRows.push({
        isLineBreak: true,
        alignment: options.alignment || 'left',
      });
      // CHECK

      availableWidth = MAX_CONTENT_WIDTH - (options.indent || 0);
    } else if (element.type === 'text') {
      const marks = element.marks || [];
      const isBold = marks.some((m: Mark) => m.type === 'bold');
      const isItalic = marks.some((m: Mark) => m.type === 'italic');
      const isUnderline = marks.some((m: Mark) => m.type === 'underline');
      const textStyleMark =
        marks.find((m: Mark) => m.type === 'textStyle')?.attrs || {};
      const fontFamily: TFontName = textStyleMark.fontFamily || 'Poppins';
      const fontSize =
        getNumberFromString(textStyleMark.fontSize) || DEFAULT_FONT_SIZE;
      const colorStr = textStyleMark.color || '#000000';
      const r = parseInt(colorStr.slice(1, 3), 16) / 255;
      const g = parseInt(colorStr.slice(3, 5), 16) / 255;
      const b = parseInt(colorStr.slice(5, 7), 16) / 255;
      const color = rgb(r, g, b);
      const styleKey = isItalic
        ? isBold
          ? 'italicBold'
          : 'italic'
        : isBold
          ? 'bold'
          : 'medium';
      const font = await getFont(
        pdfParams.currentPage.doc,
        fontFamily,
        styleKey
      );

      const newStyle = { font, size: fontSize, color, underline: isUnderline };

      if (
        currentStyle &&
        currentStyle.font === newStyle.font &&
        currentStyle.size === newStyle.size &&
        currentStyle.color.red === newStyle.color.red &&
        currentStyle.color.green === newStyle.color.green &&
        currentStyle.color.blue === newStyle.color.blue &&
        currentStyle.underline === newStyle.underline
      ) {
        currentText += element.text || '';
      } else {
        flushCurrentText();
        currentText = element.text || '';
        currentStyle = newStyle;
      }
    } else if (element.type === 'variable') {
      flushCurrentText();
      const attrs = element.attrs ?? {};
      if (attrs.isSignature) {
        const width = signatureFieldSizes.SIGN_WIDTH;
        const height = signatureFieldSizes.SIGN_HEIGHT;
        if (width > availableWidth) {
          if (singleRowElements.length > 0) {
            targetRows.push(
              createRow(
                singleRowElements,
                rowMaxHeight,
                options.alignment || 'left'
              )
            );
            singleRowElements = [];
            rowMaxHeight = DEFAULT_FONT_SIZE;
            availableWidth = MAX_CONTENT_WIDTH - (options.indent || 0);
          }
        }
        singleRowElements.push({ type: 'signatureField', width, height });
        availableWidth -= width;
        rowMaxHeight = Math.max(rowMaxHeight, height);
      } else {
        // PROBLEM
        // let resolvedText =
        //   tenantData[attrs.variableName] || attrs.display || '[MISSING DATA]';
        // resolvedText += ' '; // Add space after variable
        // const fontFamily: TFontName = attrs.fontFamily || 'Poppins';
        // const fontSize =
        //   getNumberFromString(attrs.fontSize) || DEFAULT_FONT_SIZE;
        // const colorStr = attrs.color || '#000000';
        // const r = parseInt(colorStr.slice(1, 3), 16) / 255;
        // const g = parseInt(colorStr.slice(3, 5), 16) / 255;
        // const b = parseInt(colorStr.slice(5, 7), 16) / 255;
        // const color = rgb(r, g, b);
        // const font = await getFont(
        //   pdfParams.currentPage.doc,
        //   fontFamily,
        //   'medium'
        // );
        // currentStyle = { font, size: fontSize, color, underline: false };
        // currentText = resolvedText;
      }
    } else if (element.type === 'image') {
      flushCurrentText();
      const attrs = element.attrs ?? {};
      const mimeTypeMatch = attrs.src.match(/^data:image\/([a-z]+);base64,/);
      if (!mimeTypeMatch) {
        Logger.warn('Invalid image MIME type', 'processRowElements');
        continue;
      }
      const mimeType = mimeTypeMatch[1];
      const imageBytes = Buffer.from(attrs.src.split(',')[1], 'base64');
      let image;
      try {
        if (mimeType === 'png')
          image = await pdfParams.currentPage.doc.embedPng(imageBytes);
        else if (mimeType === 'jpeg' || mimeType === 'jpg')
          image = await pdfParams.currentPage.doc.embedJpg(imageBytes);
        else {
          Logger.warn(
            `Unsupported image format: ${mimeType}`,
            'processRowElements'
          );
          continue;
        }
      } catch (error) {
        Logger.error(`Failed to embed image: ${error}`, 'processRowElements');
        continue;
      }
      const dims = image.scale(1.0);
      let imgWidth = attrs.width || dims.width;
      let imgHeight = attrs.height || dims.height;

      if (imgWidth > availableWidth) {
        if (singleRowElements.length > 0) {
          targetRows.push(
            createRow(
              singleRowElements,
              rowMaxHeight,
              options.alignment || 'left'
            )
          );
          singleRowElements = [];
          rowMaxHeight = DEFAULT_FONT_SIZE;
          availableWidth = MAX_CONTENT_WIDTH - (options.indent || 0);
        }
        if (imgWidth > availableWidth) {
          const scaleFactor = availableWidth / imgWidth;
          imgWidth *= scaleFactor;
          imgHeight *= scaleFactor;
        }
      }

      singleRowElements.push({
        type: 'image',
        data: attrs.src,
        width: imgWidth,
        height: imgHeight,
        mimeType,
      });
      availableWidth -= imgWidth;
      rowMaxHeight = Math.max(rowMaxHeight, imgHeight);
    } else if (element.type === 'listItem') {
      flushCurrentText();
      if (singleRowElements.length > 0) {
        targetRows.push(
          createRow(
            singleRowElements,
            rowMaxHeight,
            options.alignment || 'left'
          )
        );
        singleRowElements = [];
        rowMaxHeight = DEFAULT_FONT_SIZE * LINE_SPACING_FACTOR;
      }
      const itemRows: IRow[] = [];
      await processRowElements(
        element.content || [],
        pdfParams,
        itemRows,
        {
          alignment: element.attrs?.textAlign || null,
        },
        tenantData
      );
      targetRows.push({
        isLineBreak: false,
        elements: [{ type: 'listitem', listRows: itemRows }],
        alignment: options.alignment || 'left',
        indent: 0, // options.indent
      });
    } else if (element.type === 'orderedList') {
      flushCurrentText();
      if (singleRowElements.length > 0) {
        targetRows.push(
          createRow(
            singleRowElements,
            rowMaxHeight,
            options.alignment || 'left'
          )
        );
        singleRowElements = [];
        rowMaxHeight = DEFAULT_FONT_SIZE * LINE_SPACING_FACTOR;
      }
      const listType = 'number';
      const listItemElems: IListElem[] = [];
      for (const listItem of element.content || []) {
        const itemRows: IRow[] = [];
        await processRowElements(
          listItem.content || [],
          pdfParams,
          itemRows,
          {
            alignment: listItem.attrs?.textAlign || null,
          },
          tenantData
        );
        listItemElems.push({ type: 'listitem', listRows: itemRows });
      }
      targetRows.push({
        isLineBreak: false,
        elements: listItemElems,
        listType,
        alignment: element.attrs?.textAlign || options.alignment || 'left',
        indent: 0, //options.indent,
        lineMaxHeight: 0,
      });
    } else if (element.type === 'bulletList') {
      flushCurrentText();
      if (singleRowElements.length > 0) {
        targetRows.push(
          createRow(
            singleRowElements,
            rowMaxHeight,
            options.alignment || 'left'
          )
        );
        singleRowElements = [];
        rowMaxHeight = DEFAULT_FONT_SIZE * LINE_SPACING_FACTOR;
      }
      const listType = 'dots';
      const listItemElems: IListElem[] = [];
      for (const listItem of element.content || []) {
        const itemRows: IRow[] = [];
        await processRowElements(
          listItem.content || [],
          pdfParams,
          itemRows,
          {
            alignment: listItem.attrs?.textAlign || null,
          },
          tenantData
        );
        listItemElems.push({ type: 'listitem', listRows: itemRows });
      }
      targetRows.push({
        isLineBreak: false,
        elements: listItemElems,
        listType,
        alignment: element.attrs?.textAlign || options.alignment || 'left',
        indent: options.indent,
        lineMaxHeight: 0,
      });
    } else if (element.type === 'paragraph') {
      flushCurrentText();
      if (singleRowElements.length > 0) {
        targetRows.push(
          createRow(
            singleRowElements,
            rowMaxHeight,
            options.alignment || 'left'
          )
        );
        singleRowElements = [];
        rowMaxHeight = DEFAULT_FONT_SIZE * LINE_SPACING_FACTOR;
      }
      await processRowElements(
        element.content || [],
        pdfParams,
        targetRows,
        {
          alignment: element.attrs?.textAlign || options.alignment || null,
        },
        tenantData
      );
    }
  }

  flushCurrentText();
  if (singleRowElements.length > 0) {
    targetRows.push(
      createRow(singleRowElements, rowMaxHeight, options.alignment || 'left')
    );
  }

  if (options.isList && targetRows.length > 0) {
    rows.push({
      isLineBreak: false,
      elements: [{ type: 'listitem', listRows: targetRows }],
      listType: options.listType,
      indent: options.indent || 0,
      lineMaxHeight: 0,
      alignment: options.alignment || 'left',
    });
  }
};

const drawRowElements = async (
  elements: IRowElem[],
  pdfParams: PdfParams,
  xPos: number,
  yPos: number,
  rowMaxHeight: number
): Promise<{ newX: number }> => {
  let currentX = xPos;
  for (const elem of elements) {
    warn('before draw', { x: currentX, data: elem.data, width: elem.width });
    if (elem.type === 'text') {
      pdfParams.currentPage.drawText(elem.data, {
        x: currentX,
        y: yPos,
        size: elem.fontSize,
        color: elem.color as RGB,
        font: elem.font,
      });
      if (elem.underline) {
        const lineY = yPos - 2;
        pdfParams.currentPage.drawLine({
          start: { x: currentX, y: lineY },
          end: { x: currentX + (elem.width || 0), y: lineY },
          thickness: 1,
          color: elem.color as RGB,
        });
      }
      currentX += elem.width || 0;
    } else if (elem.type === 'signatureField') {
      addSignatureField(pdfParams, currentX, yPos, rowMaxHeight);
      currentX += (elem.width || 0) + 5;
    } else if (elem.type === 'image') {
      const imageBytes = Buffer.from(elem.data.split(',')[1], 'base64');
      let image;
      try {
        if (elem.mimeType === 'png') {
          image = await pdfParams.currentPage.doc.embedPng(imageBytes);
        } else if (elem.mimeType === 'jpeg' || elem.mimeType === 'jpg') {
          image = await pdfParams.currentPage.doc.embedJpg(imageBytes);
        } else {
          Logger.warn(
            `Unsupported image format: ${elem.mimeType}`,
            'drawRowElements'
          );
          continue;
        }
      } catch (error) {
        Logger.error(`Failed to embed image: ${error}`, 'drawRowElements');
        continue;
      }
      const height = elem.height || 0;
      pdfParams.currentPage.drawImage(image, {
        x: currentX,
        y: yPos + rowMaxHeight - height,
        width: elem.width || 0,
        height,
      });
      currentX += (elem.width || 0) + 5;
    }
  }
  return { newX: currentX };
};

const renderRow = async (row: IRow, pdfParams: PdfParams, baseX: number) => {
  const {
    elements,
    isLineBreak,
    lineWidth,
    alignment,
    listType,
    indent = 0,
    isTableRow,
  } = row;

  if (isLineBreak) {
    pdfParams.yPos -= DEFAULT_FONT_SIZE * LINE_SPACING_FACTOR;
    if (pdfParams.yPos <= MARGINS.bottom) {
      pdfParams.currentPage = pdfParams.currentPage.doc.addPage([
        PAGE_SIZE[0],
        PAGE_SIZE[1],
      ]);
      pdfParams.pageCount += 1;
      pdfParams.yPos = PAGE_SIZE[1] - MARGINS.top;
    }
    return;
  }

  pdfParams.yPos -= row.lineMaxHeight || 0;

  let xPosition =
    baseX +
    calculateXPosition(pdfParams, lineWidth || 0, alignment || 'left') +
    indent;
  Logger.debug('xPosition in render row: 645', xPosition);

  if (isTableRow && elements) {
    const maxNumSub = Math.max(
      ...elements.map((e) => (e.type === 'cell' ? e.listRows.length : 0))
    );
    let subMaxHeights: number[] = [];
    for (let sub = 0; sub < maxNumSub; sub++) {
      let subMaxH = 0;
      elements.forEach((cell) => {
        if (cell.type === 'cell' && sub < cell.listRows.length) {
          subMaxH = Math.max(
            subMaxH,
            cell.listRows[sub].lineMaxHeight || DEFAULT_FONT_SIZE
          );
        }
      });
      subMaxHeights.push(subMaxH);
    }

    const totalHeight = subMaxHeights.reduce(
      (acc, h) => acc + h * LINE_SPACING_FACTOR,
      0
    );

    let currentY = pdfParams.yPos;

    let currentX = xPosition;
    elements.forEach((cell) => {
      if (cell.type === 'cell') {
        const cellX = currentX;
        // Draw background if header
        if (cell.isHeader) {
          pdfParams.currentPage.drawRectangle({
            x: cellX,
            y: currentY - totalHeight,
            width: cell.colWidth,
            height: totalHeight,
            color: rgb(0.95, 0.97, 1),
          });
        }
        // Draw border
        pdfParams.currentPage.drawRectangle({
          x: cellX,
          y: currentY - totalHeight,
          width: cell.colWidth,
          height: totalHeight,
          borderColor: rgb(0, 0, 0),
          borderWidth: 1,
        });

        currentX += cell.colWidth;
      }
    });

    for (let sub = 0; sub < maxNumSub; sub++) {
      let currentX = xPosition;
      const subH = subMaxHeights[sub];
      for (const cell of elements as ICellElem[]) {
        if (cell.type === 'cell' && sub < cell.listRows.length) {
          const subRow = cell.listRows[sub];
          const subLineWidth = subRow.lineWidth || 0;
          let cellX = currentX;
          if (subRow.alignment === 'center') {
            cellX += (cell.colWidth - subLineWidth) / 2;
          } else if (subRow.alignment === 'right') {
            cellX += cell.colWidth - subLineWidth;
          }
          if (subRow.listType) {
            await renderRow(subRow, pdfParams, cellX);
          } else if (subRow.isTableRow) {
            await renderRow(subRow, pdfParams, cellX);
          } else if (subRow.isLineBreak) {
            console.log(
              '719, ',
              subH,
              LINE_SPACING_FACTOR,
              subH * LINE_SPACING_FACTOR
            );
            pdfParams.yPos -= subH * LINE_SPACING_FACTOR;
            if (pdfParams.yPos <= MARGINS.bottom) {
              pdfParams.currentPage = pdfParams.currentPage.doc.addPage([
                PAGE_SIZE[0],
                PAGE_SIZE[1],
              ]);
              pdfParams.pageCount += 1;
              pdfParams.yPos = PAGE_SIZE[1] - MARGINS.top;
            }
          } else {
            await drawRowElements(
              subRow.elements as IRowElem[],
              pdfParams,
              cellX,
              currentY,
              subH
            );
          }
        }
        currentX += cell.colWidth;
      }

      currentY -= subH * LINE_SPACING_FACTOR;
      if (currentY <= MARGINS.bottom) {
        pdfParams.currentPage = pdfParams.currentPage.doc.addPage([
          PAGE_SIZE[0],
          PAGE_SIZE[1],
        ]);
        pdfParams.pageCount += 1;
        currentY = PAGE_SIZE[1] - MARGINS.top;
      }
    }
    pdfParams.yPos = currentY;
  } else if (listType && elements) {
    for (const [index, elem] of elements.entries()) {
      if (elem.type !== 'listitem') continue;
      const listItem = elem as IListElem;
      let first = true;
      let textX = xPosition;
      let hangingIndent = 0;
      const firstRowHeight =
        listItem.listRows[0]?.lineMaxHeight || DEFAULT_FONT_SIZE;
      let iconY = pdfParams.yPos - firstRowHeight; // Align icon with first sub-row text

      // Calculate hanging indent based on list type
      if (listType === 'number') {
        const numberText = `${index + 1}.`;
        const font =
          (listItem.listRows[0]?.elements?.[0] as IRowElem)?.font ||
          (await getFont(pdfParams.currentPage.doc, 'Poppins', 'medium'));
        hangingIndent = font.widthOfTextAtSize(numberText, firstRowHeight);
        console.log(
          numberText,
          'NUMBER TEXT',
          xPosition,
          'Before drawing',
          numberText.length
        );

        pdfParams.currentPage.drawText(numberText, {
          x: xPosition,
          y: iconY,
          size: firstRowHeight,
          font,
          color: rgb(0, 0, 0),
        });
      } else if (listType === 'dots') {
        const bulletRadius = firstRowHeight * BULLET_RADIUS_RATIO;
        pdfParams.currentPage.drawCircle({
          x: xPosition + bulletRadius,
          y: pdfParams.yPos - firstRowHeight * 0.5,
          size: bulletRadius,
          color: rgb(0, 0, 0),
        });
        hangingIndent = bulletRadius * 2 + BULLET_SPACING;
      }
      textX = xPosition + hangingIndent;

      for (const [subIndex, listRow] of listItem.listRows.entries()) {
        const rowMaxH = listRow.lineMaxHeight || DEFAULT_FONT_SIZE;
        if (first) {
          await renderRow(
            listRow,
            pdfParams,
            xPosition - 48 + DEFAULT_FONT_SIZE
          );
          pdfParams.yPos += rowMaxH;
          first = false;
        } else {
          // Render subsequent rows with the same indent, no number/bullet
          await renderRow(
            listRow,
            pdfParams,
            xPosition - 48 + DEFAULT_FONT_SIZE
          );
          pdfParams.yPos += rowMaxH; // Reduced spacing for nested rows
        }
        if (pdfParams.yPos <= MARGINS.bottom) {
          pdfParams.currentPage = pdfParams.currentPage.doc.addPage([
            PAGE_SIZE[0],
            PAGE_SIZE[1],
          ]);
          pdfParams.pageCount += 1;
          pdfParams.yPos = PAGE_SIZE[1] - MARGINS.top;
        }

        if (!first) {
          pdfParams.yPos -= 12;
        }

        if (subIndex === listItem.listRows.length - 1) {
          pdfParams.yPos -= 12;
        }
      }
      // pdfParams.yPos += 10;
    }
  } else if (elements) {
    await drawRowElements(
      elements as IRowElem[],
      pdfParams,
      xPosition,
      pdfParams.yPos,
      row.lineMaxHeight || DEFAULT_FONT_SIZE
    );
    pdfParams.yPos -=
      (row.lineMaxHeight || DEFAULT_FONT_SIZE) * LINE_SPACING_FACTOR;

    if (pdfParams.yPos <= MARGINS.bottom) {
      pdfParams.currentPage = pdfParams.currentPage.doc.addPage([
        PAGE_SIZE[0],
        PAGE_SIZE[1],
      ]);
      pdfParams.pageCount += 1;
      pdfParams.yPos = PAGE_SIZE[1] - MARGINS.top;
    }
  }
};

const renderRows = async (rows: IRow[], pdfParams: PdfParams) => {
  // console.log('_______________________R O W S_______________________');
  // console.log(rows);
  // console.log('_____________________________________________________');

  for (const row of rows) {
    // console.log('_______________S I N G L E ____ R O W _______________');
    // console.log(row);
    // console.log('_____________________________________________________');
    await renderRow(row, pdfParams, 0);
  }
};

export const generatePdfFromJson = async (
  template: { jsonFile: TipTapDocument },
  tenantData: Record<string, string>
): Promise<{ buffer: Buffer; signatureData: PdfParams['signature'] }> => {
  if (!template?.jsonFile?.content) {
    throw new HttpException('Invalid template: missing content', 400);
  }

  if (!tenantData || typeof tenantData !== 'object') {
    throw new HttpException('Invalid tenantData: must be an object', 400);
  }

  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit as any);

  const pdfParams: PdfParams = {
    xPos: MARGINS.left,
    yPos: PAGE_SIZE[1] - MARGINS.top,
    signature: {
      x: 0,
      y: 0,
      height: signatureFieldSizes.SIGN_HEIGHT,
      width: signatureFieldSizes.SIGN_WIDTH,
      page: 1,
    },
    fontSize: DEFAULT_FONT_SIZE,
    currentPage: pdfDoc.addPage([PAGE_SIZE[0], PAGE_SIZE[1]]),
    pageCount: 1,
    form: pdfDoc.getForm(),
    maxWidth: MAX_CONTENT_WIDTH,
  };

  const rows: IRow[] = [];

  for (const node of template.jsonFile.content) {
    if (node.type === 'paragraph') {
      await processRowElements(
        node.content || [],
        pdfParams,
        rows,
        { alignment: node.attrs?.textAlign || 'left' },
        tenantData
      );
    } else if (node.type === 'orderedList') {
      const listType = 'number';
      const listItemElems: IListElem[] = [];
      for (const listItem of node.content || []) {
        const itemRows: IRow[] = [];
        await processRowElements(
          listItem.content || [],
          pdfParams,
          itemRows,
          {
            alignment: listItem.attrs?.textAlign || null,
          },
          tenantData
        );
        listItemElems.push({ type: 'listitem', listRows: itemRows });
      }
      rows.push({
        isLineBreak: false,
        elements: listItemElems,
        listType,
        alignment: node.attrs?.textAlign || 'left',
        indent: 0,
        lineMaxHeight: 0,
      });
    } else if (node.type === 'bulletList') {
      const listType = 'dots';
      const listItemElems: IListElem[] = [];
      for (const listItem of node.content || []) {
        const itemRows: IRow[] = [];
        await processRowElements(
          listItem.content || [],
          pdfParams,
          itemRows,
          {
            alignment: listItem.attrs?.textAlign || null,
          },
          tenantData
        );
        listItemElems.push({ type: 'listitem', listRows: itemRows });
      }
      rows.push({
        isLineBreak: false,
        elements: listItemElems,
        listType,
        alignment: node.attrs?.textAlign || 'left',
        indent: 0,
        lineMaxHeight: 0,
      });
    } else if (node.type === 'table') {
      const tableRows: {
        cells: { content: IRow[]; attrs: Attrs; isHeader: boolean }[];
      }[] = [];
      for (const rowNode of node.content || []) {
        const cellContents: {
          content: IRow[];
          attrs: Attrs;
          isHeader: boolean;
        }[] = [];
        for (const cellNode of rowNode.content || []) {
          const cellRows: IRow[] = [];
          await processRowElements(
            cellNode.content || [],
            pdfParams,
            cellRows,
            { alignment: cellNode.attrs?.textAlign || null },
            tenantData
          );
          cellContents.push({
            content: cellRows,
            attrs: cellNode.attrs ?? {},
            isHeader: cellNode.type === 'tableHeaderCell',
          });
        }
        tableRows.push({ cells: cellContents });
      }

      const numCols = Math.max(
        ...tableRows.map((r) =>
          r.cells.reduce((acc, cell) => acc + (cell.attrs.colspan || 1), 0)
        ),
        0
      );
      const colWidths: number[] = Array(numCols).fill(0);
      for (const tRow of tableRows) {
        let colIndex = 0;
        tRow.cells.forEach((cell) => {
          const span = cell.attrs.colspan || 1;
          const maxLineInCell = Math.max(
            ...cell.content.map((subRow) => subRow.lineWidth || 0),
            0
          );
          const avgWidth = maxLineInCell / span;
          for (let s = 0; s < span; s++) {
            colWidths[colIndex + s] = Math.max(
              colWidths[colIndex + s],
              avgWidth + 20
            );
          }
          colIndex += span;
        });
      }
      let totalColW = colWidths.reduce((a, b) => a + b, 0);
      if (totalColW === 0) {
        colWidths.fill(MAX_CONTENT_WIDTH / numCols);
      } else {
        const scale = MAX_CONTENT_WIDTH / totalColW;
        colWidths.forEach((w, i) => (colWidths[i] *= scale));
      }

      for (const tRow of tableRows) {
        const cellElems: ICellElem[] = [];
        let colIndex = 0;
        for (const cell of tRow.cells) {
          const span = cell.attrs.colspan || 1;
          let thisColWidth = 0;
          for (let s = 0; s < span; s++) {
            thisColWidth += colWidths[colIndex + s];
          }
          cellElems.push({
            type: 'cell',
            listRows: cell.content,
            colWidth: thisColWidth,
            isHeader: cell.isHeader,
          });
          colIndex += span;
        }
        rows.push({
          isLineBreak: false,
          elements: cellElems,
          alignment: 'left',
          isTableRow: true,
          lineMaxHeight: 0,
        });
      }
    } else {
      Logger.warn(`Unsupported node type: ${node.type}`, 'generatePdfFromJson');
    }
  }

  await renderRows(rows, pdfParams);

  pdfParams.form.flatten();
  const pdfBytes = await pdfDoc.save();
  return { buffer: Buffer.from(pdfBytes), signatureData: pdfParams.signature };
};
