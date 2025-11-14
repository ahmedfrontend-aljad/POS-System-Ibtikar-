import { Route } from '@angular/router';
import { VouchersSettingsComponent } from './vouchers-settings/vouchers-settings.component';
import { AddVoucherSettingComponent } from './add-voucher-setting/add-voucher-setting.component';
import {
  screenSettingByIdResolver,
  vouchersSettingsResolver,
} from '../basic-data.resolver';

export const vouchersSettingsRoutes: Route[] = [
  {
    path: '',
    component: VouchersSettingsComponent,
    resolve: {
      vouchersSettings: vouchersSettingsResolver,
    },
  },
  {
    path: 'add',
    component: AddVoucherSettingComponent,
  },
  {
    path: ':id',
    component: AddVoucherSettingComponent,
    resolve: {
      voucherSetting: screenSettingByIdResolver,
    },
  },
];
