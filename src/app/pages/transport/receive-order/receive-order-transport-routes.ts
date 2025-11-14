import { Route } from '@angular/router';
import { AddReceiveOrderTransportComponent } from './add-receive-order-transport/add-receive-order-transport.component';
import { ReceiveOrderTransportListComponent } from './receive-order-transport-list/receive-order-tarnsport-list.component';
import {
  receiveOrderListTransportResolver,
  receiveOrderTransportResolver,
} from '../transport.resolver';

export const receiveOrderTransportRoutes: Route[] = [
  {
    path: '',
    component: ReceiveOrderTransportListComponent,
    resolve: { receiveOrderList: receiveOrderListTransportResolver },
  },
  {
    path: 'add',
    component: AddReceiveOrderTransportComponent,
  },
  {
    path: ':docNo/:branchId',
    component: AddReceiveOrderTransportComponent,
    resolve: {
      receiveOrder: receiveOrderTransportResolver,
    },
  },
];
