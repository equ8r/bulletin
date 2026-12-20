import {
  FOLD_GUTTER_IN,
  PAGE_HEIGHT_IN,
  PAGE_WIDTH_IN,
  SHEET_WIDTH_IN,
  type BulletinElement,
  type BulletinLayout,
  type PageCanvas,
  type PageNumber,
  type Section,
  type SpreadId,
  type SpreadLayout,
  type TextStyle,
} from "./types";
import { newId } from "./ids";

export const defaultTextStyle = (overrides: Partial<TextStyle> = {}): TextStyle => ({
  fontFamily: "serif",
  fontSize: 11,
  fontWeight: "normal",
  fontStyle: "normal",
  align: "left",
  color: "#1c1917",
  ...overrides,
});

export function emptyCanvas(): PageCanvas {
  return { sections: [] };
}

export function emptySpread(left: PageNumber, right: PageNumber): SpreadLayout {
  return {
    combined: false,
    pages: {
      [String(left)]: emptyCanvas(),
      [String(right)]: emptyCanvas(),
    },
    combinedCanvas: emptyCanvas(),
  };
}

export function emptyLayout(): BulletinLayout {
  return {
    outside: emptySpread(4, 1),
    inside: emptySpread(2, 3),
  };
}

export function spreadPages(spread: SpreadId): [PageNumber, PageNumber] {
  return spread === "outside" ? [4, 1] : [2, 3];
}

export function cloneLayout(layout: BulletinLayout): BulletinLayout {
  return JSON.parse(JSON.stringify(layout)) as BulletinLayout;
}

export function canvasSize(combined: boolean): { width: number; height: number } {
  return combined
    ? { width: SHEET_WIDTH_IN, height: PAGE_HEIGHT_IN }
    : { width: PAGE_WIDTH_IN, height: PAGE_HEIGHT_IN };
}

function shiftSections(sections: Section[], dx: number): Section[] {
  return sections.map((section) => ({ ...section, x: section.x + dx }));
}

function clampSection(section: Section, width: number, height: number): Section {
  const nextWidth = Math.min(Math.max(section.width, 0.4), width);
  const nextHeight = Math.min(Math.max(section.height, 0.3), height);
  const x = Math.min(Math.max(section.x, 0), Math.max(0, width - nextWidth));
  const y = Math.min(Math.max(section.y, 0), Math.max(0, height - nextHeight));
  return { ...section, x, y, width: nextWidth, height: nextHeight };
}

export function setSpreadCombined(layout: BulletinLayout, spread: SpreadId, combined: boolean): BulletinLayout {
  const next = cloneLayout(layout);
  const current = next[spread];
  if (current.combined === combined) return next;
  const [left, right] = spreadPages(spread);
  if (combined) {
    const leftSections = current.pages[String(left)]?.sections ?? [];
    const rightSections = shiftSections(current.pages[String(right)]?.sections ?? [], PAGE_WIDTH_IN);
    current.combinedCanvas = { sections: [...leftSections, ...rightSections] };
    current.combined = true;
  } else {
    const leftSections: Section[] = [];
    const rightSections: Section[] = [];
    for (const section of current.combinedCanvas.sections) {
      const center = section.x + section.width / 2;
      if (center < PAGE_WIDTH_IN) {
        leftSections.push(clampSection(section, PAGE_WIDTH_IN, PAGE_HEIGHT_IN));
      } else {
        rightSections.push(
          clampSection({ ...section, x: section.x - PAGE_WIDTH_IN }, PAGE_WIDTH_IN, PAGE_HEIGHT_IN),
        );
      }
    }
    current.pages[String(left)] = { sections: leftSections };
    current.pages[String(right)] = { sections: rightSections };
    current.combined = false;
  }
  next[spread] = current;
  return next;
}

export function getCanvas(
  layout: BulletinLayout,
  spread: SpreadId,
  page?: PageNumber,
): PageCanvas {
  const current = layout[spread];
  if (current.combined) return current.combinedCanvas;
  const pageNumber = page ?? spreadPages(spread)[0];
  return current.pages[String(pageNumber)] ?? emptyCanvas();
}

