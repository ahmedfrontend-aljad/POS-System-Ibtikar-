import {
  map,
  tap,
  debounceTime,
  Subscription,
  firstValueFrom,
  distinctUntilChanged,
} from 'rxjs';
import {
  NgbModal,
  NgbOffcanvas,
  NgbPaginationModule,
} from '@ng-bootstrap/ng-bootstrap';
import { Toast } from '@enums/toast.enum';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { CommonModule, DatePipe } from '@angular/common';
import { NgxSpinnerService } from 'ngx-spinner';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { productsOffersApi } from '@constants/api.constant';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { PAGE_SIZE } from '@constants/general.constant';
import { IPagination } from '@models/IPagination.model';
import { MultiSelectModule } from 'primeng/multiselect';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { HelpersService } from '@services/helpers.service';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { CustomTableService } from '@services/custom-table.service';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { MenuModule } from 'primeng/menu';

@Component({
  standalone: true,
  imports: [
    FormsModule,
    TableModule,
    ButtonModule,
    CommonModule,
    RouterModule,
    TranslateModule,
    FormatValuePipe,
    InlineSVGModule,
    MultiSelectModule,
    NgbPaginationModule,
    ReactiveFormsModule,
    MenuModule,
  ],
  providers: [DatePipe],
  selector: 'app-products-offers-list',
  templateUrl: './products-offers-list.component.html',
})
export class ProductsOffersListComponent implements OnInit, OnDestroy {
  modal = inject(NgbModal);
  toast = inject(ToastService);
  route = inject(ActivatedRoute);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  spinner = inject(NgxSpinnerService);
  translate = inject(TranslateService);
  offcanvasService = inject(NgbOffcanvas);
  tableService = inject(CustomTableService);
  datePipe = inject(DatePipe);

  pageNo = 1;
  productsOffers: any[];
  changedColumns: any;
  pageSize = PAGE_SIZE;
  allColumns: any[] = [];
  pagination: IPagination;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  searchControl = new FormControl();
  tableStorage = 'products-offers-list-table';
  defaultStorage = 'products-offers-list-default-selected';
  defaultSelected: any[] = [
    { field: 'NameAr', header: 'NameAr' },
    { field: 'StartDate', header: 'startDate' },
    { field: 'EndDate', header: 'endDate' },
    { field: 'Notes', header: 'Notes' },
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

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.productsOffers),
        tap((res) => {
          if (res.IsSuccess) {
            this.setData(res.Obj);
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
            this.getProductsOffers();
          })
        )
        .subscribe()
    );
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
        this.productsOffers?.length
          ? this.productsOffers[0]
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

  getProductsOffers(): void {
    this.spinner.show();
    let params: any = {
      pageNumber: this.pageNo,
      pageSize: this.pageSize,
    };
    if (this.searchControl?.value) {
      params.searchValue = this.searchControl.value;
    }
    firstValueFrom(
      this.dataService
        .post(`${productsOffersApi}/GetItemOffersPaged`, null, { params })
        .pipe(
          tap((res) => {
            if (res.IsSuccess) {
              this.spinner.hide();
              this.setData(res.Obj);
            }
          })
        )
    );
  }

  setData(res: any): void {
    this.productsOffers = res.Data;
    this.pagination = {
      TotalCount: res.TotalCount,
    };
  }

  page(ev: any) {
    this.pageNo = ev;
    this.getProductsOffers();
  }

  delete(productOffer: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteOffer',
      description: 'areYouSureToDelete',
      name: this.helpers.getTranslatedName(productOffer),
    };
    modalRef.result.then((res) => {
      if (res) {
        this.spinner.show();
        firstValueFrom(
          this.dataService
            .delete(
              `${productsOffersApi}/DeleteItemOffer?id=${productOffer.Id}`
            )
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.spinner.hide();
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getProductsOffers();
                }
              })
            )
        );
      }
    });
  }

  exportForAll(): void {
    let exportedData: any[] = [];
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .post(`${productsOffersApi}/ExportItemOffersToExcel`, null)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.spinner.hide();
              res.Obj.Data?.forEach((offer: any) => {
                const rows = this.exportedItemToExcel(offer);
                exportedData.push(...rows);
              });
              exportedData = exportedData.map((obj: any) =>
                this.helpers.translateObjectKeys(obj)
              );
              this.helpers.exportToExcel(exportedData, 'عروض المنتجات');
            }
          })
        )
    );
  }

  exportForPage(): void {
    let exportedData: any[] = [];
    this.productsOffers?.forEach((offer: any) => {
      const rows = this.exportedItemToExcel(offer);
      exportedData.push(...rows);
    });
    exportedData = exportedData.map((obj: any) =>
      this.helpers.translateObjectKeys(obj)
    );
    this.helpers.exportToExcel(exportedData, 'عروض المنتجات');
  }

  export(id: number): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .get(`${productsOffersApi}/GetItemOfferById?id=${id}`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.spinner.hide();
              let exportedData = this.exportedItemToExcel(res.Obj);
              exportedData = exportedData.map((obj: any) =>
                this.helpers.translateObjectKeys(obj)
              );
              this.helpers.exportToExcel(
                exportedData,
                `عرض رقم ${res.Obj.DocNo}`
              );
            }
          })
        )
    );
  }

  exportedItemToExcel(offer: any): any[] {
    let dataToExport: any[] = [];
    dataToExport.push({
      DocNo: offer.DocNo,
      NameAr: offer.NameAr,
      startDate: this.datePipe.transform(offer.StartDate, 'dd/MM/yyyy'),
      endDate: this.datePipe.transform(offer.EndDate, 'dd/MM/yyyy'),
      Notes: offer.Notes,
    });
    if (offer?.ItemOfferDetails?.length) {
      offer.ItemOfferDetails.forEach((item: any) => {
        dataToExport.push({
          item: item.ItemUniteName,
          unit: item.NameAr,
          offerPercentage: item.OfferPercentage,
          offerValue: item.OfferVal,
        });
        if (item?.FreeItems?.length) {
          item.FreeItems.forEach((freeItem: any) => {
            dataToExport.push({
              freeItem: freeItem.ItemUniteName,
              freeItemUnit: freeItem.UnitName,
              freeItemQuantity: freeItem.FreeItemQuantity,
            });
          });
        }
      });
    }
    return dataToExport;
  }

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe);
  }
}
