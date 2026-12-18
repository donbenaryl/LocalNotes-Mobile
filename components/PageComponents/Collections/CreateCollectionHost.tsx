import { useCreateCollectionStore } from "@/stores/useCreateCollectionStore";
import { isSaveFlowRequest } from "@/utils/collectionCreateFlow";
import { CreateCollectionSheet } from "./CreateCollectionSheet";

/** Mounted once in the app layout so any screen can open the create sheet via the store. */
export function CreateCollectionHost() {
  const request = useCreateCollectionStore((s) => s.request);
  const close = useCreateCollectionStore((s) => s.close);

  return <CreateCollectionSheet request={isSaveFlowRequest(request) ? null : request} onClose={close} />;
}
