import type { SheetFormat, SheetQuality } from "@/lib/assets";

export type SheetDownloadAnalytics = {
	character_id: string;
	sheet_type: "directions" | "reactions";
	requested_size: SheetQuality;
	selection: "single" | "both";
};

export type AnalyticsEvent =
	| ({ event: "aniboop_sheet_download"; format: SheetFormat } & SheetDownloadAnalytics)
	| {
			event: "aniboop_sticker_export";
			character_id: string;
			method: "download" | "copy" | "share";
	  }
	| { event: "aniboop_component_download" };

export function trackAnalytics(event: AnalyticsEvent): void {
	if (process.env.NODE_ENV !== "production" || typeof window === "undefined") return;
	const privacy = navigator as Navigator & { globalPrivacyControl?: boolean };
	if (privacy.globalPrivacyControl || privacy.doNotTrack === "1") return;

	void fetch("/api/analytics", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(event),
		credentials: "omit",
		referrerPolicy: "no-referrer",
		keepalive: true,
	}).catch(() => {
		// Analytics delivery is independent of the action that triggered it.
	});
}
