import BannerEditor from '$lib/components/admin/block-editors/BannerEditor.svelte';
import FacebookOgFotosEditor from '$lib/components/admin/block-editors/FacebookOgFotosEditor.svelte';
import ForsideBannerEditor from '$lib/components/admin/block-editors/ForsideBannerEditor.svelte';
import OverskriftEditor from '$lib/components/admin/block-editors/OverskriftEditor.svelte';
import RuteviserEditor from '$lib/components/admin/block-editors/RuteviserEditor.svelte';
import TekstEditor from '$lib/components/admin/block-editors/TekstEditor.svelte';
import TreKolonnerEditor from '$lib/components/admin/block-editors/TreKolonnerEditor.svelte';

export const availableContentBlocks = {
	overskrift: {
		label: 'Overskrift',
		icon: 'short_text',
		editComponent: OverskriftEditor
	},
	tekst: {
		label: 'Tekst',
		icon: 'subject',
		editComponent: TekstEditor
	},
	banner: {
		label: 'Banner',
		icon: 'power_input',
		editComponent: BannerEditor
	},
	treKolonner: {
		label: 'Tre kolonner',
		icon: 'view_column',
		editComponent: TreKolonnerEditor
	},
	forsideBanner: {
		label: 'Forsidebanner',
		icon: 'panorama',
		editComponent: ForsideBannerEditor
	},
	facebookOgFotos: {
		label: 'Facebook og fotos',
		icon: 'burst_mode',
		editComponent: FacebookOgFotosEditor
	},
	ruteviser: {
		label: 'Ruteviser',
		icon: 'map',
		editComponent: RuteviserEditor
	}
};
