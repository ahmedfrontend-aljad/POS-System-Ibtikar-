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
  branchesApi,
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
    TranslateModule,
    TableModule,
    MultiSelectModule,
    ButtonModule,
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
  selector: 'app-receipt-voucher-list',
  templateUrl: './receipt-voucher-list.component.html',
})
export class ReceiptVoucherListComponent implements OnInit {
  changedColumns: any;
  filterForm: FormGroup;
  showClearFilters: boolean;
  filters: any;
  branches: any;
  pagination: IPagination;
  pageNo: number = 1;
  allColumns: any[] = [];
  salesPersons: any;
  receiptVouchersList: any;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  tableStorage = 'receipt-voucher-list-table';
  defaultStorage = 'receipt-voucher-list-default-selected';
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
    this.getBranches();
    this.getSalesPersons();
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.receiptVouchersList),
        tap((res) => {
          if (res?.IsSuccess) {
            this.setData(res.Obj);
          }
        })
      )
    );
    this.initForm();
    await this.InitTable();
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
      this.receiptVouchersList?.length
        ? this.receiptVouchersList[0]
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
    let SalesManId;
    let branchid;
    let clientId;
    let DocNo;
    this.filterForm = this.fb.group({
      fromDate: [fromDate],
      toDate: [toDate],
      SalesManId: [SalesManId],
      branchid: [branchid],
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
    this.getReceiptVouchers();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.pageNo = 1;
    this.getReceiptVouchers();
  }

  setData(res: any) {
    this.receiptVouchersList = res.TreasuryTransactions;
    this.pagination = {
      PageSize: PAGE_SIZE,
      TotalCount: res.TotalCount,
    };
  }

  page(ev: any) {
    this.pageNo = ev;
    this.getReceiptVouchers();
  }

  getReceiptVouchers(): void {
    this.spinner.show();
    let params = {
      pageNumber: this.pageNo,
      pageSize: this.pagination.PageSize,
      ...this.filters,
    };
    firstValueFrom(
      this.dataService
        .get(`${treasuryManagementApi}/GetPagedTreasuryTransactionList`, {
          params,
        })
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

  downloadPdf(id: number): void {
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPosMobileReport/TreasuryTransaction?id=${id}`,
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
      title: 'deleteReceiptVoucher',
      description: 'areYouSureToDelete',
      name: `${this.translate.instant('receiptVoucherNumber')} ${item.DocNo} `,
    };
    modalRef.result.then((res) => {
      if (res) {
        this.spinner.show();
        firstValueFrom(
          this.dataService
            .delete(
              `${apiUrl}/XtraAndPos_TreasuryManagementNew/DeleteTrxIn?id=${item.Id}`
            )
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.spinner.hide();
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getReceiptVouchers();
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
          `${apiUrl}/XtraAndPos_TreasuryManagement/TreasuryTransactionToExcel`,
          this.filters
        )
        .pipe(
          tap((res) => {
            if (res.IsSuccess) {
              let exportedData = res.Obj?.data?.map((obj: any) => {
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
                  TotalAmount: obj.TotalAmount,
                  Notes: obj.Notes,
                };
                return this.helpers.translateObjectKeys(newObj);
              });
              this.helpers.exportToExcel(exportedData, 'سندات القبض');
            }
          })
        )
    );
  }
}
