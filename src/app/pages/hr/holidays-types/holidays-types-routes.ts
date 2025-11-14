import { Route } from '@angular/router';
import { HolidaysTypesListComponent } from './holidays-types-list/holidays-types-list.component';
import { AddHolidayTypeComponent } from './add-holiday-type/add-holiday-type.component';
import { holidaysTypesListResolver, holidaysTypesResolver } from '../hr.resolver';

export const holidaysTypesRoutes: Route[] = [
  {
    path: '',
    component: HolidaysTypesListComponent,
    resolve: {
      holidaysTypes: holidaysTypesListResolver,
    },
  },
  {
    path: 'add',
    component: AddHolidayTypeComponent,
  },
  {
    path: ':id',
    component: AddHolidayTypeComponent,
    resolve: {
      holidaysTypes: holidaysTypesResolver,
    },
  },
];
