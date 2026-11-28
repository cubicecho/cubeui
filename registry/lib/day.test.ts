import { describe, expect, it, vi } from "vitest";
import {
  addDays,
  dayOf,
  daysBetween,
  dayToDate,
  formatDay,
  parseDay,
  startOfWeek,
  today,
} from "./day";
import { formatDate } from "./format";

/** Where the run is in US English, the examples the TSDoc gives can be checked word for word. */
const US_ENGLISH = new Intl.NumberFormat().resolvedOptions().locale === "en-US";

describe("dayOf", () => {
  it("is the day a moment fell on in the reader's zone", () => {
    expect(dayOf(new Date(2026, 9, 3, 23, 59))).toBe("2026-10-03");
    expect(dayOf(new Date(2026, 9, 3, 0, 0).getTime())).toBe("2026-10-03");
  });

  it("is the day in a named zone", () => {
    const instant = "2026-10-03T23:30:00Z";
    expect(dayOf(instant, "UTC")).toBe("2026-10-03");
    expect(dayOf(instant, "Europe/Berlin")).toBe("2026-10-04");
    expect(dayOf(instant, "America/Los_Angeles")).toBe("2026-10-03");
    expect(dayOf("2026-10-03T03:00:00Z", "America/Los_Angeles")).toBe("2026-10-02");
  });

  it("is a bare day itself, in any zone", () => {
    expect(dayOf("2026-10-03")).toBe("2026-10-03");
    expect(dayOf("2026-10-03", "Pacific/Kiritimati")).toBe("2026-10-03");
  });

  it("is undefined for a moment that does not parse", () => {
    expect(dayOf("not a date")).toBeUndefined();
    expect(dayOf(Number.NaN)).toBeUndefined();
  });
});

