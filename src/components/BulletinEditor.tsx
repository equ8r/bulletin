"use client";

import { useMemo, useState } from "react";
import {
  canvasSize,
  getCanvas,
  gutterBands,
  newElement,
  newSection,
  sectionCrossesFold,
  setSpreadCombined,
  spreadPages,
  updateCanvas,
} from "@/lib/layout";
import {
  FOLD_GUTTER_IN,
  PAGE_WIDTH_IN,
  type BulletinElement,
  type BulletinLayout,
  type PageNumber,
  type Section,
  type SpreadId,
  type TextStyle,
} from "@/lib/types";
import { SharePanel } from "./SharePanel";

type Mode = "template" | "bulletin";

const PX = 72;
const SCALE = 0.72;

export function BulletinEditor({
  mode,
  resourceId,
  title,
  initialLayout,
  canShare,
  members,
  shares,
}: {
  mode: Mode;
  resourceId: string;
  title: string;
  initialLayout: BulletinLayout;
  canShare: boolean;
  members: { id: string; email: string; name: string }[];
  shares: { shared_with: string; email: string; name: string }[];
}) {
  const [name, setName] = useState(title);
  const [layout, setLayout] = useState(initialLayout);
  const [spread, setSpread] = useState<SpreadId>("outside");
  const [page, setPage] = useState<PageNumber>(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [status, setStatus] = useState("");

  const combined = layout[spread].combined;
  const canvas = getCanvas(layout, spread, combined ? undefined : page);
  const selected = canvas.sections.find((section) => section.id === selectedId) ?? null;
  const readOnlySection = mode === "bulletin" && Boolean(selected?.locked);

  const visibleCanvases = useMemo(() => {
    const items: { spread: SpreadId; page?: PageNumber; label: string; combined: boolean }[] = [];
    for (const current of ["outside", "inside"] as SpreadId[]) {
      const [left, right] = spreadPages(current);
      if (layout[current].combined) {
        items.push({
          spread: current,
          label: current === "outside" ? "Outside · pages 4 + 1" : "Inside · pages 2 + 3",
          combined: true,
        });
      } else {
        items.push({ spread: current, page: left, label: `Page ${left}`, combined: false });
        items.push({ spread: current, page: right, label: `Page ${right}`, combined: false });
      }
    }
    return items;
  }, [layout]);

  function patchCanvas(nextSections: Section[], targetSpread = spread, targetPage = page) {
    setLayout((current) => updateCanvas(current, targetSpread, { sections: nextSections }, current[targetSpread].combined ? undefined : targetPage));
  }

  function updateSelected(mutator: (section: Section) => Section) {
    if (!selected || readOnlySection) return;
    patchCanvas(canvas.sections.map((section) => (section.id === selected.id ? mutator(section) : section)));
  }

  async function save() {
    const path = mode === "template" ? `/api/templates/${resourceId}` : `/api/bulletins/${resourceId}`;
    const response = await fetch(path, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(mode === "template" ? { name, layout } : { title: name, layout }),
    });
    setStatus(response.ok ? "Saved." : "Could not save.");
  }

  return (
    <div className="grid min-h-[calc(100vh-57px)] grid-cols-1 lg:grid-cols-[300px_1fr_320px]">
      <aside className="relative z-10 overflow-x-hidden border-r border-[var(--rule)] bg-[var(--panel)] p-4">
        <label className="block text-sm">
          {mode === "template" ? "Template name" : "Bulletin title"}
          <input className="mt-1 w-full rounded border border-[var(--rule)] px-2 py-1" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <div className="mt-4 grid gap-2 text-sm">
          <p className="font-medium">Design view</p>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={layout.outside.combined}
              onChange={(e) => {
                setLayout((current) => setSpreadCombined(current, "outside", e.target.checked));
                setSpread("outside");
                setPage(1);
              }}
            />
            Combine pages 1 and 4
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={layout.inside.combined}
              onChange={(e) => {
                setLayout((current) => setSpreadCombined(current, "inside", e.target.checked));
                setSpread("inside");
                setPage(2);
              }}
            />
            Combine pages 2 and 3
          </label>
          <p className="text-xs text-[var(--ink)]/70">
            Separate view keeps each page on its own canvas. Combined view lets content cross the fold, with a gutter at the crease.
          </p>
        </div>
        <div className="mt-4">
          <SharePanel kind={mode} resourceId={resourceId} canShare={canShare} members={members} shares={shares} />
        </div>
        <button className="mt-4 w-full rounded bg-[var(--navy)] px-3 py-2 text-white" type="button" onClick={save}>
          Save
        </button>
        {mode === "bulletin" ? (
          <a className="mt-2 block rounded border border-[var(--navy)] px-3 py-2 text-center text-[var(--navy)]" href={`/api/bulletins/${resourceId}/pdf`}>
            Export print-ready PDF
          </a>
        ) : null}
        {status ? <p className="mt-2 text-sm">{status}</p> : null}
      </aside>

      <main className="overflow-auto p-4">
        <p className="mb-3 text-sm text-[var(--ink)]/70">
          Finished pages are 5.5 × 8.5 in. Print one 8.5 × 11 sheet, landscape, both sides, then fold. Outside: page 4 left, page 1 right. Inside: page 2 left, page 3 right.
        </p>
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          {visibleCanvases.map((item) => (
            <div key={`${item.spread}-${item.page ?? "combined"}`} className={item.combined ? "xl:col-span-2" : ""}>
            <CanvasView
              label={item.label}
              layout={layout}
              spread={item.spread}
              page={item.page}
              combined={item.combined}
              selectedId={selectedId}
              mode={mode}
              onSelect={(id, nextSpread, nextPage) => {
                setSelectedId(id);
                setSpread(nextSpread);
                if (nextPage) setPage(nextPage);
              }}
              onChange={(sections) => {
                setSpread(item.spread);
                if (item.page) setPage(item.page);
                setLayout((current) =>
                  updateCanvas(current, item.spread, { sections }, item.combined ? undefined : item.page),
                );
              }}
            />
            </div>
          ))}
        </div>
      </main>

      <aside className="relative z-10 overflow-x-hidden border-l border-[var(--rule)] bg-[var(--panel)] p-4">
        <button
          className="w-full rounded border border-[var(--navy)] px-3 py-2 text-sm"
          type="button"
          onClick={() => {
            const size = canvasSize(combined);
            const section = newSection({
              name: "New section",
              locked: false,
              width: Math.min(4.8, size.width - 0.4),
              x: 0.3,
              y: 0.3,
            });
            patchCanvas([...canvas.sections, section]);
            setSelectedId(section.id);
          }}
        >
          Add section
        </button>
        {selected ? (
          <SectionInspector
            section={selected}
            mode={mode}
            readOnly={readOnlySection}
            combined={combined}
            onChange={updateSelected}
            onDelete={() => {
              if (readOnlySection) return;
              patchCanvas(canvas.sections.filter((section) => section.id !== selected.id));
              setSelectedId(null);
            }}
          />
        ) : (
          <p className="mt-4 text-sm">Select a section to edit it.</p>
        )}
      </aside>
    </div>
  );
}

