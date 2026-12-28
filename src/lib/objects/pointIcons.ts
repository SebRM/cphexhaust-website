// The icons of the points on maps. The images are in static/point-icons.
export const pointIcons = {
	Parkering: '/point-icons/p.png',
	Stævneplads: '/point-icons/sp.png',
	Bakkespurt: '/point-icons/bs.png',
	Væskepost: '/point-icons/vp.png',
	Start: '/point-icons/s.png',
	Mål: '/point-icons/m.png'
};
export type PointIcon = keyof typeof pointIcons;

/** The icons to explain in a legend, when a route is shown together with the given points. */
export const getLegend = (points: { properties: { type: string } }[]) =>
	(Object.keys(pointIcons) as PointIcon[]).filter(
		(icon) => icon === 'Start' || icon === 'Mål' || points.some(({ properties }) => properties.type === icon)
	);
