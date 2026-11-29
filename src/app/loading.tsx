import { AppShell } from "@/components/layout/app-shell";
import { BloomImageLoader } from "@/components/ui/image-loader";
import { brand } from "@/lib/brand";

export default function Loading() {
	return (
		<AppShell aria-busy="true" mainClassName="flex items-center justify-center p-6">
			<div className="size-16">
				<BloomImageLoader label={brand.statusPages.loading.label} />
			</div>
		</AppShell>
	);
}