function CanvasView({
  label,
  layout,
  spread,
  page,
  combined,
  selectedId,
  mode,
  onSelect,
  onChange,
}: {
  label: string;
  layout: BulletinLayout;
  spread: SpreadId;
  page?: PageNumber;
  combined: boolean;
  selectedId: string | null;
  mode: Mode;
  onSelect: (id: string | null, spread: SpreadId, page?: PageNumber) => void;
  onChange: (sections: Section[]) => void;
}) {
  const canvas = getCanvas(layout, spread, page);
  const size = canvasSize(combined);
  const gutter = gutterBands();

  return (
    <div>
      <p className="mb-2 text-sm font-medium">{label}</p>
      <div style={{ width: size.width * PX * SCALE, height: size.height * PX * SCALE }}>
      <div
        className="bulletin-canvas"
        style={{
          width: size.width * PX,
          height: size.height * PX,
          transform: `scale(${SCALE})`,
          transformOrigin: "top left",
        }}
        onMouseDown={() => onSelect(null, spread, page)}
      >
        {combined ? (
          <>
            <div className="fold-gutter" style={{ left: gutter.left * PX, width: FOLD_GUTTER_IN * 2 * PX }} />
            <div className="fold-line" style={{ left: PAGE_WIDTH_IN * PX }} />
          </>
        ) : null}
        {canvas.sections.map((section) => {
          const locked = mode === "bulletin" && section.locked;
          return (
            <SectionBox
              key={section.id}
              section={section}
              selected={selectedId === section.id}
              locked={locked}
              canvasWidth={size.width}
              canvasHeight={size.height}
              onSelect={() => onSelect(section.id, spread, page)}
              onMove={(x, y) => {
                if (locked) return;
                onChange(canvas.sections.map((item) => (item.id === section.id ? { ...item, x, y } : item)));
              }}
            />
          );
        })}
      </div>
      </div>
    </div>
  );
}

