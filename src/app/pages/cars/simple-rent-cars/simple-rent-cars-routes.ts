import { Route } from '@angular/router';
import { SimpleRentCarsListComponent } from './simple-rent-cars-list/simple-rent-cars-list.component';
import { rentCarResolver, rentCarsResolver } from '../cars.resolver';
import { AddSimpleRentCarComponent } from './add-simple-rent-cars/add-simple-rent-car.component';

export const rentUnitsRoutes: Route[] = [
  {
    path: '',
    component: SimpleRentCarsListComponent,
    resolve: {
      simpleRentCars: rentCarsResolver,
    },
  },
  {
    path: 'add',
    component: AddSimpleRentCarComponent,
  },
  {
    path: ':id',
    component: AddSimpleRentCarComponent,
    resolve: {
      simpleRentCar: rentCarResolver,
    },
  },
  {
    path: ':docNo/:branchId',
    component: AddSimpleRentCarComponent,
    resolve: {
      simpleRentCar: rentCarResolver,
    },
  },
];
