import {
  FormBuilder,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import {
  apiUrl,
  generalLookupsApi,
  treasuryManagementApi,
} from '@constants/api.constant';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { CommonModule } from '@angular/common';
import { DataService } from '@services/data.service';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MultiSelectModule } from 'primeng/multiselect';
import { Subscription, firstValueFrom, tap } from 'rxjs';
import { Component, OnInit, inject } from '@angular/core';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { Movement_Sources, USER_PROFILE } from '@constants/general.constant';
import { NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { CustomTableService } from '@services/custom-table.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { AgGridTableComponent } from '@components/ag-grid-table/ag-grid-table.component';
import { ColDef, RowClassParams, RowStyle } from 'ag-grid-community';
import { CustomerStockInventoryNewActionsButtonsComponent } from './stock-inventory-new-actions-buttons';

@Component({
  standalone: true,
  imports: [
    TableModule,
    FormsModule,
    CommonModule,
    ButtonModule,
    RouterModule,
    TranslateModule,
    FormatValuePipe,
    MultiSelectModule,
    ReactiveFormsModule,
    NgbPaginationModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    InlineSVGModule,
    AgGridTableComponent,
  ],
  selector: 'app-stock-inventory-new',
  templateUrl: './stock-inventory-new.component.html',
})
export class StockInventoryNewComponent implements OnInit {
  pageNo = 1;
  stores: any[] = [];
  itemsInit: any;
  filters: any = {};
  changedColumns: any;
  filterForm: FormGroup;
  newStockInventory = [];
  allColumns: any[] = [];
  customItems: any[] = [];
  showClearFilters = false;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  units: any[] = [];
  movementSources = Movement_Sources;
  userProfile = USER_PROFILE;
  branches: any[] = [];
  totalInQty = new FormControl(0);
  totalBalance = new FormControl(0);
  totalOutQty = new FormControl(0);
  actionsButtonsComponent = CustomerStockInventoryNewActionsButtonsComponent;

  totalPriceInSale = new FormControl(0);
  totalPriceAverageCost = new FormControl(0);
  totalPriceIntBuy = new FormControl(0);
  totalNetPrice = new FormControl(0);

  tableStorage = 'stock-inventory-new-list-table';
  itemsApi = `${generalLookupsApi}/GetItemUnitByTrim`;
  defaultStorage = 'stock-inventory-new-list-default-selected';
  defaultSelected: any[] = [
    { field: 'ProducttName', header: 'item' },
    { field: 'inQty', header: 'inQty' },
    { field: 'outQty', header: 'outQty' },
    { field: 'Balance', header: 'balance' },
    { field: 'InTotalAfterDisc', header: 'InTotalAfterDisc' },
    { field: 'InTotalAfterVat', header: 'InTotalAfterVat' },
    { field: 'OutTotalAfterDisc', header: 'OutTotalAfterDisc' },
    { field: 'OutTotalAfterVat', header: 'OutTotalAfterVat' },
    { field: 'AverageCost', header: 'AverageCost' },
    { field: 'LastBuyPrice', header: 'LastBuyPrice' },
    { field: 'TotalPriceInSale', header: 'TotalPriceInSale' },
    { field: 'TotalPriceIntBuy', header: 'TotalPriceIntBuy' },
    { field: 'TotalPriceAverageCost', header: 'TotalPriceAverageCost' },
  ];
  initColDefs: ColDef[] = [
    { field: 'ProducttName', context: { headerNameKey: 'item' } },
    {
      field: 'inQty',
      context: { headerNameKey: 'inQty' },
    },
    { field: 'outQty', context: { headerNameKey: 'outQty' } },
    { field: 'Balance', context: { headerNameKey: 'balance' } },
    {
      field: 'InTotalAfterDisc',
      context: { headerNameKey: 'InTotalAfterDisc' },
    },
    {
      field: 'InTotalAfterVat',
      context: { headerNameKey: 'InTotalAfterVat' },
    },
    {
      field: 'OutTotalAfterDisc',
      context: { headerNameKey: 'OutTotalAfterDisc' },
    },
    {
      field: 'OutTotalAfterVat',
      context: { headerNameKey: 'OutTotalAfterVat' },
    },
    {
      field: 'AverageCost',
      context: { headerNameKey: 'AverageCost' },
    },
    {
      field: 'LastBuyPrice',
      context: { headerNameKey: 'LastBuyPrice' },
    },
    {
      field: 'TotalPriceInSale',
      context: { headerNameKey: 'TotalPriceInSale' },
    },
    {
      field: 'TotalPriceIntBuy',
      context: { headerNameKey: 'TotalPriceIntBuy' },
    },
    {
      field: 'TotalPriceAverageCost',
      context: { headerNameKey: 'TotalPriceAverageCost' },
    },
  ];

  router = inject(Router);
  fb = inject(FormBuilder);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  translate = inject(TranslateService);
  loadingService = inject(LoadingService);
  tableService = inject(CustomTableService);
  route = inject(ActivatedRoute);

  getRowId = (params: any) => params.data.uniqueId;
  getRowStyle = (params: RowClassParams): RowStyle => {
    const isDarkMode = localStorage.getItem('kt_theme_mode_value') == 'dark';
    const rowIndex = params.node.rowIndex;
    if (params.node.rowPinned === 'bottom') {
      return {
        backgroundColor: isDarkMode ? '#2a3439' : '#f0f0f0',
        color: isDarkMode ? '#ffffff' : '#181D1Fs',
        fontWeight: '500',
      };
    }
    return {
      fontWeight: 'normal',
      color: isDarkMode ? '#ffffff' : '#181D1Fs',
      backgroundColor:
        rowIndex && rowIndex % 2 !== 0 ? '#add8e633' : 'rgb(250 250 250)',
    };
  };
  numericFields = [
    'inQty',
    'outQty',
    'InTotalAfterDisc',
    'InTotalAfterVat',
    'OutTotalAfterDisc',
    'OutTotalAfterVat',
    'AverageCost',
    'LastBuyPrice',
    'TotalPriceInSale',
    'TotalPriceIntBuy',
    'TotalPriceAverageCost',
  ];

  async ngOnInit() {
    this.initForm();
    this.pageInit();
    this.getUnits();
    await this.initTable();
    firstValueFrom(
      this.route.params.pipe(
        tap((res) => {
          if (res?.unitId) {
            this.filterForm.patchValue({ uniteId: +res?.unitId });
            this.applyFilter();
          }
        })
      )
    );
  }

  getUnits() {
    firstValueFrom(
      this.dataService.get(`${generalLookupsApi}/GetUnits`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.units = res.Obj.units;
          }
        })
      )
    );
  }

  async initTable() {
    await this.initTableColumns();
    this.subs.push(
      this.translate.onLangChange.subscribe(async () => {
        await this.initTableColumns();
      })
    );
  }

  async initTableColumns() {
    [this.allColumns, this.changedColumns, this._selectedColumns] =
      await this.tableService.initTableColumns(
        this.newStockInventory[0] ||
          this.defaultSelected.map((obj) => obj.field),
        this.defaultSelected,
        this.defaultStorage,
        this._selectedColumns
      );
  }

  changeInHideShow(ev: any): void {
    this._selectedColumns = this.tableService.hideShowColumns(
      ev,
      this._selectedColumns,
      this.defaultStorage,
      this.tableStorage
    );
  }

  columnsReorder(ev: any): void {
    this._selectedColumns = ev.columns;
    this.helpers.setItemToLocalStorage(this.defaultStorage, ev.columns);
  }

  initForm(): void {
    let branchId;
    let branchs;
    let barcode;
    let itemUnitId;
    let storeId;
    let source;
    let itemId;
    let fromDate;
    let toDate;
    let uniteId;
    this.filterForm = this.fb.group({
      barcode: [barcode],
      branchs: [branchs],
      branchId: [branchId],
      itemUnitId: [itemUnitId],
      storeId: [storeId],
      itemId: [itemId],
      source: [source],
      fromDate: [fromDate],
      toDate: [toDate],
      uniteId: [uniteId],
    });
  }

  pageInit(): void {
    firstValueFrom(
      this.dataService.get(`${treasuryManagementApi}/TransferInit`).pipe(
        tap((res) => {
          if (res?.Success) {
            this.itemsInit = res.Data.Obj;
            this.branches = this.itemsInit?.branches;
            this.branches.forEach((el: any) => {
              el['selectAllGroup'] = 'selectAllGroup';
              el['selected'] = false;
            });
          }
        })
      )
    );
  }

  selectItem(ev: any): void {
    if (!ev) {
      this.customItems = [];
      return;
    }
    this.customItems = [
      {
        Id: ev.Id,
        NameAr: ev.NameAr,
        NameEn: ev.NameEn,
      },
    ];
    this.filterForm.patchValue({
      barcode: ev?.Barcode,
      itemId: ev?.ItemId,
      uniteId: ev?.UnitId,
    });
  }

  addBranch(ev: any): void {
    this.stores = [
      ...this.stores,
      ...this.itemsInit?.stores.filter((el: any) => ev.Id === el.BranchId),
    ];
  }

  removeBranch(ev: any): void {
    this.stores = this.stores.filter((el: any) => ev.Id !== el.BranchId);
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.showClearFilters = false;
    this.newStockInventory = [];
    this.customItems = [];
  }

  applyFilter(): void {
    this.showClearFilters = true;
    this.filters = {
      ...this.filterForm.value,
      toDate: this.helpers.formatDate(this.filterForm.value?.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value?.fromDate),
    };
    this.getItemMovements();
  }

  viewItemMovement(rowData: any) {
    this.helpers.setItemToLocalStorage('itemMovement', {
      filters: this.filters,
      item: rowData,
    });
  }

  getItemMovements(): void {
    this.loadingService.start();
    this.helpers.cleanNullValues(this.filters);
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPos_StorageReportsNew/GetInventoryStoreReport`,
          this.filters
        )
        .pipe(
          tap(async (res) => {
            if (res.IsSuccess) {
              this.newStockInventory = res.Obj.result.Report?.map(
                (obj: any) => obj.Item
              );
              this.totalInQty.setValue(res.Obj.result.Totals.TotalInQty);
              this.totalOutQty.setValue(res.Obj.result.Totals.TotalOutQty);
              this.totalBalance.setValue(res.Obj.result.Totals.TotalBalance);

              this.totalPriceInSale.setValue(
                res.Obj.result.Totals.TotalPriceInSale
              );
              this.totalPriceAverageCost.setValue(
                res.Obj.result.Totals.TotalPriceAverageCost
              );
              this.totalPriceIntBuy.setValue(
                res.Obj.result.Totals.TotalPriceIntBuy
              );
              this.totalNetPrice.setValue(res.Obj.result.Totals.TotalNetPrice);

              await this.initTable();
              this.loadingService.stop();
            }
          })
        )
    );
  }

  page(ev: any) {
    this.pageNo = ev;
  }

  printPdf() {
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPos_StoresReportsNew/PrintInventoryStoreReport`,
          this.filters
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.helpers.getPdfFromBase64(
                res.Obj.LayoutData,
                res.Obj?.DisplayName
              );
            }
          })
        )
    );
  }

  export(): void {
    let data = this.newStockInventory.map((obj: any) => {
      let newObj: any = {
        item: obj.ProducttName,
        inQty: obj.inQty,
        outQty: obj.outQty,
        balance: obj.Balance,
        InTotalAfterDisc: obj.InTotalAfterDisc,
        InTotalAfterVat: obj.InTotalAfterVat,
        OutTotalAfterDisc: obj.OutTotalAfterDisc,
        OutTotalAfterVat: obj.OutTotalAfterVat,
      };
      return this.helpers.translateObjectKeys(newObj);
    });
    this.helpers.exportToExcel(data, 'تقارير الجرد المخزنى');
  }
}
