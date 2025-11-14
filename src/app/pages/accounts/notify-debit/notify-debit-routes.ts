import {
  notifyDebitResolver,
  notifyDebitListResolver,
} from '../accounts.resolver';
import { Route } from '@angular/router';
import { AddNotifyDebitComponent } from './add-notify-debit/add-notify-debit.component';
import { NotifyDebitListComponent } from './notify-debit-list/notify-debit-list.component';

export const notifyDebitRoutes: Route[] = [
  {
    path: '',
    component: NotifyDebitListComponent,
    resolve: { notifyDebitList: notifyDebitListResolver },
  },
  {
    path: 'add',
    component: AddNotifyDebitComponent,
  },
  {
    path: ':docNo/:branchId',
    component: AddNotifyDebitComponent,
    resolve: { notifyDebit: notifyDebitResolver },
  },
];
