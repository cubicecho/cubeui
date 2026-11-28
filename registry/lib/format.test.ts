import { describe, expect, it, vi } from "vitest";
import {
  formatAgo,
  formatBytes,
  formatCompact,
  formatCount,
  formatDate,
  formatDateTime,
  formatDuration,
  formatMoney,
  formatPercent,
  formatRate,
  joinStats,
} from "./format";

/** Where the run is in US English, the examples the TSDoc gives can be checked word for word. */
const US_ENGLISH = new Intl.NumberFormat().resolvedOptions().locale === "en-US";

describe("formatBytes", () => {
  it("counts whole bytes below a kilobyte", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(1023)).toBe("1023 B");
  });

  it("gives one decimal place from a kilobyte up", () => {
    expect(formatBytes(1024)).toBe("1.0 KB");
    expect(formatBytes(1536)).toBe("1.5 KB");
    expect(formatBytes(1024 ** 2)).toBe("1.0 MB");
    expect(formatBytes(1024 ** 3)).toBe("1.0 GB");
  });

  it("chooses the unit after rounding, so a size just under one reads as the one above", () => {
    expect(formatBytes(1048575)).toBe("1.0 MB");
    expect(formatBytes(1024 ** 3 - 1)).toBe("1.0 GB");
    expect(formatBytes(1024 * 1023.94)).toBe("1.0 MB");
    expect(formatBytes(1024 * 1023.4)).toBe("1023 KB");
  });

  it("stays in gigabytes past the last unit", () => {
    expect(formatBytes(2048 * 1024 ** 3)).toBe("2048 GB");
  });

  it("writes binary units, by 1024, on to PiB", () => {
    expect(formatBytes(512, { units: "binary" })).toBe("512 B");
    expect(formatBytes(1536, { units: "binary" })).toBe("1.5 KiB");
    expect(formatBytes(3.2 * 1024 ** 3, { units: "binary" })).toBe("3.2 GiB");
    expect(formatBytes(2 * 1024 ** 4, { units: "binary" })).toBe("2.0 TiB");
    expect(formatBytes(2048 * 1024 ** 5, { units: "binary" })).toBe("2048 PiB");
  });

  it("writes decimal units, by 1000, as a disk's label does", () => {
    expect(formatBytes(999, { units: "decimal" })).toBe("999 B");
    expect(formatBytes(1500, { units: "decimal" })).toBe("1.5 kB");
    expect(formatBytes(999_960, { units: "decimal" })).toBe("1.0 MB");
    expect(formatBytes(4e12, { units: "decimal" })).toBe("4.0 TB");
  });

  it("drops the decimal from 100 up in a unit", () => {
    expect(formatBytes(500e9, { units: "decimal" })).toBe("500 GB");
    expect(formatBytes(96 * 1024 ** 3, { units: "binary" })).toBe("96.0 GiB");
    expect(formatBytes(256 * 1024 ** 3, { units: "binary" })).toBe("256 GiB");
    // On the figure as written: 99.96 rounds to 100.0, so it is 100.
    expect(formatBytes(99.96 * 1024)).toBe("100 KB");
    // And a whole figure that reaches the next unit moves into it.
    expect(formatBytes(1023.7 * 1024)).toBe("1.0 MB");
  });
});

describe("formatMoney", () => {
  const money = (currency: string, options: Intl.NumberFormatOptions = {}) =>
    new Intl.NumberFormat(undefined, { style: "currency", currency, ...options });

  it("writes an amount to its currency's places, in the reader's locale", () => {
    expect(formatMoney(1234.56, "USD")).toBe(money("USD").format(1234.56));
    expect(formatMoney(12.5, "EUR")).toBe(money("EUR").format(12.5));
    expect(formatMoney(1200, "JPY")).toBe(money("JPY").format(1200));
    expect(formatMoney(0, "USD")).toBe(money("USD").format(0));
  });

  it("writes an amount under the smallest coin to two significant digits", () => {
    const small = money("USD", { maximumSignificantDigits: 2 });
    expect(formatMoney(0.0042, "USD")).toBe(small.format(0.0042));
    expect(formatMoney(-0.0042, "USD")).toBe(small.format(-0.0042));
    expect(formatMoney(0.01, "USD")).toBe(money("USD").format(0.01));
  });

  it("puts a code Intl does not know after the bare amount", () => {
    const bare = (12.5).toLocaleString(undefined, { minimumFractionDigits: 2 });
    expect(formatMoney(12.5, "XYZQ")).toBe(`${bare} XYZQ`);
  });

  it.runIf(US_ENGLISH)("is US English's $1,234.56 and $0.0042", () => {
    expect(formatMoney(1234.56, "USD")).toBe("$1,234.56");
    expect(formatMoney(0.0042, "USD")).toBe("$0.0042");
    expect(formatMoney(1200, "JPY")).toBe("¥1,200");
    expect(formatMoney(12.5, "XYZQ")).toBe("12.50 XYZQ");
  });
});

