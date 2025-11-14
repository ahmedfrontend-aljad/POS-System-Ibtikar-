import { Route } from '@angular/router';
import { AddClientComponent } from './add-client/add-client.component';
import { clientResolver, clientsListResolver } from '../clients.resolver';
import { ClientsListComponent } from './clients-list/clients-list.component';

export const clientsRoutes: Route[] = [
  {
    path: '',
    component: ClientsListComponent,
    resolve: {
      clients: clientsListResolver,
    },
  },
  {
    path: 'add',
    component: AddClientComponent,
  },
  {
    path: ':id',
    component: AddClientComponent,
    resolve: {
      client: clientResolver,
    },
  },
];