describe("today", () => {
  it("is the day of the clock now", () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date(2026, 0, 31, 23, 59, 59));
      expect(today()).toBe("2026-01-31");
      vi.setSystemTime(new Date(2026, 1, 1, 0, 0, 1));
      expect(today()).toBe("2026-02-01");
      vi.setSystemTime(new Date("2026-02-01T05:00:00Z"));
      expect(today("America/Los_Angeles")).toBe("2026-01-31");
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("parseDay", () => {
  it("is a day the calendar has", () => {
    expect(parseDay("2026-10-03")).toBe("2026-10-03");
    expect(parseDay("2028-02-29")).toBe("2028-02-29");
  });

  it("is undefined for a day the calendar does not have", () => {
    expect(parseDay("2026-02-29")).toBeUndefined();
    expect(parseDay("2026-02-31")).toBeUndefined();
    expect(parseDay("2026-13-01")).toBeUndefined();
    expect(parseDay("2026-00-10")).toBeUndefined();
  });

  it("is undefined for anything that is not YYYY-MM-DD", () => {
    expect(parseDay("2026-1-3")).toBeUndefined();
    expect(parseDay("2026-10-03T00:00:00Z")).toBeUndefined();
    expect(parseDay("")).toBeUndefined();
    expect(parseDay(null)).toBeUndefined();
    expect(parseDay(undefined)).toBeUndefined();
  });
});

describe("dayToDate", () => {
  it("is the day's local midnight", () => {
    expect(dayToDate("2026-10-03")).toEqual(new Date(2026, 9, 3));
  });

  it("goes back to the same day", () => {
    expect(dayOf(dayToDate("2026-03-29"))).toBe("2026-03-29");
  });

  it("throws for a string that is not a day", () => {
    expect(() => dayToDate("2026-02-31")).toThrow(RangeError);
  });
});

describe("addDays", () => {
  it("moves along the calendar, across months and years", () => {
    expect(addDays("2026-10-03", 1)).toBe("2026-10-04");
    expect(addDays("2026-02-28", 1)).toBe("2026-03-01");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-01-01", -1)).toBe("2025-12-31");
    expect(addDays("2026-10-03", 0)).toBe("2026-10-03");
  });

  it("moves one day across a change of the clocks", () => {
    expect(addDays("2026-03-28", 1)).toBe("2026-03-29");
    expect(addDays("2026-03-29", 1)).toBe("2026-03-30");
    expect(addDays("2026-11-01", 1)).toBe("2026-11-02");
  });
});

describe("daysBetween", () => {
  it("counts whole days, negative backwards", () => {
    expect(daysBetween("2026-10-03", "2026-10-04")).toBe(1);
    expect(daysBetween("2026-10-03", "2026-10-03")).toBe(0);
    expect(daysBetween("2026-10-04", "2026-10-03")).toBe(-1);
    expect(daysBetween("2026-01-01", "2027-01-01")).toBe(365);
    expect(daysBetween("2026-03-01", "2026-04-01")).toBe(31);
  });
});

describe("startOfWeek", () => {
  it("is the Monday of the week, as ISO 8601 has it", () => {
    // 2026-10-03 is a Saturday.
    expect(startOfWeek("2026-10-03")).toBe("2026-09-28");
    expect(startOfWeek("2026-09-28")).toBe("2026-09-28");
    expect(startOfWeek("2026-10-04")).toBe("2026-09-28");
  });

  it("starts on another day when asked", () => {
    expect(startOfWeek("2026-10-03", 0)).toBe("2026-09-27");
    expect(startOfWeek("2026-09-27", 0)).toBe("2026-09-27");
    expect(startOfWeek("2026-10-03", 6)).toBe("2026-10-03");
  });
});

describe("formatDay", () => {
  const utc = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(undefined, { ...options, timeZone: "UTC" }).format(
      Date.UTC(2026, 9, 3),
    );

  it("writes the day as formatDate does by default", () => {
    expect(formatDay("2026-10-03")).toBe(formatDate("2026-10-03"));
    expect(formatDay("2026-10-03")).toBe(formatDate(new Date(2026, 9, 3, 12)));
  });

  it("writes each style in the reader's locale", () => {
    expect(formatDay("2026-10-03", "short")).toBe(utc({ month: "short", day: "numeric" }));
    expect(formatDay("2026-10-03", "long")).toBe(utc({ dateStyle: "long" }));
    expect(formatDay("2026-10-03", "full")).toBe(utc({ dateStyle: "full" }));
    expect(formatDay("2026-10-03", "weekday")).toBe(utc({ weekday: "short", day: "numeric" }));
    expect(formatDay("2026-10-03", "longNoYear")).toBe(utc({ month: "long", day: "numeric" }));
    expect(formatDay("2026-10-03", "fullNoYear")).toBe(
      utc({ weekday: "long", month: "long", day: "numeric" }),
    );
  });

  it("writes a moment as the day it fell on", () => {
    const evening = new Date(2026, 9, 3, 23, 30);
    expect(formatDay(evening)).toBe(formatDay("2026-10-03"));
    expect(formatDay(evening.getTime(), "short")).toBe(formatDay("2026-10-03", "short"));
    expect(formatDay(evening.toISOString(), "long")).toBe(formatDay("2026-10-03", "long"));
  });

  it("reads a moment in a named zone", () => {
    // 23:30 UTC on the 3rd is already the 4th in Berlin and still the 3rd in New York.
    const instant = Date.UTC(2026, 9, 3, 23, 30);
    expect(formatDay(instant, "medium", "Europe/Berlin")).toBe(formatDay("2026-10-04"));
    expect(formatDay(instant, "medium", "America/New_York")).toBe(formatDay("2026-10-03"));
    // A day is in no zone.
    expect(formatDay("2026-10-03", "medium", "Pacific/Kiritimati")).toBe(formatDay("2026-10-03"));
  });

  it("makes one formatter per style, however many days it writes", () => {
    const made = vi.spyOn(Intl, "DateTimeFormat");
    try {
      formatDay("2026-10-01", "longNoYear");
      made.mockClear();
      for (let date = 1; date <= 28; date += 1) {
        formatDay(`2026-02-${String(date).padStart(2, "0")}`, "longNoYear");
      }
      expect(made).not.toHaveBeenCalled();
    } finally {
      made.mockRestore();
    }
  });

  it.runIf(US_ENGLISH)("is US English's Oct 3 and Saturday, October 3, 2026", () => {
    expect(formatDay("2026-10-03", "weekday")).toBe("3 Sat");
    expect(formatDay("2026-10-03", "longNoYear")).toBe("October 3");
    expect(formatDay("2026-10-03", "fullNoYear")).toBe("Saturday, October 3");
    expect(formatDay("2026-10-03", "short")).toBe("Oct 3");
    expect(formatDay("2026-10-03")).toBe("Oct 3, 2026");
    expect(formatDay("2026-10-03", "long")).toBe("October 3, 2026");
    expect(formatDay("2026-10-03", "full")).toBe("Saturday, October 3, 2026");
  });

  it("is empty for a string that is not a day", () => {
    expect(formatDay("2026-02-31")).toBe("");
    expect(formatDay("soon")).toBe("");
    expect(formatDay(Number.NaN)).toBe("");
  });
});

describe("a year from 0 to 99", () => {
  // `Date.UTC` and `new Date(y, m, d)` read these as 19xx; a day keeps the year it was given.
  it("parses, moves and comes back as written", () => {
    expect(parseDay("0050-01-01")).toBe("0050-01-01");
    expect(addDays("0050-01-01", 1)).toBe("0050-01-02");
    expect(addDays("0099-12-31", 1)).toBe("0100-01-01");
    expect(daysBetween("0050-01-01", "0050-03-01")).toBe(59);
  });

  it("is the same year as a local Date", () => {
    expect(dayToDate("0050-06-15").getFullYear()).toBe(50);
    expect(dayOf(dayToDate("0050-06-15"))).toBe("0050-06-15");
  });

  it("is formatted with its own year", () => {
    expect(formatDay("0050-06-15", "long")).toContain("50");
    expect(formatDay("0050-06-15", "long")).not.toContain("1950");
  });
});
