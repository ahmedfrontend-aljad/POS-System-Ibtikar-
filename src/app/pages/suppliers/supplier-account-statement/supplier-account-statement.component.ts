import {
  tap,
  debounceTime,
  Subscription,
  firstValueFrom,
  distinctUntilChanged,
} from 'rxjs';
import {
  FormGroup,
  Validators,
  FormsModule,
  FormBuilder,
  FormControl,
  ReactiveFormsModule,
} from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { CommonModule, DatePipe } from '@angular/common';
import { NgxSpinnerService } from 'ngx-spinner';
import { apiUrl, branchesApi } from '@constants/api.constant';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { DataService } from '@services/data.service';
import { TableService } from '@services/table.service';
import { PAGE_SIZE } from '@constants/general.constant';
import { IPagination } from '@models/IPagination.model';
import { MultiSelectModule } from 'primeng/multiselect';
import { Component, inject, OnInit } from '@angular/core';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { HelpersService } from '@services/helpers.service';
import { NgbModal, NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { RouterModule } from '@angular/router';
import { Header } from 'primeng/api';
import { ReportOptionsComponent } from './report-options/report-options.component';

@Component({
  selector: 'app-supplier-account-statement',
  standalone: true,
  imports: [
    TableModule,
    FormsModule,
    ButtonModule,
    CommonModule,
    TranslateModule,
    InlineSVGModule,
    FormatValuePipe,
    MultiSelectModule,
    ReactiveFormsModule,
    NgbPaginationModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    RouterModule,
  ],
  providers: [DatePipe],
  templateUrl: './supplier-account-statement.component.html',
})
export class SupplierAccountStatementComponent implements OnInit {
  filters: any;
  totalDebit = new FormControl(0);
  totalCredit = new FormControl(0);
  totalBalance = new FormControl(0);
  searchControl = new FormControl();
  previousDebit = new FormControl(0);
  previousCredit = new FormControl(0);
  previousBalance = new FormControl(0);
  supplierAccountStatementList: any[] = [];
  branches: any[] = [];
  changedColumns: any;
  showClearFilters: any;
  filterForm: FormGroup;
  allColumns: any[] = [];
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  pageNo = 1;
  pageSize = PAGE_SIZE;
  suppliersApi = `${apiUrl}/XtraAndPOS_Global/SupplierByTerm`;
  tableStorage = 'supplier-account-statement-list-table';
  defaultStorage = 'supplier-account-statement-list-default-selected';
  paymentTypes = [
    { name: 'cash', value: 1 },
    { name: 'debt', value: 2 },
    { name: 'both', value: 3 },
  ];
  defaultSelected: any[] = [
    { field: 'DocDate', header: 'DocDate' },
    { field: 'DocNo', header: 'DocNo' },
    { field: 'DocName', header: 'DocName' },
    { field: 'SupplierName', header: 'SupplierName' },
    { field: 'PersonalDebit', header: 'DrAmount' },
    { field: 'PersonalCredit', header: 'CrAmount' },
    { field: 'DebitBalance', header: 'DrAmountTotal' },
    { field: 'CreditBalance', header: 'CrAmountTotal' },
    { field: 'FinalBalance', header: 'finalBalance' },
    { field: 'Notes', header: 'Notes' },
  ];
  invoicesRoutes = [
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
  ];

  datePipe = inject(DatePipe);
  fb = inject(FormBuilder);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  tableService = inject(TableService);
  translate = inject(TranslateService);
  spinner = inject(NgxSpinnerService);
  modal = inject(NgbModal);

  async ngOnInit() {
    this.getBranches();
    this.initForm();
    this.subs.push(
      this.searchControl.valueChanges
        .pipe(
          distinctUntilChanged(),
          debounceTime(500),
          tap(() => {
            this.pageNo = 1;
            this.getSupplierStatementList();
          })
        )
        .subscribe()
    );
    await this.InitTable();
  }

  async InitTable() {
    await this.initTableColumns();
    this.subs.push(
      this.translate.onLangChange.subscribe(async () => {
        await this.initTableColumns();
      })
    );
  }

  async initTableColumns() {
    this.allColumns = this.tableService.tableColumns(
      this.supplierAccountStatementList?.length
        ? this.supplierAccountStatementList[0]
        : ['CreatedDate', 'DocNo', 'Name', 'Debit', 'Credit', 'Notes'],
      this.defaultSelected
    );

    [this.changedColumns, this._selectedColumns] =
      await this.tableService.storageFn(
        this.defaultSelected,
        this.defaultStorage,
        this._selectedColumns
      );
  }

  changeInHideShow(ev: any): void {
    this._selectedColumns = ev.value;
    this.helpers.setItemToLocalStorage(
      this.defaultStorage,
      this._selectedColumns
    );
    if (this.helpers.checkItemFromLocalStorage(this.tableStorage)) {
      let ts = this.helpers.getItemFromLocalStorage(this.tableStorage);
      let tsIndex: any = ts?.columnOrder.findIndex(
        (el: any) => el === ev.itemValue.field
      );
      if (tsIndex >= 0) {
        ts.columnOrder.splice(tsIndex, 1);
      } else {
        ts.columnOrder.push(ev.itemValue.field);
      }
      this.helpers.setItemToLocalStorage(this.tableStorage, ts);
    }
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

  initForm(): void {
    let fromDate;
    let toDate;
    let supplierId;
    let payment;
    let branchId;
    let isDetailed;
    let isPaged = true;
    let showPreviousBalance;

    this.filterForm = this.fb.group({
      fromDate: [fromDate],
      toDate: [toDate],
      supplierId: [supplierId, [Validators.required]],
      payment: [payment],
      branchId: [branchId],
      isPaged: [isPaged],
      isDetailed: [isDetailed],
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
    this.getSupplierStatementList();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.supplierAccountStatementList = [];
  }

  getSupplierStatementList(): void {
    this.filters = {
      ...this.filters,
      pageNumber: this.pageNo,
      pageSize: PAGE_SIZE,
    };
    if (this.searchControl?.value) {
      this.filters.searchValue = this.searchControl.value;
    }
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPOS_SupplierNew/SearchSupplierAccount`,
          this.filters
        )
        .pipe(
          tap(async (res) => {
            if (res?.IsSuccess) {
              this.supplierAccountStatementList = res.Obj.Data;
              this.totalDebit.setValue(res.Obj.TotalDebet);
              this.totalCredit.setValue(res.Obj.TotalCredit);
              this.totalBalance.setValue(res.Obj.Balance);
              this.previousDebit.setValue(res.Obj.PreviuosBalanceDebit);
              this.previousCredit.setValue(res.Obj.PreviuosBalanceCredit);
              this.previousBalance.setValue(res.Obj.PreviuosBalance);
              this.spinner.hide();
              await this.InitTable();
            }
          })
        )
    );
  }

  export(): void {
    // XtraAndPOS_SupplierNew/ExportSupplierStatmentToExcel
    let exportedData = this.supplierAccountStatementList.map((obj: any) => {
      let newObj: any = {
        DocDate: this.datePipe.transform(obj.DocDate, 'dd/MM/yyyy')!,
        SupplierName: obj.SupplierName,
        DocNo: obj.DocNo,
        DocType: obj.DocName,
        CrAmount: obj.PersonalCredit,
        DrAmount: obj.PersonalDebit,
        DrAmountTotal: obj.DebitBalance,
        CrAmountTotal: obj.CreditBalance,
        finalBalance: obj.FinalBalance,
        Notes: obj.Notes,
      };
      return this.helpers.translateObjectKeys(newObj);
    });
    this.helpers.exportToExcel(exportedData, 'كشف حساب مورد');
  }

  page(ev: any): void {
    this.pageNo = ev;
  }

  printPdf(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPOS_SupplierNew/SupplierAccountStatementReport`,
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
