import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { RouterModule } from '@angular/router';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import {
  generalLookupsApi,
  receiveOrderTransportApi,
  spendOrderTransportApi,
} from '@constants/api.constant';
import { PAGE_SIZE } from '@constants/general.constant';
import { Toast } from '@enums/toast.enum';
import { IPagination } from '@models/IPagination.model';
import { NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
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
import { firstValueFrom, Subscription, tap } from 'rxjs';
import { Router } from '@angular/router';

@Component({
  selector: 'app-spend-transport-order',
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
    NgbPaginationModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
  ],
  templateUrl: './spend-transport-order.component.html',
})
export class SpendTransportOrderComponent implements OnInit {
  pageData: any[] = [];
  pageNo = 1;
  _selectedColumns: any[] = [];
  pagination: IPagination;
  filters: any;
  rentUnitReportInit: any;
  showClearFilters: any;
  filterForm: FormGroup;
  selectedRows: any[] = [];
  allColumns: any[] = [];
  subs: Subscription[] = [];
  changedColumns: any;
  total = new FormControl(0);
  count = new FormControl(0);
  pageSize = PAGE_SIZE;
  tableStorage = 'spend-transport-report-table';
  defaultStorage = 'spend-transport-report-default-selected';
  clientsApi = `${generalLookupsApi}/CustomerByTerm`;
  spendTypes = [
    {
      name: 'convertedToSaleInvoice',
      value: 1,
    },
    {
      name: 'notConvertedToSaleInvoice',
      value: 2,
    },
    {
      name: 'both',
      value: 3,
    },
  ];
  defaultSelected: any[] = [
    { field: 'CreatedDate', header: 'transactionDate' },
    { field: 'DocNo', header: 'DocNo' },
    { field: 'ClientName', header: 'ClientName' },
    { field: 'TotalInvoice', header: 'TotalInvoice' },
  ];
  router = inject(Router);
  translate = inject(TranslateService);
  dataService = inject(DataService);
  tableService = inject(TableService);
  helpers = inject(HelpersService);
  fb = inject(FormBuilder);
  spinner = inject(NgxSpinnerService);
  toast = inject(ToastService);

  async ngOnInit() {
    this.initForm();
    this.helpers.setItemToLocalStorage(this.tableStorage, {
      ...this.helpers.getItemFromLocalStorage(this.tableStorage),
      selection: [],
    });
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
      this.pageData?.length
        ? this.pageData[0]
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
    let clientId;
    let spendType;
    this.filterForm = this.fb.group({
      fromDate: [fromDate],
      toDate: [toDate],
      spendType: [spendType],
      clientId: [clientId, [Validators.required]],
    });
  }

  applyFilter() {
    this.showClearFilters = true;
    this.filters = {
      ...this.filterForm.value,
      pageNumber: this.pageNo,
      pageSize: this.pageSize,
      toDate: this.helpers.formatDate(this.filterForm.value.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value.fromDate),
    };
    this.getPageData();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.pageData = [];
  }

  page(ev: any): void {
    this.pageNo = ev;
    this.getPageData();
  }

  getPageData() {
    this.spinner.show();
    this.helpers.cleanNullValues(this.filters);
    firstValueFrom(
      this.dataService
        .post(
          `${receiveOrderTransportApi}/GetSpendStorageTransportByClient`,
          this.filters
        )
        .pipe(
          tap(async (res) => {
            if (res?.IsSuccess) {
              this.spinner.hide();
              this.setData(res.Obj);
              await this.InitTable();
            }
          })
        )
    );
  }

  setData(res: any) {
    this.pageData = res.Data;
    this.pagination = {
      TotalCount: res.TotalCount,
    };
  }

  send(): void {
    let dataId = this.selectedRows.map((el) => el.Id);
    this.selectedRows = [];
    let getStored = this.helpers.getItemFromLocalStorage(this.tableStorage);
    this.helpers.setItemToLocalStorage(this.tableStorage, {
      ...getStored,
      selection: [],
    });

    this.spinner.show();
    firstValueFrom(
      this.dataService
        .post(
          `${spendOrderTransportApi}/ConvertSpendStorageTransportToSaleInv`,
          dataId
        )
        .pipe(
          tap((res) => {
            if (res.IsSuccess) {
              this.spinner.hide();
              this.toast.show(Toast.send, {
                classname: Toast.success,
              });
              this.clearFilters();
            }
          })
        )
    );
  }
}
