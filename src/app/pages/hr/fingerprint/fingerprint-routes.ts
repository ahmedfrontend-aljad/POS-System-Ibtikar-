import { Route } from '@angular/router';
import { FingerprintSettingsComponent } from './fingerprint-settings/fingerprint-settings.component';

export const fingerprintRoutes: Route[] = [
  {
    path: '',
    component: FingerprintSettingsComponent,
  },
];
