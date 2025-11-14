import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { CommonModule, DatePipe } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { MultiSelectModule } from 'primeng/multiselect';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { firstValueFrom, Subscription, tap } from 'rxjs';
import { CustomTableService } from '@services/custom-table.service';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import {
  apiUrl,
  branchesApi,
  generalLookupsApi,
} from '@constants/api.constant';
import { NgxSpinnerService } from 'ngx-spinner';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { PAGE_SIZE } from '@constants/general.constant';
import { IPagination } from '@models/IPagination.model';
import { RouterModule } from '@angular/router';
import { AgGridTableComponent } from '@components/ag-grid-table/ag-grid-table.component';
import { ColDef, RowClassParams, RowStyle } from 'ag-grid-community';
import { salesAndReturnSupervisorActionsButtonsComponent } from './sales-and-return-details-supervisor';

@Component({
  standalone: true,
  imports: [
    CommonModule,
    TranslateModule,
    TableModule,
    MultiSelectModule,
    ButtonModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    ReactiveFormsModule,
    FormsModule,
    FormatValuePipe,
    NgbPaginationModule,
    RouterModule,
    AgGridTableComponent,
  ],
  providers: [DatePipe],
  selector: 'app-sales-and-return-details-supervisors',
  templateUrl: './sales-and-return-details-supervisors.component.html',
})
export class SalesAndReturnDetailsSupervisorsComponent implements OnInit {
  actionsButtonsComponent = salesAndReturnSupervisorActionsButtonsComponent;
  filterForm: FormGroup;
  salesAndReturnDetails: any[] = [];
  totals: any;
  changedColumns: any;
  allColumns: any[] = [];
  showClearFilters = false;
  clearTotals = false;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  filters: any = {};
  salesPersons: any;
  branches = [];
  pageNo = 1;
  pageSize = PAGE_SIZE;
  expandedRows: { [key: string]: boolean } = {};
  showPrint = false;
  tableStorage = 'sales-and-return-details-supervisor-table';
  defaultStorage = 'sales-and-return-details-supervisor-default-selected';
  paymentTypes = [
    { name: 'cash', value: 1 },
    { name: 'debt', value: 2 },
  ];
  defaultSelected: any[] = [
    { field: 'DocDate', header: 'DocDate' },
    { field: 'BranchName', header: 'branch' },
    { field: 'ClientName', header: 'clientName' },
    { field: 'TotalDisc', header: 'TotalDisc' },
    { field: 'TotalInvoice', header: 'TotalInvoice' },
    {
      field: 'TotalInvoiceVatAmount',
      header: 'TotalInvoiceVatAmount',
    },
    {
      field: 'TotalInvoiceAfterVat',
      header: 'TotalInvoiceAfterVat',
    },
  ];
  initColDefs: ColDef[] = [
    { field: 'CreatedBy', context: { headerNameKey: 'CreatedBy' } },
    { field: 'DocDate', context: { headerNameKey: 'DocDate' } },
    {
      field: 'BranchName',
      context: { headerNameKey: 'branch' },
    },
    {
      field: 'ClientName',
      context: { headerNameKey: 'clientName' },
    },
    {
      field: 'TotalDisc',
      context: { headerNameKey: 'TotalDisc' },
    },
    { field: 'TotalInvoice', context: { headerNameKey: 'TotalInvoice' } },
    {
      field: 'TotalInvoiceVatAmount',
      context: { headerNameKey: 'TotalInvoiceVatAmount' },
    },
    {
      field: 'TotalInvoiceAfterVat',
      context: { headerNameKey: 'TotalInvoiceAfterVat' },
    },
  ];
  numericFields = [
    'TotalDisc',
    'TotalInvoice',
    'TotalInvoiceVatAmount',
    'TotalInvoiceAfterVat',
  ];
  clientsApi = `${generalLookupsApi}/CustomerByTerm`;
  supervisorsApi = `${apiUrl}/XtraAndPos_GeneralLookups/GetSupervisor`;

