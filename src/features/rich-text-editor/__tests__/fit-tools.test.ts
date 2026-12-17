import { describe, expect, it } from "vitest";
import { fitTools } from "@/features/rich-text-editor/utils/fit-tools";

describe("Formatting toolbar layout", () => {
  const groups = [["undo", "redo"], ["bold", "italic", "underline"], ["link"]];
  const layout = (width: number) => fitTools(groups, width, 36, 12);

  it("leaves room for More and Collapse on the smallest screens", () => {
    expect(layout(72)).toEqual({ visible: [], overflow: groups.flat() });
  });

  it("moves only the tools that do not fit into More", () => {
    expect(layout(240)).toEqual({
      visible: [
        ["undo", "redo"],
        ["bold", "italic"],
      ],
      overflow: ["underline", "link"],
    });
  });

  it("counts the separator when restoring the last group", () => {
    expect(layout(323.9).overflow).toEqual(["link"]);
    expect(layout(324)).toEqual({ visible: groups, overflow: [] });
    expect(layout(1600)).toEqual(layout(324));
  });
});
