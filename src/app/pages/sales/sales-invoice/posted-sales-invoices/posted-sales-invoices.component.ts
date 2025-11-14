import { CommonModule, DatePipe } from '@angular/common';
import { Component, inject, Input, OnDestroy, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import {
  apiUrl,
  branchesApi,
  generalLookupsApi,
  salesInvoicesApi,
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
import { MenuModule } from 'primeng/menu';
import { MultiSelectModule } from 'primeng/multiselect';
import { TableModule } from 'primeng/table';
import { firstValueFrom, Subscription, tap } from 'rxjs';
import * as QRCode from 'qrcode-generator';
import { IbsonReportService } from '@services/ibson-report.service';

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
    MenuModule,
  ],
  providers: [DatePipe],
  selector: 'app-posted-sales-invoices',
  templateUrl: './posted-sales-invoices.component.html',
})
export class PostedSalesInvoicesComponent implements OnInit, OnDestroy {
  translate = inject(TranslateService);
  helpers = inject(HelpersService);
  ibsonReportService = inject(IbsonReportService);
  tableService = inject(CustomTableService);
  dataService = inject(DataService);
  spinner = inject(NgxSpinnerService);
  fb = inject(FormBuilder);
  modal = inject(NgbModal);
  toast = inject(ToastService);
  datePipe = inject(DatePipe);
  router = inject(Router);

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
  branches: any[];
  changedColumns: any;
  customClient: any[] = [];
  USER_PROFILE = USER_PROFILE;
  isEbson = true;
  branchThem = 0;
  salesPersons: any;
  screensSettings: any;
  expandedRows: { [key: string]: boolean } = {};
  tableStorage = 'sales-invoice-list-table';
  defaultStorage = 'sales-invoice-list-default-selected';
  printPdfApi = `${apiUrl}/XtraAndPOS_SaleInvoices/PrintInvoice`;
  driversApi = `${generalLookupsApi}/GetDrivers`;
  clientsApi = `${generalLookupsApi}/CustomerByTerm`;

  defaultSelected: any[] = [
    { field: 'DocNo', header: 'salesInvoices.DocNo' },
    { field: 'BranchName', header: 'BranchName' },
    { field: 'SalesManName', header: 'salesMan' },
    { field: 'DocDate', header: 'DocDate' },
    { field: 'TotalInvoice', header: 'TotalInvoice' },
    { field: 'TotalDisc', header: 'TotalDisc' },
    { field: 'TotalInvoiceAfterDisc', header: 'TotalInvoiceAfterDisc' },
    { field: 'TotalInvoiceVatAmount', header: 'TotalInvoiceVatAmount' },
    { field: 'TotalInvoiceAfterVat', header: 'TotalInvoiceAfterVat' },
    { field: 'OtherDisc', header: 'otherDiscounts' },
    {
      field: 'TotalInvoiceAfterVatIncluded',
      header: 'totalAfterOtherDiscounts',
    },
  ];
  paymentTypes: any[] = [
    { name: 'cash', value: 1 },
    { name: 'debt', value: 2 },
  ];
  exportList = [
    {
      label: this.translate.instant('exportForPage'),
      command: () => this.exportForPage(),
    },
    {
      label: this.translate.instant('exportForAll'),
      command: () => this.exportForAll(),
    },
  ];

  printOptions = [
    {
      label: this.translate.instant('printOptions'),
      items: [
        {
          separator: true,
        },
        {
          label: 'A4',
          value: 1,
          icon: 'pi pi-inbox',
        },
        {
          label: 'Ibson',
          value: 2,
          icon: 'pi pi-link',
        },
        {
          label: 'Small',
          value: 3,
          icon: 'pi pi-inbox',
        },
      ],
    },
  ];

