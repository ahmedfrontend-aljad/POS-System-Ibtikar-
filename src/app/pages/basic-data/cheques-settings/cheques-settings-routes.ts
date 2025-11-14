import { Route } from '@angular/router';
import {
  chequesSettingsResolver,
  screenSettingByIdResolver,
} from '../basic-data.resolver';
import { chequesSettingsComponent } from './cheques-settings/cheques-settings.component';
import { AddChequeSettingComponent } from './add-cheque-setting/add-cheque-setting.component';

export const chequesSettingsRoutes: Route[] = [
  {
    path: '',
    component: chequesSettingsComponent,
    resolve: {
      chequesSettings: chequesSettingsResolver,
    },
  },
  {
    path: 'add',
    component: AddChequeSettingComponent,
  },
  {
    path: ':id',
    component: AddChequeSettingComponent,
    resolve: {
      chequeSetting: screenSettingByIdResolver,
    },
  },
];
