import {
  receiveOrderResolver,
  receiveOrderListResolver,
  stockAdjustmentResolver,
  stockAdjustmentListResolver,
} from '../warehouses.resolver';
import { Route } from '@angular/router';
import { AddStockAdjustmentComponent } from './add-stock-adjustment/add-stock-adjustment.component';
import { StockAdjustmentListComponent } from './stock-adjustment-list/stock-adjustment-list.component';

export const stockAdjustmentRoutes: Route[] = [
  {
    path: '',
    component: StockAdjustmentListComponent,
    resolve: { stockAdjustments: stockAdjustmentListResolver },
  },
  {
    path: 'add',
    component: AddStockAdjustmentComponent,
  },
  {
    path: ':id',
    component: AddStockAdjustmentComponent,
    resolve: {
      stockAdjustment: stockAdjustmentResolver,
    },
  },
];
