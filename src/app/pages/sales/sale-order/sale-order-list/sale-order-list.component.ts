import {
  FormGroup,
  Validators,
  FormBuilder,
  FormsModule,
  ReactiveFormsModule,
  FormControl,
} from '@angular/forms';
import { Toast } from '@enums/toast.enum';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { CommonModule } from '@angular/common';
import {
  apiUrl,
  generalLookupsApi,
  saleOrderApi,
} from '@constants/api.constant';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { MultiSelectModule } from 'primeng/multiselect';
import { IPagination } from '@models/IPagination.model';
import { PAGE_SIZE, USER_PROFILE } from '@constants/general.constant';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { HelpersService } from '@services/helpers.service';
import {
  debounceTime,
  distinctUntilChanged,
  firstValueFrom,
  map,
  Subscription,
  tap,
} from 'rxjs';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { CustomTableService } from '@services/custom-table.service';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { NgbModal, NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { LoadingService } from '@services/loading.service';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';

@Component({
  standalone: true,
  imports: [
    FormsModule,
    TableModule,
    CommonModule,
    ButtonModule,
    RouterModule,
    FormatValuePipe,
    InlineSVGModule,
    TranslateModule,
    MultiSelectModule,
    ReactiveFormsModule,
    NgbPaginationModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
  ],
  selector: 'app-sale-order-list',
  templateUrl: './sale-order-list.component.html',
})
export class SaleOrderListComponent implements OnInit, OnDestroy {
  pageNo = 1;
  filters: any;
  saleOrderList: any;
  changedColumns: any;
  filterForm: FormGroup;
  showClearFilters: any;
  allColumns: any[] = [];
  pagination: IPagination;
  subs: Subscription[] = [];
  pageSize: number = PAGE_SIZE;
  screensSettings: any;
  USER_PROFILE = USER_PROFILE;
  branches: any[];
  salesPersons: any;
  _selectedColumns: any[] = [];
  searchControl = new FormControl();
  tableStorage = 'sale-order-list-table';
  defaultStorage = 'sale-order-list-default-selected';
  printPdfApi = `${saleOrderApi}/PrintSaleOrderPrice`;
  defaultSelected: any[] = [
    { field: 'NameAr', header: 'serial' },
    { field: 'BranchName', header: 'BranchName' },
    { field: 'DocDate', header: 'DocDate' },
    { field: 'TotalDisc', header: 'TotalDisc' },
    { field: 'TotalInvoice', header: 'TotalInvoice' },
    { field: 'TotalInvoiceVatAmount', header: 'TotalInvoiceVatAmount' },
    { field: 'TotalInvoiceAfterVat', header: 'TotalInvoiceAfterVat' },
  ];
  paymentTypes: any[] = [
    { name: 'cash', value: 1 },
    { name: 'debt', value: 2 },
  ];

  fb = inject(FormBuilder);
  modal = inject(NgbModal);
  toast = inject(ToastService);
  route = inject(ActivatedRoute);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  translate = inject(TranslateService);
  tableService = inject(CustomTableService);
  loadingService = inject(LoadingService);
  router = inject(Router);

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.saleOrderList),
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
            this.getSaleOrderList();
          })
        )
        .subscribe()
    );
    this.initForm();
    await this.initTableColumns();
    this.subs.push(
      this.translate.onLangChange.subscribe(async () => {
        await this.initTableColumns();
      })
    );
    this.branches =
      this.helpers.getItemFromLocalStorage(USER_PROFILE)?.UserBranchs;
    this.branches.forEach((el: any) => {
      el['selectAllGroup'] = 'selectAllGroup';
      el['selected'] = false;
    });
    this.getScreensSettings();
    this.getSalesPersons();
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
        this.saleOrderList[0],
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
    this.getSaleOrderList();
  }

  getSaleOrderList(): void {
    this.loadingService.start();
    let formValue = {
      pageNumber: this.pageNo,
      pageSize: this.pageSize,
      ...this.filters,
    };
    if (this.searchControl?.value) {
      formValue.searchvalue = this.searchControl.value;
    }
    firstValueFrom(
      this.dataService
        .post(`${saleOrderApi}/GetPagedSaleOrderPriceListNew`, formValue)
        .pipe(
          tap((res) => {
            if (res?.Obj) {
              this.setData(res);
              this.loadingService.stop();
            }
          })
        )
    );
  }

  setData(res: any): void {
    this.saleOrderList = res.Obj.list;
    this.pagination = {
      TotalCount: res.Obj.totalCount,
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
    this.getSaleOrderList();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.pageNo = 1;
    this.getSaleOrderList();
  }

  transToInvoice(id: any): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/SaleInvoiceServiceNew/PostSaleOrderToSaleInvoice`,
          null,
          {
            params: {
              id,
            },
          }
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.toast.show(Toast.transformed, {
                classname: Toast.success,
              });
              this.router.navigateByUrl('/sales-invoice');
            }
          })
        )
    );
  }

  delete(item: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteSaleOrder',
      description: `areYouSureToDelete`,
      name: `${this.translate.instant('saleOrderNumber')} ${item.DocNo} `,
    };
    modalRef.result.then((res) => {
      if (res) {
        this.loadingService.start();
        firstValueFrom(
          this.dataService
            .delete(`${saleOrderApi}/DeleteSaleOrderPrice?id=${item.Id}`)
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getSaleOrderList();
                }
              })
            )
        );
      }
    });
  }

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe());
  }
}