describe("formatRate", () => {
  it("is a size per second, in the units asked for", () => {
    expect(formatRate(0)).toBe("0 B/s");
    expect(formatRate(1.4 * 1024 ** 2, { units: "binary" })).toBe("1.4 MiB/s");
    expect(formatRate(1.4e6, { units: "decimal" })).toBe("1.4 MB/s");
    expect(formatRate(1536)).toBe("1.5 KB/s");
  });
});

describe("formatCompact", () => {
  const compact = new Intl.NumberFormat(undefined, {
    notation: "compact",
    maximumFractionDigits: 1,
  });

  it("shortens a large count to one decimal place, in the locale's words", () => {
    expect(formatCompact(340)).toBe(compact.format(340));
    expect(formatCompact(1234)).toBe(compact.format(1234));
    expect(formatCompact(3_400_000)).toBe(compact.format(3_400_000));
  });

  it.runIf(US_ENGLISH)("writes US English as 1.2K and 3.4M", () => {
    expect(formatCompact(340)).toBe("340");
    expect(formatCompact(1234)).toBe("1.2K");
    expect(formatCompact(3_400_000)).toBe("3.4M");
  });
});

describe("formatPercent", () => {
  it("writes a ratio as a whole percentage", () => {
    expect(formatPercent(0)).toBe("0%");
    expect(formatPercent(0.425)).toBe("43%");
    expect(formatPercent(1)).toBe("100%");
  });

  it("always writes the decimal places it is given", () => {
    expect(formatPercent(0.425, 1)).toBe("42.5%");
    expect(formatPercent(0.4, 1)).toBe("40.0%");
  });

  it("follows the locale", () => {
    const percent = new Intl.NumberFormat(undefined, {
      style: "percent",
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });
    expect(formatPercent(0.125, 1)).toBe(percent.format(0.125));
  });
});

describe("formatCount", () => {
  it("groups thousands, and returns the number alone without a noun", () => {
    expect(formatCount(12)).toBe("12");
    expect(formatCount(1204)).toBe((1204).toLocaleString());
  });

  it("uses the singular for exactly one", () => {
    expect(formatCount(1, "file")).toBe("1 file");
    expect(formatCount(0, "file")).toBe("0 files");
    expect(formatCount(3, "file")).toBe("3 files");
  });

  it("takes a plural that is not the noun with an s", () => {
    expect(formatCount(1, "entry", "entries")).toBe("1 entry");
    expect(formatCount(2, "entry", "entries")).toBe("2 entries");
  });
});

describe("joinStats", () => {
  it("joins the parts with a middle dot", () => {
    expect(joinStats("1 file", "2 chunks", "human-only")).toBe("1 file · 2 chunks · human-only");
  });

  it("leaves out a part that is empty or not there", () => {
    expect(joinStats("1 file", "", false, null, undefined, "human-only")).toBe(
      "1 file · human-only",
    );
  });

  it("is one part alone, or nothing, without a dot", () => {
    expect(joinStats("1 file")).toBe("1 file");
    expect(joinStats()).toBe("");
    expect(joinStats(false, "")).toBe("");
  });
});

describe("formatDuration", () => {
  it("gives milliseconds under a second", () => {
    expect(formatDuration(0)).toBe("0s");
    expect(formatDuration(0.0004)).toBe("0s");
    expect(formatDuration(0.45)).toBe("450ms");
    expect(formatDuration(0.57)).toBe("570ms");
    expect(formatDuration(0.9996)).toBe("1.0s");
  });

  it("gives tenths under ten seconds, counted down", () => {
    expect(formatDuration(1)).toBe("1.0s");
    expect(formatDuration(3.4)).toBe("3.4s");
    expect(formatDuration(3.49)).toBe("3.4s");
    expect(formatDuration(9.99)).toBe("9.9s");
  });

  it("gives whole seconds to a minute", () => {
    expect(formatDuration(10)).toBe("10s");
    expect(formatDuration(59.9)).toBe("59s");
  });

  it("gives minutes and seconds under an hour", () => {
    expect(formatDuration(60)).toBe("1m 0s");
    expect(formatDuration(5 * 60 + 12)).toBe("5m 12s");
    expect(formatDuration(3599)).toBe("59m 59s");
  });

  it("gives the two largest units from an hour up", () => {
    expect(formatDuration(3600)).toBe("1h 0m");
    expect(formatDuration(3 * 3600 + 12 * 60)).toBe("3h 12m");
    expect(formatDuration(2 * 86_400 + 4 * 3600 + 59 * 60)).toBe("2d 4h");
  });
});

