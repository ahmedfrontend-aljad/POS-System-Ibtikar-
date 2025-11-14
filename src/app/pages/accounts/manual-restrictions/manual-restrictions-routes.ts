import { Route } from '@angular/router';
import { ManualRestrictionsListComponent } from './manual-restrictions-list/manual-restrictions-list.component';
import { AddNewManualRestrictionComponent } from './add-new-manual-restriction/add-new-manual-restriction.component';
import {
  manualRestrictionResolver,
  manualRestrictionsListResolver,
} from '../accounts.resolver';

export const manualRestrictionRoutes: Route[] = [
  {
    path: '',
    component: ManualRestrictionsListComponent,
    resolve: {
      manualRestrictions: manualRestrictionsListResolver,
    },
  },
  {
    path: 'add',
    component: AddNewManualRestrictionComponent,
  },
  {
    path: ':docNo/:branchId/:docType',
    component: AddNewManualRestrictionComponent,
    resolve: {
      manualRestriction: manualRestrictionResolver,
    },
  },
];
