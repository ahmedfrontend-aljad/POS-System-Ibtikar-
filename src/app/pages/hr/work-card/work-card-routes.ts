import { Route } from '@angular/router';
import { WorkCardListComponent } from './work-card-list/work-card-list.component';
import { AddWorkCardComponent } from './add-work-card/add-work-card.component';
import {  workCardListResolver, workCardResolver } from '../hr.resolver';

export const workCardRoutes: Route[] = [
  {
    path: '',
    component: WorkCardListComponent,
    resolve: {
      workCardList: workCardListResolver,
    },
  },
  {
    path: 'add',
    component: AddWorkCardComponent,
  },
  {
    path: ':id',
    component: AddWorkCardComponent,
    resolve: {
      workCard: workCardResolver,
        },
  },
];
