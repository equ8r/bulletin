export const PAGE_WIDTH_IN = 5.5;
export const PAGE_HEIGHT_IN = 8.5;
export const SHEET_WIDTH_IN = 11;
export const SHEET_HEIGHT_IN = 8.5;
export const FOLD_GUTTER_IN = 0.125;

export type FontFamily = "serif" | "sans";
export type FontWeight = "normal" | "bold";
export type FontStyle = "normal" | "italic";
export type TextAlign = "left" | "center" | "right";
export type ImageFit = "contain" | "cover" | "fill";
export type ImagePlacement = "center" | "top" | "bottom" | "left" | "right";
export type SpreadId = "outside" | "inside";
export type PageNumber = 1 | 2 | 3 | 4;

export type TextStyle = {
  fontFamily: FontFamily;
  fontSize: number;
  fontWeight: FontWeight;
  fontStyle: FontStyle;
  align: TextAlign;
  color: string;
};

export type HeadingElement = {
  id: string;
  type: "fixedHeading" | "variableHeading";
  text: string;
  fieldKey?: string;
  style: TextStyle;
};

export type TextElement = {
  id: string;
  type: "fixedText" | "variableText";
  text: string;
  fieldKey?: string;
  style: TextStyle;
};

export type ImageElement = {
  id: string;
  type: "image";
  src: string;
  fit: ImageFit;
  placement: ImagePlacement;
};

export type TableElement = {
  id: string;
  type: "table";
  rows: string[][];
  headerRow: boolean;
  style: TextStyle;
};

export type BulletinElement = HeadingElement | TextElement | ImageElement | TableElement;

export type Section = {
  id: string;
  name: string;
  locked: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  background: string;
  elements: BulletinElement[];
};

export type PageCanvas = {
  sections: Section[];
};

export type SpreadLayout = {
  combined: boolean;
  pages: Record<string, PageCanvas>;
  combinedCanvas: PageCanvas;
};

export type BulletinLayout = {
  outside: SpreadLayout;
  inside: SpreadLayout;
};

export type AppUser = {
  id: string;
  identity_sub: string | null;
  email: string;
  name: string;
  is_super_admin: boolean;
};

export type Church = {
  id: string;
  name: string;
  address: string;
  website: string;
  phone: string;
};

export type ResourceKind = "template" | "bulletin";
