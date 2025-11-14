import { Route } from '@angular/router';
import { employeeCardListResolver, employeeCardResolver } from '../hr.resolver';
import { AddEmployeeCardComponent } from './add-employee-card/add-employee-card.component';
import { EmployeeCardListComponent } from './employee-card-list/employee-card-list.component';

export const employeeRoutes: Route[] = [
  {
    path: '',
    component: EmployeeCardListComponent,
    resolve: {
      employeeCardList: employeeCardListResolver,
    },
  },
  {
    path: 'add',
    component: AddEmployeeCardComponent,
  },
  {
    path: ':id',
    component: AddEmployeeCardComponent,
    resolve: {
      employeeCard: employeeCardResolver,
    },
  },
];