  fb = inject(FormBuilder);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  translate = inject(TranslateService);
  tableService = inject(CustomTableService);
  spinner = inject(NgxSpinnerService);
  datePipe = inject(DatePipe);
  async ngOnInit() {
    this.getSalesPersons();
    this.initForm();
    await this.initTable();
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
        this.salesAndReturnDetails?.length
          ? this.salesAndReturnDetails[0]
          : this.defaultSelected.map((obj) => obj.field),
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

  getSalesPersons(): void {
    firstValueFrom(
      this.dataService.get(`${generalLookupsApi}/GetSalesPersons`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.salesPersons = res.Obj;
          }
        })
      )
    );
  }

  initForm(): void {
    let fromDate: any;
    let toDate: any;
    let superVisorId;
    let isPaged = true;
    this.filterForm = this.fb.group({
      isPaged: [isPaged],
      fromDate: [fromDate],
      toDate: [toDate],
      superVisorId: [superVisorId, Validators.required],
    });
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.showClearFilters = false;
    this.clearTotals = true;
    this.salesAndReturnDetails = [];
    this.filters = {};
  }

  applyFilter(): void {
    this.showClearFilters = true;
    this.getSalesAndReturnDetails();
  }

  getSalesAndReturnDetails(): void {
    this.spinner.show();
    this.filters = {
      ...this.filterForm.value,
      pageNumber: this.pageNo,
      pageSize: this.pageSize,
      toDate: this.helpers.formatDate(this.filterForm.value?.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value?.fromDate),
    };
    this.helpers.cleanNullValues(this.filters);
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPOS_SaleInvoices/GetSupervisorSaleAndReturninvoiceDetailReport`,
          this.filters
        )
        .pipe(
          tap(async (res) => {
            if (res.IsSuccess) {
              this.salesAndReturnDetails = res.Obj.trx.map((row: any) => {
                return {
                  ...row,
                  compositeKey: `${row.Id}-${row.DocType}`,
                };
              });
              this.totals = res.Obj.data;
              await this.initTable();
              this.spinner.hide();
              this.showPrint = true;
            }
          })
        )
    );
  }

  page(ev: any) {
    this.pageNo = ev;
  }

  fieldToFilter() {
    return this._selectedColumns.map((col) => col.field);
  }

  export(): void {
    // XtraAndPOS_SaleInvoices/SaleAndReturninvoiceDetailReportToExcel
    let data = this.salesAndReturnDetails?.map((obj: any) => {
      let newObj: any = {
        DocDate: this.datePipe.transform(obj.DocDate, 'dd/MM/yyyy')!,
        BranchName: obj.BranchName,
        ClientName: obj.ClientName,
        TotalDisc: obj.TotalDisc,
        TotalInvoice: obj.TotalInvoice,
        TotalInvoiceVatAmount: obj.TotalInvoiceVatAmount,
        TotalInvoiceAfterVat: obj.TotalInvoiceAfterVat,
      };
      return this.helpers.translateObjectKeys(newObj);
    });
    this.helpers.exportToExcel(data, 'تقرير تفصيلي مبيعات ومرتجع');
  }

  getSalesInvoicesPageTotals(fieldName: string): number {
    let list = this.helpers.getPaginatedList(
      this.pageNo,
      this.salesAndReturnDetails
    );
    let total: number = list
      .filter((obj) => obj.DocType == 1 || obj.DocType == 20)
      .map((obj: any) => obj[fieldName])
      .reduce((acc, curr) => acc + curr, 0);
    return Number(total.toFixed(2));
  }

  getSalesReturnPageTotals(fieldName: string): number {
    let list = this.helpers.getPaginatedList(
      this.pageNo,
      this.salesAndReturnDetails
    );
    let total: number = list
      .filter((obj) => obj.DocType == 2)
      .map((obj: any) => obj[fieldName])
      .reduce((acc, curr) => acc + curr, 0);
    return Number(total.toFixed(2));
  }

  printPdf(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPOS_SaleInvoices/SaleAndReturninvoiceItemsPrintReport`,
          this.filters
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.helpers.getPdfFromBase64(
                res.Obj.LayoutData,
                res.Obj.DisplayName
              );
              this.spinner.hide();
            }
          })
        )
    );
  }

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
    // Manually styled group row
    if (params.data?.isGroup) {
      return {
        backgroundColor: isDarkMode ? '#333' : '#e0e0e0',
        color: isDarkMode ? '#ffffff' : '#000000',
        fontWeight: 'bold',
      };
    }
    return {
      backgroundColor:
        rowIndex && rowIndex % 2 !== 0 ? '#add8e633' : 'rgb(250 250 250)',
      color: isDarkMode && !params.data?.StockType ? '#ffffff' : '#181D1Fs',
      fontWeight: 'normal',
    };
  };

  getRowId = (params: any) => params.data.uniqueId;
}
