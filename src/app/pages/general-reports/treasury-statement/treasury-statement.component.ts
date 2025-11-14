import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { apiUrl, branchesApi } from '@constants/api.constant';
import { IPagination } from '@models/IPagination.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { TableService } from '@services/table.service';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { TableModule } from 'primeng/table';
import { Subscription, firstValueFrom, tap } from 'rxjs';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { NgxSpinnerService } from 'ngx-spinner';
import { RouterModule } from '@angular/router';
import { NgbModal, NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { OthersOptionsComponent } from './others-options/others-options.component';

@Component({
  standalone: true,
  imports: [
    TranslateModule,
    ReactiveFormsModule,
    TableModule,
    ButtonModule,
    MultiSelectModule,
    FormsModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    CommonModule,
    InlineSVGModule,
    FormatValuePipe,
    RouterModule,
    NgbPaginationModule,
  ],
  providers: [DatePipe],
  selector: 'app-treasury-statement',
  templateUrl: './treasury-statement.component.html',
})
export class TreasuryStatementComponent implements OnInit {
  filters: any;
  branches: any;
  pageNo = 1;
  totalDebit = new FormControl(0);
  totalCredit = new FormControl(0);
  totalBalance = new FormControl(0);
  previousDebit = new FormControl(0);
  previousCredit = new FormControl(0);
  previousBalance = new FormControl(0);
  treasuries: any;
  treasuryStatementList: any[] = [];
  changedColumns: any;
  showClearFilters: any;
  filterForm: FormGroup;
  allColumns: any[] = [];
  pagination: IPagination;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  tableStorage = 'treasury-statement-list-table';
  defaultStorage = 'treasury-statement-list-default-selected';
  defaultSelected: any[] = [
    { field: 'TreasuryName', header: 'TreasuryName' },
    { field: 'DocNo', header: 'DocNo' },
    { field: 'DocDate', header: 'DocDate' },
    { field: 'DocName', header: 'DocType' },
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
  ];

  fb = inject(FormBuilder);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  tableService = inject(TableService);
  translate = inject(TranslateService);
  spinner = inject(NgxSpinnerService);
  datePipe = inject(DatePipe);
  modal = inject(NgbModal);

  async ngOnInit() {
    this.getBranches();
    this.getTreasuries();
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
      this.treasuryStatementList?.length
        ? this.treasuryStatementList[0]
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

  columnsReorder(ev: any): void {
    this._selectedColumns = ev.columns;
    this.helpers.setItemToLocalStorage(this.defaultStorage, ev.columns);
  }

  getBranches(): void {
    firstValueFrom(
      this.dataService.get(`${branchesApi}/GetAllForDropDown`).pipe(
        tap((res) => {
          this.branches = res;
          this.branches.forEach((el: any) => {
            el['selectAllGroup'] = 'selectAllGroup';
            el['selected'] = false;
          });
        })
      )
    );
  }

  getTreasuries(): void {
    firstValueFrom(
      this.dataService.get(`${apiUrl}/Treasury/GetAllForDropDown`).pipe(
        tap((res) => {
          this.treasuries = res;
          this.treasuries.forEach((el: any) => {
            el['selectAllGroup'] = 'selectAllGroup';
            el['selected'] = false;
          });
        })
      )
    );
  }

  initForm(): void {
    let fromDate;
    let toDate;
    let branches;
    let treasuryId;
    let isPaged = true;
    let showPreviousBalance;
    this.filterForm = this.fb.group({
      fromDate: [fromDate],
      toDate: [toDate],
      branches: [branches],
      isPaged: [isPaged],
      showPreviousBalance: [showPreviousBalance],
      treasuryId: [treasuryId, Validators.required],
    });
  }

  applyFilter() {
    this.showClearFilters = true;
    this.filters = {
      ...this.filterForm.value,
      toDate: this.helpers.formatDate(this.filterForm.value.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value.fromDate),
    };
    this.getTreasuryStatementList();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.treasuryStatementList = [];
  }

  getTreasuryStatementList(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPos_TreasuryManagement/TreasuryStatment`,
          this.filters
        )
        .pipe(
          tap(async (res) => {
            if (res?.IsSuccess) {
              this.treasuryStatementList = res.Obj.Transactions;
              await this.InitTable();
              this.previousDebit.setValue(res.Obj.PreviuosBalanceDebit);
              this.previousCredit.setValue(res.Obj.PreviuosBalanceCredit);
              this.previousBalance.setValue(res.Obj.PreviuosBalance);
              this.totalDebit.setValue(res.Obj.TotalDebit);
              this.totalCredit.setValue(res.Obj.TotalCredit);
              this.totalBalance.setValue(res.Obj.Balance);
              this.spinner.hide();
            }
          })
        )
    );
  }

  page(ev: any) {
    this.pageNo = ev;
  }

  printPdf(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPos_TreasuryManagement/PrintTreasuryStatmentReport`,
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
    let data = this.treasuryStatementList.map((obj) => {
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
    this.helpers.exportToExcel(data, 'كشف حساب الخزنة');
  }

  getRoute(docType: number): any {
    return this.invoicesRoutes.find((doc) => doc.docType == docType)?.route;
  }

  openOtherOptions(): void {
    const modalRef = this.modal.open(OthersOptionsComponent, {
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
