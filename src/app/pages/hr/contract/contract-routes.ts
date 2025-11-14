import { Route } from '@angular/router';
import { employeeCardListResolver, employeeCardResolver } from '../hr.resolver';
import { ContractListComponent } from './contract-list/contract-list/contract-list.component';
import { AddContractComponent } from './add-contract/add-contract/add-contract.component';

export const contractRoutes: Route[] = [
  {
    path: '',
    component: ContractListComponent,

  },
  {
    path: 'add-contract',
    component: AddContractComponent,
  }
];
