import {
  FormGroup,
  FormsModule,
  FormBuilder,
  ReactiveFormsModule,
  FormControl,
  Validators,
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
  suppliersApi,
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
  ],
  providers: [DatePipe],
  selector: 'app-customer-and-supplier-account-statement',
  templateUrl: './customer-and-supplier-account-statement.component.html',
})
export class CustomerAndSupplierAccountStatementComponent implements OnInit {
  filters: any;
  pageSize = PAGE_SIZE;
  branches: any;
  clientsOrSuppliers: any[];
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
  tableStorage = 'customer-account-statement-list-table';
  defaultStorage = 'customer-account-statement-default-selected';
  defaultSelected: any[] = [
    { field: 'DocNo', header: 'docNo' },
    { field: 'DocDate', header: 'DocDate' },
    { field: 'DocName', header: 'DocType' },
    { field: 'PersonalDebit', header: 'DrAmount' },
    { field: 'PersonalCredit', header: 'CrAmount' },
    { field: 'DebitBalance', header: 'DrAmountTotal' },
    { field: 'CreditBalance', header: 'CrAmountTotal' },
    { field: 'FinalBalance', header: 'finalBalance' },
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
      docType: 3,
      route: '/purchase-invoice',
    },
    {
      docType: 4,
      route: '/purchase-return',
    },
    {
      docType: 15,
      route: '/payment-vouchers',
    },
    {
      docType: 16,
      route: '/receipt-vouchers',
    },
    {
      docType: 7,
      route: '/manual-restrictions',
    },
    {
      docType: 9,
      route: '/initGl',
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
    this.getClientsOrSuppliers();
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

  getClientsOrSuppliers(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService.get(`${suppliersApi}/SupplierManagementInit`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.spinner.hide();
            this.clientsOrSuppliers = res.Obj.clientWithSuppliersData;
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
    let supplierId;
    let branchId;
    let isDetailed;
    let isPaged = true;
    let showPreviousBalance;
    let client;
    let supplier;
    let clientAndSupplier;
    let commonVal = 3;

    this.filterForm = this.fb.group({
      toDate: [toDate],
      payment: [payment],
      clientId: [clientId, [Validators.required]],
      fromDate: [fromDate],
      client: [client],
      branchId: [branchId],
      isDetailed: [isDetailed],
      isPaged: [isPaged],
      showPreviousBalance: [showPreviousBalance],
      supplier: [supplier],
      supplierId: [supplierId],
      clientAndSupplier: [clientAndSupplier],
      commonVal: [commonVal],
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
          `${apiUrl}/XtraAndPOS_SupplierNew/GetClientAndSupplierAccountStatment`,
          this.filters
        )
        .pipe(
          tap(async (res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.customerAccountStatement = res.Obj.Data;
              await this.initTable();
              this.totalDebt.setValue(res.Obj.TotalDebet);
              this.totalCredit.setValue(res.Obj.TotalCredit);
              this.Balance.setValue(res.Obj.Balance);
              this.previousDebit.setValue(res.Obj.PreviuosBalanceDebit);
              this.previousCredit.setValue(res.Obj.PreviuosBalanceCredit);
              this.previousBalance.setValue(res.Obj.PreviuosBalance);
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
          `${apiUrl}/XtraAndPOS_SupplierNew/GetClientAndSupplierAccountStatmentReport`,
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
        CrAmount: obj.PersonalCredit,
        DrAmount: obj.PersonalDebit,
        Notes: obj.Notes,
        DrAmountTotal: obj.DebitBalance,
        CrAmountTotal: obj.CreditBalance,
        finalBalance: obj.FinalBalance,
      };
      return this.helpers.translateObjectKeys(newObj);
    });
    this.helpers.exportToExcel(data, 'كشف حساب عميل / مورد');
  }

  getRoute(docType: number): any {
    return this.invoicesRoutes.find((doc) => doc.docType == docType)?.route;
  }

  changeClientOrSupplier(ev: any): void {
    if (!ev) return;
    this.filterForm.patchValue({
      supplierId: ev?.SupplierId,
    });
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
