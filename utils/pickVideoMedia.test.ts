import {
  gallerySwipeDirection,
  pickCoverImageUrl,
  pickCoverIsVideo,
  pickDetailGallery,
  pickPreviewImageUrl,
  pickVideoPlayUrl,
  pickVideoReviewUri,
  pickVideoThumbnailUrl,
  sortPicksByCover,
} from "./pickVideoMedia";

jest.mock("@/http/environment.config", () => ({ getApiBaseUrl: () => "https://api.example.com/api" }));

const video = {
  thumbnail_url: "https://cdn.example.com/pick-videos/t.jpg",
  video_url: "https://cdn.example.com/pick-videos/v.mp4",
  duration_seconds: 8,
  size_bytes: 3_000_000,
};

describe("pick video media helpers", () => {
  it("uses the first photo as cover and shows no play badge", () => {
    const pick = { images: [{ id: "1", url: "https://cdn.example.com/a.jpg" }], video };
    expect(pickCoverImageUrl(pick)).toBe("https://cdn.example.com/a.jpg");
    expect(pickCoverIsVideo(pick)).toBe(false);
  });

  it("falls back to the video thumbnail when there are no photos", () => {
    const pick = { images: [], video };
    expect(pickCoverImageUrl(pick)).toBe(video.thumbnail_url);
    expect(pickCoverIsVideo(pick)).toBe(true);
  });

  it("never uses the video URL as a cover image", () => {
    expect(pickCoverImageUrl({ images: [], video })).not.toBe(video.video_url);
  });

  it("returns null for a pick without media (unchanged behaviour)", () => {
    expect(pickCoverImageUrl({ images: [], video: null })).toBeNull();
    expect(pickCoverImageUrl({})).toBeNull();
    expect(pickCoverIsVideo({ video: null })).toBe(false);
  });

  it("handles a missing thumbnail gracefully", () => {
    const pick = { images: [], video: { ...video, thumbnail_url: "" } };
    expect(pickCoverImageUrl(pick)).toBeNull();
    expect(pickCoverIsVideo(pick)).toBe(false);
    expect(pickVideoThumbnailUrl(pick)).toBeNull();
  });

  it("resolves relative URLs against the API origin", () => {
    expect(pickVideoThumbnailUrl({ video: { ...video, thumbnail_url: "/media/t.jpg" } })).toBe(
      "https://api.example.com/media/t.jpg",
    );
  });

  it("exposes the play URL only through the explicit helper", () => {
    expect(pickVideoPlayUrl({ video })).toBe(video.video_url);
    expect(pickVideoPlayUrl({ video: null })).toBeNull();
  });

  it("reviews the local clip instead of the saved video", () => {
    const localUri = "file:///cache/video.mp4";
    expect(pickVideoReviewUri(localUri, video)).toBe(localUri);
  });

  it("leaves a file URI unchanged", () => {
    expect(pickVideoReviewUri("file:///cache/video.mp4", null)).toBe("file:///cache/video.mp4");
  });

  it("falls back to the resolved saved video URL", () => {
    expect(pickVideoReviewUri(null, { ...video, video_url: "/media/v.mp4" })).toBe(
      "https://api.example.com/media/v.mp4",
    );
    expect(pickVideoReviewUri("", video)).toBe(video.video_url);
  });

  it("returns null when there is no local clip and no saved video", () => {
    expect(pickVideoReviewUri(null, null)).toBeNull();
    expect(pickVideoReviewUri(undefined, undefined)).toBeNull();
    expect(pickVideoReviewUri(null, { ...video, video_url: "" })).toBeNull();
  });
});

describe("pick detail gallery", () => {
  const photo = { id: "1", url: "https://cdn.example.com/a.jpg" };
  const secondPhoto = { id: "2", url: "/media/b.jpg" };

  it("puts the playable video first, then photos", () => {
    expect(pickDetailGallery({ images: [photo, secondPhoto], video })).toEqual([
      { type: "video", uri: video.video_url },
      { type: "image", uri: photo.url },
      { type: "image", uri: "https://api.example.com/media/b.jpg" },
    ]);
  });

  it("returns photos only when there is no video", () => {
    expect(pickDetailGallery({ images: [photo], video: null })).toEqual([
      { type: "image", uri: photo.url },
    ]);
  });

  it("returns the video only when there are no photos", () => {
    expect(pickDetailGallery({ images: [], video })).toEqual([
      { type: "video", uri: video.video_url },
    ]);
  });

  it("omits a video that has no thumbnail", () => {
    expect(
      pickDetailGallery({
        images: [photo],
        video: { ...video, thumbnail_url: "" },
      }),
    ).toEqual([{ type: "image", uri: photo.url }]);
  });

  it("returns an empty gallery when the pick has no media", () => {
    expect(pickDetailGallery({ images: [], video: null })).toEqual([]);
    expect(pickDetailGallery({})).toEqual([]);
  });
});

describe("gallery swipe direction", () => {
  it("pages next when the finger travels left past the threshold", () => {
    expect(gallerySwipeDirection(-48)).toBe(1);
    expect(gallerySwipeDirection(-80)).toBe(1);
  });

  it("pages previous when the finger travels right past the threshold", () => {
    expect(gallerySwipeDirection(48)).toBe(-1);
    expect(gallerySwipeDirection(80)).toBe(-1);
  });

  it("stays on the current page for a short drag", () => {
    expect(gallerySwipeDirection(0)).toBe(0);
    expect(gallerySwipeDirection(47)).toBe(0);
    expect(gallerySwipeDirection(-47)).toBe(0);
  });
});

describe("pickPreviewImageUrl", () => {
  const business = { logo: "https://cdn.example.com/logo.png" };

  it("prefers the first photo", () => {
    const pick = { images: [{ id: "1", url: "https://cdn.example.com/a.jpg" }], video, business };
    expect(pickPreviewImageUrl(pick)).toBe("https://cdn.example.com/a.jpg");
  });

  it("uses the video thumbnail before the business logo", () => {
    expect(pickPreviewImageUrl({ images: [], video, business })).toBe(video.thumbnail_url);
  });

  it("falls back to the business logo, then null", () => {
    expect(pickPreviewImageUrl({ images: [], video: null, business })).toBe(business.logo);
    expect(pickPreviewImageUrl({ images: [], video: null, business: null })).toBeNull();
  });
});

describe("sortPicksByCover", () => {
  it("puts photo and video-thumbnail picks ahead of picks without media", () => {
    const none = { id: "none", images: [], video: null };
    const vid = { id: "vid", images: [], video };
    const photo = { id: "photo", images: [{ id: "1", url: "https://cdn.example.com/a.jpg" }], video: null };
    const sorted = sortPicksByCover([none, vid, photo]);
    expect(sorted.map((p) => p.id)).toEqual(["vid", "photo", "none"]);
  });

  it("does not mutate the input", () => {
    const input = [{ images: [], video: null }, { images: [], video }];
    sortPicksByCover(input);
    expect(input[0].video).toBeNull();
  });
});
