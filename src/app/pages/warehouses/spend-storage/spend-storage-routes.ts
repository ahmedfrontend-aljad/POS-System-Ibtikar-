import {
  spendStorageResolver,
  spendStorageListResolver,
} from '../warehouses.resolver';
import { Route } from '@angular/router';
import { AddSpendStorageComponent } from './add-spend-storage/add-spend-storage.component';
import { SpendStorageListComponent } from './spend-storage-list/spend-storage-list.component';

export const spendStorageRoutes: Route[] = [
  {
    path: '',
    component: SpendStorageListComponent,
    resolve: { spendStorageList: spendStorageListResolver },
  },
  {
    path: 'add',
    component: AddSpendStorageComponent,
  },
  {
    path: ':docNo/:branchId',
    component: AddSpendStorageComponent,
    resolve: {
      spendStorage: spendStorageResolver,
    },
  },
];
