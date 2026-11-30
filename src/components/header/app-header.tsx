import {
	CharacterCatalog,
	type CharacterCatalogEntry,
} from "@/components/catalog/character-catalog";
import { BoopOrderSelect } from "@/components/header/boop-order-select";
import { BrandLogo } from "@/components/header/brand-logo";
import { HeaderOptions } from "@/components/header/header-options";
import { ReactionSoundToggle } from "@/components/header/reaction-sound-toggle";
import { MascotGuide } from "@/components/mascot-guide/mascot-guide";
import type { BoopOrder } from "@/components/mascot/mascot";
import { PlaygroundLink } from "@/components/playground/playground-link";
import { ResourcesMenu } from "@/components/resources/resources-menu";
import { ThemeSwitcher } from "@/components/theme/theme-switcher";
import type { GalleryCharacter } from "@/data/characters";
import type { ReactNode, Ref } from "react";

export function AppHeader({
	characters,
	favoriteIds,
	boopedIds,
	boopOrder,
	onBoopOrderChange,
	soundEnabled,
	onSoundToggle,
	catalogOpen,
	onCatalogOpenChange,
	onSelectCharacter,
	onJumpToCharacter,
	boopdexSlot,
	logoRef,
}: {
	characters: readonly CharacterCatalogEntry[];
	favoriteIds?: ReadonlySet<string>;
	boopedIds?: ReadonlySet<string>;
	boopOrder: BoopOrder;
	onBoopOrderChange: (order: BoopOrder) => void;
	soundEnabled: boolean;
	onSoundToggle: () => void;
	catalogOpen?: boolean;
	onCatalogOpenChange?: (open: boolean) => void;
	onSelectCharacter?: (character: GalleryCharacter) => void;
	onJumpToCharacter?: (character: GalleryCharacter) => void;
	boopdexSlot?: ReactNode;
	logoRef?: Ref<HTMLSpanElement>;
}) {
	return (
		<header className="sticky inset-x-0 top-0 z-20 flex h-14 w-full shrink-0 items-center justify-between gap-2 bg-shell px-3 select-none sm:px-4 md:h-13 md:gap-3 xl:grid xl:grid-cols-[1fr_auto_1fr] xl:items-center">
			<div className="flex shrink-0 items-center gap-1.5">
				<BrandLogo logoRef={logoRef} />
				<div className="hidden items-center gap-0.5 md:flex">
					<div aria-hidden="true" className="mx-1.5 h-3.5 w-px bg-border" />
					<PlaygroundLink />
					<MascotGuide />
					<ResourcesMenu />
				</div>
			</div>

			<div className="flex items-center gap-1.5 lg:contents">
				<div className="lg:flex lg:min-w-0 lg:flex-1 lg:justify-center xl:col-start-2 xl:flex-none xl:justify-self-center">
					<CharacterCatalog
						characters={characters}
						favoriteIds={favoriteIds}
						boopedIds={boopedIds}
						open={catalogOpen}
						onOpenChange={onCatalogOpenChange}
						onSelectCharacter={onSelectCharacter}
						onJumpToCharacter={onJumpToCharacter}
					/>
				</div>

				<div className="flex shrink-0 items-center gap-1 xl:col-start-3 xl:justify-self-end">
					{boopdexSlot}
					<div className="hidden md:block">
						<BoopOrderSelect value={boopOrder} onValueChange={onBoopOrderChange} />
					</div>
					<div aria-hidden="true" className="mx-0.5 hidden h-3.5 w-px bg-border md:block" />
					<div className="hidden md:block">
						<ThemeSwitcher />
					</div>
					<ReactionSoundToggle
						enabled={soundEnabled}
						onToggle={onSoundToggle}
						className="hidden md:inline-flex"
					/>
					<HeaderOptions
						boopOrder={boopOrder}
						onBoopOrderChange={onBoopOrderChange}
						soundEnabled={soundEnabled}
						onSoundToggle={onSoundToggle}
					/>
				</div>
			</div>
		</header>
	);
}
