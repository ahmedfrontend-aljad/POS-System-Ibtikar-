import { Route } from '@angular/router';
import { clientCallsResolver } from '../clients-services.resolver';
import { ClientsCallsListComponent } from './clients-calls-list/clients-calls-list.component';
import { AddClientsCallsComponent } from './add-clients-calls/add-clients-calls.component';

export const clientsMeetingsRoutes: Route[] = [
  {
    path: '',
    component: ClientsCallsListComponent,
    resolve: {
      clientsCalls: clientCallsResolver,
    },
  },
  {
    path: 'add',
    component: AddClientsCallsComponent,
  },
  {
    path: ':id',
    component: AddClientsCallsComponent,
  },
];