function SectionBox({
  section,
  selected,
  locked,
  canvasWidth,
  canvasHeight,
  onSelect,
  onMove,
}: {
  section: Section;
  selected: boolean;
  locked: boolean;
  canvasWidth: number;
  canvasHeight: number;
  onSelect: () => void;
  onMove: (x: number, y: number) => void;
}) {
  return (
    <div
      className={`absolute border ${selected ? "border-[var(--navy)]" : "border-[var(--rule)]"} ${locked ? "bg-stone-50" : "bg-white/80"}`}
      style={{
        left: section.x * PX,
        top: section.y * PX,
        width: section.width * PX,
        height: section.height * PX,
        background: section.background === "transparent" ? undefined : section.background,
      }}
      onMouseDown={(event) => {
        event.stopPropagation();
        onSelect();
        if (locked) return;
        const startX = event.clientX;
        const startY = event.clientY;
        const originX = section.x;
        const originY = section.y;
        function move(ev: MouseEvent) {
          const x = Math.min(Math.max(originX + (ev.clientX - startX) / (PX * SCALE), 0), canvasWidth - section.width);
          const y = Math.min(Math.max(originY + (ev.clientY - startY) / (PX * SCALE), 0), canvasHeight - section.height);
          onMove(x, y);
        }
        function up() {
          window.removeEventListener("mousemove", move);
          window.removeEventListener("mouseup", up);
        }
        window.addEventListener("mousemove", move);
        window.addEventListener("mouseup", up);
      }}
    >
      <div className="flex items-center justify-between bg-[var(--navy)]/90 px-1 text-[10px] text-white">
        <span>{section.name}</span>
        <span>{locked || section.locked ? "Locked" : "Weekly"}</span>
      </div>
      <div className="flex h-[calc(100%-16px)] flex-col overflow-hidden p-1">
        {section.elements.map((element) => (
          <ElementPreview key={element.id} element={element} />
        ))}
      </div>
    </div>
  );
}

