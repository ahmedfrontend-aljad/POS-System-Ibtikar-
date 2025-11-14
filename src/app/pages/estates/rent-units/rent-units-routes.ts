import { Route } from '@angular/router';
import { RentUnitsListComponent } from './rent-units-list/rent-units-list.component';
import { AddRentUnitComponent } from './add-rent-unit/add-rent-unit.component';
import {
  rentUnitByDocNoResolver,
  rentUnitResolver,
  rentUnitsListResolver,
} from '../estates.resolver';
import { AddRentBedComponent } from './add-rent-bed/add-rent-bed.component';

export const rentUnitsRoutes: Route[] = [
  {
    path: '',
    component: RentUnitsListComponent,
    resolve: {
      rentUnits: rentUnitsListResolver,
    },
  },
  {
    path: 'add',
    component: AddRentUnitComponent,
  },
  {
    path: 'rentBed',
    component: AddRentBedComponent,
  },
  {
    path: 'rentBedId/:id',
    component: AddRentBedComponent,
    resolve: {
      rentUnit: rentUnitResolver,
    },
  },
  {
    path: ':id',
    component: AddRentUnitComponent,
    resolve: {
      rentUnit: rentUnitResolver,
    },
  },
  {
    path: ':docNo/:branchId',
    component: AddRentUnitComponent,
    resolve: {
      rentUnit: rentUnitByDocNoResolver,
    },
  },
];
