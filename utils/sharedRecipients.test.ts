import {
  getAndroidSheetBottomInset,
  getRecipientDisplayName,
  recipientToPerson,
} from "./sharedRecipients";

describe("getRecipientDisplayName", () => {
  it("returns the trimmed username", () => {
    expect(getRecipientDisplayName({ username: "  ana " }, "User")).toBe("ana");
  });
  it("falls back when username is blank, null or missing", () => {
    expect(getRecipientDisplayName({ username: "   " }, "User")).toBe("User");
    expect(getRecipientDisplayName({ username: null }, "User")).toBe("User");
    expect(getRecipientDisplayName({}, "User")).toBe("User");
  });
});

describe("getAndroidSheetBottomInset", () => {
  it("is 0 on iOS", () => {
    expect(getAndroidSheetBottomInset("ios", 34)).toBe(0);
  });
  it("subtracts 14 on Android and never goes negative", () => {
    expect(getAndroidSheetBottomInset("android", 48)).toBe(34);
    expect(getAndroidSheetBottomInset("android", 10)).toBe(0);
  });
});

describe("recipientToPerson", () => {
  it("applies defaults for a legacy recipient", () => {
    const person = recipientToPerson(
      { id: "1", name: "Ana", username: " ana ", profile_image: "http://img" },
      "User",
    );
    expect(person).toMatchObject({
      id: "1",
      username: "ana",
      profile_image_url: "http://img",
      followers_count: 0,
      list_count: 0,
      match: null,
      is_followed: false,
      personality_name: null,
    });
  });
  it("keeps enriched fields", () => {
    const person = recipientToPerson(
      {
        id: "2",
        name: "Bo",
        username: null,
        profile_image_url: "http://full",
        profile_image: "http://legacy",
        followers_count: 5,
        list_count: 3,
        match: 80,
        is_followed: true,
        personality_name: "Explorer",
      },
      "User",
    );
    expect(person.username).toBe("User");
    expect(person.profile_image_url).toBe("http://full");
    expect(person).toMatchObject({
      followers_count: 5,
      list_count: 3,
      match: 80,
      is_followed: true,
      personality_name: "Explorer",
    });
  });
});
