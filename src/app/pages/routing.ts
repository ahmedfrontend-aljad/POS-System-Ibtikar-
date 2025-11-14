import { Routes } from '@angular/router';
import {
  shiftsReportResolver,
  shiftsResolver,
} from './basic-data/basic-data.resolver';

import {
  salesInvoiceInitResolver
} from './sales/sales.resolver';

const Routing: Routes = [
  {
    path: '',
    redirectTo: '/home',
    pathMatch: 'full',
  },
  {
    path: 'home',
    loadComponent: () =>
      import('./home/home.component').then((com) => com.HomeComponent),
  },
  {
    path: 'sales-invoice',
    loadChildren: () =>
      import('./sales/sales-invoice/sales-invoice-routes').then(
        (m) => m.salesInvoiceSRoutes
      ),
    resolve: {
      salesInvoiceInit: salesInvoiceInitResolver,
    },
  },
 
  {
    path: 'pos',
    loadChildren: () =>
      import('./sales/sales-invoice/sales-invoice-routes').then(
        (m) => m.posInvoiceSRoutes
      ),
    resolve: {
      salesInvoiceInit: salesInvoiceInitResolver,
    },
  },
  
  

  {
    path: 'shifts',
    loadComponent: () =>
      import('./basic-data/shifts/shifts-list/shifts-list.component').then(
        (com) => com.ShiftsListComponent
      ),
    resolve: {
      shifts: shiftsResolver,
    },
  },
  {
    path: 'shifts-report',
    loadComponent: () =>
      import('./basic-data/shifts/shifts-report/shifts-report.component').then(
        (com) => com.ShiftsReportComponent
      ),
    resolve: {
      shifts: shiftsReportResolver,
    },
  },
  {
    path: 'assetsReport',
    loadComponent: () =>
      import('./Assets/assets-report/assets-report.component').then(
        (c) => c.AssetsReportComponent
      ),
  },
  {
    path: '**',
    redirectTo: 'error/404',
  },
];

export { Routing };

