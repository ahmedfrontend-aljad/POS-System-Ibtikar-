import { CommonModule, DatePipe } from '@angular/common';
import { Component, inject, Input, OnInit } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { apiUrl } from '@constants/api.constant';
import { Movement_Sources, PAGE_SIZE } from '@constants/general.constant';
import { IPagination } from '@models/IPagination.model';
import {
  NgbActiveOffcanvas,
  NgbPaginationModule,
} from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { TableService } from '@services/table.service';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { NgxSpinnerModule, NgxSpinnerService } from 'ngx-spinner';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { TableModule } from 'primeng/table';
import { firstValueFrom, Subscription, tap } from 'rxjs';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { RouterModule } from '@angular/router';

@Component({
  standalone: true,
  imports: [
    EbtikarInputComponent,
    TranslateModule,
    TableModule,
    ButtonModule,
    MultiSelectModule,
    FormsModule,
    CommonModule,
    InlineSVGModule,
    FormatValuePipe,
    NgbPaginationModule,
    NgxSpinnerModule,
    RouterModule,
    ReactiveFormsModule,
  ],
  providers: [DatePipe],
  selector: 'app-account-transactions',
  templateUrl: './account-transactions.component.html',
})
export class AccountTransactionsComponent implements OnInit {
  @Input() filters: any;
  accountTransactionsList: any[] = [];
  changedColumns: any;
  subs: Subscription[] = [];
  allColumns: any[] = [];
  _selectedColumns: any[] = [];
  pageSize = PAGE_SIZE;
  pageNo: number = 1;
  totalCredit = new FormControl(0);
  totalDebt = new FormControl(0);
  balance = new FormControl(0);
  totalTransactions = new FormControl(0);
  previousDebit = new FormControl(0);
  previousCredit = new FormControl(0);
  previousBalance = new FormControl(0);
  isPaged = new FormControl(true);
  pagination: IPagination;
  movementSources = Movement_Sources;
  tableStorage = 'account-transactions-list-table';
  defaultStorage = 'account-transactions-default-selected';
  defaultSelected: any[] = [
    { field: 'DocDate', header: 'DocDate' },
    { field: 'DocNo', header: 'DocNo' },
    { field: 'DocName', header: 'DocName' },
    { field: 'BranchName', header: 'BranchName' },
    { field: 'ClientName', header: 'ClientName' },
    { field: 'SupplierName', header: 'SupplierName' },
    { field: 'AccTreeName', header: 'AccTreeName' },
    { field: 'AccTreeCode', header: 'AccTreeCode' },
    { field: 'Debit', header: 'DrAmount' },
    { field: 'Credit', header: 'CrAmount' },
    { field: 'DebitBalance', header: 'DrAmountTotal' },
    { field: 'CreditBalance', header: 'CrAmountTotal' },
    { field: 'FinalBalance', header: 'finalBalance' },
  ];

  spinner = inject(NgxSpinnerService);
  dataService = inject(DataService);
  tableService = inject(TableService);
  translate = inject(TranslateService);
  helpers = inject(HelpersService);
  activeDrawer = inject(NgbActiveOffcanvas);
  datePipe = inject(DatePipe);

  async ngOnInit() {
    this.getAccountTransactions();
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
      this.accountTransactionsList?.length
        ? this.accountTransactionsList[0]
        : ['AccTreeCode', 'AccTreeName', 'CrAmount', 'DrAmount'],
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

  getAccountTransactions(): void {
    this.spinner.show('containerSpinner');
    this.filters = {
      ...this.filters,
    };
    firstValueFrom(
      this.dataService
        .post(`${apiUrl}/Ldger/AccTransactionPaged`, this.filters)
        .pipe(
          tap(async (res) => {
            if (res?.IsSuccess) {
              this.accountTransactionsList = res.Obj.Transactions;
              this.totalCredit.setValue(res.Obj.TotalCredit);
              this.totalDebt.setValue(res.Obj.TotalDebit);
              this.balance.setValue(res.Obj.Balance);
              this.totalTransactions.setValue(res.Obj.totalRecords);
              this.previousDebit.setValue(res.Obj.PreviuosBalanceDebit);
              this.previousCredit.setValue(res.Obj.PreviuosBalanceCredit);
              this.previousBalance.setValue(res.Obj.PreviuosBalance);
              await this.InitTable();
              this.spinner.hide('containerSpinner');
            }
          })
        )
    );
  }

  page(ev: any): void {
    this.pageNo = ev;
  }

  isPagedChange(ev: any): void {
    if (!ev.target.checked) {
      this.pageNo = 1;
    }
  }

  columnsReorder(ev: any): void {
    this._selectedColumns = ev.columns;
    this.helpers.setItemToLocalStorage(this.defaultStorage, ev.columns);
  }

  export(): void {
    //Ldger/AccTransactionAll
    let data = this.accountTransactionsList.map((obj: any) => {
      let newObj: any = {
        DocDate: this.datePipe.transform(obj.DocDate, 'dd/MM/yyyy')!,
        DocNo: obj.DocNo,
        DocName: obj.DocName,
        BranchName: obj.BranchName,
        ClientName: obj.ClientName,
        SupplierName: obj.SupplierName,
        AccTreeName: obj.AccTreeName,
        AccTreeCode: obj.AccTreeCode,
        CrAmount: obj.Credit,
        DrAmount: obj.Debit,
        DrAmountTotal: obj.DebitBalance,
        CrAmountTotal: obj.CreditBalance,
        finalBalance: obj.FinalBalance,
        Notes: obj.Notes,
      };
      return this.helpers.translateObjectKeys(newObj);
    });
    this.helpers.exportToExcel(data, 'حركات حساب دفتر استاذ');
  }

  getRoute(docType: number): any {
    return this.movementSources.find((doc) => doc.value == docType)?.route;
  }
}
