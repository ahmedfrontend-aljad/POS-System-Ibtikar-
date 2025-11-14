import { Route } from '@angular/router';
import { ExtractsListComponent } from './extracts-list/extracts-list.component';
import { AddExtractComponent } from './add-extract/add-extract.component';
import { extractResolver, extractsListResolver } from '../projects.resolver';

export const extractsRoutes: Route[] = [
  {
    path: '',
    component: ExtractsListComponent,
    resolve: {
      extracts: extractsListResolver,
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
