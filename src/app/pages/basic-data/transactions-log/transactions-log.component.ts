import { CommonModule } from '@angular/common';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import {
  apiUrl,
  branchesApi,
  branchSettingsApi,
} from '@constants/api.constant';
import { PAGE_SIZE } from '@constants/general.constant';
import { IPagination } from '@models/IPagination.model';
import { NgbModal, NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { TableService } from '@services/table.service';
import { ToastService } from '@services/toast-service';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { NgxSpinnerService } from 'ngx-spinner';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { TableModule } from 'primeng/table';
import { firstValueFrom, map, Subscription, tap } from 'rxjs';

@Component({
  selector: 'app-transactions-log',
  templateUrl: './transactions-log.component.html',
  standalone: true,
  imports: [
    TableModule,
    FormsModule,
    RouterModule,
    ButtonModule,
    CommonModule,
    FormatValuePipe,
    TranslateModule,
    MultiSelectModule,
    NgbPaginationModule,
    InlineSVGModule,
    ReactiveFormsModule,
    EbtikarSelectComponent,
    EbtikarInputComponent,
  ],
})
export class TransactionsLogComponent implements OnInit, OnDestroy {
  changedColumns: any;
  branchesSettings: any;
  branches: any[];
  allColumns: any[] = [];
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  pagination: IPagination;
  filterForm: FormGroup;
  showClearFilters: boolean;
  filters: any;
  pageNo = 1;
  pageSize = PAGE_SIZE;
  tableStorage = 'transactions-log-list-table';
  defaultStorage = 'transactions-log-default-selected';
  defaultSelected: any[] = [
    { field: 'DocNo', header: 'DocNo' },
    { field: 'DocName', header: 'DocName' },
    { field: 'BranchName', header: 'BranchName' },
    { field: 'CreatedBy', header: 'CreatedBy' },
    { field: 'CreatedDate', header: 'CreatedDate' },
    { field: 'NameAr', header: 'NameAr' },
    { field: 'ProcessType', header: 'processType' },
  ];
  processTypes = [
    { name: 'create', value: 1 },
    { name: 'edit', value: 2 },
    { name: 'delete', value: 3 },
    { name: 'print', value: 4 },
    { name: 'report', value: 5 },
    // { name: 'returnDoc', value: 6 },
  ];
  docTypes = [
    {
      name: 'salesInvoice',
      value: 1,
    },
    // {
    //   name: 'salesInvoice',
    //   value: 20,
    // },
    {
      name: 'salesReturn',
      value: 2,
    },
    {
      name: 'purchasesInvoice',
      value: 3,
    },
    {
      name: 'purchasesReturn',
      value: 4,
    },
    {
      name: 'inventoryTransfers',
      value: 5,
    },
    // {
    //   name: 'treasueyTransaction',
    //   value: 6,
    // },
    {
      name: 'manualRestrictions',
      value: 7,
    },
    // {
    //   name: 'gl',
    //   value: 8,
    // },
    {
      name: 'initGl',
      value: 9,
    },
    // {
    //   name: 'offerSale',
    //   value: 10,
    // },
    {
      name: 'itemsOpeningBalances',
      value: 11,
    },
    {
      name: 'paymentVouchers',
      value: 15,
    },
    {
      name: 'receiptVouchers',
      value: 16,
    },
    {
      name: 'receivedCheques',
      value: 22,
    },
    {
      name: 'exchangeCheques',
      value: 23,
    },
    {
      name: 'rentUnits',
      value: 24,
    },
    {
      name: 'notifyDebit',
      value: 25,
    },
    // {
    //   name: 'notifyCredit',
    //   value: 26,
    // },
    {
      name: 'spendOrder',
      value: 27,
    },
    {
      name: 'receiveOrder',
      value: 28,
    },
  ];

  route = inject(ActivatedRoute);
  tableService = inject(TableService);
  translate = inject(TranslateService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  spinner = inject(NgxSpinnerService);
  modal = inject(NgbModal);
  toast = inject(ToastService);
  fb = inject(FormBuilder);

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.transactionsLog),
        tap((res) => {
          if (res.IsSuccess) {
            this.setData(res);
          }
        })
      )
    );
    this.initForm();
    this.getBranches();
    await this.InitTable();
  }

  initForm(): void {
    let branchIds;
    let fromDate;
    let toDate;
    let docNo;
    let docType;
    let processType;
    this.filterForm = this.fb.group({
      branchIds: [branchIds],
      fromDate: [fromDate],
      toDate: [toDate],
      docNo: [docNo],
      docType: [docType],
      processType: [processType],
    });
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
      this.branchesSettings?.length
        ? this.branchesSettings[0]
        : ['NameAr', 'CreatedDate'],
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

  page(ev: any) {
    this.pageNo = ev;
    this.getBranchesSettings();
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

  applyFilter(): void {
    this.showClearFilters = true;
    this.filters = {
      ...this.filterForm.value,
      toDate: this.helpers.formatDate(this.filterForm.value.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value.fromDate),
    };
    this.getBranchesSettings();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.pageNo = 1;
    this.getBranchesSettings();
  }

  getBranchesSettings(): void {
    this.spinner.show();
    let filters: any = {
      ...this.filters,
      pageNumber: this.pageNo,
      pageSize: this.pageSize,
    };
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/ExtraAndPOS_CompanySetting/TransactionLogPaged`,
          filters
        )
        .pipe(
          tap((res) => {
            if (res?.Obj) {
              this.setData(res);
              this.spinner.hide();
            }
          })
        )
    );
  }

  setData(res: any): void {
    this.branchesSettings = res.Obj.data;
    this.pagination = {
      TotalCount: res.Obj.TotalCount,
      PageSize: res.Obj.PageSize,
      PageNumber: res.Obj.PageNumber,
    };
  }

  getProcessTypeName(val: number): any {
    return this.processTypes.find((el) => el.value === val)?.name;
  }

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe);
  }
}
