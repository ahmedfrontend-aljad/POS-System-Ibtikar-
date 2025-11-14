import { CommonModule, DatePipe } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { apiUrl, purchaseOrderApi } from '@constants/api.constant';
import { PAGE_SIZE } from '@constants/general.constant';
import { Toast } from '@enums/toast.enum';
import { IPagination } from '@models/IPagination.model';
import { NgbModal, NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { TableService } from '@services/table.service';
import { ToastService } from '@services/toast-service';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { NgxSpinnerService } from 'ngx-spinner';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { TableModule } from 'primeng/table';
import { MenuModule } from 'primeng/menu';
import {
  debounceTime,
  distinctUntilChanged,
  firstValueFrom,
  map,
  Subscription,
  tap,
} from 'rxjs';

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
    ReactiveFormsModule,
    InlineSVGModule,
    MenuModule,
  ],
  providers: [DatePipe],
  selector: 'app-purchase-order-list',
  templateUrl: './purchase-order-list.component.html',
})
export class PurchaseOrderListComponent implements OnInit {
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
  router = inject(Router);
  loadingService = inject(LoadingService);

  changedColumns: any;
  filterForm: FormGroup;
  showClearFilters: boolean;
  filters: any;
  purchaseOrderList: any;
  searchControl = new FormControl();
  allColumns: any[] = [];
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  pagination: IPagination;
  pageNo = 1;
  pageSize = PAGE_SIZE;
  tableStorage = 'purchase-order-list-table';
  defaultStorage = 'purchase-order-list-default-selected';
  printPdfApi = `${apiUrl}/XtraAndPOS_BuyOfferPricesNew/PrintBuyOfferPrice`;
  defaultSelected: any[] = [
    { field: 'DocNo', header: 'salesInvoices.DocNo' },
    { field: 'BranchName', header: 'BranchName' },
    { field: 'DocDate', header: 'DocDate' },
    { field: 'TotalDisc', header: 'TotalDisc' },
    { field: 'TotalInvoiceVatAmount', header: 'TotalInvoiceVatAmount' },
    { field: 'TotalInvoice', header: 'TotalInvoice' },
    { field: 'TotalInvoiceAfterVat', header: 'TotalInvoiceAfterVat' },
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

  async ngOnInit(): Promise<void> {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.purchaseOrderList),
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
      this.purchaseOrderList?.length ? this.purchaseOrderList[0] : [],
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
    this.filterForm = this.fb.group({
      fromDate: [fromDate, [Validators.required]],
      toDate: [toDate, [Validators.required]],
    });
  }

  applyFilter(): void {
    this.showClearFilters = true;
    this.filters = {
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
      pageNumber: this.pageNo,
      pageSize: PAGE_SIZE,
      ...this.filters,
    };
    if (this.searchControl?.value) {
      params.searchValue = this.searchControl.value;
    }
    firstValueFrom(
      this.dataService
        .post(`${purchaseOrderApi}/GetPagedOfferPriceList`, null, {
          params,
        })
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
    this.purchaseOrderList = res.Obj.list;
    this.pagination = {
      TotalCount: res.Obj.totalCount,
    };
  }

  delete(item: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deletePurchaseOrder',
      description: `areYouSureToDelete`,
      name: `${this.translate.instant('purchaseOrderNo')} ${item.DocNo} `,
    };
    modalRef.result.then((res) => {
      if (res) {
        this.spinner.show();
        firstValueFrom(
          this.dataService
            .delete(`${purchaseOrderApi}/DeleteBuyOfferPrice?id=${item.Id}`)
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
  postPurchaseOrder(id: number): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPos_BuyInvoiceNewService/PostBuyOfferToBuyInvoice`,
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
              this.router.navigateByUrl('/purchase-invoice');
            }
          })
        )
    );
  }

  exportForAll(): void {
    let exportedData: any[] = [];
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPOS_BuyOfferPricesNew/ExportOfferPriceListToExcel`,
          null
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.spinner.hide();
              res.Obj.list?.forEach((purchaseOrder: any) => {
                const rows = this.exportedItemToExcel(purchaseOrder);
                exportedData.push(...rows);
              });
              exportedData = exportedData.map((obj: any) =>
                this.helpers.translateObjectKeys(obj)
              );
              this.helpers.exportToExcel(exportedData, 'أمر الشراء');
            }
          })
        )
    );
  }

  exportForPage(): void {
    let exportedData: any[] = [];
    this.purchaseOrderList?.forEach((purchaseOrder: any) => {
      const rows = this.exportedItemToExcel(purchaseOrder);
      exportedData.push(...rows);
    });
    exportedData = exportedData.map((obj: any) =>
      this.helpers.translateObjectKeys(obj)
    );
    this.helpers.exportToExcel(exportedData, 'أمر الشراء');
  }

  export(id: number): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .get(`${purchaseOrderApi}/GetBuyOfferPriceById?id=${id}`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess == false) {
              this.spinner.hide();
              let exportedData = this.exportedItemToExcel(res.Obj);
              exportedData = exportedData.map((obj: any) =>
                this.helpers.translateObjectKeys(obj)
              );
              this.helpers.exportToExcel(
                exportedData,
                `أمر شاء رقم ${res.Obj.DocNo}`
              );
            }
          })
        )
    );
  }

  exportedItemToExcel(buyOrder: any): any[] {
    let dataToExport: any[] = [];
    dataToExport.push({
      DocNo: buyOrder.DocNo,
      DocDate: this.datePipe.transform(buyOrder.DocDate, 'dd/MM/yyyy')!,
      BranchName: buyOrder.BranchName,
      supplier: buyOrder.SupplierName,
      Notes: buyOrder.Notes,
      TotalInvoice: buyOrder.TotalInvoice,
      TotalDisc: buyOrder.TotalDisc,
      TotalVat: buyOrder.TotalInvoiceVatAmount,
      TotalInvoiceAfterVat: buyOrder.TotalInvoiceAfterVat,
    });
    if (buyOrder?.BuyOfferPriceDetails?.length) {
      buyOrder.BuyOfferPriceDetails.forEach((item: any) => {
        dataToExport.push({
          Barcode: item.Barcode,
          item: item.NameAr,
          unit: item.UniteName,
          Quantity: item.Quantity,
          Price: item.Price,
          TotalPrice: item.TotalPrice,
          Discount: item.Discount,
          TotalPriceAfterDiscount: item.TotalPriceAfterDiscount,
          vat: item.VatAmount,
          TotalPriceAfterVat: item.TotalPriceAfterVat,
        });
      });
    }
    return dataToExport;
  }
}
