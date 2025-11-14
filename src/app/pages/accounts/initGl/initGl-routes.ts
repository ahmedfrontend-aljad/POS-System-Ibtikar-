import { Route } from '@angular/router';
import { InitGlListComponent } from './initGl-list/initGl-list.component';
import { AddNewInitGlComponent } from './add-new-initGl/add-new-initGl.component';
import { initGlListResolver, initGlResolver } from '../accounts.resolver';

export const initGlRoutes: Route[] = [
  {
    path: '',
    component: InitGlListComponent,
    resolve: { initGlList: initGlListResolver },
  },
  {
    path: 'add',
    component: AddNewInitGlComponent,
  },
  {
    path: ':docNo/:branchId/:docType',
    component: AddNewInitGlComponent,
    resolve: { initGl: initGlResolver },
  },
];
