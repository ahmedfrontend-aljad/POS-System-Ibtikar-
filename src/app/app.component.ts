import { DOCUMENT } from '@angular/common';
import { Component, HostListener, Inject, OnInit, inject } from '@angular/core';
import { LangChangeEvent, TranslateService } from '@ngx-translate/core';
import {
  ACCESS_TOKEN,
  EBTIKARLANG,
  TOKEN_EXPIRE_DATE,
  USER_PROFILE,
} from './shared/constants/general.constant';
import { HelpersService } from './shared/services/helpers.service';
import { ThemeModeService } from './_metronic/partials/layout/theme-mode-switcher/theme-mode.service';
import { firstValueFrom, tap } from 'rxjs';
import { apiUrl } from '@constants/api.constant';
import { DataService } from '@services/data.service';
import { ToastsContainerComponent } from './shared/components/toasts-container/toasts-container.component';
import { LoadingBarModule } from '@ngx-loading-bar/core';
import { LoadingBarRouterModule } from '@ngx-loading-bar/router';
import { NgxSpinnerModule } from 'ngx-spinner';
import { Router } from '@angular/router';

@Component({
  // tslint:disable-next-line:component-selector
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'body[root]',
  standalone: true,
  imports: [
    ToastsContainerComponent,
    LoadingBarModule,
    LoadingBarRouterModule,
    NgxSpinnerModule,
],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
})
export class AppComponent implements OnInit {
  constructor(
    private modeService: ThemeModeService,
    @Inject(DOCUMENT) document: Document,
    private translate: TranslateService,
    public helpers: HelpersService,
    private router: Router
  ) {
    translate.setDefaultLang('ar');
    if (this.helpers.checkItemFromLocalStorage(EBTIKARLANG)) {
      const storedLang = this.helpers.getItemFromLocalStorage(EBTIKARLANG);
      this.translate.use(storedLang);
    } else {
      this.translate.use('ar');
    }

    this.translate.onLangChange.subscribe((ev: LangChangeEvent) => {
      this.helpers.setItemToLocalStorage(EBTIKARLANG, ev.lang);
      if (ev.lang === 'ar') {
        document.body.setAttribute('dir', 'rtl');
      } else {
        document.body.setAttribute('dir', 'ltr');
      }
    });
  }
  dataService = inject(DataService);

  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent) {
    if (
      this.helpers.getItemFromLocalStorage(USER_PROFILE)?.UserName ===
      'AbtkarAdmin'
    ) {
      if (event.ctrlKey && event.key.toLowerCase() === 'e') {
        event.preventDefault();
        this.router.navigate(['/employee-card']);
      }
      if (event.ctrlKey && event.key.toLowerCase() === 'p') {
        event.preventDefault();
        this.router.navigate(['/permissions']);
      }
    }
    if (
      this.helpers.getItemFromLocalStorage(USER_PROFILE)?.UserName ===
        'Admin' ||
      this.helpers.getItemFromLocalStorage(USER_PROFILE)?.UserName ===
        'AbtkarAdmin'
    ) {
      if (event.ctrlKey && event.key.toLowerCase() === 'h') {
        event.preventDefault();
        this.router.navigate(['/transactions-log']);
      }
    }
    if (
      this.helpers.getItemFromLocalStorage(USER_PROFILE)?.UserName ===
      'AbtkarAdmin'
    ) {
      if (event.ctrlKey && event.key.toLowerCase() === 'i') {
        event.preventDefault();
        this.router.navigate(['/check-invoices']);
      }
    }
  }

  ngOnInit() {
    this.modeService.init();
    if (this.helpers.checkItemFromLocalStorage(ACCESS_TOKEN)) {
      this.checkRoundToTwoNumbers();
    }
    if (this.helpers.checkItemFromLocalStorage(TOKEN_EXPIRE_DATE)) {
      if (
        Date.now() > this.helpers.getItemFromLocalStorage(TOKEN_EXPIRE_DATE)
      ) {
        this.helpers.removeItemFromLocalStorage(USER_PROFILE);
        this.helpers.removeItemFromLocalStorage(ACCESS_TOKEN);
        this.helpers.removeItemFromLocalStorage(TOKEN_EXPIRE_DATE);
        const store = this.helpers.getItemFromLocalStorage("StoreCompany");
        this.router.navigateByUrl(store ? '/auth/signin' : '/auth');
      } else {
        setTimeout(() => {
          this.helpers.removeItemFromLocalStorage(USER_PROFILE);
          this.helpers.removeItemFromLocalStorage(ACCESS_TOKEN);
          this.helpers.removeItemFromLocalStorage(TOKEN_EXPIRE_DATE);
          const store = this.helpers.getItemFromLocalStorage("StoreCompany");
          this.router.navigateByUrl(store ? '/auth/signin' : '/auth');
        }, this.helpers.getItemFromLocalStorage(TOKEN_EXPIRE_DATE) - Date.now());
      }
    }
  }

  checkRoundToTwoNumbers(): void {
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPos_SalesSettings/GetSalesSettings`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.helpers.salesSettings.set(res.Obj);
            }
          })
        )
    );
  }
}
