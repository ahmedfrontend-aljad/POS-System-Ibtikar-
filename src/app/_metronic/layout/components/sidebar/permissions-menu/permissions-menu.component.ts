import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { RouterModule } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { LayoutType } from '../../../core/configs/config';
import { HelpersService } from '@services/helpers.service';
import { LayoutService } from '../../../core/layout.service';
import { LayoutInitService } from '../../../core/layout-init.service';
import { firstValueFrom, tap } from 'rxjs';
import { DataService } from '@services/data.service';
import { apiUrl } from '@constants/api.constant';
import { USER_PROFILE } from '@constants/general.constant';

@Component({
  selector: 'app-permissions-menu',
  templateUrl: './permissions-menu.component.html',
  styleUrls: ['./permissions-menu.component.scss'],
  standalone: true,
  imports: [RouterModule, CommonModule, TranslateModule],
})
export class PermissionsMenuComponent implements OnInit {
  navItems: any[] = [];
  routeItems = [
    {
      title: 'dashboard',
      route: '/home',
    },
    {
      title: 'treasury',
      route: '/treasuries',
    },
    {
      title: 'costCenter',
      route: '/cost-centers',
    },
    {
      title: 'accountsGuide',
      route: '/accounts-guide',
    },
    {
      title: 'accountingAnalysis',
      route: '/accounting-analysis',
    },
    {
      title: 'initGl',
      route: '/initGl',
    },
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
    {
      title: 'receivedCheques',
      route: '/received-cheques',
    },
    {
      title: 'exchangeCheques',
      route: '/exchange-cheques',
    },
    {
      title: 'notifyDebit',
      route: '/notify-debit',
    },
    {
      title: 'ledger',
      route: '/ledger',
    },
    {
      title: 'trialBalance',
      route: '/trial-balance',
    },
    {
      title: 'incomelist',
      route: '/income-list',
    },
    //test here names
    {
      title: 'offerPrice',
      route: '/offer-price',
    },
    {
      title: 'assetsGroups',
      route: '/asset-groups',
    },
    {
      title: 'assetItem',
      route: '/asset-item',
    },
    {
      title: 'salesInvoice',
      route: '/sales-invoice',
    },
    {
      title: 'pos',
      route: '/pos',
    },
    {
      title: 'salesReturn',
      route: '/sales-return',
    },
    {
      title: 'pricingPolicy',
      route: '/pricing-policy',
    },
    {
      title: 'pricingPolicyLists',
      route: '/pricing-policy-lists',
    },
    {
      title: 'productsOffers',
      route: '/products-offers',
    },
    {
      title: 'salesSettings',
      route: '/sales-settings',
    },
    {
      title: 'saleOrder',
      route: '/saleOrder',
    },
    {
      title: 'branchesFollowUp',
      route: '/branches-follow-up',
    },
    {
      title: 'branchSettings',
      route: 'branches-settings',
    },
    {
      title: 'scaleEntries',
      route: 'scale-list',
    },
    {
      title: 'shiftsReport',
      route: '/shifts-report',
    },
    {
      title: 'itemsProfitabilityReport',
      route: '/items-profitability-report',
    },
    {
      title: 'bankAccounts',
      route: '/bankAccounts',
    },
     {
          title: 'units',
          route: '/units',
        },
    // {
    //   title: 'salesDetailsReport',
    //   route: '/sales-details-report',
    // },
    {
      title: 'salesAndReturnDetailsReport',
      route: '/sales-and-return-details-report',
    },
    {
      title: 'salesAndReturnDetailsItemsReport',
      route: '/sales-and-return-items-report',
    },

    // {
    //   title: 'salesStatistics',
    //   route: '/sales-statistics',
    // },

    {
      title: 'client',
      route: '/clients',
    },
    {
      title: 'clientsGroups',
      route: '/clients-groups',
    },
    {
      title: 'customersAccountStatement',
      route: '/customer-account-statement',
    },
    {
      title: 'customersAgingStatement',
      route: '/customer-aging-statement',
    },
    {
      title: 'clientAgingStatement',
      route: '/customer-aging-statement',
      showPage: true,
      // permission: 'SaleInvoice',
    },
    {
      title: 'clientReport',
      route: '/customer-report',
      showPage: true,
      // permission: 'SaleInvoice',
    },

    {
      title: 'transfersUnderProcedure',
      route: '/transfers-under-procedure',
    },
    {
      title: 'inventoryTransfers',
      route: '/inventory-transfers',
    },
    {
      title: 'itemGroups',
      route: '/item-groups',
    },
    {
      title: 'items',
      route: '/items',
    },
    {
      title: 'printItemsBarcode',
      route: '/print-items-barcode',
    },
    {
      title: 'printItemsGroupBarcode',
      route: '/print-items-group-barcode',
    },
    {
      title: 'itemsOpeningBalances',
      route: '/items-opening-balances',
    },
    {
      title: 'stores',
      route: '/stores',
    },
    {
      title: 'spendOrder',
      route: '/spend-order',
    },
    {
      title: 'receiveOrder',
      route: '/receive-order',
    },
    // {
    //   title: 'stockInventory',
    //   route: '/stock-inventory',
    // },
    {
      title: this.helpers.getStockReportName(),
      route: '/units-stock-inventory',
    },
    {
      title: 'stockTaking',
      route: '/stock-inventory-new',
    },
    // {
    //   title: 'warehouseInventory',
    //   route: '/warehouse-inventory',
    // },
    {
      title: 'itemsMovements',
      route: '/items-movements',
    },
    {
      title: 'purchaseOrder',
      route: '/purchase-order',
    },
    {
      title: 'purchaseInvoice',
      route: '/purchase-invoice',
    },
    {
      title: 'purchaseReturn',
      route: '/purchase-return',
    },
    // {
    //   title: 'purchasesDetailsReport',
    //   route: '/purchases-details-report',
    // },
    {
      title: 'purchasesAndReturnDetailsReport',
      route: '/purchases-and-return-details-report',
    },
    {
      title: 'supplier',
      route: '/suppliers',
    },
    {
      title: 'suppliersGroups',
      route: '/suppliers-groups',
    },
    {
      title: 'supplierAccountStatement',
      route: '/supplier-account-statement',
    },
    {
      title: 'project',
      route: '/projects',
    },
    {
      title: 'extracts',
      route: '/extracts',
    },
    {
      title: 'manufactoringmodel',
      route: 'manufactoring/model',
    },
    {
      title: 'manufactoringPoduct',
      route: 'manufactoring/product',
    },
    {
      title: 'sections',
      route: 'restaurant/sections/list',
    },
    {
      title: 'tables',
      route: 'restaurant/tables/list',
    },
    {
      title: 'restaurantsdashboard',
      route: 'restaurant/dashboard',
    },
    {
      title: 'drivers',
      route: 'restaurant/drivers',
    },
    {
      title: 'banquetDelivery',
      route: 'restaurant/banquet-delivery',
    },
    {
      title: 'driversReport',
      route: 'restaurant/drivers-report',
    },
    {
      title: 'cities',
      route: '/cities',
    },
    {
      title: 'countries',
      route: '/countries',
    },
    {
      title: 'nationalities',
      route: '/nationalities',
    },
    {
      title: 'hospitals',
      route: '/hospitals',
    },
    {
      title: 'exchanges',
      route: '/exchanges',
    },
    {
      title: 'specialties',
      route: '/specialties',
    },
    {
      title: 'documentTypes',
      route: '/document-types',
    },
    {
      title: 'loans',
      route: '/loans',
    },
    {
      title: 'workCard',
      route: '/work-card',
    },
    {
      title: 'holidaysTypes',
      route: '/holidays-types',
    },
    {
      title: 'employeeCard',
      route: '/employee-card',
    },
    {
      title: 'employeeContract',
      route: '/employee-contract',
      showPage: this.helpers.checkIfAdmin(),
    },
    {
      title: 'fingerprint',
      route: '/fingerprint',
    },
    {
      title: 'payroll',
      route: 'payroll/payroll',
    },
    {
      title: 'payrollDisbursement',
      route: 'payroll/payrollDisbursement',
    },
    {
      title: 'examinationsList',
      route: '/examinations',
    },
    {
      title: 'examinationsReports',
      route: '/examinations-reports',
    },
    {
      title: 'financialSettings',
      route: '/financial-settings',
    },
    {
      title: 'buildings',
      route: '/buildings',
    },
    {
      title: 'floors',
      route: '/floors',
    },
    {
      title: 'rooms',
      route: '/rooms',
    },
    {
      title: 'rentUnits',
      route: '/rent-units',
    },
    {
      title: 'addcontract',
      route: '/add-contract',
    },
    {
      title: 'rentUnitsReport',
      route: '/rent-units-report',
    },
    {
      title: 'permissions',
      route: '/permissions',
    },
    {
      title: 'screensSettings',
      route: '/screens-settings',
    },
    {
      title: 'vouchersSettings',
      route: '/vouchers-settings',
    },
    {
      title: 'chequesSettings',
      route: '/cheques-settings',
    },
    {
      title: 'banks',
      route: '/banks',
    },
    {
      title: 'notesClassifications',
      route: '/notes-classifications',
    },
    {
      title: 'zakatAuthorityLogin',
      route: '/zakat-authority-login',
    },
    {
      title: 'guideInformation',
      route: '/guide-information',
    },
    {
      title: 'companySettings',
      route: '/company-settings',
    },
    {
      title: 'currencies',
      route: '/currencies',
    },
    {
      title: 'exchangeRates',
      route: '/exchangeRates',
    },
    {
      title: 'shifts',
      route: '/shifts',
    },
    {
      title: 'shiftReports',
      route: '/shifts-report',
    },
    {
      title: 'customerIndebtedness',
      route: '/customer-indebtedness',
    },
    {
      title: 'couponAnalysis',
      route: '/coupon-analysis',
      showPage: true,
      // permission: 'SaleInvoice',
    },
    {
      title: 'treasuriesReports',
      route: '/shift-reports',
    },
    {
      title: 'treasuryStatement',
      route: '/treasury-statement',
    },
    {
      title: 'bankStatement',
      route: '/bank-statement',
    },
    {
      title: 'dailyMovements',
      route: '/daily-movements',
    },
    {
      title: 'taxReport',
      route: '/tax-report',
    },
    {
      title: 'navigationPort',
      route: '/ports',
    },
    {
      title: 'shippingAgency',
      route: '/shipping-agency',
    },
    {
      title: 'shipments',
      route: '/shipments',
    },
    {
      title: 'printerSettings',
      route: 'restaurant/settings',
    },
    // {
    //   title: 'costCenterReport',
    //   route: '/cost-center-report',
    // },
    {
      title: 'insuranceCompanies',
      route: '/insurance-companies',
    },
    {
      title: 'generalBudget',
      route: '/balance-sheet',
    },
    {
      title: 'stockAdjustment',
      route: '/stock-adjustment',
    },
    {
      title: 'itemsCollections',
      route: '/items-collections',
    },
 {
      title: 'units',
      route: '/units',
    },
    
    {
      title: 'customerAndSupplierAccountStatement',
      route: '/customer-and-supplier-account-statement',
    },
    {
      title: 'notificationsTypes',
      route: 'notifications-types',
    },
    {
      title: 'proceduresTypes',
      route: 'procedures-types',
    },
    {
      title: 'cars',
      route: 'cars',
    },
    {
      title: 'drivers',
      route: 'driversRentCar',
    },
    {
      title: 'rentCars',
      route: 'rentcars',
    },
    {
      title: 'simpleRentCars',
      route: 'simpleRentCars',
    },
     {
      title: 'carTypes',
      route: 'carTypes',
    },
      {
      title: 'carModels',
      route: 'carModels',
    },
    {
      title: 'salesAndReturnDetailsSupervisorsReport',
      route: 'sales-and-return-details-supervisors',
    },
    {
      title: 'roomsReport',
      route: '/roomsReport',
    },
    {
      title: 'beds',
      route: '/beds',
    },
    {
      title: 'rentBeds',
      route: '/rentBeds',
    },
    {
      title: 'rentCarsReport',
      route: 'rentCarsReport',
    },
    {
      title: 'carsTransport',
      route: '/carsTransport',
    },
    {
      title: 'driversTransport',
      route: 'driversTransport',
    },
    {
      title: 'spendOrderTransport',
      route: '/spendOrderTransport',
    },
    {
      title: 'receiveOrderTransport',
      route: 'receiveOrderTransport',
    },
    {
      title: 'spendTransportOrderReport',
      route: 'spendTransportOrder',
    },
    {
      title: 'taxReturnReport',
      route: '/taxReturnReport',
    },
    {
      title: 'assetsReport',
      route: '/assetsReport',
    },
  ];
  menuIcons: any[] = [
    {
      title: 'dashboard',
      icon: 'fa-chart-gantt',
    },
    {
      title: 'accounts',
      icon: 'fa-tag',
    },
    {
      title: 'sales',
      icon: 'fa-basket-shopping',
    },
    {
      title: 'clients',
      icon: 'fa-users-line',
    },
    {
      title: 'warehouses',
      icon: 'fa-warehouse',
    },
    {
      title: 'purchases',
      icon: 'fa-bag-shopping',
    },
    {
      title: 'suppliers',
      icon: 'fa-truck-field-un',
    },
    {
      title: 'projects',
      icon: 'fa-hard-hat',
    },
    { title: 'manufactoring', icon: 'fa-hard-hat' },
    {
      title: 'restaurants',
      icon: 'fa-hard-hat',
    },
    {
      title: 'assets',
      icon: 'fa-users-line',
    },
    {
      title: 'crm',
      icon: 'fa-headset',
    },
    {
      title: 'hr',
      icon: 'fa-handshake',
    },
    {
      title: 'Rentcars',
      icon: 'fa-car',
    },
    {
      title: 'Transport',
      icon: 'fa-truck',
    },
    {
      title: 'examinations',
      icon: 'fa-stethoscope',
    },
    {
      title: 'generalSettings',
      icon: 'fa-cog',
    },
    {
      title: 'estates',
      icon: 'fa-building',
    },
    {
      title: 'basicData',
      icon: 'fa-database',
    },
    {
      title: 'generalReports',
      icon: 'fa-file',
    },
    {
      title: 'customsExtracts',
      icon: 'fa-ship',
    },
  ];
  constructor(
    private layoutInit: LayoutInitService,
    public layout: LayoutService,
    public helpers: HelpersService,
    public dataService: DataService
  ) {}

  ngOnInit(): void {
    firstValueFrom(
      this.dataService
        .get(
          `${apiUrl}/PermissionRoleGroupNew/GetRoleGroup?id=${
            this.helpers.getItemFromLocalStorage(USER_PROFILE)?.RoleGroupId
          }`
        )
        .pipe(
          tap((res) => {
            console.log(
              'RoleGroupId:',
              this.helpers.getItemFromLocalStorage(USER_PROFILE)?.RoleGroupId
            );

            if (res?.IsSuccess) {
              this.navItems = res.Obj.Screens;
            }
          })
        )
    );
  }

  setBaseLayoutType(layoutType: LayoutType) {
    this.layoutInit.setBaseLayoutType(layoutType);
  }

  getRoute(item: any): any {
    return this.routeItems.find((el) => el.title == item.NameEn)?.route;
  }

  getIcon(item: any): any {
    return this.menuIcons.find((el) => el.title == item.NameEn)?.icon;
  }
}
