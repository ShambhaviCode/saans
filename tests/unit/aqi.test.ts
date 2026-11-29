import { bandForIndex, bandForPm25, estimateIndex, pm10SubIndex, pm25SubIndex } from "@/domain/aqi";

describe("CPCB PM2.5 sub-index", () => {
  it.each([
    [0, 0],
    [30, 50],
    [31, 51],
    [60, 100],
    [61, 101],
    [90, 200],
    [91, 201],
    [120, 300],
    [121, 301],
    [250, 400],
    [251, 401],
    [380, 500],
    [900, 500],
  ])("PM2.5 %d µg/m³ → %d", (c, expected) => {
    expect(pm25SubIndex(c)).toBe(expected);
  });

  it("rounds to whole µg/m³ so values between breakpoints have a band", () => {
    expect(pm25SubIndex(30.4)).toBe(50);
    expect(pm25SubIndex(30.6)).toBe(51);
  });

  it("rejects negative or missing values", () => {
    expect(() => pm25SubIndex(-1)).toThrow(RangeError);
    expect(() => pm25SubIndex(Number.NaN)).toThrow(RangeError);
  });
});

describe("CPCB PM10 sub-index", () => {
  it.each([
    [50, 50],
    [100, 100],
    [250, 200],
    [350, 300],
    [430, 400],
    [510, 500],
  ])("PM10 %d µg/m³ → %d", (c, expected) => {
    expect(pm10SubIndex(c)).toBe(expected);
  });
});

describe("bands", () => {
  it("maps index values to CPCB bands", () => {
    expect(bandForIndex(0).id).toBe("good");
    expect(bandForIndex(100).id).toBe("satisfactory");
    expect(bandForIndex(101).id).toBe("moderate");
    expect(bandForIndex(300).id).toBe("poor");
    expect(bandForIndex(301).id).toBe("very_poor");
    expect(bandForIndex(450).id).toBe("severe");
    expect(bandForIndex(9999).id).toBe("severe");
  });

  it("colours a single PM2.5 value", () => {
    expect(bandForPm25(45).label).toBe("Satisfactory");
    expect(bandForPm25(180).label).toBe("Very poor");
  });
});

describe("estimateIndex", () => {
  it("takes the higher sub-index and names the pollutant", () => {
    const e = estimateIndex(200, 320);
    expect(e.pm25SubIndex).toBe(362);
    expect(e.pm10SubIndex).toBe(270);
    expect(e.value).toBe(362);
    expect(e.dominant).toBe("PM2.5");
    expect(e.band.id).toBe("very_poor");
  });

  it("can be set by PM10 in a dusty city", () => {
    const e = estimateIndex(40, 300);
    expect(e.dominant).toBe("PM10");
    expect(e.band.id).toBe("poor");
  });
});
