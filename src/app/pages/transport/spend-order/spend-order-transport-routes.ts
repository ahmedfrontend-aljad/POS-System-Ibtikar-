import { Route } from '@angular/router';

import {
  spendOrderListTransportResolver,
  spendOrderTransportResolver,
} from '../transport.resolver';
import { SpendOrderTransportListComponent } from './spend-order-transport-list/spend-order-tarnsport-list.component';
import { AddSpendOrderTransportComponent } from './add-spend-order-transport/add-spend-order-transport.component';

export const spendOrderTransportRoutes: Route[] = [
  {
    path: '',
    component: SpendOrderTransportListComponent,
    resolve: { spendOrderList: spendOrderListTransportResolver },
  },
  {
    path: 'add',
    component: AddSpendOrderTransportComponent,
  },
  {
    path: ':docNo/:branchId',
    component: AddSpendOrderTransportComponent,
    resolve: {
      spendStorageTrans: spendOrderTransportResolver,
    },
  },
];
