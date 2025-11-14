import { Route } from '@angular/router';
import {
  newClientResolver,
  newClientsResolver,
} from '../clients-services.resolver';
import { AddNewClientComponent } from './add-new-client/add-new-client.component';
import { NewClientsListComponent } from './new-clients-list/new-clients-list.component';

export const newClientsRoutes: Route[] = [
  {
    path: '',
    component: NewClientsListComponent,
    resolve: {
      newClients: newClientsResolver,
    },
  },
  {
    path: 'add',
    component: AddNewClientComponent,
  },
  {
    path: ':id',
    component: AddNewClientComponent,
    resolve: {
      newClient: newClientResolver,
    },
  },
];
