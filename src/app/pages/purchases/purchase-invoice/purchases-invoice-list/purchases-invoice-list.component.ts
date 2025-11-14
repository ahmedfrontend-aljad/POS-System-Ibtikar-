import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { apiUrl, branchesApi } from '@constants/api.constant';
import { PAGE_SIZE, USER_PROFILE } from '@constants/general.constant';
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
import {
  Subscription,
  debounceTime,
  distinctUntilChanged,
  firstValueFrom,
  map,
  tap,
} from 'rxjs';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';

@Component({
  standalone: true,
  imports: [
    TranslateModule,
    TableModule,
    MultiSelectModule,
    ButtonModule,
    FormsModule,
    RouterModule,
    FormatValuePipe,
    CommonModule,
    NgbPaginationModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    ReactiveFormsModule,
    InlineSVGModule,
  ],
  providers: [DatePipe],
  selector: 'app-purchases-invoice',
  templateUrl: './purchases-invoice-list.component.html',
})
export class PurchasesInvoiceListComponent implements OnInit {
  changedColumns: any;
  filterForm: FormGroup;
  showClearFilters: boolean;
  filters: any;
  purchasesInvoices: any;
  searchControl = new FormControl();
  allColumns: any[] = [];
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  pagination: IPagination;
  pageNo = 1;
  branches: any[];
  pageSize = PAGE_SIZE;
  userProfile = USER_PROFILE;
  tableStorage = 'purchase-invoice-list-table';
  defaultStorage = 'purchase-invoice-list-default-selected';
  printPdfApi = `${apiUrl}/XtraAndPos_BuyInvoiceNewService/PrintInvoice`;
  defaultSelected: any[] = [
    { field: 'DocNo', header: 'salesInvoices.DocNo' },
    { field: 'BranchName', header: 'BranchName' },
    { field: 'CostCenterName', header: 'costCenter' },
    { field: 'DocDate', header: 'DocDate' },
    { field: 'TotalDisc', header: 'TotalDisc' },
    { field: 'TotalInvoiceVatAmount', header: 'TotalInvoiceVatAmount' },
    { field: 'TotalInvoice', header: 'TotalInvoice' },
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

  async ngOnInit(): Promise<void> {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.purchasesInvoiceList),
        tap((res) => {
          if (res?.IsSuccess) {
            this.setData(res);
          }
        })
      )
    );
    this.subs.push(
      this.searchControl.valueChanges
        .pipe(
          distinctUntilChanged(),
          debounceTime(500),
          tap(() => {
            this.pageNo = 1;
            this.getInvoices();
          })
        )
        .subscribe()
    );
    this.initForm();
    this.getBranches();
    await this.InitTable();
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
      this.purchasesInvoices?.length ? this.purchasesInvoices[0] : [],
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
    let DocNo;
    let branchid;
    this.filterForm = this.fb.group({
      fromDate: [fromDate],
      toDate: [toDate],
      DocNo: [DocNo],
      branchid: [branchid],
    });
  }

  applyFilter(): void {
    this.showClearFilters = true;
    this.filters = {
      ...this.filterForm.value,
      toDate: this.helpers.formatDate(this.filterForm.value.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value.fromDate),
    };
    this.getInvoices();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.pageNo = 1;
    this.getInvoices();
  }

  page(ev: any) {
    this.pageNo = ev;
    this.getInvoices();
  }

  getInvoices(): void {
    this.spinner.show();
    let params = {
      type: 1,
      pageNumber: this.pageNo,
      pageSize: this.pageSize,
      ...this.filters,
    };
    if (this.searchControl?.value) {
      params.searchValue = this.searchControl.value;
    }
    this.helpers.cleanNullValues(params);
    firstValueFrom(
      this.dataService
        .get(
          `${apiUrl}/XtraAndPos_BuyInvoiceNewService/GetPagedBuyInvoicesList`,
          {
            params,
          }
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

  setData(res: any): void {
    this.purchasesInvoices = res.Obj.list;
    this.pagination = {
      TotalCount: res.Obj.totalCount,
    };
  }

  delete(item: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deletePurchasesInvoice',
      description: `areYouSureToDelete`,
      name: `${this.translate.instant('purchasesInvoice')} ${item.DocNo} `,
    };
    modalRef.result.then((res) => {
      if (res) {
        this.spinner.show();
        firstValueFrom(
          this.dataService
            .delete(`${apiUrl}/ExtraAndPOS_BuyInvoice/DeleteBuyInvoice`, {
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

  export(): void {
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPos_BuyInvoiceNewService/GetBuyInvoicesListToExcel`,
          this.filters
        )
        .pipe(
          tap((res) => {
            if (res.IsSuccess) {
              let exportedData = res.Obj?.list?.map((obj: any) => {
                let newObj: any = {
                  'salesInvoices.DocNo': obj.DocNo,
                  BranchName: obj.BranchName,
                  costCenter: obj.CostCenterName,
                  supplier: obj.SupplierName,
                  DocDate: this.datePipe.transform(obj.DocDate, 'dd/MM/yyyy')!,
                  TotalDisc: obj.TotalDisc,
                  totalPriceBeforeVat: obj.TotalInvoiceAfterDisc,
                  TotalInvoiceVatAmount: obj.TotalInvoiceVatAmount,
                  TotalInvoiceAfterVat: obj.TotalInvoiceAfterVat,
                  notes: obj.Notes,
                };
                return this.helpers.translateObjectKeys(newObj);
              });
              this.helpers.exportToExcel(exportedData, 'فواتير المشتريات');
            }
          })
        )
    );
  }
}
