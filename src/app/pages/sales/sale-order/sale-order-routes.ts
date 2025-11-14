import { Route } from '@angular/router';
import { saleOrderListsResolver, saleOrderResolver } from '../sales.resolver';
import { SaleOrderListComponent } from './sale-order-list/sale-order-list.component';
import { AddSaleOrderComponent } from './add-sale-order/add-sale-order.component';

export const saleOrderRoutes: Route[] = [
  {
    path: '',
    component: SaleOrderListComponent,
    resolve: {
      saleOrderList: saleOrderListsResolver,
    },
  },
  {
    path: 'add',
    component: AddSaleOrderComponent,
  },
  {
    path: ':id',
    component: AddSaleOrderComponent,
    resolve: {
      saleOrder: saleOrderResolver,
    },
  },
];
