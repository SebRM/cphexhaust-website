import type { Schema, Attribute } from '@strapi/strapi';

export interface IndholdBanner extends Schema.Component {
	collectionName: 'components_indhold_banners';
	info: {
		displayName: 'Banner';
		icon: 'quote';
		description: '';
	};
	attributes: {
		Overskrift: Attribute.String & Attribute.Required;
		Tekst: Attribute.RichText;
	};
}

export interface IndholdOverskrift extends Schema.Component {
	collectionName: 'components_indhold_overskrifts';
	info: {
		displayName: 'Overskrift';
		icon: 'underline';
	};
	attributes: {
		Overskrift: Attribute.String & Attribute.Required;
	};
}

export interface IndholdTekst extends Schema.Component {
	collectionName: 'components_indhold_teksts';
	info: {
		displayName: 'Tekst';
		icon: 'layer';
		description: '';
	};
	attributes: {
		Tekst: Attribute.RichText;
	};
}

export interface IndholdTreKolonner extends Schema.Component {
	collectionName: 'components_indhold_tre_kolonners';
	info: {
		displayName: 'tre-kolonner';
		icon: 'bulletList';
		description: '';
	};
	attributes: {
		Overskrift_1: Attribute.String;
		Overskrift_2: Attribute.String;
		Overskrift_3: Attribute.String;
		Kolonne_1: Attribute.RichText;
		Kolonne_2: Attribute.RichText;
		Kolonne_3: Attribute.RichText;
		Nederst: Attribute.RichText;
		Farve: Attribute.Enumeration<['M\u00F8rkebl\u00E5', 'Lysebl\u00E5', 'Orange', 'Hvid']>;
	};
}

export interface SpecialkomponenterFacebookOgFotos extends Schema.Component {
	collectionName: 'components_specialkomponenter_facebook_og_fotos';
	info: {
		displayName: 'Facebook-og-fotos';
		icon: 'landscape';
	};
	attributes: {
		Billeder: Attribute.Media;
	};
}

export interface SpecialkomponenterForside extends Schema.Component {
	collectionName: 'components_specialkomponenter_forsides';
	info: {
		displayName: 'Forside';
		icon: 'house';
		description: '';
	};
	attributes: {
		Overskrift: Attribute.String;
		Underoverskrift: Attribute.String;
		Knap: Attribute.Boolean & Attribute.Required & Attribute.DefaultTo<false>;
		Knap_link: Attribute.String;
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
		punkter: Attribute.Relation<'specialkomponenter.ruteviser', 'oneToMany', 'api::poi.poi'>;
	};
}

declare module '@strapi/strapi' {
	export module Shared {
		export interface Components {
			'indhold.banner': IndholdBanner;
			'indhold.overskrift': IndholdOverskrift;
			'indhold.tekst': IndholdTekst;
			'indhold.tre-kolonner': IndholdTreKolonner;
			'specialkomponenter.facebook-og-fotos': SpecialkomponenterFacebookOgFotos;
			'specialkomponenter.forside': SpecialkomponenterForside;
			'specialkomponenter.ruteviser': SpecialkomponenterRuteviser;
		}
	}
}
