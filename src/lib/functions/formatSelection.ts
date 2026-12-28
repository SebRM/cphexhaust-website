export interface Option {
	value: string;
	label: string;
}

/** Describes which of the options are selected, eg. '2024, 2023' or 'Alle'. Values that aren't an option are ignored. */
export const formatSelection = (values: string[] = [], options: Option[]) => {
	const selected = options.filter(({ value }) => values.includes(value));
	if (selected.length > 1 && selected.length === options.length) return 'Alle';
	return selected.map(({ label }) => label).join(', ');
};