  async ngOnInit() {
    this.branches =
      this.helpers.getItemFromLocalStorage(USER_PROFILE)?.UserBranchs;
    this.branches.forEach((el: any) => {
      el['selectAllGroup'] = 'selectAllGroup';
      el['selected'] = false;
    });
    this.getInvoices();
    this.initForm();
    this.branchThemData();
    // this.getBranches();
    this.getScreensSettings();
    this.getSalesPersons();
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

  getInvoices(): void {
    this.spinner.show();
    let formValue = {
      pageNumber: this.pageNo,
      pageSize: this.pageSize,
      ...this.filters,
    };
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPos_MobileLookups/GetPagedSaleInvoices`,
          formValue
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

  branchThemData(): void {
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPos_StoreInvoices/GetBranchThem?invoiceId`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.branchThem = res.Obj;
            }
          })
        )
    );
  }

  async setData(res: any) {
    this.invoices = this.helpers.getItemFromLocalStorage(USER_PROFILE)
      ?.BranchSettings?.IsGold
      ? res.Obj.InvList
      : res.Obj.trx;
    this.pagination = {
      TotalCount: res.Obj.totalCount,
    };
    await this.initTable();
  }

  applyFilter(): void {
    this.showClearFilters = true;
    this.filters = {
      ...this.filterForm.value,
      toDate: this.helpers.formatDate(this.filterForm.value.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value.fromDate),
    };
    this.helpers.cleanNullValues(this.filters);
    this.getInvoices();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.pageNo = 1;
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

  getScreensSettings(): void {
    firstValueFrom(
      this.dataService.get(`${generalLookupsApi}/GetScreenSettings`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.screensSettings = res.Obj;
          }
        })
      )
    );
  }

  initForm(): void {
    let fromDate;
    let toDate;
    let branchid;
    let SalesManId;
    let DocNo;
    let branchIds;
    let ScreenSetingId;
    let paymentType;
    let ismobile;
    let isDelivered;
    let driverId;
    let clientPhone;
    let clientId;
    this.filterForm = this.fb.group({
      driverId: [driverId],
      fromDate: [fromDate],
      paymentType: [paymentType],
      toDate: [toDate],
      branchid: [branchid],
      SalesManId: [SalesManId],
      DocNo: [DocNo],
      ScreenSetingId: [ScreenSetingId],
      branchIds: [branchIds],
      ismobile: [ismobile],
      isDelivered: [isDelivered],
      clientPhone: [clientPhone],
      clientId: [clientId],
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
            .delete(`${apiUrl}/ExtraAndPOS_SaleInvoice/Delete`, {
              params: { id: item.Id },
            })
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

  exportForAll(): void {
    this.filters = {
      branches: this.filterForm.value?.branchIds,
      toDate: this.helpers.formatDate(this.filterForm.value?.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value?.fromDate),
    };
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/SaleInvoiceServiceNew/GetSaleInvoiceslistToExcel`,
          this.filters
        )
        .pipe(
          tap((res) => {
            if (res.IsSuccess) {
              this.spinner.hide();
              let exportedData = res?.Obj?.InvList?.map((obj: any) => {
                let newObj: any = {
                  'salesInvoices.DocNo': obj.DocNo,
                  DocDate: this.datePipe.transform(obj.DocDate, 'dd/MM/yyyy')!,
                  BranchName: obj.BranchName,
                  PaymentType: this.translate.instant(
                    this.paymentTypes.find((el) => el.value === obj.PaymentType)
                      ?.name
                  ),
                  clientName: obj.ClientName,
                  salesMan: obj?.SalesManName,
                  StoreName: obj?.StoreName,
                  Bank: obj?.BankName,
                  safe: obj?.TreasuryName,
                  Notes: obj?.Notes,
                  TotalInvoice: obj.TotalInvoice,
                  TotalDisc: obj.TotalDisc,
                  TotalVat: obj.TotalInvoiceVatAmount,
                  TotalInvoiceAfterVat: obj.TotalInvoiceAfterVat,
                };
                if (
                  this.helpers.getItemFromLocalStorage(USER_PROFILE)
                    ?.BranchSettings?.IsGold
                ) {
                  newObj['UnitSums'] = this.mappingUnitsToExcel(obj.UnitSums);
                  if (newObj.UnitSums && Array.isArray(newObj.UnitSums)) {
                    newObj.UnitSums.forEach((unitSum: any) => {
                      Object.entries(unitSum).forEach(([key, value]) => {
                        newObj[key] = value;
                      });
                    });
                  }
                  delete newObj.UnitSums;
                }
                return this.helpers.translateObjectKeys(newObj);
              });
              this.helpers.exportToExcel(exportedData, 'فواتير المبيعات');
            }
          })
        )
    );
  }

  exportForPage() {
    let exportedData = this.invoices?.map((obj: any) => {
      let newObj: any = {
        'salesInvoices.DocNo': obj.DocNo,
        DocDate: this.datePipe.transform(obj.DocDate, 'dd/MM/yyyy')!,
        BranchName: obj.BranchName,
        PaymentType: this.translate.instant(
          this.paymentTypes.find((el) => el.value === obj.PaymentType)?.name
        ),
        clientName: obj.ClientName,
        salesMan: obj?.SalesManName,
        StoreName: obj?.StoreName,
        Bank: obj?.BankName,
        safe: obj?.TreasuryName,
        Notes: obj?.Notes,
        TotalInvoice: obj.TotalInvoice,
        TotalDisc: obj.TotalDisc,
        TotalVat: obj.TotalInvoiceVatAmount,
        TotalInvoiceAfterVat: obj.TotalInvoiceAfterVat,
      };
      if (
        this.helpers.getItemFromLocalStorage(USER_PROFILE)?.BranchSettings
          ?.IsGold
      ) {
        newObj['UnitSums'] = this.mappingUnitsToExcel(obj.UnitSums);
        if (newObj.UnitSums && Array.isArray(newObj.UnitSums)) {
          newObj.UnitSums.forEach((unitSum: any) => {
            Object.entries(unitSum).forEach(([key, value]) => {
              newObj[key] = value;
            });
          });
        }
        delete newObj.UnitSums;
      }
      return this.helpers.translateObjectKeys(newObj);
    });
    this.helpers.exportToExcel(exportedData, 'فواتير المبيعات');
  }

  mappingUnitsToExcel(inputArray: any[]): any[] {
    let outputArray = inputArray.map((item) => {
      return { [item.UnitName]: item.TotalSum };
    });
    return outputArray;
  }

  openReport(rowData: any, printType?: number): void {
    if (this.isPosPage && (printType === 2 || !printType)) {
      printType = 2;
    }
    if (this.branchThem == 17 && printType === 2) {
      this.ibsonReportService.openSehaReport(rowData);
    } else {
      this.helpers.printPdf(this.printPdfApi, rowData.Id, {
        PrintType: printType ? printType : this.isPosPage ? 2 : 1,
      });
    }
  }

  toggleRow(row: any): void {
    this.expandedRows[row.UnitId] = !this.expandedRows[row.UnitId];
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

  deliverInvoice(id: any): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .put(
          `${apiUrl}/SaleInvoiceServiceNew/UpdateSaleInvoiceDeliver?id=${id}`,
          null
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.spinner.hide();
              this.toast.show(Toast.delivered, {
                classname: Toast.success,
              });
              this.getInvoices();
            }
          })
        )
    );
  }

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe());
  }
}
