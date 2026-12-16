import { Video, getVideoMetaData } from "react-native-compressor";
import { getThumbnailAsync } from "expo-video-thumbnails";
import { MAX_PICK_VIDEO_BYTES } from "@/constants/pickVideo";
import {
  VideoPrepareError,
  VideoTooLargeError,
  VideoTooLongError,
  preparePickVideo,
} from "./pickVideo";

let mockSize = 0;
let mockSizeThrows = false;
jest.mock("expo-file-system", () => ({
  File: class {
    get size() {
      if (mockSizeThrows) throw new Error("no file");
      return mockSize;
    }
  },
}));

const compress = Video.compress as jest.Mock;
const meta = getVideoMetaData as jest.Mock;
const thumb = getThumbnailAsync as jest.Mock;

const SOURCE = "file:///raw/camera.mov";
const COMPRESSED = "file:///cache/out.mp4";

beforeEach(() => {
  jest.resetAllMocks();
  mockSize = 3 * 1024 * 1024;
  mockSizeThrows = false;
  meta.mockImplementation(async (uri: string) => ({
    duration: uri === SOURCE ? 8 : 7.9,
    size: 0,
    width: 0,
    height: 0,
    extension: "mp4",
  }));
  compress.mockResolvedValue(COMPRESSED);
  thumb.mockResolvedValue({ uri: "file:///cache/thumb.jpg", width: 10, height: 10 });
});

describe("preparePickVideo", () => {
  it("returns compressed files, size and duration under the cap", async () => {
    const onProgress = jest.fn();
    const result = await preparePickVideo(SOURCE, onProgress);

    expect(result.videoFile).toEqual({ uri: COMPRESSED, name: "video.mp4", type: "video/mp4" });
    expect(result.thumbFile.type).toBe("image/jpeg");
    expect(result.size).toBe(3 * 1024 * 1024);
    expect(result.duration).toBe(7.9);
    expect(compress).toHaveBeenCalledWith(
      SOURCE,
      expect.objectContaining({ compressionMethod: "manual", bitrate: 2_400_000, maxSize: 1280 }),
      onProgress,
    );
    expect(thumb).toHaveBeenCalledWith(COMPRESSED, expect.any(Object));
  });

  it("never returns the raw source file", async () => {
    const result = await preparePickVideo(SOURCE);
    expect(result.videoFile.uri).not.toBe(SOURCE);
  });

  it("accepts exactly 5,242,880 bytes", async () => {
    mockSize = MAX_PICK_VIDEO_BYTES;
    const result = await preparePickVideo(SOURCE);
    expect(result.size).toBe(5_242_880);
  });

  it("rejects 5,242,881 bytes with VideoTooLargeError and makes no thumbnail", async () => {
    mockSize = MAX_PICK_VIDEO_BYTES + 1;
    await expect(preparePickVideo(SOURCE)).rejects.toBeInstanceOf(VideoTooLargeError);
    expect(thumb).not.toHaveBeenCalled();
  });

  it("rejects an empty compressed file", async () => {
    mockSize = 0;
    await expect(preparePickVideo(SOURCE)).rejects.toBeInstanceOf(VideoTooLargeError);
  });

  it("rejects a source over 10s before compressing", async () => {
    meta.mockResolvedValue({ duration: 30 });
    await expect(preparePickVideo(SOURCE)).rejects.toBeInstanceOf(VideoTooLongError);
    expect(compress).not.toHaveBeenCalled();
  });

  it("tolerates 10.2s and clamps the reported duration to 10", async () => {
    meta.mockResolvedValue({ duration: 10.2 });
    const result = await preparePickVideo(SOURCE);
    expect(result.duration).toBe(10);
  });

  it("rejects a zero or invalid duration", async () => {
    meta.mockResolvedValue({ duration: 0 });
    await expect(preparePickVideo(SOURCE)).rejects.toBeInstanceOf(VideoTooLongError);
    meta.mockResolvedValue({ duration: NaN });
    await expect(preparePickVideo(SOURCE)).rejects.toBeInstanceOf(VideoTooLongError);
  });

  it("wraps a compressor failure", async () => {
    compress.mockRejectedValue(new Error("boom"));
    await expect(preparePickVideo(SOURCE)).rejects.toBeInstanceOf(VideoPrepareError);
  });

  it("wraps a thumbnail failure and returns no files", async () => {
    thumb.mockRejectedValue(new Error("boom"));
    await expect(preparePickVideo(SOURCE)).rejects.toBeInstanceOf(VideoPrepareError);
  });

  it("wraps a metadata read failure", async () => {
    meta.mockRejectedValue(new Error("boom"));
    await expect(preparePickVideo(SOURCE)).rejects.toBeInstanceOf(VideoPrepareError);
    expect(compress).not.toHaveBeenCalled();
  });

  it("wraps a file size read failure", async () => {
    mockSizeThrows = true;
    await expect(preparePickVideo(SOURCE)).rejects.toBeInstanceOf(VideoPrepareError);
  });

  it("falls back to the source duration when compressed metadata fails", async () => {
    meta.mockImplementation(async (uri: string) => {
      if (uri === SOURCE) return { duration: 6 };
      throw new Error("boom");
    });
    const result = await preparePickVideo(SOURCE);
    expect(result.duration).toBe(6);
  });

  // Picker duration is milliseconds. A 6s trim is 6000. The copied file's header is often 0,
  // non-finite, the same value in milliseconds, or the pre-trim length.
  it.each([0, Number.NaN, 6000, 30])(
    "accepts a 6s trim when source metadata is %s and the picker reports 6000ms",
    async (sourceDuration) => {
      meta.mockImplementation(async (uri: string) => ({
        duration: uri === SOURCE ? sourceDuration : 6,
      }));
      const result = await preparePickVideo(SOURCE, undefined, 6000);
      expect(result.duration).toBe(6);
      expect(compress).toHaveBeenCalled();
    },
  );

  it("rejects when the compressed file is still over 10s after a 6s picker duration", async () => {
    meta.mockImplementation(async (uri: string) => ({
      duration: uri === SOURCE ? 30 : 30,
    }));
    await expect(preparePickVideo(SOURCE, undefined, 6000)).rejects.toBeInstanceOf(VideoTooLongError);
    expect(compress).toHaveBeenCalled();
    expect(thumb).not.toHaveBeenCalled();
  });
});
