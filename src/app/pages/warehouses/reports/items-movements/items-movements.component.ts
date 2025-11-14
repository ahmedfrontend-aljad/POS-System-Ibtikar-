import {
  FormGroup,
  FormBuilder,
  FormControl,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import { apiUrl, generalLookupsApi } from '@constants/api.constant';
import {
  ColDef,
  GridApi,
  GridReadyEvent,
  RowClassParams,
  RowStyle,
  SortChangedEvent,
} from 'ag-grid-community';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { CommonModule, DatePipe } from '@angular/common';
import { DataService } from '@services/data.service';
import { MultiSelectModule } from 'primeng/multiselect';
import { firstValueFrom, Subscription, tap } from 'rxjs';
import { Component, inject, OnInit, ViewChild } from '@angular/core';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { CustomTableService } from '@services/custom-table.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { Movement_Sources } from '@constants/general.constant';
import { NgbModal, NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { AgGridAngular } from 'ag-grid-angular';
import { AllCommunityModule } from 'ag-grid-community';
import { ModuleRegistry } from 'ag-grid-community';
import { MovementsActionsButtonsComponent } from './movements-actions-buttons';
import { MenuModule } from 'primeng/menu';
import { GroupCellRendererComponent } from './group-cell-renderer';
import { TableSettingsComponent } from '../table-settings/table-settings.component';
import { AgGridTableComponent } from '@components/ag-grid-table/ag-grid-table.component';

ModuleRegistry.registerModules([AllCommunityModule]);

@Component({
  standalone: true,
  imports: [
    RouterModule,
    FormsModule,
    TableModule,
    ButtonModule,
    CommonModule,
    TranslateModule,
    FormatValuePipe,
    MultiSelectModule,
    ReactiveFormsModule,
    EbtikarSelectComponent,
    EbtikarInputComponent,
    NgbPaginationModule,
    InlineSVGModule,
    MenuModule,
    AgGridTableComponent,
    // AgGridAngular
  ],
  providers: [DatePipe],
  selector: 'app-items-movements',
  templateUrl: './items-movements.component.html',
})
export class ItemsMovementsComponent implements OnInit {
  fb = inject(FormBuilder);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  translate = inject(TranslateService);
  loadingService = inject(LoadingService);
  tableService = inject(CustomTableService);
  route = inject(ActivatedRoute);
  datePipe = inject(DatePipe);
  modal = inject(NgbModal);

  actionsButtonsComponent = MovementsActionsButtonsComponent;

  stores = [];
  itemsInit: any;
  itemMovements: any[] = [];
  changedColumns: any;
  filterForm: FormGroup;
  allColumns: any[] = [];
  customItems: any[] = [];
  showClearFilters = false;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  filters: any = {};
  comingItem: any;
  units: any;
  pageNo = 1;
  currentBalance = new FormControl(0);
  PreviousBalance = new FormControl(0);

  tableStorage = 'items-movements-list-table';
  itemsApi = `${generalLookupsApi}/GetItemByTrim`;
  clientsApi = `${generalLookupsApi}/CustomerByTerm`;
  suppliersApi = `${apiUrl}/XtraAndPOS_Global/SupplierByTerm`;

  defaultStorage = 'items-movements-list-default-selected';
  defaultSelected: any[] = [
    { field: 'ProducttName', header: 'item' },
    { field: 'ItemCode', header: 'itemCode' },
    { field: 'Barcode', header: 'Barcode' },
    { field: 'StoreName', header: 'StoreName' },
    { field: 'DocDate', header: 'DocDate' },
    { field: 'DocName', header: 'DocName' },
    { field: 'Qty', header: 'quantity' },
    { field: 'SumInQty', header: 'sumInQty' },
    { field: 'SumOutQty', header: 'sumOutQty' },
    { field: 'SumPrice', header: 'sumPrice' },
    { field: 'StockType', header: 'stockType' },
    // { field: 'InQty', header: 'inQty' },
    // { field: 'OutQty', header: 'outQty' },
    // { field: 'Balance', header: 'balance' },
    { field: 'Price', header: 'Price' },
    { field: 'TotalAfterDisc', header: 'priceIncludesDiscount' },
    { field: 'TotalAfterVat', header: 'priceIncludesTax' },
    { field: 'WA', header: 'AverageCost' },
    // { field: 'cumulativeIn', header: 'cumulativeIn' },
    // { field: 'cumulativeOut', header: 'cumulativeOut' },
    // { field: 'FinalBalance', header: 'ItemFinalBalance' },
  ];
  movementSources = Movement_Sources;
  // new ag grid
  groupedData: any[] = [];
  defaultColDef = {
    flex: 1,
    minWidth: 250,
    sortable: true,
    unSortIcon: true,
    filter: true,
    resizable: true,
  };
  numericFields: any[] = [
    'Qty',
    'SumInQty',
    'SumOutQty',
    'SumPrice',
    'InQty',
    'OutQty',
    'Balance',
    'TotalAfterDisc',
    'Price',
    'TotalAfterVat',
  ];
  initColDefs: ColDef[] = [
    {
      field: 'ProducttName',
      context: { headerNameKey: 'item' },
    },
    {
      field: 'ItemCode',
      context: { headerNameKey: 'itemCode' },
    },
    {
      field: 'Barcode',
      context: { headerNameKey: 'Barcode' },
    },
    { field: 'StoreName', context: { headerNameKey: 'StoreName' } },
    { field: 'DocDate', context: { headerNameKey: 'DocDate' } },
    { field: 'DocName', context: { headerNameKey: 'DocName' } },
    { field: 'Qty', context: { headerNameKey: 'quantity' } },
    { field: 'SumInQty', context: { headerNameKey: 'sumInQty' } },
    { field: 'SumOutQty', context: { headerNameKey: 'sumOutQty' } },
    { field: 'SumPrice', context: { headerNameKey: 'sumPrice' } },
    { field: 'StockType', context: { headerNameKey: 'stockType' } },
    // { field: 'InQty', context: { headerNameKey: 'inQty' } },
    // { field: 'OutQty', context: { headerNameKey: 'outQty' } },
    // { field: 'Balance', context: { headerNameKey: 'balance' } },
    { field: 'Price', context: { headerNameKey: 'Price' } },
    {
      field: 'TotalAfterDisc',
      context: { headerNameKey: 'priceIncludesDiscount' },
    },
    { field: 'TotalAfterVat', context: { headerNameKey: 'priceIncludesTax' } },
    { field: 'WA', context: { headerNameKey: 'AverageCost' } },
    // { field: 'cumulativeIn', context: { headerNameKey: 'cumulativeIn' } },
    // { field: 'cumulativeOut', context: { headerNameKey: 'cumulativeOut' } },
    // { field: 'FinalBalance', context: { headerNameKey: 'ItemFinalBalance' } },
  ];
  tKeys: any[] = this.initColDefs.map((obj) => obj.field);
  gridApi!: GridApi;
  colDefs: any[] = [];
  columnOptions: any[] = [];
  pinnedBottomRowData: any[];
  selectedColumns: any[] = [];
  getRowId = (params: any) => params.data.uniqueId;
  overlayNoRowsTemplate = `<span>${this.translate.instant(
    'noDataFound'
  )}</span>`;
  getRowHeight = (params: any): number => (params.node.rowPinned ? 50 : 62);
  visibleRows: any[] = [];
  flattenedData: any[] = [];
  filteredNormalRows: any[] = [];
  showGrid = true;
  appliedSettings: any = {
    normalOrGrouped: 'normal',
    filterOption: 'forPage',
    sortOption: 'forPage',
    isPaged: true,
  };
  localeText: any = {};
  globalFilterTerm: string;

  // //////////////////////////////////////////////////////////////////////////////
  async ngOnInit() {
    firstValueFrom(
      this.route.params.pipe(
        tap((res) => {
          if (
            res?.itemUnitId &&
            this.helpers.checkItemFromLocalStorage('itemMovement')
          ) {
            this.comingItem =
              this.helpers.getItemFromLocalStorage('itemMovement');
          }
        })
      )
    );
    this.initForm();
    this.pageInit();
    await this.initTable();
  }

  async initTable() {
    await this.initTableColumns();
    this.subs.push(
      this.translate.get('AG_GRID').subscribe((translations) => {
        this.localeText = translations;
      }),
      this.translate.onLangChange.subscribe(async () => {
        await this.initTableColumns();
        this.showGrid = false;
        setTimeout(() => {
          this.showGrid = true;
        }, 0);
        this.buildTranslatedColumnDefs();
        this.translate.get('AG_GRID').subscribe((translations) => {
          this.localeText = translations;
        });
      })
    );
  }

  async initTableColumns() {
    [this.allColumns, this.changedColumns, this._selectedColumns] =
      await this.tableService.initTableColumns(
        this.itemsInit?.DetailsColumns ||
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
    let branchId: any;
    let barcode: any;
    let itemUnitId: any;
    let storeId: any;
    let source: any;
    let itemId: any;
    let fromDate: any;
    let toDate: any;
    let uniteId;
    let clientId;
    let supplierId;
    this.filterForm = this.fb.group({
      barcode: [barcode],
      branchId: [branchId],
      itemUnitId: [itemUnitId],
      storeId: [storeId],
      itemId: [itemId],
      source: [source],
      fromDate: [fromDate],
      toDate: [toDate],
      uniteId: [uniteId],
      clientId: [clientId],
      supplierId: [supplierId],
    });
  }

  pageInit(): void {
    firstValueFrom(
      this.dataService
        .get(
          `${apiUrl}/XtraAndPos_StorageReportsNew/GetItemTransactionReportInit`
        )
        .pipe(
          tap(async (res) => {
            if (res?.IsSuccess) {
              this.itemsInit = res.Obj;
              this.tKeys = [
                ...this.tKeys,
                ...this.itemsInit?.DetailsColumns.filter(
                  (el: string) => !this.tKeys.includes(el)
                ),
              ];
              this.buildTranslatedColumnDefs();
              await this.initTable();
              if (this.comingItem) {
                this.changeBranch({
                  Id: this.comingItem?.filters?.branchId,
                });
                this.customItems = [
                  {
                    Id: this.comingItem?.item?.ItemUnitId,
                    NameAr: this.comingItem?.item?.ProducttName,
                  },
                ];
                this.filterForm.patchValue({
                  branchId: this.comingItem?.filters?.branchId,
                  barcode: this.comingItem?.filters?.barcode,
                  storeId: this.comingItem?.filters?.storeId,
                  itemUnitId: this.comingItem?.item?.ItemUnitId,
                  source: this.comingItem?.filters?.source,
                  fromDate: this.comingItem?.filters?.fromDate
                    ? new Date(this.comingItem?.filters?.fromDate)
                    : null,
                  toDate: this.comingItem?.filters?.toDate
                    ? new Date(this.comingItem?.filters?.toDate)
                    : null,
                });
                this.applyFilter();
              }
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
      // itemId: ev?.ItemId,
    });
    this.units = ev?.ItemUnits;
  }

  changeBranch(ev: any): void {
    if (!ev) return;
    this.stores = this.itemsInit?.stores.filter(
      (el: any) => ev.Id === el.BranchId
    );
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.showClearFilters = false;
    this.itemMovements = [];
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

  getDocTypeName(value: number): any {
    return this.movementSources.find((el) => el.value == value)?.name;
  }

  getRoute(docType: number): any {
    return this.movementSources.find((doc) => doc.value == docType)?.route;
  }

  getRouterLink(rowData: any): any[] {
    const baseRoute = this.getRoute(rowData?.DocType);
    if (rowData?.DocType === 7 || rowData?.DocType === 9) {
      return [baseRoute, rowData.DocNo, rowData.BranchId, rowData.DocType];
    }
    if (rowData?.DocType === 5) {
      return [baseRoute, 'view-transfer', rowData.DocId];
    }
    return [baseRoute, rowData.DocNo, rowData.BranchId];
  }

  printPdf() {
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPos_StoresReportsNew/PrintItemTransactionReport`,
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
    let data = this.itemMovements.map((obj: any) => {
      let newObj: any = {
        item: obj.ProducttName,
        code: obj.ItemCode,
        Barcode: obj.Barcode,
        StoreName: obj.StoreName,
        DocDate: this.datePipe.transform(obj.DocDate, 'dd/MM/yyyy')!,
        DocName: this.getDocTypeName(obj.DocType)
          ? this.translate.instant(`${this.getDocTypeName(obj.DocType)}`)
          : '',
        quantity: obj.Qty,
        stockType: obj.StockType,
        balance: obj.balance,
      };
      return this.helpers.translateObjectKeys(newObj);
    });
    this.helpers.exportToExcel(data, 'تقارير حركات الأصناف');
  }

  // //////////////////////////////////////////////////////////////////////////////////////////////

  getItemMovements(): void {
    this.loadingService.start();
    this.helpers.cleanNullValues(this.filters);
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPos_StorageReportsNew/GetItemTransactionReport`,
          this.filters
        )
        .pipe(
          tap(async (res) => {
            if (res.IsSuccess) {
              this.itemMovements = res.Obj.trans;
              this.itemMovements = this.itemMovements.map((row, index) => ({
                ...row,
                uniqueId: `${row.Barcode}${row.DocId + row.DocNo}row-${index}`,
              }));
              if (this.appliedSettings?.normalOrGrouped === 'grouped') {
                this.loadGroupedData(this.itemMovements);
              } else {
                this.loadNormalData(this.itemMovements);
              }
              await this.initTable();
              this.currentBalance.setValue(res.Obj.Balance);
              this.PreviousBalance.setValue(res.Obj.previousBalance);
              this.calculateAndSetTotals();
              this.loadingService.stop();
            }
          })
        )
    );
  }

  page(ev: any): void {
    this.pageNo = ev;
    if (this.appliedSettings?.normalOrGrouped === 'grouped') {
      this.visibleRows = this.helpers.getPaginatedList(
        this.pageNo,
        this.flattenedData
      );
    } else {
      this.visibleRows = this.helpers.getPaginatedList(
        this.pageNo,
        this.filteredNormalRows
      );
    }
    this.calculateAndSetTotals();
  }

  onGridReady(params: GridReadyEvent) {
    this.gridApi = params.api;
    this.buildTranslatedColumnDefs();
  }

  updateGrid(fullDefs: any[]): void {
    const savedState = this.helpers.getItemFromLocalStorage('columnState');
    if (savedState) {
      requestAnimationFrame(() => {
        this.gridApi.applyColumnState({ state: savedState, applyOrder: true });
      });
      this.selectedColumns = fullDefs.filter((col) => {
        const savedCol = savedState.find((s: any) => s.colId === col.field);
        return savedCol ? !savedCol.hide : !col.hide;
      });
      return;
    }
    this.selectedColumns = fullDefs.filter((obj) => !obj.hide);
  }

  formatDate = (value: any): string => {
    return this.datePipe.transform(value, 'dd/MM/yyyy HH:mm:ss') || value;
  };

  buildTranslatedColumnDefs(): void {
    const toggleColumn = {
      headerName: '',
      field: 'expandToggle',
      minWidth: 20,
      cellRenderer: GroupCellRendererComponent,
      cellRendererParams: {
        toggleCollapse: this.toggleGroupCollapsed.bind(this),
      },
      suppressMenu: true,
      suppressMovable: true,
      sortable: false,
      filter: false,
      resizable: false,
    };
    const fullDefs = [
      ...this.tKeys.map((field: any) => {
        const base = this.initColDefs.find((c) => c.field === field);
        let key = base?.context?.headerNameKey || field;
        const colDef: any = {
          field,
          colId: field,
          headerName: this.translate.instant(key),
          context: { headerNameKey: key, componentParent: this },
          hide: !base,
        };
        if (field.toLowerCase().includes('date')) {
          colDef.valueFormatter = (params: any) =>
            this.formatDate(params.value);
        }
        if (field === 'StockType') {
          colDef.valueFormatter = this.stockTypeFormatter;
        }
        return colDef;
      }),
    ];
    this.columnOptions = [...fullDefs];
    if (this.appliedSettings?.normalOrGrouped === 'grouped') {
      fullDefs.unshift(toggleColumn);
    }
    fullDefs.push({
      headerName: this.translate.instant('actions'),
      field: 'actions',
      cellRenderer: MovementsActionsButtonsComponent,
      width: 100,
      sortable: false,
      filter: false,
      resizable: false,
    });
    this.colDefs = fullDefs;
    this.updateGrid(fullDefs);
  }

  onColumnChange(): void {
    const state = this.gridApi.getColumnState();
    this.helpers.setItemToLocalStorage('columnState', state);
  }

  onColumnSelectionChange(): void {
    const selectedFields = this.selectedColumns.map((col) => col.field);
    const newState = this.colDefs.map((col) => ({
      colId: col.field,
      hide: !selectedFields.includes(col.field),
    }));
    this.gridApi.applyColumnState({
      state: newState,
      applyOrder: true,
    });
    let currentState = this.gridApi.getColumnState();
    this.helpers.setItemToLocalStorage('columnState', currentState);
  }

  onQuickFilterChanged(event: any): void {
    this.pageNo = 1;
    const allRows = this.itemMovements || [];
    this.globalFilterTerm = (event.target.value || '').toLowerCase();
    this.filteredNormalRows = !this.globalFilterTerm
      ? allRows
      : allRows.filter((row: any) =>
          Object.values(row).some((val) =>
            String(val).toLowerCase().includes(this.globalFilterTerm)
          )
        );
    if (this.appliedSettings?.normalOrGrouped === 'grouped') {
      this.loadGroupedData(this.filteredNormalRows);
    } else {
      this.loadNormalData(this.filteredNormalRows);
    }
    this.calculateAndSetTotals();
  }

  computeAggregation(type: string, values: number[]): number {
    if (!Array.isArray(values) || values.length === 0) return 0;
    const sum = values.reduce((a, b) => a + b, 0);
    const aggregations: any = {
      Sum: sum,
      Avg: sum / values.length,
      Min: Math.min(...values),
      Max: Math.max(...values),
    };
    return aggregations[type] ?? 0;
  }

  getRowStyle = (params: RowClassParams): RowStyle => {
    const isDarkMode = localStorage.getItem('kt_theme_mode_value') == 'dark';
    if (params.node.rowPinned === 'bottom') {
      return {
        backgroundColor: isDarkMode ? '#2a3439' : '#f0f0f0',
        color: isDarkMode ? '#ffffff' : '#181D1Fs',
        fontWeight: '500',
      };
    }
    // Manually styled group row
    if (params.data?.isGroup) {
      return {
        backgroundColor: isDarkMode ? '#333' : '#e0e0e0',
        color: isDarkMode ? '#ffffff' : '#000000',
        fontWeight: 'bold',
      };
    }
    return {
      backgroundColor: params.data?.StockType === 1 ? '#c4f0d8' : '#ffe6e6',
      color: isDarkMode && !params.data?.StockType ? '#ffffff' : '#181D1Fs',
      fontWeight: 'normal',
    };
  };

  stockTypeFormatter = (params: any): string => {
    if (params.node?.rowPinned || params.data?.isGroup) {
      return '';
    }
    const value = params?.value;
    return value === 1
      ? this.translate.instant('toTheStore')
      : this.translate.instant('fromTheStore');
  };

  openCopyPopup(): void {
    const modalRef = this.modal.open(TableSettingsComponent, {
      size: 'xl',
    });
    modalRef.componentInstance.gridApi = this.gridApi;
    modalRef.componentInstance.originalData = this.filteredNormalRows;
    modalRef.componentInstance.appliedSettings = this.appliedSettings;
    modalRef.result.then((res) => {
      if (res) {
        this.appliedSettings = { ...this.appliedSettings, ...res };
        let list = this.filteredNormalRows.length
          ? this.filteredNormalRows
          : this.itemMovements;
        if (this.appliedSettings?.normalOrGrouped === 'grouped') {
          this.loadGroupedData(list);
        } else {
          this.loadNormalData(list);
        }
        this.buildTranslatedColumnDefs();
        this.calculateAndSetTotals();
      }
    });
  }

  loadNormalData(data: any[]) {
    this.filteredNormalRows = data;
    this.visibleRows = this.appliedSettings?.isPaged
      ? this.helpers.getPaginatedList(this.pageNo, data)
      : data;
  }

  loadGroupedData(data: any[]) {
    this.groupedData = this.buildGroupedRows(data);
    this.groupedData.forEach((group) => {
      group.children.forEach((child: any, i: number) => {
        if (!child.uniqueId) {
          child.uniqueId = `'group-${group.ProducttName}-${i}`;
        }
      });
    });
    this.flattenedData = this.groupedData;
    this.visibleRows = this.appliedSettings?.isPaged
      ? this.helpers.getPaginatedList(this.pageNo, this.flattenedData)
      : this.flattenedData;
  }

  buildGroupedRows(data: any[]): any[] {
    const grouped: any[] = [];
    const groupMap = new Map<string, any[]>();
    data.forEach((row) => {
      const ProducttName = row.ProducttName;
      if (!groupMap.has(ProducttName)) {
        groupMap.set(ProducttName, []);
      }
      groupMap.get(ProducttName)!.push(row);
    });
    groupMap.forEach((children, ProducttName) => {
      grouped.push({
        isGroup: true,
        collapsed: true,
        ProducttName,
        children,
        uniqueId: 'group-' + ProducttName,
      });
    });

    return grouped;
  }

  flattenGroupedRowsWithCollapse(grouped: any[]): any[] {
    const flat: any[] = [];
    grouped.forEach((group) => {
      flat.push(group);
      if (!group.collapsed && group.children) {
        flat.push(...group.children);
      }
    });
    return flat;
  }

  toggleGroupCollapsed(group: any): void {
    this.groupedData.forEach((el) => {
      if (el.uniqueId === group.uniqueId && el.collapsed !== group.collapsed) {
        el.collapsed = group.collapsed;
      }
    });
    this.flattenedData = this.flattenGroupedRowsWithCollapse(this.groupedData);
    this.visibleRows = this.helpers.getPaginatedList(
      this.pageNo,
      this.flattenedData
    );
    this.calculateAndSetTotals();
  }

  calculateAndSetTotals(): void {
    if (!this.appliedSettings?.aggOption) return;
    if (this.appliedSettings.normalOrGrouped === 'grouped') {
      this.pinnedBottomRowData = [];
      return;
    }
    if (!Array.isArray(this.itemMovements) || this.itemMovements.length === 0) {
      this.pinnedBottomRowData = [];
      return;
    }
    const pageFooterRow: any = {
      ProducttName:
        this.translate.instant(this.appliedSettings?.aggOption) + ' (Page)',
    };
    const overallFooterRow: any = {
      ProducttName:
        this.translate.instant(this.appliedSettings?.aggOption) + ' (All)',
    };
    let pageRows: any[] = [];
    let allRows: any[] = [];
    if (this.appliedSettings.normalOrGrouped === 'normal') {
      if (this.appliedSettings.filter === 'forAll') {
        allRows = this.filteredNormalRows;
        pageRows = this.helpers.getPaginatedList(
          this.pageNo,
          this.filteredNormalRows
        );
      } else {
        allRows = this.filteredNormalRows;
        pageRows = this.visibleRows;
      }
    }
    this.numericFields.forEach((field) => {
      const pageValues = pageRows
        .map((r) => r[field])
        .filter((v) => typeof v === 'number' && isFinite(v));
      const allValues = allRows
        .map((r) => r[field])
        .filter((v) => typeof v === 'number' && isFinite(v));

      pageFooterRow[field] = this.computeAggregation(
        this.appliedSettings.aggOption,
        pageValues
      );
      overallFooterRow[field] = this.computeAggregation(
        this.appliedSettings.aggOption,
        allValues
      );
    });
    if (this.appliedSettings?.footerOption == 'forPage') {
      this.pinnedBottomRowData = [pageFooterRow];
    }
    if (this.appliedSettings?.footerOption == 'forAll') {
      this.pinnedBottomRowData = [overallFooterRow];
    }
  }

  onColumnFilter() {
    const filterModel = this.gridApi.getFilterModel();
    this.pageNo = 1;
    let data = [...this.itemMovements];
    if (this.globalFilterTerm) {
      data = data.filter((row: any) =>
        Object.values(row).some((val) =>
          String(val).toLowerCase().includes(this.globalFilterTerm)
        )
      );
    }
    if (this.appliedSettings.normalOrGrouped == 'normal') {
      if (this.appliedSettings.filter === 'forAll') {
        this.filteredNormalRows = this.applyFilters(data, filterModel);
        this.visibleRows = this.helpers.getPaginatedList(
          this.pageNo,
          this.filteredNormalRows
        );
      } else {
        this.filteredNormalRows = data;
        const currentPageRows = this.helpers.getPaginatedList(
          this.pageNo,
          data
        );
        this.visibleRows = this.applyFilters(currentPageRows, filterModel);
      }
    }
    if (this.appliedSettings.normalOrGrouped == 'grouped') {
      if (this.appliedSettings.filter === 'forAll') {
        const filtered = this.applyFilters(data, filterModel);
        this.loadGroupedData(filtered);
      }
    }
    this.calculateAndSetTotals();
  }

  applyFilters(data: any[], filterModel: any): any[] {
    if (!filterModel || Object.keys(filterModel).length === 0) return data;
    return data.filter((row) => {
      return Object.keys(filterModel).every((colId) => {
        const filter = filterModel[colId];
        const cellValue = row[colId];

        if (filter.filterType === 'text') {
          const value = cellValue?.toString().toLowerCase() ?? '';
          const filterText = filter.filter?.toString().toLowerCase() ?? '';

          switch (filter.type) {
            case 'contains':
              return value.includes(filterText);
            case 'notContains':
              return !value.includes(filterText);
            case 'equals':
              return value === filterText;
            case 'notEqual':
              return value !== filterText;
            case 'startsWith':
              return value.startsWith(filterText);
            case 'endsWith':
              return value.endsWith(filterText);
            default:
              return true;
          }
        }

        if (filter.filterType === 'number') {
          const value = parseFloat(cellValue);
          const filterValue = parseFloat(filter.filter);
          switch (filter.type) {
            case 'equals':
              return value === filterValue;
            case 'notEqual':
              return value !== filterValue;
            case 'lessThan':
              return value < filterValue;
            case 'lessThanOrEqual':
              return value <= filterValue;
            case 'greaterThan':
              return value > filterValue;
            case 'greaterThanOrEqual':
              return value >= filterValue;
            case 'inRange':
              return value >= filter.filter && value <= filter.filterTo;
            default:
              return true;
          }
        }
        return true;
      });
    });
  }

  onColumnSort(event: SortChangedEvent): void {
    const sortModel = event.api
      .getColumnState()
      .filter((col) => col.sort)
      .map((col) => ({ colId: col.colId, sort: col.sort as 'asc' | 'desc' }));

    if (!sortModel.length) {
      this.appliedSettings.normalOrGrouped === 'normal'
        ? this.loadNormalData(this.filteredNormalRows)
        : this.loadGroupedData(this.filteredNormalRows);
      return;
    }

    const { colId, sort } = sortModel[0];
    const compare = (a: any, b: any) =>
      this.compareValues(a[colId], b[colId], sort);

    if (this.appliedSettings.sort === 'forAll') {
      this.filteredNormalRows.sort(compare);
      if (this.appliedSettings.normalOrGrouped === 'normal') {
        this.visibleRows = this.helpers.getPaginatedList(
          this.pageNo,
          this.filteredNormalRows
        );
      } else {
        this.loadGroupedData(this.filteredNormalRows);
      }
    } else {
      this.visibleRows.sort(compare);
    }
    this.calculateAndSetTotals();
  }

  compareValues(a: any, b: any, sort: 'asc' | 'desc'): number {
    const direction = sort === 'asc' ? 1 : -1;
    if (a == null && b != null) return -1 * direction;
    if (a != null && b == null) return 1 * direction;
    if (a == null && b == null) return 0;
    const aNum = parseFloat(a);
    const bNum = parseFloat(b);
    if (!isNaN(aNum) && !isNaN(bNum)) {
      return (aNum - bNum) * direction;
    }
    const aStr = a.toString().toLowerCase();
    const bStr = b.toString().toLowerCase();
    return aStr.localeCompare(bStr) * direction;
  }
}
