export type TextNode = {
  detail: number;
  format: number; // e.g., 0: normal, 1: bold, 8: underline, etc.
  mode: 'normal';
  style: string; // e.g., "font-size: 16px"
  text: string;
  type: 'text';
  version: number;
};

export type ParagraphNode = {
  children: TextNode[];
  direction: 'ltr' | null;
  format: string; // "" or "center"
  indent: number;
  type: 'paragraph';
  version: number;
  textFormat: number;
  textStyle: string;
};

export type ListItemNode = {
  children: TextNode[] | ParagraphNode[] | ListNode[]; // Some list items can contain paragraphs or other lists
  direction: 'ltr' | null;
  format: string;
  indent: number;
  type: 'listitem';
  version: number;
  value: number;
  textFormat?: number;
  textStyle?: string;
};

export type ListNode = {
  children: ListItemNode[];
  direction: 'ltr' | null;
  format: string;
  indent: number;
  type: 'list';
  version: number;
  textFormat: number;
  textStyle: string;
  listType: 'number' | 'bullet';
  start: number;
  tag: 'ol' | 'ul';
};

export type EmptyParagraphNode = {
  children: [];
  direction: 'ltr' | null;
  format: string;
  indent: number;
  type: 'paragraph' | 'heading';
  version: number;
  textFormat: number;
  textStyle: string;
};

export type RichTextNode =
  | ParagraphNode
  | EmptyParagraphNode
  | ListNode
  | ListItemNode;

export type RootNode = {
  root: {
    children: RichTextNode[];
    direction: 'ltr' | null;
    format: string;
    indent: number;
    type: 'root';
    version: number;
    textFormat: number;
    textStyle: string;
  };
};

export interface IRow {
  lineMaxHeight?: number;
  elements?: IRowElem[] | IListElem[];
  isLineBreak: boolean;
  lineWidth?: number;
  listType?: 'number' | 'dots';
  alignment?: 'left' | 'center' | 'right';
  indent?: number;
}

export interface IListElem {
  type: 'listitem';
  listRows: IRow[];
}

export interface IRowElem {
  type: 'signatureField' | 'text' | 'image';
  data?: any;
  fontSize?: number;
  color?: any;
  font?: any;
  width?: number;
}
