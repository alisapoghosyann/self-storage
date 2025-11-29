// Base types for attributes and common structures

export interface Attrs {
  [key: string]: any; // Flexible, as attrs vary by node type
}

export interface Mark {
  type: string; // e.g., 'bold', 'italic', 'textStyle', 'link'
  attrs?: Attrs; // Optional attrs, e.g., for 'textStyle': { fontSize, fontFamily, color }, for 'link': { href, target }
}

// Node type: Recursive structure for TipTap/ProseMirror nodes
export interface Node {
  type: string; // e.g., 'doc', 'paragraph', 'orderedList', 'bulletList', 'listItem', 'table', 'tableRow', 'tableCell', 'text', 'hardBreak', 'image', 'variable'
  attrs?: Attrs; // Optional attrs depending on type
  content?: Node[]; // Optional array of child nodes (recursive)
  text?: string; // For 'text' nodes only
  marks?: Mark[]; // Optional marks for 'text' nodes, e.g., bold, italic, textStyle, link
}

// Specific attrs for known node types (for better type safety, extend if needed)

// For 'doc'
export interface DocAttrs extends Attrs {}

// For 'paragraph'
export interface ParagraphAttrs extends Attrs {
  textAlign?: 'left' | 'center' | 'right' | 'justify' | null;
}

// For 'orderedList'
export interface OrderedListAttrs extends Attrs {
  start?: number;
  type?: string | null;
}

// For 'bulletList' (unordered list, assuming it can be present)
export interface BulletListAttrs extends Attrs {
  type?: string | null;
}

// For 'listItem'
export interface ListItemAttrs extends Attrs {
  textAlign?: 'left' | 'center' | 'right' | 'justify' | null;
}

// For 'table'
export interface TableAttrs extends Attrs {}

// For 'tableRow'
export interface TableRowAttrs extends Attrs {}

// For 'tableCell'
export interface TableCellAttrs extends Attrs {
  colspan?: number;
  rowspan?: number;
  colwidth?: number[] | null;
}

// For 'text' (no attrs, but has text and marks)
export interface TextAttrs extends Attrs {}

// For 'hardBreak' (no attrs, no content)
export interface HardBreakAttrs extends Attrs {}

// For 'image'
export interface ImageAttrs extends Attrs {
  src: string; // e.g., data URL or path
  alt?: string | null;
  title?: string | null;
  width?: number | null;
  height?: number | null;
}

// For 'variable' (custom for backend handling)
export interface VariableAttrs extends Attrs {
  variableName: string; // e.g., 'firstName'
  display: string; // e.g., 'First Name'
  isSignature: boolean; // e.g., false for text, true for signature
  color?: string | null;
  fontSize?: string | null;
  fontFamily?: string | null;
}

// Specific mark attrs

// For 'bold', 'italic' (no attrs)
export interface SimpleMarkAttrs extends Attrs {}

// For 'textStyle'
export interface TextStyleMarkAttrs extends Attrs {
  fontSize?: string; // e.g., '24pt'
  fontFamily?: string; // e.g., 'Poppins'
  color?: string; // e.g., '#000000'
}

// For 'link' (as mentioned, assuming standard)
export interface LinkMarkAttrs extends Attrs {
  href: string;
  target?: '_blank' | '_self' | string;
}

// Root structure for the entire JSON
export interface TipTapDocument {
  type: 'doc';
  content: Node[];
}
