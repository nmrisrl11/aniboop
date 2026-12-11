import { getCatalogCharacters } from "@/data/characters";

const charactersById = new Map(
	getCatalogCharacters().map((character) => [character.id, character]),
);

function parseEvent(input: unknown) {
	if (typeof input !== "object" || input === null) return null;
	const { event, character_id, format, sheet_type, requested_size, selection, method } =
		input as Record<string, unknown>;
	if (event === "aniboop_component_download") return { event, properties: { format: "tsx" } };

	const character = typeof character_id === "string" ? charactersById.get(character_id) : undefined;
	if (!character) return null;
	const characterProperties = { character_id: character.id, series: character.series };

	if (
		event === "aniboop_sticker_export" &&
		(method === "download" || method === "copy" || method === "share")
	) {
		return { event, properties: { ...characterProperties, method, format: "png" } };
	}
	if (
		event === "aniboop_sheet_download" &&
		(format === "webp" || format === "png") &&
		(sheet_type === "directions" || sheet_type === "reactions") &&
		(requested_size === "1080" || requested_size === "504") &&
		(selection === "single" || selection === "both")
	) {
		return {
			event,
			properties: { ...characterProperties, format, sheet_type, requested_size, selection },
		};
	}
	return null;
}

export async function POST(request: Request) {
	const token = process.env.POSTHOG_PROJECT_TOKEN?.trim();
	const environment = process.env.VERCEL_ENV;
	if (
		!token ||
		process.env.NODE_ENV !== "production" ||
		(environment && environment !== "production")
	) {
		return new Response(null, { status: 204 });
	}
	if (request.headers.get("Sec-GPC") === "1" || request.headers.get("DNT") === "1") {
		return new Response(null, { status: 204 });
	}
	const fetchSite = request.headers.get("Sec-Fetch-Site");
	const sameOrigin =
		fetchSite === null
			? request.headers.get("Origin") === new URL(request.url).origin
			: fetchSite === "same-origin";
	if (!sameOrigin || request.headers.get("Content-Type") !== "application/json") {
		return new Response(null, { status: 403 });
	}

	if (Number(request.headers.get("Content-Length")) > 512) {
		return new Response(null, { status: 413 });
	}
	const body = await request.text().catch(() => "");
	if (body.length > 512) return new Response(null, { status: 413 });
	let input: unknown;
	try {
		input = JSON.parse(body);
	} catch {
		return new Response(null, { status: 400 });
	}
	const capture = parseEvent(input);
	if (!capture) return new Response(null, { status: 400 });

	const host = process.env.POSTHOG_HOST?.trim() || "https://us.i.posthog.com";
	if (host !== "https://us.i.posthog.com" && host !== "https://eu.i.posthog.com") {
		return new Response(null, { status: 503 });
	}
	const response = await fetch(`${host}/i/v0/e/`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			api_key: token,
			event: capture.event,
			distinct_id: crypto.randomUUID(),
			properties: {
				...capture.properties,
				app: "aniboop",
				$process_person_profile: false,
				$geoip_disable: true,
			},
		}),
		redirect: "error",
		signal: AbortSignal.timeout(2500),
	}).catch(() => null);
	return new Response(null, { status: response?.ok ? 204 : 502 });
}
