import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { ACCESS_TOKEN, ZATCA_Token } from '@constants/general.constant';
import { HelpersService } from '@services/helpers.service';

export const AuthGuard: CanActivateFn = () => {
  let helpers = inject(HelpersService);
  let router = inject(Router);
  const token = helpers.getItemFromLocalStorage(ACCESS_TOKEN);
  const store = helpers.getItemFromLocalStorage("StoreCompany");
  if (!token) {
    return router.parseUrl(store ? '/auth/signin' : '/auth');
  }
  return true;
};

export const ZatcaAuthGuard: CanActivateFn = () => {
  let helpers = inject(HelpersService);
  let router = inject(Router);
  const ZatcaToken = helpers.getItemFromLocalStorage(ZATCA_Token);
  return !ZatcaToken ? router.navigate(['/zakat-authority-login']) : true;
};
