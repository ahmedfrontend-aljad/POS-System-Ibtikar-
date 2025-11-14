import { Route } from '@angular/router';
import { DriversComponent } from './drivers.component';
import { DriversListComponent } from './drivers-list/drivers-list.component';

export const driversRoutes: Route[] = [
  {
    path: '',
    component: DriversListComponent,
  },
  {
    path: 'add',
    component: DriversComponent,
  },
  {
    path: ':id',
    component: DriversComponent,
  },
];
