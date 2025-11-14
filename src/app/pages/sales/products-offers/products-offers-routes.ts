import { Route } from '@angular/router';
import { ProductsOffersListComponent } from './products-offers-list/products-offers-list.component';
import { AddProductOfferComponent } from './add-product-offer/add-product-offer.component';
import {
  productOfferResolver,
  productsOffersListResolver,
} from './products-offers.resolver';

export const productsOffersRoutes: Route[] = [
  {
    path: '',
    component: ProductsOffersListComponent,
    resolve: {
      productsOffers: productsOffersListResolver,
    },
  },
  {
    path: 'add',
    component: AddProductOfferComponent,
  },
  {
    path: ':id',
    component: AddProductOfferComponent,
    resolve: {
      productOffer: productOfferResolver,
    },
  },
];
