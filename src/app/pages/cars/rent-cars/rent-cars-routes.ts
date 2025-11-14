import { Route } from '@angular/router';
import { rentCarResolver, rentCarsResolver } from '../cars.resolver';
import { RentCarsListComponent } from './rent-cars-list/rent-cars-list.component';
import { AddRentCarsComponent } from './add-rent-cars/add-rent-cars.component';

export const rentCarsRoutes: Route[] = [
  {
    path: '',
    component: RentCarsListComponent,
    resolve: { rentCars: rentCarsResolver },
  },
  {
    path: 'add',
    component: AddRentCarsComponent,
  },
  {
    path: ':id',
    component: AddRentCarsComponent,
    resolve: { rentCar: rentCarResolver },
  },
];
