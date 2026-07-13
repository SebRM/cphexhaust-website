import type { LayoutLoad } from './$types';
import { env } from '$env/dynamic/public';
import { error, type NumericRange } from '@sveltejs/kit';

export const load: LayoutLoad = async ({ fetch }) => {
	const navRes = await fetch(env.PUBLIC_BACKEND + '/api/navigation?populate=Sider');
	if (navRes.status !== 200)
		throw error(navRes.status as NumericRange<400, 599>, navRes.statusText);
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

	const footerRes = await fetch(env.PUBLIC_BACKEND + '/api/footer?populate=deep');
	if (footerRes.status !== 200)
		throw error(footerRes.status as NumericRange<400, 599>, footerRes.statusText);
	const footerResData = await footerRes.json();
	const footerData = footerResData.data.attributes;

	return { headerData, footerData };
};
