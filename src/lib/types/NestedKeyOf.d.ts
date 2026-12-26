type Primitive = string | number | boolean | undefined;

// Optional properties are included, as getNestedProperty returns undefined if any part of the path is missing.
export type NestedKeyOf<T> = {
	[K in keyof T & string]-?: NonNullable<T[K]> extends Primitive
		? K
		: NonNullable<T[K]> extends readonly (infer U)[]
			? `${K}.${number}` | (U extends object ? `${K}.${number}.${NestedKeyOf<U>}` : never)
			: NonNullable<T[K]> extends object
				? K | `${K}.${NestedKeyOf<NonNullable<T[K]>>}`
				: K;
}[keyof T & string];

export type ListItemBase = {
	id?: string;
	order?: number;
};
