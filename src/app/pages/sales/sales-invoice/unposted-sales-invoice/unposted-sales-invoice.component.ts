import { CommonModule, DatePipe } from '@angular/common';
import { Component, inject, Input, OnDestroy, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import {
  apiUrl,
  branchesApi,
  generalLookupsApi,
} from '@constants/api.constant';
import { PAGE_SIZE, USER_PROFILE } from '@constants/general.constant';
import { Toast } from '@enums/toast.enum';
import { IPagination } from '@models/IPagination.model';
import { NgbModal, NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { CustomTableService } from '@services/custom-table.service';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { ToastService } from '@services/toast-service';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { NgxSpinnerService } from 'ngx-spinner';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { TableModule } from 'primeng/table';
import { firstValueFrom, Subscription, tap } from 'rxjs';

@Component({
  standalone: true,
  imports: [
    EbtikarInputComponent,
    FormatValuePipe,
    CommonModule,
    TranslateModule,
    TableModule,
    MultiSelectModule,
    ButtonModule,
    NgbPaginationModule,
    ReactiveFormsModule,
    InlineSVGModule,
    FormsModule,
    RouterModule,
    EbtikarSelectComponent,
  ],
  providers: [DatePipe],
  selector: 'app-unposted-sales-invoice',
  templateUrl: './unposted-sales-invoice.component.html',
})
export class UnpostedSalesInvoiceComponent implements OnInit, OnDestroy {
  @Input() isPosPage: boolean;
  pageNo = 1;
  pagination: IPagination;
  filters: any;
  pageSize: number = PAGE_SIZE;
  showClearFilters: any;
  filterForm: FormGroup;
  _selectedColumns: any[] = [];
  allColumns: any[] = [];
  subs: Subscription[] = [];
  invoices: any;
  salesPersons: any;
  branches: any[];
  changedColumns: any;
  USER_PROFILE = USER_PROFILE;
  tableStorage = 'unposted-sales-invoice-list-table';
  defaultStorage = 'unposted-sales-invoice-list-default-selected';
  printPdfApi = `${apiUrl}/XtraAndPOS_SaleInvoices/PrintRestaurantsInvoice`;
  driversApi = `${generalLookupsApi}/GetDrivers`;
  defaultSelected: any[] = [
    { field: 'DocNo', header: 'salesInvoices.DocNo' },
    { field: 'BranchName', header: 'BranchName' },
    { field: 'SalesManName', header: 'salesMan' },
    { field: 'DocDate', header: 'DocDate' },
    { field: 'TotalDisc', header: 'TotalDisc' },
    { field: 'TotalInvoiceAfterDisc', header: 'TotalPriceAfterDiscount' },
    { field: 'TotalInvoiceVatAmount', header: 'TotalInvoiceVatAmount' },
    { field: 'TotalInvoiceAfterVat', header: 'TotalInvoiceAfterVat' },
    { field: 'OtherDisc', header: 'otherDiscounts' },
    {
      field: 'TotalInvoiceAfterVatIncluded',
      header: 'totalAfterOtherDiscounts',
    },
  ];

  translate = inject(TranslateService);
  helpers = inject(HelpersService);
  tableService = inject(CustomTableService);
  dataService = inject(DataService);
  spinner = inject(NgxSpinnerService);
  fb = inject(FormBuilder);
  modal = inject(NgbModal);
  toast = inject(ToastService);
  datePipe = inject(DatePipe);
  workWithRestaurants: boolean = false;
  tablesData: any[] = [];
  async ngOnInit() {
    this.initForm();
    this.workWithRestaurants =
      this.helpers.getItemFromLocalStorage(
        USER_PROFILE
      )?.BranchSettings?.WorkWithRestaurants;

    if (this.workWithRestaurants) {
      const isTableIdAdded = this.defaultSelected.some(
        (item) => item.field === 'TableId'
      );
      if (!isTableIdAdded) {
        this.defaultSelected.push({ field: 'TableId', header: 'Table' });
      }
      this.getTables();
    }
    this.getSalesPersons();
    this.getBranches();
    this.getInvoices();
    await this.initTable();
  }
  getTables() {
    firstValueFrom(
      this.dataService.get(`${apiUrl}/XtraAndPOS_Tables/GetTablesService`).pipe(
        tap(async (res) => {
          if (res?.Obj) {
            this.tablesData = res.Obj.table;
          }
        })
      )
    );
  }
  getTableName(id: any) {
    return this.tablesData.filter((r: any) => r.Id == id)[0]?.NameAr;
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
        this.invoices?.length
          ? this.invoices[0]
          : this.defaultSelected.map((col) => col.field),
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

  page(ev: any): void {
    this.pageNo = ev;
    this.getInvoices();
  }

  getBranches(): void {
    firstValueFrom(
      this.dataService.get(`${branchesApi}/GetAllForDropDown`).pipe(
        tap((res) => {
          this.branches = res;
        })
      )
    );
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

  getInvoices(): void {
    this.spinner.show();
    this.filters = {
      ...this.filterForm.value,
      toDate: this.helpers.formatDate(this.filterForm.value.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value.fromDate),
      pageNumber: this.pageNo,
      pageSize: this.pageSize,
    };
    this.helpers.cleanNullValues(this.filters);
    firstValueFrom(
      this.dataService
        .get(
          `${apiUrl}/XtraAndPOS_SaleInvoiceReqNew/GetPagedSaleInvoiceReqByDate`,
          {
            params: {
              ...this.filters,
            },
          }
        )
        .pipe(
          tap(async (res) => {
            if (res?.Obj) {
              this.setData(res);
              this.spinner.hide();
              await this.initTable();
            }
          })
        )
    );
  }
  openReport(rowData: any): void {
    // if (this.branchThem == 17) {
    //   this.openSehaReport(rowData);
    // } else {
    //   this.helpers.printPdf(this.printPdfApi, rowData.Id);
    // }
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .get(
          `${apiUrl}/XtraAndPOS_SaleInvoices/PrintRestaurantsInvoice?id=${rowData?.Id}`
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.toast.show(Toast.success, {
                classname: Toast.success,
              });
              this.spinner.hide();
            }
          })
        )
    );
  }
  setData(res: any): void {
    this.invoices = res.Obj.trx;
    this.pagination = {
      TotalCount: res.Obj.totalCount,
    };
  }

  applyFilter(): void {
    this.showClearFilters = true;
    this.getInvoices();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.pageNo = 1;
    this.getInvoices();
  }

  initForm(): void {
    let fromDate;
    let toDate;
    let branchid;
    let SalesManId;
    let DocNo;
    let DriverId;
    this.filterForm = this.fb.group({
      DriverId: [DriverId],
      fromDate: [fromDate],
      toDate: [toDate],
      branchid: [branchid],
      SalesManId: [SalesManId],
      DocNo: [DocNo],
    });
  }

  delete(item: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteSalesInvoice',
      description: `areYouSureToDelete`,
      name: `${this.translate.instant('salesInvoice')} ${item.DocNo} `,
    };
    modalRef.result.then((res) => {
      if (res) {
        this.spinner.show();
        firstValueFrom(
          this.dataService
            .delete(
              `${apiUrl}/XtraAndPOS_SaleInvoiceReqNew/DeleteSaleInvoiceReq?id=${item.Id}`
            )
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getInvoices();
                }
              })
            )
        );
      }
    });
  }

  postInvoice(invoice: any): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .get(
          `${apiUrl}/XtraAndPOS_SaleInvoiceReqNew/PostSaleInvReq?id=${invoice?.Id}`
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.toast.show(Toast.posted, {
                classname: Toast.success,
              });
              this.spinner.hide();
              this.getInvoices();
              if (
                this.helpers.getItemFromLocalStorage(USER_PROFILE)
                  ?.BranchSettings?.PrintInvAuto &&
                !res.Obj?.Status
              ) {
                this.helpers.printPdf(
                  `${apiUrl}/XtraAndPOS_SaleInvoices/PrintInvoice`,
                  res.Obj.Id
                );
              }
            }
          })
        )
    );
  }

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe());
  }
}
