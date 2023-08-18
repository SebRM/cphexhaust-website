import type { Schema, Attribute } from '@strapi/strapi';

export interface IndholdTekst extends Schema.Component {
	collectionName: 'components_indhold_teksts';
	info: {
		displayName: 'Tekst';
		icon: 'layer';
	};
	attributes: {
		Tekst: Attribute.RichText;
	};
}

export interface SpecialkomponenterRuteviser extends Schema.Component {
	collectionName: 'components_specielle_rutevisers';
	info: {
		displayName: 'Ruteviser';
		icon: 'oneToOne';
		description: '';
	};
	attributes: {
		kort: Attribute.Relation<'specialkomponenter.ruteviser', 'oneToMany', 'api::map.map'>;
		ruter: Attribute.Relation<'specialkomponenter.ruteviser', 'oneToMany', 'api::route.route'>;
		bounding_box: Attribute.Relation<'specialkomponenter.ruteviser', 'oneToOne', 'api::map.map'>;
		Mere_info: Attribute.RichText & Attribute.Required;
	};
}

declare module '@strapi/strapi' {
	export module Shared {
		export interface Components {
			'indhold.tekst': IndholdTekst;
			'specialkomponenter.ruteviser': SpecialkomponenterRuteviser;
		}
	}
}
