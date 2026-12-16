import {
  mapApiItemToPickDraft,
  mapItemToListItemPublic,
  mapListItemPublicToPickTag,
  mapPublicToItemShape,
} from "@/utils/listPickMappers";
import type { Item, ListItemDAO, ListItemPublic } from "@/http/list-api/types";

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

describe("mapItemToListItemPublic", () => {
  const list = { account: { id: "a" }, location: null } as unknown as ListItemDAO;
  const video = { thumbnail_url: "t", video_url: "v", duration_seconds: 5, size_bytes: 1 };

  it("carries the pick video so the detail modal can play it", () => {
    const item = { id: UUID, business: null, unverified_business: { name: "Cafe" }, video } as unknown as Item;
    const mapped = mapItemToListItemPublic(item, list, false);
    expect(mapped.video).toEqual(video);
    expect(mapped.business_name).toBe("Cafe");
  });

  it("sets video to null when the pick has none", () => {
    const item = { id: UUID, business: null, unverified_business: null } as unknown as Item;
    expect(mapItemToListItemPublic(item, list, true).video).toBeNull();
  });
});

describe("existingVideo mapping", () => {
  const video = {
    thumbnail_url: "https://cdn.example.com/t.jpg",
    video_url: "https://cdn.example.com/v.mp4",
    duration_seconds: 5,
    size_bytes: 1000,
  };

  it("carries the video from a linked library pick", () => {
    const pick = { id: "11111111-1111-1111-1111-111111111111", description: "d", images: [], tags: [], categories: [], video } as unknown as ListItemPublic;
    expect(mapListItemPublicToPickTag(pick).existingVideo).toEqual(video);
  });
});

describe("mapPublicToItemShape", () => {
  it("carries the pick video through so the draft keeps it", () => {
    const video = { video_url: "v", thumbnail_url: "t" };
    const pick = { id: UUID, description: "x", tags: [], categories: [], images: [], video } as unknown as ListItemPublic;

    const draft = mapApiItemToPickDraft(mapPublicToItemShape(pick), []);

    expect(draft.existingVideo).toEqual(video);
  });

  it("maps a missing video to null", () => {
    const pick = { id: UUID, description: "x", tags: [], categories: [], images: [] } as unknown as ListItemPublic;

    expect(mapPublicToItemShape(pick).video).toBeNull();
  });
});
