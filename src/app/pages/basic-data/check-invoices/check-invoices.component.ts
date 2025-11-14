import { CommonModule } from '@angular/common';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { apiUrl, branchesApi } from '@constants/api.constant';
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
  selector: 'app-check-invoices',
  templateUrl: './check-invoices.component.html',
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
export class CheckInvoicesComponent implements OnInit, OnDestroy {
  changedColumns: any;
  checkInvoices: any[] = [];
  allColumns: any[] = [];
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  pagination: IPagination;
  transactionsCount = new FormControl(0);
  filterForm: FormGroup;
  showClearFilters: boolean;
  filters: any;
  pageNo = 1;
  pageSize = PAGE_SIZE;
  tableStorage = 'check-invoices-list-table';
  defaultStorage = 'check-invoices-default-selected';
  defaultSelected: any[] = [
    { field: 'DocNo', header: 'DocNo' },
    { field: 'DocName', header: 'DocName' },
    { field: 'DocDate', header: 'DocDate' },
    { field: 'BranchName', header: 'BranchName' },
    { field: 'CreatedBy', header: 'CreatedBy' },
    { field: 'Debit', header: 'DrAmount' },
    { field: 'Credit', header: 'CrAmount' },
    { field: 'Difference', header: 'difference' },
  ];

  docTypes = [
    {
      name: 'salesInvoice',
      value: 1,
    },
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
    this.initForm();
    await this.InitTable();
  }

  initForm(): void {
    let fromDate;
    let toDate;
    let docType;
    this.filterForm = this.fb.group({
      fromDate: [fromDate],
      toDate: [toDate],
      docType: [docType, [Validators.required]],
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
      this.checkInvoices?.length
        ? this.checkInvoices[0]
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
  }

  applyFilter(): void {
    this.showClearFilters = true;
    this.filters = {
      ...this.filterForm.value,
      toDate: this.helpers.formatDate(this.filterForm.value.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value.fromDate),
    };
    this.getCheckInvoices();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.pageNo = 1;
    this.getCheckInvoices();
  }

  getCheckInvoices(): void {
    this.spinner.show();
    this.helpers.cleanNullValues(this.filters);
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPOS_ScreenSettingsNew/CheckInvoices`,
          this.filters
        )
        .pipe(
          tap((res) => {
            if (res?.Obj) {
              this.checkInvoices = res.Obj.Data;
              this.transactionsCount.setValue(res.Obj.Total);
              this.spinner.hide();
            }
          })
        )
    );
  }

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe);
  }
}
