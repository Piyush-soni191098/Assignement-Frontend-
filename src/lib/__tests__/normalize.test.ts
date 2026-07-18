import { normalizeStatus, normalizeTimestamp, normalizeCount, normalizeTask } from "@/lib/normalize";
import type { RawTask } from "@/types/task";

describe("normalizeStatus", () => {
  it("maps known casings/spellings to the canonical enum", () => {
    expect(normalizeStatus("in_progress")).toBe("in_progress");
    expect(normalizeStatus("InProgress")).toBe("in_progress");
    expect(normalizeStatus("done")).toBe("done");
    expect(normalizeStatus("QA")).toBe("in_qa");
    expect(normalizeStatus("todo")).toBe("todo");
    expect(normalizeStatus("BLOCKED")).toBe("blocked");
  });

  it("falls back to 'unknown' for unrecognized values instead of throwing", () => {
    expect(normalizeStatus("something-weird")).toBe("unknown");
  });
});

describe("normalizeTimestamp", () => {
  it("passes through epoch-ms numbers", () => {
    expect(normalizeTimestamp(1719600000000)).toBe(1719600000000);
  });

  it("parses ISO strings to epoch ms", () => {
    expect(normalizeTimestamp("2024-06-28T16:00:00.000Z")).toBe(Date.parse("2024-06-28T16:00:00.000Z"));
  });

  it("falls back to 0 for garbage input rather than throwing or using Date.now()", () => {
    expect(normalizeTimestamp("not-a-date")).toBe(0);
  });
});

describe("normalizeCount", () => {
  it("passes through numbers", () => {
    expect(normalizeCount(5)).toBe(5);
  });
  it("coerces numeric strings", () => {
    expect(normalizeCount("7")).toBe(7);
  });
  it("defaults to 0 for non-numeric garbage", () => {
    expect(normalizeCount("abc")).toBe(0);
  });
});

describe("normalizeTask", () => {
  const base: RawTask = {
    id: "t1",
    title: "Task 1",
    type: "image",
    status: "InProgress",
    assignee: null,
    annotationCount: "3",
    updatedAt: "2024-06-28T16:00:00.000Z",
    meta: {},
  };

  it("produces a fully normalized task for known types", () => {
    const t = normalizeTask(base);
    expect(t.type).toBe("image");
    expect(t.status).toBe("in_progress");
    expect(t.annotationCount).toBe(3);
    expect(t.updatedAt).toBe(Date.parse("2024-06-28T16:00:00.000Z"));
    expect(t.assignee).toBeNull();
  });

  it("does not drop tasks with an unrecognized type, and preserves the raw type", () => {
    const t = normalizeTask({ ...base, type: "video" });
    expect(t.type).toBe("unknown");
    if (t.type === "unknown") {
      expect(t.rawType).toBe("video");
    }
  });
});
