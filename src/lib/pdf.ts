import { PDFDocument, PDFFont, PDFPage, StandardFonts, rgb } from "pdf-lib";
import { PAGE_WIDTH_IN, SHEET_HEIGHT_IN, SHEET_WIDTH_IN, type BulletinElement, type BulletinLayout, type Section, type TextStyle } from "./types";

const PT = 72;

function hexColor(hex: string) {
  const value = hex.replace("#", "");
  const full = value.length === 3 ? value.split("").map((c) => c + c).join("") : value.padEnd(6, "0");
  const n = Number.parseInt(full.slice(0, 6), 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

async function fontFor(doc: PDFDocument, style: TextStyle): Promise<PDFFont> {
  const serif = style.fontFamily === "serif";
  if (style.fontWeight === "bold" && style.fontStyle === "italic") {
    return doc.embedFont(serif ? StandardFonts.TimesRomanBoldItalic : StandardFonts.HelveticaBoldOblique);
  }
  if (style.fontWeight === "bold") {
    return doc.embedFont(serif ? StandardFonts.TimesRomanBold : StandardFonts.HelveticaBold);
  }
  if (style.fontStyle === "italic") {
    return doc.embedFont(serif ? StandardFonts.TimesRomanItalic : StandardFonts.HelveticaOblique);
  }
  return doc.embedFont(serif ? StandardFonts.TimesRoman : StandardFonts.Helvetica);
}

function wrapText(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const paragraphs = text.split("\n");
  const lines: string[] = [];
  for (const paragraph of paragraphs) {
    if (paragraph.trim() === "") {
      lines.push("");
      continue;
    }
    const words = paragraph.split(/\s+/);
    let current = "";
    for (const word of words) {
      const trial = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(trial, size) <= maxWidth) {
        current = trial;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function drawAlignedText(
  page: PDFPage,
  text: string,
  x: number,
  yTop: number,
  width: number,
  height: number,
  font: PDFFont,
  style: TextStyle,
) {
  const size = style.fontSize;
  const lineHeight = size * 1.25;
  const lines = wrapText(text, font, size, Math.max(8, width - 6));
  const color = hexColor(style.color);
  let y = SHEET_HEIGHT_IN * PT - yTop - size - 3;
  const minY = SHEET_HEIGHT_IN * PT - yTop - height;
  for (const line of lines) {
    if (y < minY) break;
    const lineWidth = font.widthOfTextAtSize(line, size);
    let tx = x + 3;
    if (style.align === "center") tx = x + (width - lineWidth) / 2;
    if (style.align === "right") tx = x + width - lineWidth - 3;
    page.drawText(line, { x: tx, y, size, font, color });
    y -= lineHeight;
  }
}

async function drawImage(
  doc: PDFDocument,
  page: PDFPage,
  src: string,
  x: number,
  yTop: number,
  width: number,
  height: number,
  fit: "contain" | "cover" | "fill",
  placement: string,
) {
  if (!src.startsWith("data:image/")) {
    page.drawRectangle({
      x,
      y: SHEET_HEIGHT_IN * PT - yTop - height,
      width,
      height,
      borderColor: rgb(0.7, 0.7, 0.7),
      borderWidth: 0.6,
    });
    return;
  }
  const comma = src.indexOf(",");
  const meta = src.slice(0, comma);
  const bytes = Buffer.from(src.slice(comma + 1), "base64");
  const image = meta.includes("png") ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
  const boxY = SHEET_HEIGHT_IN * PT - yTop - height;
  let drawW = width;
  let drawH = height;
  if (fit !== "fill") {
    const scale = fit === "cover" ? Math.max(width / image.width, height / image.height) : Math.min(width / image.width, height / image.height);
    drawW = image.width * scale;
    drawH = image.height * scale;
  }
  let dx = x + (width - drawW) / 2;
  let dy = boxY + (height - drawH) / 2;
  if (placement === "left") dx = x;
  if (placement === "right") dx = x + width - drawW;
  if (placement === "top") dy = boxY + height - drawH;
  if (placement === "bottom") dy = boxY;
  page.drawImage(image, { x: dx, y: dy, width: drawW, height: drawH });
}

async function drawElement(
  doc: PDFDocument,
  page: PDFPage,
  element: BulletinElement,
  x: number,
  yTop: number,
  width: number,
  height: number,
) {
  if (element.type === "image") {
    await drawImage(doc, page, element.src, x, yTop, width, height, element.fit, element.placement);
    return;
  }
  if (element.type === "table") {
    const font = await fontFor(doc, element.style);
    const rows = element.rows.length || 1;
    const cols = Math.max(1, ...element.rows.map((row) => row.length));
    const rowH = height / rows;
    const colW = width / cols;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const cellX = x + c * colW;
        const cellTop = yTop + r * rowH;
        page.drawRectangle({
          x: cellX,
          y: SHEET_HEIGHT_IN * PT - cellTop - rowH,
          width: colW,
          height: rowH,
          borderColor: rgb(0.75, 0.72, 0.68),
          borderWidth: 0.5,
        });
        const value = element.rows[r]?.[c] ?? "";
        const style = {
          ...element.style,
          fontWeight: element.headerRow && r === 0 ? "bold" : element.style.fontWeight,
        } as TextStyle;
        drawAlignedText(page, value, cellX, cellTop, colW, rowH, font, style);
      }
    }
    return;
  }
  const font = await fontFor(doc, element.style);
  drawAlignedText(page, element.text, x, yTop, width, height, font, element.style);
}

async function drawSection(doc: PDFDocument, page: PDFPage, section: Section, originX: number) {
  const x = (originX + section.x) * PT;
  const yTop = section.y * PT;
  const width = section.width * PT;
  const height = section.height * PT;
  if (section.background && section.background !== "transparent") {
    page.drawRectangle({
      x,
      y: SHEET_HEIGHT_IN * PT - yTop - height,
      width,
      height,
      color: hexColor(section.background),
    });
  }
  const count = Math.max(section.elements.length, 1);
  const slot = height / count;
  for (let i = 0; i < section.elements.length; i += 1) {
    await drawElement(doc, page, section.elements[i], x, yTop + i * slot, width, slot);
  }
}

async function drawSpread(
  doc: PDFDocument,
  page: PDFPage,
  layout: BulletinLayout,
  spread: "outside" | "inside",
) {
  const current = layout[spread];
  if (current.combined) {
    for (const section of current.combinedCanvas.sections) {
      await drawSection(doc, page, section, 0);
    }
    return;
  }
  const leftPage = spread === "outside" ? "4" : "2";
  const rightPage = spread === "outside" ? "1" : "3";
  for (const section of current.pages[leftPage]?.sections ?? []) {
    await drawSection(doc, page, section, 0);
  }
  for (const section of current.pages[rightPage]?.sections ?? []) {
    await drawSection(doc, page, section, PAGE_WIDTH_IN);
  }
}

export async function renderBulletinPdf(layout: BulletinLayout): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle("Church bulletin");
  const outside = doc.addPage([SHEET_WIDTH_IN * PT, SHEET_HEIGHT_IN * PT]);
  const inside = doc.addPage([SHEET_WIDTH_IN * PT, SHEET_HEIGHT_IN * PT]);
  await drawSpread(doc, outside, layout, "outside");
  await drawSpread(doc, inside, layout, "inside");
  return doc.save();
}
