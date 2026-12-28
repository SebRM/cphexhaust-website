/** The index of the closest visible item above or below another one in a filtered list, or -1 if there is none. */
export const findVisibleNeighbour = <T>(
	items: T[],
	index: number,
	direction: 'up' | 'down',
	isVisible: (item: T) => boolean
) => {
	const step = direction === 'up' ? -1 : 1;
	for (let i = index + step; i >= 0 && i < items.length; i += step) {
		if (isVisible(items[i])) return i;
	}
	return -1;
};
