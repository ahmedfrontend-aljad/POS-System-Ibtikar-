import { Route } from '@angular/router';
import { PricingPolicyListsComponent } from './pricing-policy-lists/pricing-policy-lists.component';
import { AddNewPricingPolicyListComponent } from './add-new-pricing-policy-list/add-new-pricing-policy-list.component';
import {
  pricingPolicyListResolver,
  pricingPolicyListsResolver,
} from '../sales.resolver';

export const pricingPolicyListRoutes: Route[] = [
  {
    path: '',
    component: PricingPolicyListsComponent,
    resolve: {
      pricingPolicyLists: pricingPolicyListsResolver,
    },
  },
  {
    path: 'add',
    component: AddNewPricingPolicyListComponent,
  },
  {
    path: ':id',
    component: AddNewPricingPolicyListComponent,
    resolve: {
      pricingPolicyList: pricingPolicyListResolver,
    },
  },
];
