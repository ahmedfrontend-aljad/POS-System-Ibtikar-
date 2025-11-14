import { Route } from '@angular/router';
import {
  purchasesReturnListResolver,
  purchasesReturnResolver,
} from '../purchases.resolver';
import { AddPurchaseReturnComponent } from './add-purchase-return/add-purchase-return.component';
import { PurchaseReturnListComponent } from './purchase-return-list/purchase-return-list.component';

export const purchasesReturnInvoiceRoutes: Route[] = [
  {
    path: '',
    component: PurchaseReturnListComponent,
    resolve: {
      purchasesReturnList: purchasesReturnListResolver,
    },
  },
  {
    path: 'add',
    component: AddPurchaseReturnComponent,
  },
  {
    path: ':docNo/:branchId',
    component: AddPurchaseReturnComponent,
    resolve: {
      purchasesReturn: purchasesReturnResolver,
    },
  },
];
