import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { MultiSelectModule } from 'primeng/multiselect';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import { firstValueFrom, Subscription, tap } from 'rxjs';
import { CustomTableService } from '@services/custom-table.service';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import {
  apiUrl,
  branchesApi,
  generalLookupsApi,
} from '@constants/api.constant';
import { NgxSpinnerService } from 'ngx-spinner';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { PAGE_SIZE } from '@constants/general.constant';
import { IPagination } from '@models/IPagination.model';
import { RouterModule } from '@angular/router';

@Component({
  standalone: true,
  imports: [
    CommonModule,
    TranslateModule,
    TableModule,
    MultiSelectModule,
    ButtonModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    ReactiveFormsModule,
    FormsModule,
    FormatValuePipe,
    NgbPaginationModule,
    RouterModule,
  ],
  selector: 'app-purchases-details-report',
  templateUrl: './purchases-details-report.component.html',
})
export class PurchasesDetailsReportComponent implements OnInit {
  filterForm: FormGroup;
  purchasesDetails: any[];
  totals: any;
  changedColumns: any;
  allColumns: any[] = [];
  showClearFilters = false;
  clearTotals = false;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  filters: any = {};
  salesPersons: any;
  branches = [];
  pageNo = 1;
  pageSize = PAGE_SIZE;
  pagination: IPagination;
  expandedRows: { [key: string]: boolean } = {};
  tableStorage = 'purchases-details-list-table';
  defaultStorage = 'purchases-details-list-default-selected';
  paymentTypes = [
    { name: 'cash', value: 1 },
    { name: 'debt', value: 2 },
  ];
  defaultSelected: any[] = [
    { field: 'DocDate', header: 'DocDate' },
    { field: 'BranchName', header: 'branch' },
    { field: 'ClientName', header: 'SupplierName' },
    { field: 'TotalDisc', header: 'TotalDisc' },
    { field: 'TotalInvoice', header: 'TotalInvoice' },
    {
      field: 'TotalInvoiceVatAmount',
      header: 'TotalInvoiceVatAmount',
    },
    {
      field: 'TotalInvoiceAfterVat',
      header: 'TotalInvoiceAfterVat',
    },
  ];

  fb = inject(FormBuilder);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  translate = inject(TranslateService);
  tableService = inject(CustomTableService);
  spinner = inject(NgxSpinnerService);

  async ngOnInit() {
    this.getSalesPersons();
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
        this.purchasesDetails?.length
          ? this.purchasesDetails[0]
          : this.defaultSelected.map((obj) => obj.field),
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

  getSalesPersons(): void {
    firstValueFrom(
      this.dataService.get(`${generalLookupsApi}/GetSalesPersons`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.salesPersons = res.Obj;
          }
        })
      )
    );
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

  initForm(): void {
    let fromDate: any;
    let toDate: any;
    let salesManId;
    let paymentType;
    let branches;
    this.filterForm = this.fb.group({
      fromDate: [fromDate],
      toDate: [toDate],
      salesManId: [salesManId],
      paymentType: [paymentType],
      branches: [branches],
    });
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.showClearFilters = false;
    this.clearTotals = true;
    this.purchasesDetails = [];
    this.filters = {};
    this.pagination = { TotalCount: 0 };
  }

  applyFilter(): void {
    this.showClearFilters = true;
    this.getPurchasesDetails();
  }

  getPurchasesDetails(): void {
    this.spinner.show();
    this.filters = {
      ...this.filterForm.value,
      pageNumber: this.pageNo,
      pageSize: this.pageSize,
      toDate: this.helpers.formatDate(this.filterForm.value?.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value?.fromDate),
    };
    this.helpers.cleanNullValues(this.filters);
    if (!this.filters?.branches?.length) {
      delete this.filters?.branches;
    }
    firstValueFrom(
      this.dataService
        .post(`${apiUrl}/BuyInvoiceReport/BuyinvoiceDetailReport`, this.filters)
        .pipe(
          tap(async (res) => {
            if (res.IsSuccess) {
              this.setData(res.Obj);
              await this.initTable();
              this.spinner.hide();
            }
          })
        )
    );
  }

  page(ev: any) {
    this.pageNo = ev;
    this.getPurchasesDetails();
  }

  setData(res: any) {
    this.purchasesDetails = res.trx;
    this.totals = res.data;
    this.pagination = {
      TotalCount: res.totalCount,
    };
  }

  fieldToFilter() {
    return this._selectedColumns.map((col) => col.field);
  }
}
