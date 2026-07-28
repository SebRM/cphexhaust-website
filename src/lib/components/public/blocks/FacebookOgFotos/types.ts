interface Format {
	size: number;
	height: number;
	width: number;
	url: string;
}

export interface Pic {
	id: number;
	attributes: {
		formats: {
			large: Format;
			medium: Format;
			small: Format;
			thumbnail: Format;
		};
	} & Format;
}
