import {
  OnInit,
  inject,
  OnChanges,
  Component,
  SimpleChanges,
} from '@angular/core';
import {
  FormGroup,
  Validators,
  FormsModule,
  FormBuilder,
  ReactiveFormsModule,
} from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { CommonModule } from '@angular/common';
import { NgxSpinnerService } from 'ngx-spinner';
import { apiUrl, branchesApi } from '@constants/api.constant';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { DataService } from '@services/data.service';
import { TableService } from '@services/table.service';
import { MultiSelectModule } from 'primeng/multiselect';
import { PAGE_SIZE } from '@constants/general.constant';
import { IPagination } from '@models/IPagination.model';
import { firstValueFrom, Subscription, tap } from 'rxjs';
import { HelpersService } from '@services/helpers.service';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';

@Component({
  standalone: true,
  imports: [
    FormsModule,
    TableModule,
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
  ],
  selector: 'app-sent-return-invoices',
  templateUrl: './sent-return-invoices.component.html',
})
export class SentReturnInvoicesComponent implements OnInit, OnChanges {
  pageNo = 1;
  filters: any;
  changedColumns: any;
  pageSize = PAGE_SIZE;
  filterForm: FormGroup;
  allColumns: any[] = [];
  pagination: IPagination;
  showClearFilters = false;
  subs: Subscription[] = [];
  sentReturnedInvoices: any[];
  _selectedColumns: any[] = [];
  branches: any[] = [];
  tableStorage = 'sent-return-invoices-list-table';
  defaultStorage = 'sent-return-invoices-list-default-selected';
  printPdfApi = `${apiUrl}/XtraAndPos_ZatcaServices/PrintSaleInvZatcQr`;
  defaultSelected: any[] = [
    { field: 'BranchName', header: 'BranchName' },
    { field: 'DocDate', header: 'DocDate' },
    { field: 'ClientName', header: 'ClientName' },
    { field: 'TotalDisc', header: 'TotalDisc' },
    { field: 'TotalInvoice', header: 'TotalInvoice' },
    { field: 'TotalInvoiceVatAmount', header: 'TotalInvoiceVatAmount' },
    { field: 'TotalInvoiceAfterVat', header: 'TotalInvoiceAfterVat' },
  ];

  fb = inject(FormBuilder);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  spinner = inject(NgxSpinnerService);
  tableService = inject(TableService);
  translate = inject(TranslateService);

  async ngOnInit() {
    this.initForm();
    this.getSentReturnedInvoices();
    this.getBranches();
    await this.InitTable();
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
      this.sentReturnedInvoices?.length
        ? this.sentReturnedInvoices[0]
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
    let branchIds;
    this.filterForm = this.fb.group({
      fromDate: [fromDate],
      toDate: [toDate],
      branchIds: [branchIds],
    });
  }

  applyFilter(): void {
    this.showClearFilters = true;
    this.filters = {
      ...this.filterForm.value,
      toDate: this.helpers.formatDate(this.filterForm.value.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value.fromDate),
    };
    this.helpers.cleanNullValues(this.filters);
    this.getSentReturnedInvoices();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.pageNo = 1;
    this.getSentReturnedInvoices();
  }

  getSentReturnedInvoices(): void {
    let params = {
      pageNumber: this.pageNo,
      pageSize: this.pageSize,
    };
    if (this.filters) {
      params = { ...params, ...this.filters };
    }
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPos_ZatcaServices/GetReturnSaleInvoicesSentpaged`,
          this.filterForm.value.branchIds
            ? this.filterForm.value.branchIds
            : null,
          {
            params,
          }
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.spinner.hide();
              this.setData(res.Obj);
            }
          })
        )
    );
  }

  async setData(res: any) {
    this.sentReturnedInvoices = res.PagedResult;
    this.pagination = {
      TotalCount: res.TotalCount,
    };
    await this.InitTable();
  }

  page(ev: any): void {
    this.pageNo = ev;
    this.getSentReturnedInvoices();
  }

  printXml(id: number) {
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPos_ZatcaServices/PrintSaleInvZatcXml?id=${id}`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              const blob = new Blob([res.Obj], { type: 'application/xml' });
              const url = URL.createObjectURL(blob);
              const newTab = window.open(url);
            }
          })
        )
    );
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes.filters?.currentValue) {
      this.pageNo = 1;
      this.getSentReturnedInvoices();
    }
  }
}
