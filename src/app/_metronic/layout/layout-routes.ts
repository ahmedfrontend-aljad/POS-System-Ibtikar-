import { LayoutComponent } from './layout.component';
import { Routing } from '../../pages/routing';
import { Route } from '@angular/router';

export const layoutRoutes: Route[] = [
  {
    path: '',
    component: LayoutComponent,
    children: Routing,
  },
];
