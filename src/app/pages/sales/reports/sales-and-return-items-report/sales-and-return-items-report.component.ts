import { CommonModule, DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import { RouterModule } from '@angular/router';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import {
  apiUrl,
  branchesApi,
  generalLookupsApi,
} from '@constants/api.constant';
import { PAGE_SIZE } from '@constants/general.constant';
import { IPagination } from '@models/IPagination.model';
import { NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { CustomTableService } from '@services/custom-table.service';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { NgxSpinnerService } from 'ngx-spinner';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { TableModule } from 'primeng/table';
import { firstValueFrom, Subscription, tap } from 'rxjs';

@Component({
  selector: 'app-sales-and-return-items-report',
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
  templateUrl: './sales-and-return-items-report.component.html',
})
export class SalesAndReturnItemsReportComponent {
  filterForm: FormGroup;
  salesAndReturnDetails: any[];
  totals: any;
  unitQuantitiesSale: any[];
  unitQuantitiesReturn: any[];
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
  showPrint = false;

  tableStorage = 'sales-and-return-details-list-table';
  defaultStorage = 'sales-and-return-details-list-default-selected';
  paymentTypes = [
    { name: 'cash', value: 1 },
    { name: 'debt', value: 2 },
  ];
  cols: any[] = [
    { field: 'ProductName', header: 'ItemUniteId' },
    { field: 'QuantityIn', header: 'inQty' },
    { field: 'QuantityOut', header: 'outQty' },
    { field: 'Price', header: 'Price' },
    { field: 'Balance', header: 'balance' },
  ];
  clientsApi = `${generalLookupsApi}/CustomerByTerm`;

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
  }

  customSort(event: any) {
    const { data, field, order } = event;
    data.sort((a: any, b: any) => {
      let value1 = a[field];
      let value2 = b[field];

      if (typeof value1 === 'string') value1 = value1.toLowerCase();
      if (typeof value2 === 'string') value2 = value2.toLowerCase();

      return (value1 > value2 ? 1 : -1) * order;
    });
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
    let clientId;
    let paymentType;
    let branches;
    let groubBySalesPerson;

    let inQty;
    let outQty;
    let TotalQty;
    let invoicesCount;
    let isDetailed;
    this.filterForm = this.fb.group({
      fromDate: [fromDate],
      toDate: [toDate],
      salesManId: [salesManId],
      clientId: [clientId],
      paymentType: [paymentType],
      branches: [branches],
      groubBySalesPerson: [groubBySalesPerson],
      inQty: [inQty],
      outQty: [outQty],
      TotalQty: [TotalQty],
      invoicesCount: [invoicesCount],
      isDetailed: [isDetailed],
    });
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.showClearFilters = false;
    this.clearTotals = true;
    this.salesAndReturnDetails = [];
    this.filters = {};
    this.pagination = { TotalCount: 0 };
  }

  applyFilter(): void {
    this.showClearFilters = true;
    this.getSalesAndReturnDetails();
  }

  getSalesAndReturnDetails(): void {
    this.spinner.show();
    this.filters = {
      ...this.filterForm.value,
      pageNumber: this.pageNo,
      // pageSize: this.pageSize,
      toDate: this.helpers.formatDate(this.filterForm.value?.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value?.fromDate),
    };
    this.helpers.cleanNullValues(this.filters);
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPOS_SaleInvoices/SaleAndReturninvoiceItemsReport`,
          this.filters
        )
        .pipe(
          tap(async (res) => {
            if (res.IsSuccess) {
              this.setData(res.Obj);
              this.spinner.hide();
              this.showPrint = true;
            }
          })
        )
    );
  }

  page(ev: any) {
    this.pageNo = ev;
    this.getSalesAndReturnDetails();
  }

  setData(res: any) {
    this.salesAndReturnDetails = res.data;
    this.filterForm.get('inQty')?.setValue(res.totalReturnSumQty);
    this.filterForm.get('outQty')?.setValue(res.totalInvoiceSumQty);
    this.filterForm
      .get('TotalQty')
      ?.setValue(res.totalInvoiceSumQty - res.totalReturnSumQty);
    this.filterForm
      .get('invoicesCount')
      ?.setValue(res.totalInvoiceCount + res.totalReturnCount);

    // this.inQty = res.totalInvoiceSumQty;
    // this.outQty = res.totalReturnSumQty;
    // this.TotalQty = res.totalInvoiceSumQty - res.totalReturnSumQty;
    // this.invoicesCount = res.totalInvoiceCount + res.totalReturnCount;
  }

  fieldToFilter() {
    return this._selectedColumns.map((col) => col.field);
  }

  export(): void {
    let data = this.salesAndReturnDetails.map((obj) => {
      let newObj: any = {
        ItemUniteId: obj.ProductName,
        outQty: obj.QuantityOut,
        inQty: obj.QuantityIn,
        balance: obj.Balance,
      };
      return this.helpers.translateObjectKeys(newObj);
    });
    this.helpers.exportToExcel(data, 'تقرير مجمع مبيعات ومرتجع بالاصناف');
  }

  printPdf() {
    this.spinner.show();
    this.filters = {
      ...this.filterForm.value,
      pageNumber: this.pageNo,
      // pageSize: this.pageSize,
      toDate: this.helpers.formatDate(this.filterForm.value?.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value?.fromDate),
    };
    this.helpers.cleanNullValues(this.filters);
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPOS_SaleInvoices/SaleAndReturninvoiceItemsPrintReport`,
          this.filters
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              console.log(res);
              this.helpers.getPdfFromBase64(
                res.Obj.LayoutData,
                res.Obj.DisplayName
              );
              this.spinner.hide();
            }
          })
        )
    );
  }

  getSalesPersonTotal(product: any, field: string): number {
    return product?.Details?.map((obj: any) => obj[field])?.reduce(
      (curr: any, acc: any) => curr + acc
    );
  }
}
