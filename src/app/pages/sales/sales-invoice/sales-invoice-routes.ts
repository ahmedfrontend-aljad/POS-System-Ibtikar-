import {
  PostedSalesInvoiceResolver,
  salesInvoiceDetailsByDocNoResolver,
  salesInvoiceDetailsByIdResolver,
  unPostedInvResolver,
} from '../sales.resolver';
import { Route } from '@angular/router';
import { SalesInvoiceListComponent } from './sales-invoice-list/sales-invoice-list.component';
import { AddNewSalesInvoiceComponent } from './add-new-sales-invoice/add-new-sales-invoice.component';
import { AddNewPosSaleInvoiceComponent } from './add-new-pos-sale-invoice/add-new-pos-sale-invoice.component';
import { PaymentResultComponent } from '../payment-result/payment-result.component';

export const salesInvoiceSRoutes: Route[] = [
  {
    path: '',
    component: SalesInvoiceListComponent,
  },
  {
    path: 'add',
    component: AddNewSalesInvoiceComponent,
  },
  {
    path: 'inv/:unPostInvId',
    component: AddNewSalesInvoiceComponent,
    resolve: {
      saleInvoice: unPostedInvResolver,
    },
  },
  {
    path: ':docNo/:branchId',
    component: AddNewSalesInvoiceComponent,
    resolve: {
      saleInvoice: salesInvoiceDetailsByDocNoResolver,
    },
  },
  {
    path: ':id',
    component: AddNewSalesInvoiceComponent,
    resolve: {
      saleInvoice: salesInvoiceDetailsByIdResolver,
    },
  },
];

export const posInvoiceSRoutes: Route[] = [
  {
    path: '',
    component: SalesInvoiceListComponent,
    resolve: {
      invoiceList: PostedSalesInvoiceResolver,
    },
  },
  {
    path: 'add-pos',
    component: AddNewPosSaleInvoiceComponent,
  },
  { path: 'payment-result'
    , component: PaymentResultComponent }
  ,
  {
    path: 'inv/:unPostInvId',
    component: AddNewPosSaleInvoiceComponent,
    resolve: {
      saleInvoice: unPostedInvResolver,
    },
  },
  {
    path: ':docNo/:branchId',
    component: AddNewPosSaleInvoiceComponent,
    resolve: {
      saleInvoice: salesInvoiceDetailsByDocNoResolver,
    },
  },

  {
    path: 'add-restaurant-invoice/:tableId/:branchId',
    component: AddNewPosSaleInvoiceComponent,
  },
];
