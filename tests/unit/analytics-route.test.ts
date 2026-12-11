import { POST } from "@/app/api/analytics/route";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/data/characters", () => ({
	getCatalogCharacters: () => [{ id: "naruto", series: "Naruto" }],
}));

const sheetDownload = {
	event: "aniboop_sheet_download",
	character_id: "naruto",
	format: "webp",
	sheet_type: "directions",
	requested_size: "1080",
	selection: "both",
};

function request(body: unknown, headers?: Record<string, string>) {
	return new Request("https://aniboop.example/api/analytics", {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			"Sec-Fetch-Site": "same-origin",
			...headers,
		},
		body: JSON.stringify(body),
	});
}

describe("AniBoop PostHog capture", () => {
	const capture = vi.fn<typeof fetch>();

	beforeEach(() => {
		vi.stubEnv("NODE_ENV", "production");
		vi.stubEnv("VERCEL_ENV", "production");
		vi.stubEnv("POSTHOG_PROJECT_TOKEN", "phc_test");
		vi.stubEnv("POSTHOG_HOST", "https://eu.i.posthog.com");
		capture.mockReset().mockResolvedValue(new Response(null, { status: 200 }));
		vi.stubGlobal("fetch", capture);
	});

	afterEach(() => {
		vi.unstubAllEnvs();
		vi.unstubAllGlobals();
	});

	it("sends only catalog and export fields, and uses a fresh ID for each event", async () => {
		const body = {
			...sheetDownload,
			app: "doombooth",
			series: "custom",
			email: "test@example.com",
		};
		const headers = { "X-Forwarded-For": "192.0.2.1", Cookie: "test=1", "User-Agent": "visitor" };
		expect((await POST(request(body, headers))).status).toBe(204);
		expect((await POST(request(body, headers))).status).toBe(204);
		const [[url, options], [, nextOptions]] = capture.mock.calls;
		expect(url).toBe("https://eu.i.posthog.com/i/v0/e/");
		expect(options?.headers).toEqual({ "Content-Type": "application/json" });
		const { event, ...properties } = sheetDownload;
		const payload = JSON.parse(String(options?.body));
		expect(payload).toEqual({
			api_key: "phc_test",
			event,
			distinct_id: expect.any(String),
			properties: {
				...properties,
				series: "Naruto",
				app: "aniboop",
				$process_person_profile: false,
				$geoip_disable: true,
			},
		});
		expect(JSON.parse(String(nextOptions?.body)).distinct_id).not.toBe(payload.distinct_id);
	});

	it("skips opted-out requests, other origins, unlisted characters, and preview data", async () => {
		expect((await POST(request(sheetDownload, { "Sec-GPC": "1" }))).status).toBe(204);
		expect((await POST(request(sheetDownload, { DNT: "1" }))).status).toBe(204);
		expect((await POST(request(sheetDownload, { "Sec-Fetch-Site": "cross-site" }))).status).toBe(
			403,
		);
		expect((await POST(request({ ...sheetDownload, character_id: "other" }))).status).toBe(400);
		vi.stubEnv("VERCEL_ENV", "preview");
		expect((await POST(request(sheetDownload))).status).toBe(204);
		expect(capture).not.toHaveBeenCalled();
	});
});
