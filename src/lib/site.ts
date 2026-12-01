function getPublicSiteUrl(): URL | undefined {
	const configuredUrl = process.env.ANIBOOP_URL?.trim();
	const vercelEnvironment = process.env.VERCEL_ENV;

	if (
		!configuredUrl ||
		process.env.NODE_ENV !== "production" ||
		(vercelEnvironment && vercelEnvironment !== "production")
	) {
		return undefined;
	}

	const url = URL.parse(configuredUrl);
	if (!url || !/^https?:\/\/[^/?#@\\\s]+\/?$/i.test(configuredUrl)) {
		throw new Error("ANIBOOP_URL must be an absolute HTTP(S) origin, such as https://example.com.");
	}

	return url;
}

function getMetadataBaseUrl(siteUrl: URL | undefined): URL {
	if (siteUrl) {
		return siteUrl;
	}

	const vercelUrl = process.env.VERCEL_URL?.trim();
	if (vercelUrl) {
		const candidate = /^https?:\/\//i.test(vercelUrl) ? vercelUrl : `https://${vercelUrl}`;
		const parsed = URL.parse(candidate);
		if (parsed) {
			return parsed;
		}
	}

	const port = process.env.PORT?.trim() || "3000";
	return URL.parse(`http://localhost:${port}`) ?? new URL("http://localhost:3000");
}

export const publicSiteUrl = getPublicSiteUrl();
export const metadataBaseUrl = getMetadataBaseUrl(publicSiteUrl);
