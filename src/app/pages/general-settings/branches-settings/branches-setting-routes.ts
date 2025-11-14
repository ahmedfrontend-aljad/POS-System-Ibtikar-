import { Route } from '@angular/router';
import { AddBranchSettingComponent } from './add-branch-setting/add-branch-setting.component';
import { BranchesSettingsListComponent } from './branches-settings-list/branches-settings-list.component';
import {
  branchSettingResolver,
  branchesSettingsResolver,
} from '../general-settings.resolver';

export const branchesSettingsRoutes: Route[] = [
  {
    path: '',
    component: BranchesSettingsListComponent,
    resolve: {
      branchesSettings: branchesSettingsResolver,
    },
  },

  {
    path: 'add',
    component: AddBranchSettingComponent,
  },
  {
    path: ':id',
    component: AddBranchSettingComponent,
    resolve: {
      branchSetting: branchSettingResolver,
    },
  },
];
