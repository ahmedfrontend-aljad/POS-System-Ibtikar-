import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Toast } from '@enums/toast.enum';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { CommonModule, DatePipe } from '@angular/common';
import { NgxSpinnerService } from 'ngx-spinner';
import { apiUrl, generalLookupsApi } from '@constants/api.constant';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { PAGE_SIZE, USER_PROFILE } from '@constants/general.constant';
import { IPagination } from '@models/IPagination.model';
import { MultiSelectModule } from 'primeng/multiselect';
import { HelpersService } from '@services/helpers.service';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { Subscription, firstValueFrom, map, tap } from 'rxjs';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { CustomTableService } from '@services/custom-table.service';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { NgbModal, NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';

@Component({
  standalone: true,
  imports: [
    TableModule,
    FormsModule,
    RouterModule,
    CommonModule,
    ButtonModule,
    FormatValuePipe,
    InlineSVGModule,
    TranslateModule,
    MultiSelectModule,
    ReactiveFormsModule,
    NgbPaginationModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
  ],
  providers: [DatePipe],
  selector: 'app-sales-return-list',
  templateUrl: './sales-return-list.component.html',
})
export class SalesReturnListComponent implements OnInit, OnDestroy {
  filters: any = {};
  pageNo: number = 1;
  changedColumns: any;
  salesReturnList: any;
  filterForm: FormGroup;
  allColumns: any[] = [];
  pagination: IPagination;
  subs: Subscription[] = [];
  screensSettings: any;
  showClearFilters: boolean;
  USER_PROFILE = USER_PROFILE;
  _selectedColumns: any[] = [];
  branches: any[];
  salesPersons: any;
  tableStorage = 'sales-return-table';
  defaultStorage = 'sales-return-default-selected';
  printPdfApi = `${apiUrl}/XtraAndPOS_SaleInvoices/PrintReturnInvoice`;
  defaultSelected: any[] = [
    { field: 'DocNo', header: 'salesInvoices.DocNo' },
    { field: 'BranchName', header: 'BranchName' },
    { field: 'DocDate', header: 'DocDate' },
    { field: 'TotalDisc', header: 'TotalDisc' },
    { field: 'TotalInvoiceVatAmount', header: 'TotalInvoiceVatAmount' },
    { field: 'TotalInvoice', header: 'TotalInvoice' },
    { field: 'TotalInvoiceAfterVat', header: 'TotalInvoiceAfterVat' },
  ];
  paymentTypes: any[] = [
    { name: 'cash', value: 1 },
    { name: 'debt', value: 2 },
  ];

  modal = inject(NgbModal);
  fb = inject(FormBuilder);
  toast = inject(ToastService);
  route = inject(ActivatedRoute);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  spinner = inject(NgxSpinnerService);
  translate = inject(TranslateService);
  tableService = inject(CustomTableService);
  datePipe = inject(DatePipe);

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.salesReturn),
        tap((res) => {
          if (res?.IsSuccess) {
            this.setData(res.Obj);
          }
        })
      )
    );
    this.branches =
      this.helpers.getItemFromLocalStorage(USER_PROFILE)?.UserBranchs;
    this.branches.forEach((el: any) => {
      el['selectAllGroup'] = 'selectAllGroup';
      el['selected'] = false;
    });
    this.initForm();
    this.getScreensSettings();
    this.getSalesPersons();
    await this.initTableColumns();
    this.subs.push(
      this.translate.onLangChange.subscribe(async () => {
        await this.initTableColumns();
      })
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
    this.filterForm = this.fb.group({
      fromDate: [fromDate],
      paymentType: [paymentType],
      toDate: [toDate],
      branchid: [branchid],
      SalesManId: [SalesManId],
      DocNo: [DocNo],
      ScreenSetingId: [ScreenSetingId],
      branchIds: [branchIds],
      ismobile: [ismobile],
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

  async initTableColumns() {
    [this.allColumns, this.changedColumns, this._selectedColumns] =
      await this.tableService.initTableColumns(
        this.salesReturnList[0],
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

  delete(item: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteSalesReturn',
      description: 'areYouSureToDelete',
      name: `${this.translate.instant('salesReturn')} ${item.DocNo} `,
    };
    modalRef.result.then((res) => {
      if (res) {
        this.spinner.show();
        firstValueFrom(
          this.dataService
            .delete(
              `${apiUrl}/ExtraAndPOS_ReturnSaleInvoice/DeleteReturnSaleInvoice?id=${item.Id}`
            )
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getSalesReturnList();
                }
              })
            )
        );
      }
    });
  }

  getSalesReturnList(): void {
    this.spinner.show();
    let formValue = {
      pageNumber: this.pageNo,
      pageSize: this.pagination.PageSize,
      ...this.filters,
    };
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPos_MobileLookups/GetPagedSaleInvoicesReturnNew`,
          formValue
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.spinner.hide();
              this.setData(res?.Obj);
            }
          })
        )
    );
  }

  page(pageNo: any) {
    this.pageNo = pageNo;
    this.getSalesReturnList();
  }

  setData(res: any): void {
    this.salesReturnList = res.trx;
    this.pagination = {
      PageSize: PAGE_SIZE,
      TotalCount: res.totalCount,
    };
  }

  applyFilter(): void {
    this.showClearFilters = true;
    this.filters = {
      ...this.filterForm.value,
      toDate: this.helpers.formatDate(this.filterForm.value.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value.fromDate),
    };
    this.helpers.cleanNullValues(this.filters);
    this.getSalesReturnList();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.getSalesReturnList();
  }

  export(): void {
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPOS_SaleInvoiceReturnNew/GetReturnSaleInvoiceslistToExcel`,
          this.filters
        )
        .pipe(
          tap((res) => {
            if (res.IsSuccess) {
              let exportedData = res.Obj?.list?.map((obj: any) => {
                let newObj: any = {
                  'salesInvoices.DocNo': obj.DocNo,
                  BranchName: obj.BranchName,
                  DocDate: this.datePipe.transform(obj.DocDate, 'dd/MM/yyyy')!,
                  TotalInvoice: obj.TotalInvoice,
                  TotalDisc: obj.TotalDisc,
                  TotalInvoiceAfterVat: obj.TotalInvoiceAfterVat,
                };
                return this.helpers.translateObjectKeys(newObj);
              });
              this.helpers.exportToExcel(exportedData, 'مرتجع المبيعات');
            }
          })
        )
    );
  }

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe());
  }
}
