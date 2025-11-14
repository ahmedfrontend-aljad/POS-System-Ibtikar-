import { Route } from '@angular/router';
import { AccountsGuideComponent } from './accounts-guide/accounts-guide.component';
import { AddGuideComponent } from './add-guide/add-guide.component';
import {
  accountsGuideListResolver,
  accountsGuideResolver,
} from '../accounts.resolver';

export const accountsGuideRoutes: Route[] = [
  {
    path: '',
    component: AccountsGuideComponent,
    resolve: {
      accountsGuide: accountsGuideListResolver,
    },
  },
  {
    path: 'add',
    component: AddGuideComponent,
  },
  {
    path: ':code',
    component: AddGuideComponent,
    resolve: {
      accountGuide: accountsGuideResolver,
    },
  },
];