describe("formatDate", () => {
  const moment = new Date(2026, 9, 3, 12);
  const medium = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(moment);

  it("takes a string, a number or a Date", () => {
    expect(formatDate(moment)).toBe(medium);
    expect(formatDate(moment.getTime())).toBe(medium);
    expect(formatDate(moment.toISOString())).toBe(medium);
  });

  it("is empty for a moment that does not parse", () => {
    expect(formatDate("not a date")).toBe("");
    expect(formatDate(Number.NaN)).toBe("");
  });

  it("reads a bare day as that day in the reader's zone, not UTC's midnight", () => {
    expect(formatDate("2026-10-03")).toBe(medium);
  });

  it("is empty for a day the calendar does not have", () => {
    expect(formatDate("2026-02-31")).toBe("");
  });
});

describe("formatDateTime", () => {
  const moment = new Date(2026, 9, 3, 14, 32);
  const expected = new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(moment);

  it("carries the time of day beside the date", () => {
    expect(formatDateTime(moment)).toBe(expected);
    expect(formatDateTime(moment.toISOString())).toBe(expected);
    expect(formatDateTime(moment)).not.toBe(formatDate(moment));
    expect(formatDateTime(moment)).toContain("32");
  });

  it("is empty for a moment that does not parse", () => {
    expect(formatDateTime("not a date")).toBe("");
  });
});

