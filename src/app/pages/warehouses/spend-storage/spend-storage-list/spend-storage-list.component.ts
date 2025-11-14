import { Toast } from '@enums/toast.enum';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { NgxSpinnerService } from 'ngx-spinner';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { DataService } from '@services/data.service';
import { TableService } from '@services/table.service';
import { ToastService } from '@services/toast-service';
import { MultiSelectModule } from 'primeng/multiselect';
import { PAGE_SIZE, USER_PROFILE } from '@constants/general.constant';
import { IPagination } from '@models/IPagination.model';
import { CommonModule, DatePipe } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import {
  apiUrl,
  generalLookupsApi,
  spendStorageApi,
} from '@constants/api.constant';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { HelpersService } from '@services/helpers.service';
import { firstValueFrom, map, Subscription, tap } from 'rxjs';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { NgbModal, NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';

@Component({
  standalone: true,
  imports: [
    FormsModule,
    TableModule,
    ButtonModule,
    RouterModule,
    CommonModule,
    FormatValuePipe,
    InlineSVGModule,
    TranslateModule,
    MultiSelectModule,
    NgbPaginationModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    ReactiveFormsModule,
  ],
  providers: [DatePipe],
  selector: 'app-spend-storage-list',
  templateUrl: './spend-storage-list.component.html',
})
export class SpendStorageListComponent implements OnInit {
  pageNo = 1;
  workWithCoupons: boolean = false;
  filters: any;
  showClearFilters = false;
  changedColumns: any;
  filterForm: FormGroup;
  pageSize = PAGE_SIZE;
  allColumns: any[] = [];
  pagination: IPagination;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  spendStorageList: any;
  tableStorage = 'spend-storage-list-table';
  defaultStorage = 'spend-storage-list-default-selected';
  printPdfApi = `${apiUrl}/XtraAndPos_StoresReportsNew/PrintSpendStorage`;
  clientsApi = `${generalLookupsApi}/CustomerByTerm`;
  userProfile = USER_PROFILE;

  defaultSelected: any[] = [
    { field: 'DocNo', header: 'DocNo' },
    { field: 'BranchName', header: 'BranchName' },
    { field: 'StoreName', header: 'StoreName' },
    { field: 'TotalDisc', header: 'TotalDisc' },
    { field: 'TotalInvoice', header: 'TotalInvoice' },
    { field: 'TotalInvoiceVatAmount', header: 'TotalInvoiceVatAmount' },
    { field: 'TotalInvoiceAfterVat', header: 'TotalInvoiceAfterVat' },
  ];

  route = inject(ActivatedRoute);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  translate = inject(TranslateService);
  tableService = inject(TableService);
  spinner = inject(NgxSpinnerService);
  modal = inject(NgbModal);
  toast = inject(ToastService);
  fb = inject(FormBuilder);
  datePipe = inject(DatePipe);

  async ngOnInit() {
     this.workWithCoupons =
          this.helpers.getItemFromLocalStorage(
            USER_PROFILE
          )?.BranchSettings?.WorkWithCoupons;
    this.initForm();
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.spendStorageList),
        tap((res) => {
          if (res?.IsSuccess) {
            this.setData(res);
          }
        })
      )
    );
    await this.InitTable();
  }

  initForm(): void {
    let fromDate;
    let toDate;
    let docNo;
    let IsMobile;
    let clientId;

    this.filterForm = this.fb.group({
      fromDate: [fromDate],
      toDate: [toDate],
      docNo: [docNo],
      clientId: [clientId],
      IsMobile: [IsMobile],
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
    this.getSpendStorageList();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.pageNo = 1;
    this.getSpendStorageList();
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
      this.spendStorageList?.length ? this.spendStorageList[0] : [],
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

  page(ev: any) {
    this.pageNo = ev;
    this.getSpendStorageList();
  }

  getSpendStorageList(): void {
    this.spinner.show();
    let formValue = {
      ...this.filters,
      pageNumber: this.pageNo,
      pageSize: this.pageSize,
    };
    firstValueFrom(
      this.dataService
        .post(`${spendStorageApi}/GetSpendStoragePaged`, formValue)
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

  setData(res: any): void {
    this.spendStorageList = res.Obj.Data;
    this.pagination = {
      TotalCount: res.Obj.TotalRecords,
    };
  }

  delete(item: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteSpendOrder',
      description: `areYouSureToDelete`,
      name: `${this.translate.instant('spendOrderNo')} ${item.DocNo} `,
    };
    modalRef.result.then((res) => {
      if (res) {
        this.spinner.show();
        firstValueFrom(
          this.dataService
            .delete(`${spendStorageApi}/DeleteSpendStorage?id=${item.Id}`)
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getSpendStorageList();
                }
              })
            )
        );
      }
    });
  }
}
