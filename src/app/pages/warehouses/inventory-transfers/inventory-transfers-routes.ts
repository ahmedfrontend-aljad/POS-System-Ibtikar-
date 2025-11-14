import { Route } from '@angular/router';
import { InventoryTransfersComponent } from './inventory-transfers/inventory-transfers.component';
import { AddNewInventoryTransferComponent } from '../transfers-under-procedure/add-new-inventory-transfer/add-new-inventory-transfer.component';
import {
  approvedTransferResolver,
  inventoryTransfersResolver,
} from '../warehouses.resolver';

export const inventoryTransfersRoutes: Route[] = [
  {
    path: '',
    component: InventoryTransfersComponent,
    resolve: {
      inventoryTransfers: inventoryTransfersResolver,
    },
  },
  {
    path: 'view-transfer/:id',
    component: AddNewInventoryTransferComponent,
    resolve: {
      transferUnderProcedure: approvedTransferResolver,
    },
  },
  {
    path: 'edit-transfer/:id',
    component: AddNewInventoryTransferComponent,
    resolve: {
      transferUnderProcedure: approvedTransferResolver,
    },
  },
  // {
  //   path: ':docNo/:branchId',
  //   component: AddNewInventoryTransferComponent,
  //   resolve: {
  //     transferUnderProcedure: approvedTransferResolver,
  //   },
  // },
];
