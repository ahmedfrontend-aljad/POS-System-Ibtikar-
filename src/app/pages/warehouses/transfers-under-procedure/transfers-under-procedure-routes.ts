import { Route } from '@angular/router';
import { AddNewInventoryTransferComponent } from './add-new-inventory-transfer/add-new-inventory-transfer.component';
import { AllApplicationsComponent } from './all-applications/all-applications.component';
import { transferUnderProcedureResolver } from '../warehouses.resolver';

export const transferUnderProcedureRoutes: Route[] = [
  {
    path: '',
    component: AllApplicationsComponent,
  },
  {
    path: 'add',
    component: AddNewInventoryTransferComponent,
  },
  {
    path: ':id',
    component: AddNewInventoryTransferComponent,
    resolve: {
      transferUnderProcedure: transferUnderProcedureResolver,
    },
  },
];
