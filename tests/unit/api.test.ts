import { GET as airGET } from "@/app/api/air/route";
import { POST as assistantPOST } from "@/app/api/assistant/route";
import { GET as placesGET } from "@/app/api/places/route";
import { DEFAULT_PROFILE } from "@/domain/profile";
import { parseAir, UpstreamError } from "@/lib/openmeteo";
import { allow } from "@/lib/rate-limit";

const originalEnv = { ...process.env };
beforeEach(() => {
  process.env = { ...originalEnv, SAANS_FIXTURE: "1" };
  delete process.env.GEMINI_API_KEY;
});
afterAll(() => {
  process.env = originalEnv;
});

let ip = 0;
const headers = () => ({ "x-real-ip": `10.0.0.${++ip}`, "Content-Type": "application/json" });

describe("GET /api/air", () => {
  it("returns a summary with attribution", async () => {
    const res = await airGET(new Request("http://localhost/api/air?lat=28.61&lon=77.21", { headers: headers() }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.air.index.value).toBe(362);
    expect(body.attribution).toMatch(/Open-Meteo/);
  });

  it("rejects bad coordinates", async () => {
    const res = await airGET(new Request("http://localhost/api/air?lat=200&lon=x", { headers: headers() }));
    expect(res.status).toBe(400);
  });
});

describe("GET /api/places", () => {
  it("needs two letters", async () => {
    expect((await placesGET(new Request("http://localhost/api/places?q=d", { headers: headers() }))).status).toBe(400);
  });
  it("finds places", async () => {
    const res = await placesGET(new Request("http://localhost/api/places?q=Del", { headers: headers() }));
    expect((await res.json()).places[0].name).toBe("Delhi");
  });
});

describe("POST /api/assistant", () => {
  const post = (body: unknown) =>
    assistantPOST(new Request("http://localhost/api/assistant", { method: "POST", headers: headers(), body: JSON.stringify(body) }));

  it("works without a Gemini key and says so", async () => {
    const res = await post({ lat: 28.61, lon: 77.21, placeName: "Delhi", profile: DEFAULT_PROFILE });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.aiStatus).toBe("not_configured");
    expect(body.ai).toBeNull();
    expect(body.plan.actions.length).toBeGreaterThan(5);
  });

  it("validates the household", async () => {
    const res = await post({ lat: 28.61, lon: 77.21, placeName: "Delhi", profile: { ...DEFAULT_PROFILE, commute: { mode: "rocket" } } });
    expect(res.status).toBe(400);
  });

  it("rejects questions that are too long", async () => {
    const res = await post({ lat: 28.61, lon: 77.21, placeName: "Delhi", profile: DEFAULT_PROFILE, question: "x".repeat(301) });
    expect(res.status).toBe(400);
  });

  it("rejects a body that is not JSON", async () => {
    const res = await assistantPOST(new Request("http://localhost/api/assistant", { method: "POST", headers: headers(), body: "{" }));
    expect(res.status).toBe(400);
  });
});

describe("parseAir", () => {
  it("maps Open-Meteo fields and treats missing values as null", () => {
    const out = parseAir({
      timezone: "Asia/Kolkata",
      current: { time: "2026-11-29T08:00", pm2_5: 180.2, pm10: 290, nitrogen_dioxide: null, ozone: 12, carbon_monoxide: 900 },
      hourly: { time: ["2026-11-29T08:00"], pm2_5: [180.2], pm10: [null] },
    });
    expect(out.current.no2).toBeNull();
    expect(out.hourly[0]).toEqual({ time: "2026-11-29T08:00", pm25: 180.2, pm10: null });
  });

  it("refuses an incomplete response", () => {
    expect(() => parseAir({ hourly: { time: [] } })).toThrow(UpstreamError);
  });
});

describe("rate limit", () => {
  it("blocks after the limit and recovers after the window", () => {
    const t = 1_000_000;
    expect(allow("k", 2, 60_000, t)).toBe(true);
    expect(allow("k", 2, 60_000, t + 1)).toBe(true);
    expect(allow("k", 2, 60_000, t + 2)).toBe(false);
    expect(allow("k", 2, 60_000, t + 60_001)).toBe(true);
  });
});
