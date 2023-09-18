import type { LayoutLoad } from './$types';
import { PUBLIC_BACKEND } from '$env/static/public';
import { error } from '@sveltejs/kit';

export const load: LayoutLoad = async ({ fetch }) => {
	const navRes = await fetch(PUBLIC_BACKEND + 'api/navigation?populate=Sider');
	if (navRes.status !== 200) throw error(navRes.status, navRes.statusText);
	const navResData = await navRes.json();
	const headerData = {
		fb: navResData.data.attributes.Facebook_link,
		fbTooltip: navResData.data.attributes.Facebook_tooltip,
		st: navResData.data.attributes.Sportstiming_link,
		stTooltip: navResData.data.attributes.Sportstiming_tooltip,

		pages: navResData.data.attributes.Sider.data.map(
			(v: { attributes: { Overskrift: string; URL: string } }) => {
				return { title: v.attributes.Overskrift, url: v.attributes.URL };
			}
		),
	};

	const footerRes = await fetch(PUBLIC_BACKEND + 'api/footer');
	if (footerRes.status !== 200) throw error(footerRes.status, footerRes.statusText);
	const footerResData = await footerRes.json();
	const footerData = {
		column1: footerResData.data.attributes.Kolonne_1,
		column2: footerResData.data.attributes.Kolonne_2,
	};

	return { headerData, footerData };
};
