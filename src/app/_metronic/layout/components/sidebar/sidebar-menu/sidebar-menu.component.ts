import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { HelpersService } from '@services/helpers.service';
import { LayoutType } from '../../../core/configs/config';
import { LayoutInitService } from '../../../core/layout-init.service';
import { LayoutService } from '../../../core/layout.service';

@Component({
  standalone: true,
  imports: [RouterModule, CommonModule, TranslateModule],
  selector: 'app-sidebar-menu',
  templateUrl: './sidebar-menu.component.html',
  styleUrls: ['./sidebar-menu.component.scss'],
})
export class SidebarMenuComponent {
  navItems: any = [
    {
      name: 'dashboard',
      route: '/home',
      icon: 'fa-chart-gantt',
      showPage: true,
    },
    {
      name: 'sales',
      icon: 'fa-basket-shopping',
      showPage: true,
      children: [
        {
          title: 'salesInvoice',
          route: '/sales-invoice',
          showPage: true,
        },

        {
          title: 'pos',
          route: '/pos',
          showPage: true,
        },
      ],
    },
  ];

  constructor(
    private layoutInit: LayoutInitService,
    public layout: LayoutService,
    public helpers: HelpersService
  ) {}

  setBaseLayoutType(layoutType: LayoutType) {
    this.layoutInit.setBaseLayoutType(layoutType);
  }
}
