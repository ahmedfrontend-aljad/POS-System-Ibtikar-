import { Route } from '@angular/router';
import { offerPriceListsResolver, offerPriceResolver } from '../sales.resolver';
import { OfferPriceListComponent } from './offer-price-list/offer-price-list.component';
import { AddOfferPriceComponent } from './add-offer-price/add-offer-price.component';

export const offerPriceRoutes: Route[] = [
  {
    path: '',
    component: OfferPriceListComponent,
    resolve: {
      offerPriceList: offerPriceListsResolver,
    },
  },
  {
    path: 'add',
    component: AddOfferPriceComponent,
  },
  {
    path: ':id',
    component: AddOfferPriceComponent,
    resolve: {
      offerPrice: offerPriceResolver,
    },
  },
];
