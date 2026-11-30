export const DIRECTIONS = [
	"up-left",
	"up",
	"up-right",
	"left",
	"center",
	"right",
	"down-left",
	"down",
	"down-right",
] as const;

export type Direction = (typeof DIRECTIONS)[number];

export const REACTIONS = [
	"blink",
	"heart",
	"sparkle",
	"surprised",
	"wink",
	"bashful",
	"sleepy",
	"dizzy",
	"delighted",
] as const;

export type Reaction = (typeof REACTIONS)[number];
