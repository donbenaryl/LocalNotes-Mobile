import {
  mapApiItemToPickDraft,
  mapListItemPublicToPickTag,
} from "@/utils/listPickMappers";
import type { Item, ListItemPublic } from "@/http/list-api/types";

const UUID = "123e4567-e89b-12d3-a456-426614174000";

describe("mapApiItemToPickDraft", () => {
  it("does not throw when the API item has no tags or categories", () => {
    const item = {
      id: UUID,
      business: null,
      unverified_business: null,
      description: "x",
    } as unknown as Item;

    const draft = mapApiItemToPickDraft(item, []);

    expect(draft.new_tags).toEqual([]);
    expect(draft.categories).toEqual([]);
  });
});

describe("mapListItemPublicToPickTag", () => {
  it("does not throw when tags, categories and owner are missing", () => {
    const pick = {
      id: UUID,
      description: "x",
      business_name: null,
      business_id: null,
    } as unknown as ListItemPublic;

    const draft = mapListItemPublicToPickTag(pick);

    expect(draft.new_tags).toEqual([]);
    expect(draft.categories).toEqual([]);
    expect(draft.owner).toBeUndefined();
    expect(draft.linkedFromLibrary).toBe(true);
  });
});