export function updateCanvas(
  layout: BulletinLayout,
  spread: SpreadId,
  canvas: PageCanvas,
  page?: PageNumber,
): BulletinLayout {
  const next = cloneLayout(layout);
  if (next[spread].combined) {
    next[spread].combinedCanvas = canvas;
  } else {
    const pageNumber = page ?? spreadPages(spread)[0];
    next[spread].pages[String(pageNumber)] = canvas;
  }
  return next;
}

export function newSection(partial: Partial<Section> = {}): Section {
  return {
    id: newId(),
    name: "Section",
    locked: false,
    x: 0.3,
    y: 0.3,
    width: 4.9,
    height: 1.4,
    background: "transparent",
    elements: [],
    ...partial,
  };
}

export function newElement(type: BulletinElement["type"]): BulletinElement {
  const id = newId();
  if (type === "image") {
    return { id, type, src: "", fit: "contain", placement: "center" };
  }
  if (type === "table") {
    return {
      id,
      type,
      rows: [
        ["", ""],
        ["", ""],
      ],
      headerRow: true,
      style: defaultTextStyle({ fontFamily: "sans", fontSize: 10 }),
    };
  }
  if (type === "fixedHeading" || type === "variableHeading") {
    return {
      id,
      type,
      text: type === "variableHeading" ? "" : "Heading",
      fieldKey: type === "variableHeading" ? `heading-${id.slice(0, 8)}` : undefined,
      style: defaultTextStyle({ fontSize: 16, fontWeight: "bold", align: "center" }),
    };
  }
  return {
    id,
    type,
    text: type === "variableText" ? "" : "Text",
    fieldKey: type === "variableText" ? `text-${id.slice(0, 8)}` : undefined,
    style: defaultTextStyle(),
  };
}

export function sectionCrossesFold(section: Section): boolean {
  const fold = PAGE_WIDTH_IN;
  return section.x < fold && section.x + section.width > fold;
}

export function gutterBands(): { left: number; right: number } {
  return {
    left: PAGE_WIDTH_IN - FOLD_GUTTER_IN,
    right: PAGE_WIDTH_IN + FOLD_GUTTER_IN,
  };
}

export function restoreLockedSections(previous: BulletinLayout, incoming: BulletinLayout): BulletinLayout {
  let aligned = cloneLayout(previous);
  for (const spread of ["outside", "inside"] as SpreadId[]) {
    if (aligned[spread].combined !== incoming[spread].combined) {
      aligned = setSpreadCombined(aligned, spread, incoming[spread].combined);
    }
  }
  const next = cloneLayout(incoming);
  for (const spread of ["outside", "inside"] as SpreadId[]) {
    const prevSpread = aligned[spread];
    const nextSpread = next[spread];
    const restore = (prevCanvas: PageCanvas, nextCanvas: PageCanvas): PageCanvas => {
      const locked = prevCanvas.sections.filter((section) => section.locked);
      const lockedIds = new Set(locked.map((section) => section.id));
      const editable = nextCanvas.sections.filter((section) => !lockedIds.has(section.id) && !section.locked);
      const keptEditable = editable.map((section) => ({ ...section, locked: false }));
      return { sections: [...locked, ...keptEditable] };
    };
    if (prevSpread.combined) {
      nextSpread.combinedCanvas = restore(prevSpread.combinedCanvas, nextSpread.combinedCanvas);
    } else {
      for (const page of Object.keys(prevSpread.pages)) {
        nextSpread.pages[page] = restore(
          prevSpread.pages[page] ?? emptyCanvas(),
          nextSpread.pages[page] ?? emptyCanvas(),
        );
      }
    }
    next[spread] = nextSpread;
  }
  return next;
}

export function findSection(
  layout: BulletinLayout,
  sectionId: string,
): { spread: SpreadId; page?: PageNumber; section: Section } | null {
  for (const spread of ["outside", "inside"] as SpreadId[]) {
    const current = layout[spread];
    if (current.combined) {
      const section = current.combinedCanvas.sections.find((item) => item.id === sectionId);
      if (section) return { spread, section };
    } else {
      for (const page of spreadPages(spread)) {
        const section = current.pages[String(page)]?.sections.find((item) => item.id === sectionId);
        if (section) return { spread, page, section };
      }
    }
  }
  return null;
}
