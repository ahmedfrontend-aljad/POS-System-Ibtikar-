import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormControl } from '@angular/forms';
import { NavigationCancel, NavigationEnd, Router } from '@angular/router';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { apiUrl } from '@constants/api.constant';
import {
  ACCESS_TOKEN,
  TOKEN_EXPIRE_DATE,
  USER_PROFILE
} from '@constants/general.constant';
import { NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { TranslateService } from '@ngx-translate/core';
import { LoadingService } from '@services/loading.service';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { firstValueFrom, Subscription, tap } from 'rxjs';
import { DataService } from 'src/app/shared/services/data.service';
import { HelpersService } from 'src/app/shared/services/helpers.service';
import { MenuComponent } from '../../../kt/components';
import { ILayout, LayoutType } from '../../core/configs/config';
import { LayoutService } from '../../core/layout.service';
import { HeaderMenuComponent } from './header-menu/header-menu.component';
import { NavbarComponent } from './navbar/navbar.component';

@Component({
  standalone: true,
  imports: [
    NavbarComponent,
    HeaderMenuComponent,
    InlineSVGModule,
    CommonModule,
    EbtikarSelectComponent,
  ],
  selector: 'app-header',
  templateUrl: './header.component.html',
})
export class HeaderComponent implements OnInit, OnDestroy {
  userBranches = [];
  userProfile = USER_PROFILE;
  userBranchControl = new FormControl();
  subs: Subscription[] = [];
  // Public props
  currentLayoutType: LayoutType | null;

  appHeaderDisplay: boolean;
  appHeaderDefaultFixedDesktop: boolean;
  appHeaderDefaultFixedMobile: boolean;

  appHeaderDefaultContainer: 'fixed' | 'fluid';
  headerContainerCssClass: string = '';
  appHeaderDefaultContainerClass: string = '';

  appHeaderDefaultStacked: boolean;

  // view
  appSidebarDefaultCollapseDesktopEnabled: boolean;
  appSidebarDisplay: boolean;
  appHeaderDefaultContent: string = '';
  appHeaderDefaulMenuDisplay: boolean;
  appPageTitleDisplay: boolean;

  constructor(
    private layout: LayoutService,
    private router: Router,
    private offcanvasService: NgbOffcanvas,
    private translate: TranslateService,
    private dataService: DataService,
    private loadingService: LoadingService,
    public helpers: HelpersService
  ) {
    this.routingChanges();
  }

  updateProps(config: ILayout) {
    this.appHeaderDisplay = this.layout.getProp(
      'app.header.display',
      config
    ) as boolean;
    // view
    this.appSidebarDefaultCollapseDesktopEnabled = this.layout.getProp(
      'app.sidebar.default.collapse.desktop.enabled',
      config
    ) as boolean;
    this.appSidebarDisplay = this.layout.getProp(
      'app.sidebar.display',
      config
    ) as boolean;
    this.appHeaderDefaultContent = this.layout.getProp(
      'app.header.default.content',
      config
    ) as string;
    this.appHeaderDefaulMenuDisplay = this.layout.getProp(
      'app.header.default.menu.display',
      config
    ) as boolean;
    this.appPageTitleDisplay = this.layout.getProp(
      'app.pageTitle.display',
      config
    ) as boolean;

    // body attrs and container css classes
    this.appHeaderDefaultFixedDesktop = this.layout.getProp(
      'app.header.default.fixed.desktop',
      config
    ) as boolean;
    if (this.appHeaderDefaultFixedDesktop) {
      document.body.setAttribute('data-kt-app-header-fixed', 'true');
    }

    this.appHeaderDefaultFixedMobile = this.layout.getProp(
      'app.header.default.fixed.mobile',
      config
    ) as boolean;
    if (this.appHeaderDefaultFixedMobile) {
      document.body.setAttribute('data-kt-app-header-fixed-mobile', 'true');
    }

    this.appHeaderDefaultContainer = this.layout.getProp(
      'appHeaderDefaultContainer',
      config
    ) as 'fixed' | 'fluid';
    this.headerContainerCssClass =
      this.appHeaderDefaultContainer === 'fixed'
        ? 'container-xxl'
        : 'container-fluid';

    this.appHeaderDefaultContainerClass = this.layout.getProp(
      'app.header.default.containerClass',
      config
    ) as string;
    if (this.appHeaderDefaultContainerClass) {
      this.headerContainerCssClass += ` ${this.appHeaderDefaultContainerClass}`;
    }

    this.appHeaderDefaultStacked = this.layout.getProp(
      'app.header.default.stacked',
      config
    ) as boolean;
    if (this.appHeaderDefaultStacked) {
      document.body.setAttribute('data-kt-app-header-stacked', 'true');
    }
  }

  ngOnInit(): void {
    this.userBranches = this.helpers.getItemFromLocalStorage(
      this.userProfile
    )?.UserBranchs;
    this.userBranchControl.setValue(
      +this.helpers.getItemFromLocalStorage(this.userProfile)?.BranchId
    );
    this.subs.push(
      this.layout.layoutConfigSubject
        .asObservable()
        .subscribe((config: ILayout) => {
          this.updateProps(config);
        })
    );
    this.subs.push(
      this.layout.currentLayoutTypeSubject
        .asObservable()
        .subscribe((layout) => {
          this.currentLayoutType = layout;
        })
    );
  }

  routingChanges() {
    this.subs.push(
      this.router.events.subscribe((event) => {
        if (
          event instanceof NavigationEnd ||
          event instanceof NavigationCancel
        ) {
          MenuComponent.reinitialization();
        }
      })
    );
  }

  changeUserBranch(ev: any): void {
    console.log(ev);
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .get(
          `${apiUrl}/Dashboard/UpdateUserBranch?branchId=${ev?.UserBranchId}`
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.helpers.setItemToLocalStorage(USER_PROFILE, res.Obj);
              this.helpers.setItemToLocalStorage(
                ACCESS_TOKEN,
                res.Obj.AccessToken
              );
              this.helpers.setItemToLocalStorage(
                TOKEN_EXPIRE_DATE,
                Date.now() + 43200_000
              );
              setTimeout(() => {
                this.helpers.removeItemFromLocalStorage(USER_PROFILE);
                this.helpers.removeItemFromLocalStorage(ACCESS_TOKEN);
                this.helpers.removeItemFromLocalStorage(TOKEN_EXPIRE_DATE);
        const store = this.helpers.getItemFromLocalStorage("StoreCompany");
          this.router.navigateByUrl(store ? '/auth/signin' : '/auth');
              }, 43200_000);
              window.location.reload();
            }
          })
        )
    );
  }

  ngOnDestroy() {
    this.subs.forEach((sub) => sub.unsubscribe());
  }
}
