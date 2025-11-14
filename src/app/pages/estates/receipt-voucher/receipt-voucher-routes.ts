import { Route } from '@angular/router';
import { receiptVouchersListResolver } from '../estates.resolver';
import { AddNewReceiptVoucherComponent } from './add-new-receipt-voucher/add-new-receipt-voucher.component';
import { ReceiptVoucherListComponent } from './receipt-voucher-list/receipt-voucher-list.component';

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
    //resolve: { receiptVoucher: receiptVoucherResolver },
  },
];
