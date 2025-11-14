import { Route } from '@angular/router';
import {
  clientMeetingResolver,
  clientsMeetingResolver,
} from '../clients-services.resolver';
import { AddClientMeetingsComponent } from './add-client-meetings/add-client-meetings.component';
import { ClientMeetingsListComponent } from './client-meetings-list/client-meetings-list.component';

export const clientsMeetingsRoutes: Route[] = [
  {
    path: '',
    component: ClientMeetingsListComponent,
    resolve: {
      clientsMeetings: clientsMeetingResolver,
    },
  },
  {
    path: 'add',
    component: AddClientMeetingsComponent,
  },
  {
    path: ':id',
    component: AddClientMeetingsComponent,
    resolve: {
      clientMeeting: clientMeetingResolver,
    },
  },
];
