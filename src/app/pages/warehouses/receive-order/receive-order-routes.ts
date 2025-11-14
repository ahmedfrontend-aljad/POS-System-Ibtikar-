import {
  receiveOrderResolver,
  receiveOrderListResolver,
} from '../warehouses.resolver';
import { Route } from '@angular/router';
import { AddReceiveOrderComponent } from './add-receive-order/add-receive-order.component';
import { ReceiveOrderListComponent } from './receive-order-list/receive-order-list.component';

export const receiveOrderRoutes: Route[] = [
  {
    path: '',
    component: ReceiveOrderListComponent,
    resolve: { receiveOrderList: receiveOrderListResolver },
  },
  {
    path: 'add',
    component: AddReceiveOrderComponent,
  },
  {
    path: ':docNo/:branchId',
    component: AddReceiveOrderComponent,
    resolve: {
      receiveOrder: receiveOrderResolver,
    },
  },
];
