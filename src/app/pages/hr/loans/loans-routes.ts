import { Route } from '@angular/router';
import { loanResolver, loansResolver } from '../hr.resolver';
import { AddLoanComponent } from './add-loan/add-loan.component';
import { LoansListComponent } from './loans-list/loans-list.component';

export const loansRoutes: Route[] = [
  {
    path: '',
    component: LoansListComponent,
    resolve: {
      loans: loansResolver,
    },
  },
  {
    path: 'add',
    component: AddLoanComponent,
  },
  {
    path: ':id',
    component: AddLoanComponent,resolve: {
      loan: loanResolver,
    },
  },
];
