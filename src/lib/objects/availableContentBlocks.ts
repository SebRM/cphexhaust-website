import OverskriftEditor from '#lib/components/admin/block-editors/OverskriftEditor.svelte';
import TekstEditor from '#lib/components/admin/block-editors/TekstEditor.svelte';
import BannerEditor from '#lib/components/admin/block-editors/BannerEditor.svelte';
import TreKolonnerEditor from '#lib/components/admin/block-editors/TreKolonnerEditor.svelte';
import ForsideBannerEditor from '#lib/components/admin/block-editors/ForsideBannerEditor.svelte';
import FacebookOgFotosEditor from '#lib/components/admin/block-editors/FacebookOgFotosEditor.svelte';
import RuteviserEditor from '#lib/components/admin/block-editors/RuteviserEditor.svelte';
import Overskrift from '#lib/components/public/blocks/Overskrift.svelte';
import Tekst from '#lib/components/public/blocks/Tekst.svelte';
import Banner from '#lib/components/public/blocks/Banner.svelte';
import TreKolonner from '#lib/components/public/blocks/TreKolonner.svelte';
import ForsideBanner from '#lib/components/public/blocks/ForsideBanner.svelte';
import FacebookOgFotos from '#lib/components/public/blocks/FacebookOgFotos/FacebookOgFotos.svelte';
import Ruteviser from '#lib/components/public/blocks/Ruteviser/Ruteviser.svelte';

export const availableContentBlocks = {
	overskrift: {
		label: 'Overskrift',
		icon: 'short_text',
		editComponent: OverskriftEditor,
		renderComponent: Overskrift
	},
	tekst: {
		label: 'Tekst',
		icon: 'subject',
		editComponent: TekstEditor,
		renderComponent: Tekst
	},
	banner: {
		label: 'Banner',
		icon: 'power_input',
		editComponent: BannerEditor,
		renderComponent: Banner
	},
	treKolonner: {
		label: 'Tre kolonner',
		icon: 'view_column',
		editComponent: TreKolonnerEditor,
		renderComponent: TreKolonner
	},
	forsideBanner: {
		label: 'Forsidebanner',
		icon: 'panorama',
		editComponent: ForsideBannerEditor,
		renderComponent: ForsideBanner
	},
	facebookOgFotos: {
		label: 'Facebook og fotos',
		icon: 'burst_mode',
		editComponent: FacebookOgFotosEditor,
		renderComponent: FacebookOgFotos
	},
	ruteviser: {
		label: 'Ruteviser',
		icon: 'map',
		editComponent: RuteviserEditor,
		renderComponent: Ruteviser
	}
} as const;
