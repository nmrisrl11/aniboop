import { useDownload } from "@/hooks/use-download";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

function mockResponse(blob: Blob | null, status = 200) {
	return {
		ok: status >= 200 && status < 300,
		status,
		blob: async () => blob ?? new Blob(),
	} as Response;
}

describe("useDownload", () => {
	let clickedLinks: { href: string; download: string }[] = [];

	beforeEach(() => {
		clickedLinks = [];
		vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:mock-download");
		vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
		vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
			this: HTMLAnchorElement,
		) {
			clickedLinks.push({ href: this.href, download: this.download });
		});
	});

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it("downloads WebP blobs directly without canvas conversion", async () => {
		const webpBlob = new Blob(["webp-bytes"], { type: "image/webp" });
		vi.stubGlobal("fetch", vi.fn().mockResolvedValue(mockResponse(webpBlob, 200)));

		const { result } = renderHook(() => useDownload());

		let ok = false;
		await act(async () => {
			ok = await result.current.downloadFile(
				"/mascots/sheets/naruto-directions.webp",
				"naruto-directions.webp",
				{ format: "webp" },
			);
		});

		expect(ok).toBe(true);
		expect(clickedLinks).toEqual([
			{ href: "blob:mock-download", download: "naruto-directions.webp" },
		]);
		expect(result.current.downloading).toBe(false);
	});

	it("converts blobs to lossless PNG via canvas when format is png", async () => {
		const webpBlob = new Blob(["webp-bytes"], { type: "image/webp" });
		const pngBlob = new Blob(["png-bytes"], { type: "image/png" });
		const closeBitmap = vi.fn();
		const drawImage = vi.fn();

		vi.stubGlobal("fetch", vi.fn().mockResolvedValue(mockResponse(webpBlob, 200)));
		vi.stubGlobal(
			"createImageBitmap",
			vi.fn().mockResolvedValue({ width: 504, height: 504, close: closeBitmap }),
		);
		vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
			imageSmoothingEnabled: true,
			drawImage,
		} as unknown as CanvasRenderingContext2D);
		vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((cb) => {
			cb(pngBlob);
		});

		const { result } = renderHook(() => useDownload());

		let ok = false;
		await act(async () => {
			ok = await result.current.downloadFile(
				"/mascots/sheets/naruto-directions.webp",
				"naruto-directions.png",
				{ format: "png" },
			);
		});

		expect(ok).toBe(true);
		expect(drawImage).toHaveBeenCalledTimes(1);
		expect(closeBitmap).toHaveBeenCalledTimes(1);
		expect(clickedLinks).toEqual([
			{ href: "blob:mock-download", download: "naruto-directions.png" },
		]);
	});

	it("falls back to original WebP blob and .webp extension when PNG encoding fails", async () => {
		const webpBlob = new Blob(["webp-bytes"], { type: "image/webp" });
		vi.stubGlobal("fetch", vi.fn().mockResolvedValue(mockResponse(webpBlob, 200)));
		vi.stubGlobal("createImageBitmap", vi.fn().mockRejectedValue(new Error("decode error")));

		const { result } = renderHook(() => useDownload());

		let ok = false;
		await act(async () => {
			ok = await result.current.downloadFile(
				"/mascots/sheets/naruto-reactions.webp",
				"naruto-reactions.png",
				{ format: "png" },
			);
		});

		expect(ok).toBe(true);
		expect(clickedLinks).toEqual([
			{ href: "blob:mock-download", download: "naruto-reactions.webp" },
		]);
	});

	it("retries fallbackUrl on primary fetch failure and falls back to window.open if both fail", async () => {
		const webpBlob = new Blob(["fallback-bytes"], { type: "image/webp" });
		const fetchMock = vi
			.fn()
			.mockResolvedValueOnce(mockResponse(null, 500))
			.mockResolvedValueOnce(mockResponse(webpBlob, 200));
		vi.stubGlobal("fetch", fetchMock);

		const { result } = renderHook(() => useDownload());

		let ok = false;
		await act(async () => {
			ok = await result.current.downloadFile("/primary.webp", "naruto.webp", {
				fallbackUrl: "/fallback.webp",
			});
		});

		expect(ok).toBe(true);
		expect(fetchMock).toHaveBeenCalledTimes(2);
		expect(clickedLinks).toEqual([{ href: "blob:mock-download", download: "naruto.webp" }]);

		// Both primary and fallback fail -> window.open
		const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
		vi.stubGlobal("fetch", vi.fn().mockResolvedValue(mockResponse(null, 404)));

		let failedOk = true;
		await act(async () => {
			failedOk = await result.current.downloadFile("/missing-1.webp", "naruto.webp", {
				fallbackUrl: "/missing-2.webp",
			});
		});

		expect(failedOk).toBe(false);
		expect(openSpy).toHaveBeenCalledWith("/missing-2.webp", "_blank", "noopener,noreferrer");
	});
});
