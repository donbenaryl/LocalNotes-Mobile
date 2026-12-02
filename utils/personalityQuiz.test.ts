import { QUESTION_GROUPS } from "@/constants/personality";
import { buildAnswersFromTraitScores, slugifyTraitLabel } from "@/utils/personalityQuiz";

const allQuestions = QUESTION_GROUPS.flatMap((group) => group.items);

describe("QUESTION_GROUPS", () => {
  it("has 4 sections and 15 questions", () => {
    expect(QUESTION_GROUPS).toHaveLength(4);
    expect(allQuestions).toHaveLength(15);
    expect(QUESTION_GROUPS.map((g) => g.items.length)).toEqual([4, 5, 4, 2]);
  });

  it("uses unique, sequential ids 1-15", () => {
    expect(allQuestions.map((q) => q.id)).toEqual(
      Array.from({ length: 15 }, (_, i) => i + 1),
    );
  });

  it("derives each range from its items", () => {
    QUESTION_GROUPS.forEach((group) => {
      const first = group.items[0].id;
      const last = group.items[group.items.length - 1].id;
      expect(group.range).toBe(`${first}-${last}`);
    });
  });

  it("has a unique slug pair per question", () => {
    const pairs = allQuestions.map(
      (q) => `${slugifyTraitLabel(q.leftLabel)}:${slugifyTraitLabel(q.rightLabel)}`,
    );
    expect(new Set(pairs).size).toBe(15);
  });

  it("produces the slugs the backend seeds for new and relabelled sides", () => {
    const slugs = allQuestions.flatMap((q) => [
      slugifyTraitLabel(q.leftLabel),
      slugifyTraitLabel(q.rightLabel),
    ]);
    [
      "bar-scene",
      "no-alcohol-needed",
      "stay-close",
      "i-dont-mind-the-drive",
      "thrill-seeking",
      "low-key",
      "do-it",
      "see-it",
      "atmosphere-driven",
      "group-outing",
      "nature",
      "city",
    ].forEach((slug) => expect(slugs).toContain(slug));
  });
});

describe("buildAnswersFromTraitScores", () => {
  it("hydrates by slug pair and ignores retired traits", () => {
    const side = (label: string) => ({
      label,
      color: "#000000",
      slug: slugifyTraitLabel(label),
    });
    const answers = buildAnswersFromTraitScores(
      [
        {
          trait: { id: "1", left_side: side("Bar Scene"), right_side: side("No Alcohol Needed") },
          left_value: 30,
          right_value: 70,
        },
        {
          trait: { id: "2", left_side: side("Ambiance"), right_side: side("Taste") },
          left_value: 10,
          right_value: 90,
        },
      ],
      allQuestions,
    );
    expect(answers).toEqual({ 9: 70 });
  });
});
