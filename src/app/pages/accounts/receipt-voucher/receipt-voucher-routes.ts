import { Route } from '@angular/router';
import { ReceiptVoucherListComponent } from './receipt-voucher-list/receipt-voucher-list.component';
import { AddNewReceiptVoucherComponent } from './add-new-receipt-voucher/add-new-receipt-voucher.component';
import {
  receiptVoucherResolver,
  receiptVouchersListResolver,
} from '../accounts.resolver';

export const receiptVoucherRoutes: Route[] = [
  {
    path: '',
    component: ReceiptVoucherListComponent,
    resolve: { receiptVouchersList: receiptVouchersListResolver },
  },
  {
    path: 'add',
    component: AddNewReceiptVoucherComponent,
  },
  {
    path: ':docNo/:branchId',
    component: AddNewReceiptVoucherComponent,
    resolve: { receiptVoucher: receiptVoucherResolver },
  },
];
