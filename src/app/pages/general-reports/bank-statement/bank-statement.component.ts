import {
  FormGroup,
  FormBuilder,
  FormControl,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import {
  apiUrl,
  branchesApi,
  generalLookupsApi,
} from '@constants/api.constant';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { RouterModule } from '@angular/router';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { DataService } from '@services/data.service';
import { TableService } from '@services/table.service';
import { IPagination } from '@models/IPagination.model';
import { MultiSelectModule } from 'primeng/multiselect';
import { CommonModule, DatePipe } from '@angular/common';
import { Subscription, firstValueFrom, tap } from 'rxjs';
import { Component, OnInit, inject } from '@angular/core';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { ReportOptionsComponent } from './report-options/report-options.component';
import { NgbModal, NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { PAGE_SIZE } from '@constants/general.constant';

@Component({
  standalone: true,
  imports: [
    TableModule,
    FormsModule,
    ButtonModule,
    CommonModule,
    RouterModule,
    TranslateModule,
    InlineSVGModule,
    FormatValuePipe,
    MultiSelectModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    NgbPaginationModule,
  ],
  providers: [DatePipe],
  selector: 'app-bank-statement',
  templateUrl: './bank-statement.component.html',
})
export class BankStatementComponent implements OnInit {
  filters: any;
  pageNo = 1;
  pageSize = PAGE_SIZE;
  changedColumns: any;
  showClearFilters: any;
  filterForm: FormGroup;
  allColumns: any[] = [];
  pagination: IPagination;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  bankStatementList: any[] = [];
  totalDebit = new FormControl(0);
  totalCredit = new FormControl(0);
  totalBalance = new FormControl(0);
  previousDebit = new FormControl(0);
  previousCredit = new FormControl(0);
  previousBalance = new FormControl(0);
  tableStorage = 'bank-statement-list-table';
  branchesApi = `${branchesApi}/GetAllForDropDown`;
  banksApi = `${generalLookupsApi}/GetBanksByBranch`;
  defaultStorage = 'bank-statement-list-default-selected';
  defaultSelected: any[] = [
    { field: 'DocNo', header: 'DocNo' },
    { field: 'DocDate', header: 'DocDate' },
    { field: 'DocName', header: 'DocName' },
    { field: 'Debit', header: 'DrAmount' },
    { field: 'Credit', header: 'CrAmount' },
    { field: 'DebitBalance', header: 'DrAmountTotal' },
    { field: 'CreditBalance', header: 'CrAmountTotal' },
    { field: 'FinalBalance', header: 'finalBalance' },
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
      docType: 24,
      route: '/rent-units',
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

  fb = inject(FormBuilder);
  datePipe = inject(DatePipe);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  tableService = inject(TableService);
  translate = inject(TranslateService);
  loadingService = inject(LoadingService);
  modal = inject(NgbModal);

  async ngOnInit() {
    this.initForm();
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
      this.bankStatementList?.length
        ? this.bankStatementList[0]
        : this.defaultSelected.map((col) => col.field),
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

  columnsReorder(ev: any): void {
    this._selectedColumns = ev.columns;
    this.helpers.setItemToLocalStorage(this.defaultStorage, ev.columns);
  }

  initForm(): void {
    let fromDate;
    let toDate;
    let branches;
    let banksId;
    let isPaged = true;
    let showPreviousBalance;
    this.filterForm = this.fb.group({
      fromDate: [fromDate],
      toDate: [toDate],
      branches: [branches],
      banksId: [banksId],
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
    this.getBankStatementList();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.bankStatementList = [];
  }

  getBankStatementList(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .post(`${apiUrl}/ExtraAndPOS_Bank/BankStatment`, this.filters)
        .pipe(
          tap(async (res) => {
            if (res?.IsSuccess) {
              this.bankStatementList = res.Obj.Transactions;
              await this.InitTable();
              this.totalDebit.setValue(res.Obj.TotalDebit);
              this.totalCredit.setValue(res.Obj.TotalCredit);
              this.totalBalance.setValue(res.Obj.Balance);
              this.previousDebit.setValue(res.Obj.PreviuosBalanceDebit);
              this.previousCredit.setValue(res.Obj.PreviuosBalanceCredit);
              this.previousBalance.setValue(res.Obj.PreviuosBalance);
              this.loadingService.stop();
            }
          })
        )
    );
  }

  export(): void {
    let data = this.bankStatementList.map((obj) => {
      let newObj: any = {
        CreatedDate: this.datePipe.transform(obj.CreatedDate, 'dd/MM/yyyy')!,
        DocNo: obj.DocNo,
        DocType: obj.Name,
        CrAmount: obj.Credit,
        DrAmount: obj.Debit,
        Notes: obj.Notes,
      };
      return this.helpers.translateObjectKeys(newObj);
    });
    this.helpers.exportToExcel(data, 'كشف حساب البنك');
  }

  getRoute(docType: number): any {
    return this.invoicesRoutes.find((doc) => doc.docType == docType)?.route;
  }

  printPdf(): void {
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/ExtraAndPOS_Bank/PrintBankStatmentReport`,
          this.filters
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.helpers.getPdfFromBase64(
                res.Obj.LayoutData,
                res.Obj?.DisplayName
              );
            }
          })
        )
    );
  }

  page(ev: any): void {
    this.pageNo = ev;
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
