import { Route } from '@angular/router';
import { ItemsCollectionsListComponent } from './items-collections-list/items-collections-list.component';
import { AddItemCollectionComponent } from './add-item-collection/add-item-collection.component';
import {
  itemCollectionListResolver,
  itemCollectionResolver,
} from '../warehouses.resolver';

export const itemsCollectionsRoutes: Route[] = [
  {
    path: '',
    component: ItemsCollectionsListComponent,
    resolve: { itemCollectionList: itemCollectionListResolver },
  },
  {
    path: 'add',
    component: AddItemCollectionComponent,
  },
  {
    path: ':docNo/:branchId',
    component: AddItemCollectionComponent,
    resolve: {
      itemCollection: itemCollectionResolver,
    },
  },
];
