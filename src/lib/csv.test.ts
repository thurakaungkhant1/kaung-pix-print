import { describe, expect, test } from "bun:test";
import { csvCell } from "./csv";

describe("csvCell", () => {
  test("text starting with a formula character is neutralised", () => {
    expect(csvCell("=HYPERLINK(\"http://x\")")).toBe("\"'=HYPERLINK(\"\"http://x\"\")\"");
    expect(csvCell("+959123456")).toBe("'+959123456");
    expect(csvCell("@cmd")).toBe("'@cmd");
    expect(csvCell("-1+2")).toBe("'-1+2");
  });
  test("real numbers and normal text are unchanged", () => {
    expect(csvCell(-500)).toBe("-500");
    expect(csvCell("09123456")).toBe("09123456");
    expect(csvCell("a,b")).toBe("\"a,b\"");
  });
});
