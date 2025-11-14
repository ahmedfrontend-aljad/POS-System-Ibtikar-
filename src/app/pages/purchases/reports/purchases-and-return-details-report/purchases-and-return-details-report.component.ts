import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { CommonModule, DatePipe } from '@angular/common';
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
  providers: [DatePipe],
  selector: 'app-purchases-and-return-details-report',
  templateUrl: './purchases-and-return-details-report.component.html',
})
export class PurchasesAndReturnDetailsReportComponent implements OnInit {
  filterForm: FormGroup;
  purchasesAndReturnDetails: any[] = [];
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
  expandedRows: { [key: string]: boolean } = {};
  showPrint = false;
  tableStorage = 'purchases-and-return-details-list-table';
  defaultStorage = 'purchases-and-return-details-list-default-selected';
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
  datePipe = inject(DatePipe);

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
        this.purchasesAndReturnDetails?.length
          ? this.purchasesAndReturnDetails[0]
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
    let isPaged = true;
    this.filterForm = this.fb.group({
      fromDate: [fromDate],
      toDate: [toDate],
      salesManId: [salesManId],
      paymentType: [paymentType],
      branches: [branches],
      isPaged: [isPaged],
    });
  }

  isPagedChange(ev: any): void {
    if (!ev.target.checked) {
      this.pageNo = 1;
    }
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.showClearFilters = false;
    this.clearTotals = true;
    this.purchasesAndReturnDetails = [];
    this.filters = {};
  }

  applyFilter(): void {
    this.showClearFilters = true;
    this.getPurchasesAndReturnDetails();
  }

  getPurchasesAndReturnDetails(): void {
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
        .post(
          `${apiUrl}/BuyInvoiceReport/BuyAndReturninvoiceDetailReport`,
          this.filters
        )
        .pipe(
          tap(async (res) => {
            if (res.IsSuccess) {
              this.setData(res.Obj);
              await this.initTable();
              this.spinner.hide();
              this.showPrint = true;
            }
          })
        )
    );
  }

  page(ev: any) {
    this.pageNo = ev;
  }

  setData(res: any) {
    this.purchasesAndReturnDetails = res.trx.map((row: any) => {
      return {
        ...row,
        compositeKey: `${row.Id}-${row.DocType}`,
      };
    });
    this.totals = res.data;
  }

  fieldToFilter() {
    return this._selectedColumns.map((col) => col.field);
  }

  export(): void {
    let data = this.purchasesAndReturnDetails.map((obj) => {
      let newObj: any = {
        DocDate: this.datePipe.transform(obj.DocDate, 'dd/MM/yyyy')!,
        BranchName: obj.BranchName,
        ClientName: obj.ClientName,
        TotalDisc: obj.TotalDisc,
        TotalInvoice: obj.TotalInvoice,
        TotalInvoiceVatAmount: obj.TotalInvoiceVatAmount,
        TotalInvoiceAfterVat: obj.TotalInvoiceAfterVat,
      };
      return this.helpers.translateObjectKeys(newObj);
    });
    this.helpers.exportToExcel(data, 'تقرير تفصيلي مشتريات ومرتجع');
  }

  getPurchaseInvoicesPageTotals(fieldName: string): number {
    let list = this.helpers.getPaginatedList(
      this.pageNo,
      this.purchasesAndReturnDetails
    );
    let total: number = list
      .filter((obj) => obj.DocType == 3)
      .map((obj: any) => obj[fieldName])
      .reduce((acc, curr) => acc + curr, 0);
    return Number(total.toFixed(2));
  }

  getPurchaseReturnPageTotals(fieldName: string): number {
    let list = this.helpers.getPaginatedList(
      this.pageNo,
      this.purchasesAndReturnDetails
    );
    let total: number = list
      .filter((obj) => obj.DocType == 4)
      .map((obj: any) => obj[fieldName])
      .reduce((acc, curr) => acc + curr, 0);
    return Number(total.toFixed(2));
  }
}
