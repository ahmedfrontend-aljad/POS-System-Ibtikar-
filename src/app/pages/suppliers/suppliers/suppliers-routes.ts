import { Route } from '@angular/router';
import { SuppliersListComponent } from './suppliers-list/suppliers-list.component';
import { AddSupplierComponent } from './add-supplier/add-supplier.component';
import { supplierResolver, suppliersListResolver } from '../suppliers.resolver';

export const suppliersRoutes: Route[] = [
  {
    path: '',
    component: SuppliersListComponent,
    resolve: {
      suppliers: suppliersListResolver,
    },
  },
  {
    path: 'add',
    component: AddSupplierComponent,
  },
  {
    path: ':id',
    component: AddSupplierComponent,
    resolve: {
      supplier: supplierResolver,
    },
  },
];
