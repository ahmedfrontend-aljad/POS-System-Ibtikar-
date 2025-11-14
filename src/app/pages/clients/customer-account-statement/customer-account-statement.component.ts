import {
  FormGroup,
  FormsModule,
  FormBuilder,
  ReactiveFormsModule,
  FormControl,
} from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { RouterModule } from '@angular/router';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { DataService } from '@services/data.service';
import { MultiSelectModule } from 'primeng/multiselect';
import { IPagination } from '@models/IPagination.model';
import { CommonModule, DatePipe } from '@angular/common';
import { Subscription, firstValueFrom, tap } from 'rxjs';
import { Component, OnInit, inject } from '@angular/core';
import { HelpersService } from '@services/helpers.service';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import {
  apiUrl,
  branchesApi,
  generalLookupsApi,
} from '@constants/api.constant';
import { CustomTableService } from '@services/custom-table.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { NgxSpinnerService } from 'ngx-spinner';
import { LoadingService } from '@services/loading.service';
import { NgbModal, NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { PAGE_SIZE } from '@constants/general.constant';
import { ReportOptionsComponent } from './report-options/report-options.component';
import { AgGridTableComponent } from '@components/ag-grid-table/ag-grid-table.component';
import { ColDef, RowClassParams, RowStyle } from 'ag-grid-community';
import { CustomerAccountStatementActionsButtonsComponent } from './customer-account-statement-actions-buttons';

@Component({
  standalone: true,
  imports: [
    FormsModule,
    TableModule,
    CommonModule,
    RouterModule,
    ButtonModule,
    InlineSVGModule,
    TranslateModule,
    FormatValuePipe,
    MultiSelectModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    NgbPaginationModule,
    EbtikarSelectComponent,
    AgGridTableComponent,
  ],
  providers: [DatePipe],
  selector: 'app-customer-account-statement',
  templateUrl: './customer-account-statement.component.html',
})
export class CustomerAccountStatementComponent implements OnInit {
  actionsButtonsComponent = CustomerAccountStatementActionsButtonsComponent;
  filters: any;
  pageSize = PAGE_SIZE;
  branches: any;
  clientGroups: any[];
  changedColumns: any;
  showClearFilters: any;
  filterForm: FormGroup;
  allColumns: any[] = [];
  pagination: IPagination;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  customerAccountStatement: any[] = [];
  pageNo = 1;
  totalCredit = new FormControl(0);
  totalDebt = new FormControl(0);
  Balance = new FormControl(0);
  previousDebit = new FormControl(0);
  previousCredit = new FormControl(0);
  previousBalance = new FormControl(0);
  numericFields = [
    'Debit',
    'Credit',
    'DebitBalance',
    'CreditBalance',
    'FinalBalance',
  ];
  clientsApi = `${generalLookupsApi}/CustomerByTerm`;
  tableStorage = 'customer-account-statement-list-table';
  defaultStorage = 'customer-account-statement-default-selected';
  defaultSelected: any[] = [
    { field: 'DocNo', header: 'docNo' },
    { field: 'DocDate', header: 'DocDate' },
    { field: 'DocName', header: 'DocType' },
    { field: 'ClientName', header: 'ClientName' },
    { field: 'Debit', header: 'DrAmount' },
    { field: 'Credit', header: 'CrAmount' },
    { field: 'DebitBalance', header: 'DrAmountTotal' },
    { field: 'CreditBalance', header: 'CrAmountTotal' },
    { field: 'FinalBalance', header: 'finalBalance' },
  ];
  initColDefs: ColDef[] = [
    { field: 'ClientName', context: { headerNameKey: 'ClientName' } },
    {
      field: 'DocNo',
      context: { headerNameKey: 'docNo' },
    },
    {
      field: 'DocDate',
      context: { headerNameKey: 'DocDate' },
    },
    {
      field: 'DocName',
      context: { headerNameKey: 'DocType' },
    },
    { field: 'Debit', context: { headerNameKey: 'DrAmount' } },
    { field: 'Credit', context: { headerNameKey: 'CrAmount' } },
    { field: 'DebitBalance', context: { headerNameKey: 'DrAmountTotal' } },
    { field: 'CreditBalance', context: { headerNameKey: 'CrAmountTotal' } },
    { field: 'FinalBalance', context: { headerNameKey: 'finalBalance' } },
  ];
  paymentTypes = [
    { name: 'cash', value: 2 },
    { name: 'debt', value: 1 },
    { name: 'both', value: 3 },
  ];
  invoicesRoutes = [
    {
      docType: 1,
      route: '/sales-invoice',
    },
    {
      docType: 20,
      route: '/sales-invoice',
    },
    {
      docType: 2,
      route: '/sales-return',
    },
    {
      docType: 22,
      route: '/received-cheques',
    },
    {
      docType: 23,
      route: '/exchange-cheques',
    },
    {
      docType: 24,
      route: '/rent-units',
    },
    {
      docType: 7,
      route: '/manual-restrictions',
    },
    {
      docType: 16,
      route: '/receipt-vouchers',
    },
    {
      docType: 15,
      route: '/payment-vouchers',
    },
  ];
  movementSources = this.invoicesRoutes;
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

  fb = inject(FormBuilder);
  datePipe = inject(DatePipe);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  tableService = inject(CustomTableService);
  translate = inject(TranslateService);
  loadingService = inject(LoadingService);
  spinner = inject(NgxSpinnerService);
  modal = inject(NgbModal);

  async ngOnInit() {
    this.getClientGroup();
    this.getBranches();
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
        this.customerAccountStatement?.length
          ? this.customerAccountStatement[0]
          : this.defaultSelected.map((col) => col.field),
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

  getBranches(): void {
    firstValueFrom(
      this.dataService.get(`${branchesApi}/GetAllForDropDown`).pipe(
        tap((res) => {
          this.branches = res;
        })
      )
    );
  }

  getClientGroup(): void {
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/ExtraAndPOS_Gl/AccountStatementInfo`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.clientGroups = res.Obj.clientGroupss;
            }
          })
        )
    );
  }

  initForm(): void {
    let toDate;
    let payment;
    let fromDate;
    let clientId;
    let clientGroup;
    let branchId;
    let isDetailed;
    let isPaged = true;
    let showPreviousBalance;
    this.filterForm = this.fb.group({
      toDate: [toDate],
      payment: [payment],
      clientId: [clientId],
      fromDate: [fromDate],
      clientGroup: [clientGroup],
      branchId: [branchId],
      isDetailed: [isDetailed],
      isPaged: [isPaged],
      showPreviousBalance: [showPreviousBalance],
    });
  }

  applyFilter() {
    this.showClearFilters = true;
    this.filters = {
      ...this.filterForm.value,
      toDate: this.helpers.formatDate(this.filterForm.value.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value.fromDate),
    };
    this.helpers.cleanNullValues(this.filters);
    this.getCustomerAccountStatement();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.customerAccountStatement = [];
  }

  getCustomerAccountStatement(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPosMobileReport/ClientAccountStatementGl`,
          this.filters
        )
        .pipe(
          tap(async (res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.customerAccountStatement = res.Obj.resultObj.trans;
              console.log(this.customerAccountStatement);

              await this.initTable();
              this.totalDebt.setValue(res.Obj.totalDebit);
              this.totalCredit.setValue(res.Obj.totalCredit);
              this.Balance.setValue(res.Obj.balance);
              this.previousDebit.setValue(res.Obj.previousDebit);
              this.previousCredit.setValue(res.Obj.previousCredit);
              this.previousBalance.setValue(res.Obj.previousBalance);
            }
          })
        )
    );
  }

  page(ev: any): void {
    this.pageNo = ev;
  }

  printPdf(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPosMobileReport/ClientAccountStatementReport`,
          this.filters
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.spinner.hide();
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
    let data = this.customerAccountStatement.map((obj) => {
      let newObj: any = {
        DocDate: this.datePipe.transform(obj.DocDate, 'dd/MM/yyyy')!,
        DocNo: obj.DocNo,
        DocType: obj.DocName,
        ClientName: obj.ClientName,
        CrAmount: obj.Credit,
        DrAmount: obj.Debit,
        Notes: obj.Notes,
        DrAmountTotal: obj.DebitBalance,
        CrAmountTotal: obj.CreditBalance,
        finalBalance: obj.FinalBalance,
      };
      return this.helpers.translateObjectKeys(newObj);
    });
    this.helpers.exportToExcel(data, 'كشف حساب عميل');
  }

  getRoute(docType: number): any {
    return this.invoicesRoutes.find((doc) => doc.docType == docType)?.route;
  }

  openOtherOptions(): void {
    const modalRef = this.modal.open(ReportOptionsComponent, {
      windowClass: 'lg',
    });
    modalRef.componentInstance.form = this.filterForm;
    modalRef.result.then((res) => {
      if (res) {
        if (res.isPaged) {
          this.pageNo = 1;
        }
        this.filters = {
          ...this.filters,
          ...res,
        };
      }
    });
  }
}
