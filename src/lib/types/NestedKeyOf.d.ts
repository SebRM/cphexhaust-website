type Primitive = string | number | boolean | undefined;

export type NestedKeyOf<T> = {
	[K in keyof T & string]: T[K] extends Primitive
		? K
		: T[K] extends readonly (infer U)[]
			? `${K}.${number}` | (U extends object ? `${K}.${number}.${NestedKeyOf<U>}` : never)
			: T[K] extends object
				? K | `${K}.${NestedKeyOf<T[K]>}`
				: K;
}[keyof T & string];

export type ListItemBase = {
	id?: string;
	order?: number;
};
