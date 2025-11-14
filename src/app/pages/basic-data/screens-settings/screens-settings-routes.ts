import { Route } from '@angular/router';
import { ScreensSettingsComponent } from './screens-settings/screens-settings.component';
import { AddScreenSettingComponent } from './add-screen-setting/add-screen-setting.component';
import {
  screenSettingByIdResolver,
  screensSettingsResolver,
} from '../basic-data.resolver';

export const screensSettingsRoutes: Route[] = [
  {
    path: '',
    component: ScreensSettingsComponent,
    resolve: {
      screensSettings: screensSettingsResolver,
    },
  },
  {
    path: 'add',
    component: AddScreenSettingComponent,
  },
  {
    path: ':id',
    component: AddScreenSettingComponent,
    resolve: {
      screenSetting: screenSettingByIdResolver,
    },
  },
];
