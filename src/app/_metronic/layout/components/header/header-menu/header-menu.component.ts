import { Component, inject } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { LayoutType } from '../../../core/configs/config';
import { LayoutInitService } from '../../../core/layout-init.service';
import { LayoutService } from '../../../core/layout.service';
import { TranslateModule } from '@ngx-translate/core';
import { CommonModule } from '@angular/common';

@Component({
  standalone: true,
  imports: [TranslateModule, RouterModule, CommonModule],
  selector: 'app-header-menu',
  templateUrl: './header-menu.component.html',
  styleUrls: ['./header-menu.component.scss'],
})
export class HeaderMenuComponent {
  router = inject(Router);
  layout = inject(LayoutService);
  layoutInit = inject(LayoutInitService);

  accessRapidMenu: any[] = [
    {
      title: 'sales',
      icon: 'fa-receipt',
      menu: [
        {
          title: 'offerPrice',
          route: '/offer-price',
        },
        {
          title: 'salesInvoice',
          route: '/sales-invoice',
        },
        {
          title: 'salesReturn',
          route: 'sales-return',
        },
      ],
    },
    {
      title: 'purchases',
      icon: 'fa-file-lines',
      menu: [
        {
          title: 'purchaseOrder',
          route: '/purchase-order',
        },
        {
          title: 'purchasesInvoice',
          route: '/purchase-invoice',
        },
        {
          title: 'purchasesReturn',
          route: '/purchase-return',
        },
      ],
    },
    {
      title: 'accounts',
      icon: 'fa-tag',
      menu: [
        {
          title: 'receiptVouchers',
          route: '/receipt-vouchers',
        },
        {
          title: 'paymentVouchers',
          route: '/payment-vouchers',
        },
        {
          title: 'manualRestrictions',
          route: '/manual-restrictions',
        },
      ],
    },
    {
      title: 'reports',
      menu: [
        {
          title: 'dailyMovements',
          route: '/daily-movements',
        },
        {
          title: 'ledger',
          route: '/ledger',
        },
        {
          title: 'trialBalance',
          route: '/trial-balance',
        },
      ],
    },
  ];

  calculateMenuItemCssClass(url: string): string {
    return checkIsActive(this.router.url, url) ? 'active' : '';
  }

  setBaseLayoutType(layoutType: LayoutType) {
    this.layoutInit.setBaseLayoutType(layoutType);
  }

  setToolbar(
    toolbarLayout: 'classic' | 'accounting' | 'extended' | 'reports' | 'saas'
  ) {
    const currentConfig = { ...this.layout.layoutConfigSubject.value };
    if (currentConfig && currentConfig.app && currentConfig.app.toolbar) {
      currentConfig.app.toolbar.layout = toolbarLayout;
      this.layout.saveBaseConfig(currentConfig);
    }
  }
}

const getCurrentUrl = (pathname: string): string => {
  return pathname.split(/[?#]/)[0];
};

const checkIsActive = (pathname: string, url: string) => {
  const current = getCurrentUrl(pathname);
  if (!current || !url) {
    return false;
  }

  if (current === url) {
    return true;
  }

  if (current.indexOf(url) > -1) {
    return true;
  }

  return false;
};
