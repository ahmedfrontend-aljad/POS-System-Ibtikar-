import { Route } from '@angular/router';
import { SalesReturnListComponent } from './sales-return-list/sales-return-list.component';
import { AddNewSalesReturnComponent } from './add-new-sales-return/add-new-sales-return.component';
import {
  salesReturnDetailsByDocNoResolver,
  salesReturnDetailsByIdResolver,
  salesReturnResolver,
} from '../sales.resolver';

export const salesReturnRoutes: Route[] = [
  {
    path: '',
    component: SalesReturnListComponent,
    resolve: {
      salesReturn: salesReturnResolver,
    },
  },
  {
    path: 'add',
    component: AddNewSalesReturnComponent,
  },
  {
    path: ':docNo/:branchId',
    component: AddNewSalesReturnComponent,
    resolve: {
      saleReturn: salesReturnDetailsByDocNoResolver,
    },
  },
  {
    path: ':id',
    component: AddNewSalesReturnComponent,
    resolve: {
      saleReturn: salesReturnDetailsByIdResolver,
    },
  },
];
