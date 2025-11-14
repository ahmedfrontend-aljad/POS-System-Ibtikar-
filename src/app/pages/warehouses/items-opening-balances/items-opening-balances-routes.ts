import { Route } from '@angular/router';
import { AddItemOpeningBalanceComponent } from './add-item-opening-balance/add-item-opening-balance.component';
import { ItemsOpeningBalancesListComponent } from './items-opening-balances-list/items-opening-balances-list.component';
import {
  itemOpeningBalanceResolver,
  itemsOpeningBalancesResolver,
} from '../warehouses.resolver';

export const itemsOpeningBalancesRoutes: Route[] = [
  {
    path: '',
    component: ItemsOpeningBalancesListComponent,
    resolve: { itemsOpeningBalances: itemsOpeningBalancesResolver },
  },
  {
    path: 'add',
    component: AddItemOpeningBalanceComponent,
  },
  {
    path: ':docNo/:branchId',
    component: AddItemOpeningBalanceComponent,
    resolve: {
      itemOpeningBalance: itemOpeningBalanceResolver,
    },
  },
];