describe("formatAgo", () => {
  const now = new Date(2026, 9, 3, 12).getTime();
  const ago = (seconds: number) => formatAgo(now - seconds * 1000, now);
  const relative = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });

  it("is the locale's now under a minute", () => {
    const words = relative.format(0, "second");
    expect(ago(0)).toBe(words);
    expect(ago(59)).toBe(words);
    expect(formatAgo(now + 30 * 1000, now)).toBe(words);
  });

  it("counts in the largest whole unit", () => {
    expect(ago(60)).toBe(relative.format(-1, "minute"));
    expect(ago(3 * 3600)).toBe(relative.format(-3, "hour"));
    expect(ago(3 * 86_400)).toBe(relative.format(-3, "day"));
    expect(ago(14 * 86_400)).toBe(relative.format(-2, "week"));
  });

  it("writes a count that rounds up to the next unit in that unit", () => {
    expect(ago(59 * 60 + 40)).toBe(relative.format(-1, "hour"));
    expect(ago(23.6 * 3600)).toBe(relative.format(-1, "day"));
    expect(ago(6.6 * 86_400)).toBe(relative.format(-1, "week"));
    expect(ago(11.6 * 30 * 86_400)).toBe(relative.format(-1, "year"));
    expect(formatAgo(now + 23.6 * 3600 * 1000, now)).toBe(relative.format(1, "day"));
  });

  it("keeps the unit for a count that rounds short of the next", () => {
    expect(ago(100)).toBe(relative.format(-2, "minute"));
    expect(ago(23.4 * 3600)).toBe(relative.format(-23, "hour"));
    expect(ago(6.4 * 86_400)).toBe(relative.format(-6, "day"));
    // A month is not whole weeks: under thirty days is still weeks.
    expect(ago(29 * 86_400)).toBe(relative.format(-4, "week"));
    expect(ago(11.4 * 30 * 86_400)).toBe(relative.format(-11, "month"));
  });

  it("reads forwards for a moment still to come", () => {
    expect(formatAgo(now + 2 * 3600 * 1000, now)).toBe(relative.format(2, "hour"));
  });

  it("reads a moment ahead of now as now when it can only be past", () => {
    const ahead = now + 2 * 60 * 1000;
    expect(formatAgo(ahead, now, { pastOnly: true })).toBe(relative.format(0, "second"));
    expect(formatAgo(now + 86_400 * 1000, now, { pastOnly: true, by: "day" })).toBe(
      relative.format(0, "day"),
    );
    expect(formatAgo(now - 5 * 60 * 1000, now, { pastOnly: true })).toBe(
      relative.format(-5, "minute"),
    );
  });

  it("is empty for a moment that does not parse", () => {
    expect(formatAgo("not a date", now)).toBe("");
  });

  it("writes the narrow form when asked, and the long one otherwise", () => {
    const narrow = new Intl.RelativeTimeFormat(undefined, { numeric: "auto", style: "narrow" });
    const short = (seconds: number) => formatAgo(now - seconds * 1000, now, { style: "narrow" });
    expect(short(5 * 60)).toBe(narrow.format(-5, "minute"));
    expect(short(3 * 86_400)).toBe(narrow.format(-3, "day"));
    expect(short(59)).toBe(narrow.format(0, "second"));
    expect(formatAgo(now - 5 * 60 * 1000, now, { style: "long" })).toBe(ago(5 * 60));
    expect(formatAgo(now - 5 * 60 * 1000, now, {})).toBe(ago(5 * 60));
  });

  describe("by calendar day", () => {
    const morning = new Date(2026, 9, 3, 9).getTime();
    const byDay = (moment: Date) => formatAgo(moment, morning, { by: "day" });

    it("counts the days crossed, however few hours lie between", () => {
      expect(byDay(new Date(2026, 9, 3, 0, 5))).toBe(relative.format(0, "day"));
      expect(byDay(new Date(2026, 9, 2, 23))).toBe(relative.format(-1, "day"));
      expect(byDay(new Date(2026, 9, 1, 10))).toBe(relative.format(-2, "day"));
      expect(byDay(new Date(2026, 9, 4, 1))).toBe(relative.format(1, "day"));
    });

    it("counts weeks from seven days, then months and years", () => {
      expect(byDay(new Date(2026, 8, 27))).toBe(relative.format(-6, "day"));
      expect(byDay(new Date(2026, 8, 26))).toBe(relative.format(-1, "week"));
      expect(byDay(new Date(2026, 8, 19))).toBe(relative.format(-2, "week"));
      expect(byDay(new Date(2026, 6, 3))).toBe(relative.format(-3, "month"));
      expect(byDay(new Date(2024, 9, 3))).toBe(relative.format(-2, "year"));
    });

    it("reads a bare day as that day", () => {
      expect(formatAgo("2026-10-02", morning, { by: "day" })).toBe(relative.format(-1, "day"));
      expect(formatAgo("2026-10-03", morning, { by: "day" })).toBe(relative.format(0, "day"));
    });

    it.runIf(US_ENGLISH)("is US English's today and yesterday", () => {
      expect(byDay(new Date(2026, 9, 3, 0))).toBe("today");
      expect(byDay(new Date(2026, 9, 2, 0))).toBe("yesterday");
      expect(byDay(new Date(2026, 8, 30))).toBe("3 days ago");
    });

    it("keeps a day when the clocks change inside it", () => {
      // The day the clocks go back is 25 hours long where they do; midnight to midnight is one.
      const after = new Date(2026, 10, 2, 12).getTime();
      expect(formatAgo(new Date(2026, 10, 1, 0), after, { by: "day" })).toBe(
        relative.format(-1, "day"),
      );
    });
  });

  it("falls back to English where the runtime has no RelativeTimeFormat", () => {
    vi.stubGlobal("Intl", {});
    try {
      expect(ago(3 * 86_400)).toBe("3 days ago");
      expect(ago(3600)).toBe("1 hour ago");
      expect(formatAgo(now + 2 * 3600 * 1000, now)).toBe("in 2 hours");
      expect(formatAgo(now - 5 * 60 * 1000, now, { style: "narrow" })).toBe("5m ago");
      expect(formatAgo(now - 90 * 86_400 * 1000, now, { style: "narrow" })).toBe("3mo ago");
      expect(formatAgo(now + 2 * 3600 * 1000, now, { style: "narrow" })).toBe("in 2h");
      expect(ago(30)).toBe("now");
      expect(ago(23.6 * 3600)).toBe("1 day ago");
      const byDay = (days: number) => formatAgo(now - days * 86_400 * 1000, now, { by: "day" });
      expect(byDay(0)).toBe("today");
      expect(byDay(1)).toBe("yesterday");
      expect(byDay(-1)).toBe("tomorrow");
      expect(byDay(3)).toBe("3 days ago");
      expect(byDay(7)).toBe("1 week ago");
      expect(byDay(14)).toBe("2 weeks ago");
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
