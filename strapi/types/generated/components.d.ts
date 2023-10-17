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
	};
	attributes: {
		Overskrift: Attribute.String;
		Underoverskrift: Attribute.String;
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
			'indhold.banner': IndholdBanner;
			'indhold.overskrift': IndholdOverskrift;
			'indhold.tekst': IndholdTekst;
			'specialkomponenter.facebook-og-fotos': SpecialkomponenterFacebookOgFotos;
			'specialkomponenter.forside': SpecialkomponenterForside;
			'specialkomponenter.ruteviser': SpecialkomponenterRuteviser;
		}
	}
}
