import { Route } from '@angular/router';
import { ExtractsListComponent } from './extracts-list/extracts-list.component';
import {
  extractResolver,
  extractsResolver,
} from '../customs-extracts.resolver';
import { AddExtractComponent } from './add-extrct/add-extract.component';

export const extractsRoutes: Route[] = [
  {
    path: '',
    component: ExtractsListComponent,
    resolve: {
      extracts: extractsResolver,
    },
  },
  {
    path: 'add',
    component: AddExtractComponent,
  },
  {
    path: ':id',
    component: AddExtractComponent,
    resolve: {
      extract: extractResolver,
    },
  },
];
