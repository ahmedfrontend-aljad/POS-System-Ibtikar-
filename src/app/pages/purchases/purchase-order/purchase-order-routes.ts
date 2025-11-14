import {
  purchaseOrderResolver,
  purchaseOrderListResolver,
} from '../purchases.resolver';
import { Route } from '@angular/router';
import { AddPurchaseOrderComponent } from './add-purchase-order/add-purchase-order.component';
import { PurchaseOrderListComponent } from './purchase-order-list/purchase-order-list.component';

export const purchaseOrderRoutes: Route[] = [
  {
    path: '',
    component: PurchaseOrderListComponent,
    resolve: {
      purchaseOrderList: purchaseOrderListResolver,
    },
  },
  {
    path: 'add',
    component: AddPurchaseOrderComponent,
  },
  {
    path: ':id',
    component: AddPurchaseOrderComponent,
    resolve: {
      purchaseOrder: purchaseOrderResolver,
    },
  },
];
