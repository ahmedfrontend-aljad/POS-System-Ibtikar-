import { Route } from '@angular/router';
import { contractsResolver } from '../estates.resolver';
import { AddContractComponent } from './add-contract/add-contract.component';
import { ContractsListComponent } from './contracts-list/contracts-list.component';

export const contractsRoutes: Route[] = [
  {
    path: '',
    component: ContractsListComponent,
    resolve: {
      contractsData: contractsResolver,
    },
  },
  {
    path: 'add',
    component: AddContractComponent,
  },
  {
    path: ':id',
    component: AddContractComponent,
  },
];
