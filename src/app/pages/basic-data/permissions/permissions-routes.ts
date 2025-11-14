import { Route } from '@angular/router';
import { PermissionsListComponent } from './permissions-list/permissions-list.component';
import {
  permissionsListResolver,
  roleGroupByIdResolver,
} from '../basic-data.resolver';
import { AddRoleGroupComponent } from './add-role-group/add-role-group.component';

export const permissionsRoutes: Route[] = [
  {
    path: '',
    component: PermissionsListComponent,
    resolve: {
      permissions: permissionsListResolver,
    },
  },
  {
    path: 'add',
    component: AddRoleGroupComponent,
    resolve: {
      permissions: permissionsListResolver,
    },
  },
  {
    path: ':id',
    component: AddRoleGroupComponent,
    resolve: {
      roleGroup: roleGroupByIdResolver,
    },
  },
];
