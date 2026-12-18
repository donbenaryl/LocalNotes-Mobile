export interface SheetHeaderLevel {
  name: string;
  cover_images?: readonly (string | null)[] | null;
}

export interface SheetHeaderPreview {
  title?: string | null;
  imageUrl?: string | null;
}

export type SheetHeader =
  | { kind: "collection"; images: readonly (string | null)[] | null; subtitle: string }
  | { kind: "item"; subtitle: string | null };

/** What the save sheet's header shows: the opened collection (cover + name), else just the saved item's title. */
export function getSheetHeader(
  level: SheetHeaderLevel | undefined,
  preview: SheetHeaderPreview | undefined,
): SheetHeader {
  if (level) {
    return { kind: "collection", images: level.cover_images ?? null, subtitle: level.name };
  }
  return { kind: "item", subtitle: preview?.title || null };
}
