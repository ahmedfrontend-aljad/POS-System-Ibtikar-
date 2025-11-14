import { Route } from '@angular/router';
import {
  purchasesInvoiceListResolver,
  purchasesInvoiceResolver,
} from '../purchases.resolver';
import { PurchasesInvoiceListComponent } from './purchases-invoice-list/purchases-invoice-list.component';
import { AddPurchasesInvoiceComponent } from './add-purchases-invoice/add-purchases-invoice.component';

export const purchasesInvoiceRoutes: Route[] = [
  {
    path: '',
    component: PurchasesInvoiceListComponent,
    resolve: {
      purchasesInvoiceList: purchasesInvoiceListResolver,
    },
  },
  {
    path: 'add',
    component: AddPurchasesInvoiceComponent,
  },
  {
    path: ':docNo/:branchId',
    component: AddPurchasesInvoiceComponent,
    resolve: {
      purchasesInvoice: purchasesInvoiceResolver,
    },
  },
];
