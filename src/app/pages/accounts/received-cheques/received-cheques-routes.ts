import { Route } from '@angular/router';
import { AddReceivedChequeComponent } from './add-received-cheque/add-received-cheque.component';
import { ReceivedChequesListComponent } from './received-cheques-list/received-cheques-list.component';
import {
  receivedChequeResolver,
  receivedChequesResolver,
} from '../accounts.resolver';

export const receiptVoucherRoutes: Route[] = [
  {
    path: '',
    component: ReceivedChequesListComponent,
    resolve: { receivedChequesList: receivedChequesResolver },
  },
  {
    path: 'add',
    component: AddReceivedChequeComponent,
  },
  {
    path: ':docNo/:branchId',
    component: AddReceivedChequeComponent,
    resolve: { receivedCheque: receivedChequeResolver },
  },
];
