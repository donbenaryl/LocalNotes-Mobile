import { useCollectionDetail } from "@/hooks/useCollectionDetail";
import { useSavedCollectionViewStore } from "@/stores/useSavedCollectionViewStore";
import { CollectionBreadcrumb } from "./CollectionBreadcrumb";
import { CollectionDetailHeader } from "./CollectionDetailHeader";

interface SavedCollectionStickyHeaderProps {
  collectionId: string;
}

/** Pinned header for a collection opened inside Saved > Collections (hosted outside the scroller). */
export function SavedCollectionStickyHeader({ collectionId }: SavedCollectionStickyHeaderProps) {
  const open = useSavedCollectionViewStore((s) => s.open);
  const close = useSavedCollectionViewStore((s) => s.close);
  const { data: collection } = useCollectionDetail(collectionId);

  return (
    <CollectionDetailHeader
      collection={collection}
      onBack={close}
      onDeleted={close}
      includeSafeArea={false}
    >
      {/* {collection ? (
        <CollectionBreadcrumb
          ancestors={collection.breadcrumb}
          currentName={collection.name}
          onOpenCollection={open}
          alwaysShowCurrent
          className="mb-0"
        />
      ) : null} */}
    </CollectionDetailHeader>
  );
}
