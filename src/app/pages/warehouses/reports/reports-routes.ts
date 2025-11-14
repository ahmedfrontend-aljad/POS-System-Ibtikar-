import { Route } from '@angular/router';

export const warehousesReportsRoutes: Route[] = [
  {
    path: 'stock-inventory',
    loadComponent: () =>
      import('./stock-inventory/stock-inventory.component').then(
        (com) => com.StockInventoryComponent
      ),
  },
  {
    path: 'stock-inventory-new',
    loadComponent: () =>
      import('./stock-inventory-new/stock-inventory-new.component').then(
        (com) => com.StockInventoryNewComponent
      ),
  },
  {
    path: 'warehouse-inventory',
    loadComponent: () =>
      import('./warehouse-inventory/warehouse-inventory.component').then(
        (com) => com.WarehouseInventoryComponent
      ),
  },
  {
    path: 'items-movements/:itemUnitId',
    loadComponent: () =>
      import('./items-movements/items-movements.component').then(
        (com) => com.ItemsMovementsComponent
      ),
  },
  {
    path: 'items-movements',
    loadComponent: () =>
      import('./items-movements/items-movements.component').then(
        (com) => com.ItemsMovementsComponent
      ),
  },
];
