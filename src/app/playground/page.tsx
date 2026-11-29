import { Playground } from "@/components/playground/playground";
import { getCatalogCharacters } from "@/data/characters";
import { brand } from "@/lib/brand";
import { publicSiteUrl } from "@/lib/site";
import type { Metadata } from "next";

const playgroundUrl = publicSiteUrl ? new URL("/playground", publicSiteUrl) : undefined;
const seoTitle = "Mascot Sprite Sheet Playground";
const seoDescription =
	"Drop your 3 × 3 Directions and Reactions chibi sprite sheets—or pick from the AniBoop catalog—to test gaze tracking, boops, and reaction sounds locally.";

export const metadata: Metadata = {
	title: seoTitle,
	description: seoDescription,
	keywords: [...brand.keywords, "sprite sheet playground", "chibi sprite sheet tester"],
	alternates: playgroundUrl ? { canonical: playgroundUrl } : undefined,
	openGraph: {
		type: "website",
		url: playgroundUrl,
		siteName: brand.name,
		title: `${seoTitle} | ${brand.name}`,
		description: seoDescription,
	},
	twitter: {
		card: "summary_large_image",
		title: `${seoTitle} | ${brand.name}`,
		description: seoDescription,
	},
};

export default function PlaygroundPage() {
	const characters = getCatalogCharacters();
	return <Playground catalog={characters} />;
}
