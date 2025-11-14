import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import {
  apiUrl,
  generalLookupsApi,
  treasuryManagementApi,
} from '@constants/api.constant';
import { PAGE_SIZE } from '@constants/general.constant';
import { Toast } from '@enums/toast.enum';
import { IPagination } from '@models/IPagination.model';
import { NgbModal, NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { TableService } from '@services/table.service';
import { ToastService } from '@services/toast-service';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { NgxSpinnerService } from 'ngx-spinner';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { TableModule } from 'primeng/table';
import { Subscription, firstValueFrom, map, tap } from 'rxjs';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';

@Component({
  standalone: true,
  imports: [
    RouterModule,
    TableModule,
    MultiSelectModule,
    ButtonModule,
    TranslateModule,
    FormsModule,
    CommonModule,
    FormatValuePipe,
    NgbPaginationModule,
    EbtikarInputComponent,
    ReactiveFormsModule,
    InlineSVGModule,
    EbtikarSelectComponent,
  ],
  providers: [DatePipe],
  selector: 'app-payment-voucher-list',
  templateUrl: './payment-voucher-list.component.html',
})
export class PaymentVoucherListComponent implements OnInit {
  pageNo: number = 1;
  changedColumns: any;
  pagination: IPagination;
  allColumns: any[] = [];
  paymentVouchersList: any;
  filterForm: FormGroup;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  showClearFilters: boolean;
  filters: any;
  tableStorage = 'payment-voucher-list-table';
  defaultStorage = 'payment-voucher-list-default-selected';
  clientsApi = `${generalLookupsApi}/CustomerByTerm`;
  defaultSelected: any[] = [
    { field: 'DocNo', header: 'serial' },
    { field: 'BranchName', header: 'BranchName' },
    { field: 'DocDate', header: 'DocDate' },
    { field: 'TreasuryType', header: 'TreasuryType' },
    { field: 'TotalAmount', header: 'TotalAmount' },
    { field: 'Notes', header: 'Notes' },
  ];
  treasuryTypes = [
    { value: 1, name: 'accountsTree' },
    { value: 2, name: 'clients' },
    { value: 3, name: 'bank' },
    { value: 4, name: 'anotherSafe' },
    { value: 5, name: 'suppliers' },
  ];

  route = inject(ActivatedRoute);
  tableService = inject(TableService);
  spinner = inject(NgxSpinnerService);
  translate = inject(TranslateService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  fb = inject(FormBuilder);
  toast = inject(ToastService);
  modal = inject(NgbModal);
  datePipe = inject(DatePipe);

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.paymentVouchersList),
        tap((res) => {
          if (res?.Success) {
            this.setData(res.Data.Obj);
          }
        })
      )
    );
    this.initForm();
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
      this.paymentVouchersList[0],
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
    let DocNo;
    this.filterForm = this.fb.group({
      fromDate: [fromDate],
      toDate: [toDate],
      clientId: [clientId],
      DocNo: [DocNo],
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
    this.getPaymentVouchers();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.pageNo = 1;
    this.getPaymentVouchers();
  }

  setData(res: any): void {
    this.paymentVouchersList = res.TreasuryTransactions;
    this.pagination = {
      PageSize: PAGE_SIZE,
      TotalCount: res.TotalCount,
    };
  }

  page(ev: any) {
    this.pageNo = ev;
    this.getPaymentVouchers();
  }

  getPaymentVouchers(): void {
    this.spinner.show();
    let params = {
      pageNumber: this.pageNo,
      pageSize: this.pagination.PageSize,
      ...this.filters,
    };
    firstValueFrom(
      this.dataService
        .get(`${treasuryManagementApi}/GetPagedTreasuryTransactionOutList`, {
          params,
        })
        .pipe(
          tap((res) => {
            if (res?.Success) {
              this.spinner.hide();
              this.setData(res.Data.Obj);
            }
          })
        )
    );
  }

  downloadPdf(id: number): void {
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPosMobileReport/TreasuryTransactionOut?id=${id}`,
          null
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.helpers.getPdfFromBase64(
                res.Obj.LayoutData,
                res.Obj?.DisplayName
              );
            }
          })
        )
    );
  }

  delete(item: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deletePaymentVoucher',
      description: 'areYouSureToDelete',
      name: `${this.translate.instant('paymentVoucherNumber')} ${item.DocNo} `,
    };
    modalRef.result.then((res) => {
      if (res) {
        this.spinner.show();
        firstValueFrom(
          this.dataService
            .delete(
              `${apiUrl}/XtraAndPos_TreasuryManagementNew/DeleteTrxOut?id=${item.Id}`
            )
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.spinner.hide();
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getPaymentVouchers();
                }
              })
            )
        );
      }
    });
  }

  export(): void {
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPos_TreasuryManagement/TreasuryTransactionOutToExcel`,
          this.filters
        )
        .pipe(
          tap((res) => {
            if (res.IsSuccess) {
              let data = res.Obj.data.map((obj: any) => {
                let TreasuryType: any = this.treasuryTypes.find(
                  (el) => el.value == obj.TreasuryType
                )?.name;
                let newObj: any = {
                  serial: obj.DocNo,
                  BranchName: obj.BranchName,
                  DocDate: this.datePipe.transform(obj.DocDate, 'dd/MM/yyyy')!,
                  TreasuryType: TreasuryType
                    ? this.translate.instant(TreasuryType)
                    : '',
                  TotalVat: obj.TotalVat,
                  TotalAmount: obj.TotalAmount,
                  Notes: obj.Notes,
                };
                return this.helpers.translateObjectKeys(newObj);
              });
              this.helpers.exportToExcel(data, 'سندات الصرف');
            }
          })
        )
    );
  }
}