function ElementPreview({ element }: { element: BulletinElement }) {
  if (element.type === "image") {
    if (!element.src.startsWith("data:image/")) {
      return <div className="flex flex-1 items-center justify-center border border-dashed text-xs text-stone-500">Image</div>;
    }
    const objectFit = element.fit === "fill" ? "fill" : element.fit;
    const objectPosition =
      element.placement === "top"
        ? "top"
        : element.placement === "bottom"
          ? "bottom"
          : element.placement === "left"
            ? "left"
            : element.placement === "right"
              ? "right"
              : "center";
    return <img alt="" src={element.src} className="min-h-0 flex-1" style={{ objectFit, objectPosition, width: "100%" }} />;
  }
  if (element.type === "table") {
    return (
      <table className="w-full flex-1 border-collapse text-[11px]">
        <tbody>
          {element.rows.map((row, r) => (
            <tr key={r}>
              {row.map((cell, c) => (
                <td key={c} className="border border-stone-300 px-1" style={{ fontWeight: element.headerRow && r === 0 ? 700 : 400 }}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    );
  }
  const placeholder =
    (element.type === "variableHeading" || element.type === "variableText") && !element.text
      ? element.fieldKey === "sermonTitle"
        ? "Sermon title"
        : element.fieldKey === "staffNames"
          ? "Staff names"
          : "Weekly text"
      : element.text;
  return (
    <div
      className="flex-1 whitespace-pre-wrap"
      style={{
        fontFamily: element.style.fontFamily === "serif" ? "var(--font-source-serif), serif" : "var(--font-source-sans), sans-serif",
        fontSize: element.style.fontSize,
        fontWeight: element.style.fontWeight,
        fontStyle: element.style.fontStyle,
        textAlign: element.style.align,
        color: element.style.color,
      }}
    >
      {placeholder}
    </div>
  );
}

function SectionInspector({
  section,
  mode,
  readOnly,
  combined,
  onChange,
  onDelete,
}: {
  section: Section;
  mode: Mode;
  readOnly: boolean;
  combined: boolean;
  onChange: (mutator: (section: Section) => Section) => void;
  onDelete: () => void;
}) {
  const [elementType, setElementType] = useState<BulletinElement["type"]>("fixedText");
  return (
    <div className="mt-4 grid gap-3 text-sm">
      {readOnly ? <p className="rounded bg-stone-200 px-2 py-1">This section is locked for weekly editing.</p> : null}
      {combined && sectionCrossesFold(section) ? <p className="text-xs">This section crosses the fold.</p> : null}
      {readOnly ? (
        <div className="grid gap-2">
          <p>
            <span className="font-medium">Name:</span> {section.name}
          </p>
          {section.elements.map((element) => (
            <p key={element.id} className="whitespace-pre-wrap rounded border border-[var(--rule)] bg-stone-50 p-2">
              {element.type === "image"
                ? "Image"
                : element.type === "table"
                  ? element.rows.map((row) => row.join(" · ")).join("\n")
                  : element.text}
            </p>
          ))}
        </div>
      ) : (
        <>
          <label>
            Name
            <input
              className="mt-1 w-full rounded border border-[var(--rule)] px-2 py-1"
              value={section.name}
              onChange={(e) => onChange((current) => ({ ...current, name: e.target.value }))}
            />
          </label>
          {mode === "template" ? (
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={section.locked}
                onChange={(e) => onChange((current) => ({ ...current, locked: e.target.checked }))}
              />
              Locked each week
            </label>
          ) : null}
          <div className="grid grid-cols-2 gap-2">
            {(["x", "y", "width", "height"] as const).map((key) => (
              <label key={key}>
                {key}
                <input
                  type="number"
                  step="0.05"
                  className="mt-1 w-full rounded border border-[var(--rule)] px-2 py-1"
                  value={section[key]}
                  onChange={(e) => onChange((current) => ({ ...current, [key]: Number(e.target.value) }))}
                />
              </label>
            ))}
          </div>
          <div className="flex gap-2">
            <select className="flex-1 rounded border border-[var(--rule)] px-2 py-1" value={elementType} onChange={(e) => setElementType(e.target.value as BulletinElement["type"])}>
              <option value="fixedHeading">Fixed heading</option>
              <option value="variableHeading">Variable heading</option>
              <option value="fixedText">Fixed text</option>
              <option value="variableText">Variable text</option>
              <option value="image">Image box</option>
              <option value="table">Table</option>
            </select>
            <button
              className="rounded bg-[var(--navy)] px-2 py-1 text-white"
              type="button"
              onClick={() => onChange((current) => ({ ...current, elements: [...current.elements, newElement(elementType)] }))}
            >
              Add
            </button>
          </div>
          {section.elements.map((element, index) => (
            <ElementInspector
              key={element.id}
              element={element}
              readOnly={false}
              onChange={(next) =>
                onChange((current) => ({
                  ...current,
                  elements: current.elements.map((item, i) => (i === index ? next : item)),
                }))
              }
            />
          ))}
          <button className="rounded border border-red-800 px-2 py-1 text-red-800" type="button" onClick={onDelete}>
            Delete section
          </button>
        </>
      )}
    </div>
  );
}

function ElementInspector({
  element,
  readOnly,
  onChange,
}: {
  element: BulletinElement;
  readOnly: boolean;
  onChange: (element: BulletinElement) => void;
}) {
  if (element.type === "image") {
    return (
      <div className="rounded border border-[var(--rule)] p-2">
        <p className="font-medium">Image</p>
        <input
          type="file"
          accept="image/png,image/jpeg"
          disabled={readOnly}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => onChange({ ...element, src: String(reader.result ?? "") });
            reader.readAsDataURL(file);
          }}
        />
        <label className="mt-2 block">
          Fit
          <select className="mt-1 w-full rounded border px-2 py-1" value={element.fit} disabled={readOnly} onChange={(e) => onChange({ ...element, fit: e.target.value as typeof element.fit })}>
            <option value="contain">Contain</option>
            <option value="cover">Cover</option>
            <option value="fill">Fill</option>
          </select>
        </label>
        <label className="mt-2 block">
          Placement
          <select className="mt-1 w-full rounded border px-2 py-1" value={element.placement} disabled={readOnly} onChange={(e) => onChange({ ...element, placement: e.target.value as typeof element.placement })}>
            <option value="center">Center</option>
            <option value="top">Top</option>
            <option value="bottom">Bottom</option>
            <option value="left">Left</option>
            <option value="right">Right</option>
          </select>
        </label>
      </div>
    );
  }
  if (element.type === "table") {
    return (
      <div className="rounded border border-[var(--rule)] p-2">
        <p className="font-medium">Table</p>
        <label className="mt-1 flex items-center gap-2">
          <input type="checkbox" checked={element.headerRow} disabled={readOnly} onChange={(e) => onChange({ ...element, headerRow: e.target.checked })} />
          Header row
        </label>
        <div className="mt-2 flex gap-2">
          <button type="button" disabled={readOnly} className="rounded border px-2" onClick={() => onChange({ ...element, rows: [...element.rows, Array(element.rows[0]?.length ?? 2).fill("")] })}>
            Add row
          </button>
          <button
            type="button"
            disabled={readOnly}
            className="rounded border px-2"
            onClick={() => onChange({ ...element, rows: element.rows.map((row) => [...row, ""]) })}
          >
            Add column
          </button>
        </div>
        <div className="mt-2 grid gap-1">
          {element.rows.map((row, r) => (
            <div key={r} className="flex gap-1">
              {row.map((cell, c) => (
                <input
                  key={c}
                  className="w-full rounded border px-1 py-0.5"
                  value={cell}
                  disabled={readOnly}
                  onChange={(e) =>
                    onChange({
                      ...element,
                      rows: element.rows.map((current, ri) => current.map((value, ci) => (ri === r && ci === c ? e.target.value : value))),
                    })
                  }
                />
              ))}
            </div>
          ))}
        </div>
        <StyleFields style={element.style} readOnly={readOnly} onChange={(style) => onChange({ ...element, style })} />
      </div>
    );
  }
  return (
    <div className="rounded border border-[var(--rule)] p-2">
      <p className="font-medium">{element.type}</p>
      <textarea
        className="mt-1 w-full rounded border px-2 py-1"
        rows={3}
        value={element.text}
        disabled={readOnly}
        onChange={(e) => onChange({ ...element, text: e.target.value })}
      />
      <StyleFields style={element.style} readOnly={readOnly} onChange={(style) => onChange({ ...element, style })} />
    </div>
  );
}

function StyleFields({
  style,
  readOnly,
  onChange,
}: {
  style: TextStyle;
  readOnly: boolean;
  onChange: (style: TextStyle) => void;
}) {
  return (
    <div className="mt-2 grid grid-cols-2 gap-2">
      <select className="rounded border px-1 py-1" value={style.fontFamily} disabled={readOnly} onChange={(e) => onChange({ ...style, fontFamily: e.target.value as TextStyle["fontFamily"] })}>
        <option value="serif">Serif</option>
        <option value="sans">Sans</option>
      </select>
      <input type="number" className="rounded border px-1 py-1" value={style.fontSize} disabled={readOnly} onChange={(e) => onChange({ ...style, fontSize: Number(e.target.value) })} />
      <select className="rounded border px-1 py-1" value={style.fontWeight} disabled={readOnly} onChange={(e) => onChange({ ...style, fontWeight: e.target.value as TextStyle["fontWeight"] })}>
        <option value="normal">Regular</option>
        <option value="bold">Bold</option>
      </select>
      <select className="rounded border px-1 py-1" value={style.align} disabled={readOnly} onChange={(e) => onChange({ ...style, align: e.target.value as TextStyle["align"] })}>
        <option value="left">Left</option>
        <option value="center">Center</option>
        <option value="right">Right</option>
      </select>
    </div>
  );
}
