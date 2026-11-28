import { describe, expect, it } from "vitest";
import {
  duplicateKeys,
  formatKeyValueLines,
  parseKeyValueLines,
  recordToRows,
  rowsToRecord,
} from "./key-value";

describe("parseKeyValueLines", () => {
  it("reads one pair per line, trimmed, and skips blank lines", () => {
    const text = "Authorization: Bearer abc\n\n  X-Team :  platform  \r\nAccept:";
    expect(parseKeyValueLines(text)).toEqual({
      record: { Authorization: "Bearer abc", "X-Team": "platform", Accept: "" },
      errors: [],
    });
  });

  it("splits at the first colon, so a value may hold more", () => {
    expect(parseKeyValueLines("Proxy: http://a:b@host:8080").record).toEqual({
      Proxy: "http://a:b@host:8080",
    });
  });

  it("reports every line that is not a pair and keeps the rest", () => {
    const text = ["A: 1", "no separator", ": no name", "A: 2", "B: 3"].join("\n");
    const { record, errors } = parseKeyValueLines(text);
    expect(record).toEqual({ A: "1", B: "3" });
    expect(errors.map(({ line, problem }) => [line, problem])).toEqual([
      [2, "no-separator"],
      [3, "blank-name"],
      [4, "duplicate-name"],
    ]);
    expect(errors[2]?.message).toBe('Line 4 names "A" again; each name may be used once.');
  });

  it("reads nothing from nothing", () => {
    expect(parseKeyValueLines("")).toEqual({ record: {}, errors: [] });
  });

  it("reads back what formatKeyValueLines writes", () => {
    const record = { Authorization: "Basic a:b", "X-Empty": "" };
    expect(formatKeyValueLines(record)).toBe("Authorization: Basic a:b\nX-Empty: ");
    expect(parseKeyValueLines(formatKeyValueLines(record)).record).toEqual(record);
  });
});

describe("rows", () => {
  it("round-trips a record", () => {
    const record = { PATH: "/bin", HOME: "/root" };
    expect(rowsToRecord(recordToRows(record))).toEqual(record);
  });

  it("drops a row with no name, trims names, and lets the later of two win", () => {
    const rows = [
      { key: " A ", value: "1" },
      { key: "", value: "orphan" },
      { key: "A", value: "2" },
      { key: "B", value: "" },
    ];
    expect(rowsToRecord(rows)).toEqual({ A: "2", B: "" });
    expect(rowsToRecord(rows, { skipEmptyValues: true })).toEqual({ A: "2" });
  });

  it("names each repeated key once", () => {
    const rows = ["A", "B", " A", "A", "", ""].map((key) => ({ key, value: "" }));
    expect(duplicateKeys(rows)).toEqual(["A"]);
  });
});
