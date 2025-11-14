import { Route } from '@angular/router';
import { ItemsListComponent } from './items-list/items-list.component';
import { AddItemComponent } from './add-item/add-item.component';
import { itemResolver, itemsListResolver } from '../warehouses.resolver';

export const itemsRoutes: Route[] = [
  {
    path: '',
    component: ItemsListComponent,
    resolve: {
      items: itemsListResolver,
    },
  },
  {
    path: 'add',
    component: AddItemComponent,
  },
  {
    path: ':id',
    component: AddItemComponent,
    resolve: {
      item: itemResolver,
    },
  },
];
