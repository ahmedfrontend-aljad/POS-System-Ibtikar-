import { Route } from '@angular/router';
import { AuthGuard } from './modules/auth/auth.guard';

export const appRoutes: Route[] = [
  {
    path: 'auth',
    loadChildren: () =>
      import('./modules/auth/auth-routes').then((m) => m.authRoutes),
  },
  {
    path: 'error',
    loadChildren: () =>
      import('./modules/errors/errors.module').then((m) => m.ErrorsModule),
  },
  
  {
    path: '',
    canActivate: [AuthGuard],
    loadChildren: () =>
      import('./_metronic/layout/layout-routes').then((m) => m.layoutRoutes),
  },
  { path: '**', redirectTo: 'error/404' },
];
