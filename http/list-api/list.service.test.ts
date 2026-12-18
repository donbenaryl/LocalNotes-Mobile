import listService from "./list.service";

const mockSendRequest = jest.fn();
const mockUpload = jest.fn();

jest.mock("expo-file-system", () => ({
  UploadType: { BINARY_CONTENT: 0, MULTIPART: 1 },
  File: class {
    uri: string;
    constructor(uri: string) {
      this.uri = uri;
    }
    upload(url: string, options: unknown) {
      return mockUpload(url, options, this.uri);
    }
  },
}));

jest.mock("..", () => ({
  AppHttpService: class {
    SendRequest(...args: unknown[]) {
      return mockSendRequest(...args);
    }
    SendUploadRequest(params: { path: string; buildBody: () => { entries: [string, unknown][] } }) {
      return mockSendRequest({
        method: "post",
        path: params.path,
        body: params.buildBody(),
      });
    }
  },
}));

const ITEM = "item-1";
const prepared = {
  videoFile: { uri: "file:///v.mp4", name: "video.mp4", type: "video/mp4" },
  thumbFile: { uri: "file:///t.jpg", name: "thumb.jpg", type: "image/jpeg" },
  size: 3_000_000,
  duration: 8,
};
const presignResponse = {
  data: {
    data: {
      video: { url: "https://s3/video", fields: { key: "k-v", "Content-Type": "video/mp4" }, key: "k-v" },
      thumbnail: { url: "https://s3/thumb", fields: { key: "k-t" }, key: "k-t" },
      max_video_bytes: 5242880,
      expires_in: 3600,
    },
  },
  error: null,
};

class FakeFormData {
  entries: [string, unknown][] = [];
  append(name: string, value: unknown) {
    this.entries.push([name, value]);
  }
}

const calls: string[] = [];

beforeEach(() => {
  jest.resetAllMocks();
  calls.length = 0;
  (globalThis as { FormData: unknown }).FormData = FakeFormData;
  mockUpload.mockImplementation(async (url: string) => {
    calls.push(`s3:${url}`);
    return { status: 204, body: "", headers: {} };
  });
  mockSendRequest.mockImplementation(async (params: { path: string }) => {
    calls.push(`api:${params.path}`);
    if (params.path.endsWith("/presign")) return presignResponse;
    return { data: { data: {} }, error: null };
  });
});

describe("pick video service", () => {
  it("runs presign, S3 uploads, then confirm in order", async () => {
    const { error } = await listService.uploadPickVideo(ITEM, prepared);
    expect(error).toBeNull();
    expect(calls).toEqual([
      `api:/items/${ITEM}/video/presign`,
      "s3:https://s3/thumb",
      "s3:https://s3/video",
      `api:/items/${ITEM}/video/confirm`,
    ]);
    expect(mockSendRequest).toHaveBeenLastCalledWith(
      expect.objectContaining({ body: { duration_seconds: 8 } }),
    );
  });

  it("presigns with the compressed size and video/mp4", async () => {
    await listService.uploadPickVideo(ITEM, prepared);
    expect(mockSendRequest).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ body: { content_type: "video/mp4", size_bytes: 3_000_000 } }),
    );
  });

  it("does not call confirm when the S3 upload fails", async () => {
    mockUpload.mockResolvedValue({
      status: 403,
      body: "<Error><Code>AccessDenied</Code></Error>",
      headers: {},
    });
    const { error } = await listService.uploadPickVideo(ITEM, prepared);
    expect(error?.statusCode).toBe(403);
    expect(error?.message).toBe("Video upload failed (AccessDenied)");
    expect(calls.some((c) => c.endsWith("/confirm"))).toBe(false);
  });

  it("does not call confirm when the S3 request throws", async () => {
    mockUpload.mockRejectedValue(new Error("network"));
    const { error } = await listService.uploadPickVideo(ITEM, prepared);
    expect(error).not.toBeNull();
    expect(calls.some((c) => c.endsWith("/confirm"))).toBe(false);
  });

  it("stops after a presign error without touching S3", async () => {
    mockSendRequest.mockResolvedValue({
      data: null,
      error: { message: "This pick already has a video", statusCode: 400 },
    });
    const { error } = await listService.uploadPickVideo(ITEM, prepared);
    expect(error?.message).toBe("This pick already has a video");
    expect(mockUpload).not.toHaveBeenCalled();
  });

  it("surfaces the server message when confirm fails", async () => {
    mockSendRequest.mockImplementation(async (params: { path: string }) =>
      params.path.endsWith("/presign")
        ? presignResponse
        : { data: null, error: { message: "Video must be 5 MB or smaller.", statusCode: 400 } },
    );
    const { error } = await listService.uploadPickVideo(ITEM, prepared);
    expect(error?.message).toBe("Video must be 5 MB or smaller.");
  });

  it("posts a local disk form through the API client and ignores the host", async () => {
    const form = {
      url: "http://wrong-host.example/api/lists/video/local-upload",
      fields: { key: "pick-videos/tmp/a/video.mp4", "Content-Type": "video/mp4", token: "signed" },
      key: "pick-videos/tmp/a/video.mp4",
    };
    const { error } = await listService.uploadToPresignedPost(form, prepared.videoFile);
    expect(error).toBeNull();
    expect(mockUpload).not.toHaveBeenCalled();
    const params = mockSendRequest.mock.calls[0][0] as { path: string; body: FakeFormData };
    expect(params.path).toBe("/video/local-upload");
    expect(params.body.entries.map(([name]) => name)).toEqual([
      "key",
      "Content-Type",
      "token",
      "file",
    ]);
  });

  it("uploads local disk forms through the API and then confirms", async () => {
    const localForm = (key: string) => ({
      url: "http://172.17.0.2:8000/api/lists/video/local-upload",
      fields: { key, token: "t" },
      key,
    });
    mockSendRequest.mockImplementation(async (params: { path: string }) => {
      calls.push(`api:${params.path}`);
      if (params.path.endsWith("/presign")) {
        return {
          data: {
            data: {
              video: localForm("v"),
              thumbnail: localForm("t"),
              max_video_bytes: 5242880,
              expires_in: 3600,
            },
          },
          error: null,
        };
      }
      return { data: { data: {} }, error: null };
    });
    const { error } = await listService.uploadPickVideo(ITEM, prepared);
    expect(error).toBeNull();
    expect(mockUpload).not.toHaveBeenCalled();
    expect(calls).toEqual([
      `api:/items/${ITEM}/video/presign`,
      "api:/video/local-upload",
      "api:/video/local-upload",
      `api:/items/${ITEM}/video/confirm`,
    ]);
  });

  it("uploads S3 forms as native multipart with the fields as parameters and no Authorization header", async () => {
    const { error } = await listService.uploadToPresignedPost(
      presignResponse.data.data.video,
      prepared.videoFile,
    );
    expect(error).toBeNull();
    expect(mockUpload).toHaveBeenCalledWith(
      "https://s3/video",
      {
        httpMethod: "POST",
        uploadType: 1,
        fieldName: "file",
        mimeType: "video/mp4",
        parameters: { key: "k-v", "Content-Type": "video/mp4" },
      },
      "file:///v.mp4",
    );
  });

  it("deletes via the video path", async () => {
    await listService.deletePickVideo(ITEM);
    expect(mockSendRequest).toHaveBeenCalledWith({ method: "delete", path: `/items/${ITEM}/video` });
  });

  it("fetches popular vibes from the tags/popular path", async () => {
    await listService.fetchPopularVibes();
    expect(mockSendRequest).toHaveBeenCalledWith({ method: "get", path: "/list-items/tags/popular" });
  });
});
