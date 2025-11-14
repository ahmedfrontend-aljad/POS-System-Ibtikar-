import { CommonModule, DatePipe } from '@angular/common';
import {
  Component,
  EventEmitter,
  inject,
  Input,
  OnChanges,
  OnInit,
  Output,
  SimpleChanges,
} from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { HelpersService } from '@services/helpers.service';
import { AgGridAngular } from 'ag-grid-angular';
import {
  AllCommunityModule,
  ModuleRegistry,
  SortChangedEvent,
  GridReadyEvent,
  GridApi,
} from 'ag-grid-community';
import { Subscription } from 'rxjs';
import { GroupCellRendererSharedComponent } from './group-cell-renderer';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { MultiSelect, MultiSelectModule } from 'primeng/multiselect';
import { FormsModule } from '@angular/forms';
import { TableSettingsComponent } from './table-settings/table-settings.component';
import { NgbModal, NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { ButtonModule } from 'primeng/button';

ModuleRegistry.registerModules([AllCommunityModule]);

@Component({
  selector: 'app-ag-grid-table',
  standalone: true,
  imports: [
    AgGridAngular,
    CommonModule,
    InlineSVGModule,
    TranslateModule,
    MultiSelectModule,
    FormsModule,
    NgbPaginationModule,
    ButtonModule,
  ],
  templateUrl: './ag-grid-table.component.html',
  providers: [DatePipe],
})
export class AgGridTableComponent implements OnInit, OnChanges {
  datePipe = inject(DatePipe);
  helpers = inject(HelpersService);
  translate = inject(TranslateService);
  modal = inject(NgbModal);

  @Input() getRowStyle: any;
  @Input() filters: any;
  @Input() getRowId: any;
  @Input() movementSources: any[];
  @Input() list: any[];
  @Input() numericFields: any[];
  @Input() initColDefs: any[] = [];
  @Input() allTKeys: string[] = [];
  @Input() actionsComponent: any;
  @Input() fieldsForFormatters: any[];
  @Input() showClearFilters: boolean;
  @Input() gridColumnsState: string;
  @Input() canUseRowGroup = true;
  @Input() totalTextPlaceField: string;
  @Input() tableGroupByField: string;
  @Input() getDocTypeAsName = false;

  @Output() printPdfEmitted = new EventEmitter();

  gridApi!: GridApi;
  defaultColDef = {
    flex: 1,
    minWidth: 200,
    sortable: true,
    unSortIcon: true,
    filter: true,
    resizable: true,
  };
  appliedSettings: any = {
    normalOrGrouped: 'normal',
    filterOption: 'forPage',
    sortOption: 'forPage',
    isPaged: true,
  };
  pageNo = 1;
  localeText: any = {};
  subs: Subscription[] = [];
  groupedData: any[] = [];
  visibleRows: any[] = [];
  flattenedData: any[] = [];
  pinnedBottomRowData: any[];
  selectedColumns: any[] = [];
  filteredNormalRows: any[] = [];
  globalFilterTerm: string;
  columnOptions: any[] = [];
  colDefs: any[] = [];
  showGrid = true;
  tKeys: any[] = [];
  getRowHeight = (params: any): number => (params.node.rowPinned ? 50 : 62);
  overlayNoRowsTemplate = `<span>${this.translate.instant(
    'noDataFound'
  )}</span>`;

  ngOnInit(): void {
    this.tKeys = this.initColDefs.map((obj) => obj.field);
    this.appliedSettings.canUseRowGroup = this.canUseRowGroup;
    this.subs.push(
      this.translate.get('AG_GRID').subscribe((translations) => {
        this.localeText = translations;
      }),
      this.translate.onLangChange.subscribe(async () => {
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

  ngOnChanges(changes: SimpleChanges): void {
    if (changes?.allTKeys?.currentValue?.length) {
      this.getAllTKeys();
    }
    if (changes?.list?.currentValue?.length) {
      this.list = changes?.list?.currentValue;
      this.getList();
      if (!this.allTKeys?.length) {
        this.allTKeys = Object.keys(changes?.list?.currentValue[0]);
        this.getAllTKeys();
      }
    }
    if (changes?.filters?.currentValue) {
      this.filters = { ...changes?.filters?.currentValue };
      this.buildTranslatedColumnDefs();
    }
  }

  getList(): void {
    this.list = this.list.map((row, index) => ({
      ...row,
      uniqueId: `${row.Barcode}${row.DocId + row.DocNo}row-${index}`,
    }));
    if (this.appliedSettings?.normalOrGrouped === 'grouped') {
      this.loadGroupedData(this.list);
    } else {
      this.loadNormalData(this.list);
    }
    this.calculateAndSetTotals();
  }

  getAllTKeys(): void {
    this.tKeys = [
      ...this.tKeys,
      ...this.allTKeys.filter((el: string) => !this.tKeys.includes(el)),
    ];
    this.buildTranslatedColumnDefs();
  }

  onGridReady(params: GridReadyEvent) {
    this.gridApi = params.api;
    this.buildTranslatedColumnDefs();
  }

  buildTranslatedColumnDefs(): void {
    const toggleColumn = {
      headerName: '',
      field: 'expandToggle',
      minWidth: 20,
      cellRenderer: GroupCellRendererSharedComponent,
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
        if (field.toLowerCase()?.includes('docname') && this.getDocTypeAsName) {
          colDef.valueFormatter = (params: any) =>
            params?.data?.DocType
              ? this.translate?.instant(
                  this.getDocTypeName(params?.data?.DocType)
                )
              : null;
        }
        if (this.fieldsForFormatters?.length) {
          const matchFormatter = this.fieldsForFormatters.find(
            (f) => f.field === field
          );
          if (matchFormatter) {
            colDef.valueFormatter = matchFormatter.valueFormatter;
          }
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
      cellRenderer: this.actionsComponent,
      cellRendererParams: {
        filter: this.filters || null,
      },
      width: 100,
      sortable: false,
      filter: false,
      resizable: false,
    });
    this.colDefs = fullDefs;
    this.updateGrid(fullDefs);
  }

  getDocTypeName(value: number): any {
    return this.movementSources.find((el) => el.value == value)?.name;
  }

  updateGrid(fullDefs: any[]): void {
    const savedState = this.helpers.getItemFromLocalStorage(
      this.gridColumnsState
    );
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

  loadGroupedData(data: any[]) {
    this.groupedData = this.buildGroupedRows(data);
    this.groupedData.forEach((group) => {
      group.children.forEach((child: any, i: number) => {
        if (!child.uniqueId) {
          child.uniqueId = `'group-${group[this.tableGroupByField]}-${i}`;
        }
      });
    });
    this.flattenedData = this.groupedData;
    this.visibleRows = this.appliedSettings?.isPaged
      ? this.helpers.getPaginatedList(this.pageNo, this.flattenedData)
      : this.flattenedData;
  }

  loadNormalData(data: any[]) {
    this.filteredNormalRows = data;
    this.visibleRows = this.appliedSettings?.isPaged
      ? this.helpers.getPaginatedList(this.pageNo, data)
      : data;
  }

  buildGroupedRows(data: any[]): any[] {
    const grouped: any[] = [];
    const groupMap = new Map<string, any[]>();
    data.forEach((row) => {
      const fieldName = row[this.tableGroupByField];
      if (!groupMap.has(fieldName)) {
        groupMap.set(fieldName, []);
      }
      groupMap.get(fieldName)!.push(row);
    });
    groupMap.forEach((children, fieldName) => {
      grouped.push({
        isGroup: true,
        collapsed: true,
        [this.tableGroupByField]: fieldName,
        children,
        uniqueId: 'group-' + fieldName,
      });
    });

    return grouped;
  }

  calculateAndSetTotals(): void {
    if (!this.appliedSettings?.aggOption) return;
    if (this.appliedSettings.normalOrGrouped === 'grouped') {
      this.pinnedBottomRowData = [];
      return;
    }
    if (!Array.isArray(this.list) || this.list.length === 0) {
      this.pinnedBottomRowData = [];
      return;
    }
    const pageFooterRow: any = {
      [this.totalTextPlaceField]:
        this.translate.instant(this.appliedSettings?.aggOption) + ' (Page)',
    };
    const overallFooterRow: any = {
      [this.totalTextPlaceField]:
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

  onColumnFilter() {
    const filterModel = this.gridApi.getFilterModel();
    this.pageNo = 1;
    let data = [...this.list];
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

  onColumnChange(): void {
    const state = this.gridApi.getColumnState();
    this.helpers.setItemToLocalStorage(this.gridColumnsState, state);
  }

  formatDate = (value: any): string => {
    return this.datePipe.transform(value, 'dd/MM/yyyy HH:mm:ss') || value;
  };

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

  onQuickFilterChanged(event: any): void {
    this.pageNo = 1;
    const allRows = this.list || [];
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

  openMultiselect(multiSelect: MultiSelect): void {
    let currentOverlayState = this.helpers.showOverlay();
    this.helpers.showOverlay.set(!currentOverlayState);
    multiSelect.show();
  }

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
          : this.list;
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
    this.helpers.setItemToLocalStorage(this.gridColumnsState, currentState);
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

  printPdf(): void {
    this.printPdfEmitted.emit();
  }
}
