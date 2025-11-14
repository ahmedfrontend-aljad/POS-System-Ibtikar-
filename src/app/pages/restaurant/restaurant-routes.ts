import { Route } from '@angular/router';
import { AddSectionsComponent } from './sections/add-sections/add-sections.component';
import { SectionsListComponent } from './sections/sections-list/sections-list.component';
import { sectionsResolver, tablesResolver } from './restaurant-resolver';
import { AddTablesComponent } from './tables/add-tables/add-tables.component';
import { TablesListComponent } from './tables/tables-list/tables-list.component';
import { RestaurantDashboardComponent } from './restaurant-dashboard/restaurant-dashboard.component';
import { PrinterSettingsComponent } from './Printer-settings/printer-settings.component';
import { DriversComponent } from './drivers/drivers.component';
import { DriversListComponent } from './drivers/drivers-list/drivers-list.component';
import { BanquetDeliveryComponent } from './banquet-delivery/banquet-delivery.component';
import { DriverInvoicesReportComponent } from './driver-invoices-report/driver-invoices-report.component';

export const restaurantRoutes: Route[] = [
  {
    path: 'sections',
    component: AddSectionsComponent,
  },
  {
    path: 'sections/list',
    component: SectionsListComponent,
    resolve: {
      sectionsList: sectionsResolver,
    },
  },
  {
    path: 'tables',
    component: AddTablesComponent,
  },
  {
    path: 'tables/list',
    component: TablesListComponent,
    resolve: {
      tableList: tablesResolver,
    },
  },
  {
    path: 'dashboard',
    component: RestaurantDashboardComponent,
  },
  {
    path: 'settings',
    component: PrinterSettingsComponent,
  },
  {
    path: 'banquet-delivery',
    component: BanquetDeliveryComponent,
  },
  {
    path: 'drivers-report',
    component: DriverInvoicesReportComponent,
  },
];
