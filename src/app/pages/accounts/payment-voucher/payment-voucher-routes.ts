import { Routes } from '@angular/router';
import { PaymentVoucherListComponent } from './payment-voucher-list/payment-voucher-list.component';
import { AddNewPaymentVoucherComponent } from './add-new-payment-voucher/add-new-payment-voucher.component';
import {
  paymentVoucherListResolver,
  paymentVoucherResolver,
} from '../accounts.resolver';

export const paymentVoucherRoutes: Routes = [
  {
    path: '',
    component: PaymentVoucherListComponent,
    resolve: { paymentVouchersList: paymentVoucherListResolver },
  },

  { path: 'add', component: AddNewPaymentVoucherComponent },

  {
    path: ':docNo/:branchId',
    component: AddNewPaymentVoucherComponent,
    resolve: {
      paymentVoucher: paymentVoucherResolver,
    },
  },
];
