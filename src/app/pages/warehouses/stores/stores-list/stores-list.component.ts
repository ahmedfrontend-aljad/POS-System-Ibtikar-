import {
  NgbModal,
  NgbOffcanvas,
  NgbPaginationModule,
} from '@ng-bootstrap/ng-bootstrap';
import { Toast } from '@enums/toast.enum';
import { TableModule } from 'primeng/table';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { IPagination } from '@models/IPagination.model';
import { MultiSelectModule } from 'primeng/multiselect';
import { PAGE_SIZE } from '@constants/general.constant';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { storesApi } from '@constants/api.constant';
import {
  debounceTime,
  distinctUntilChanged,
  firstValueFrom,
  map,
  Subscription,
  tap,
} from 'rxjs';
import { CustomTableService } from '@services/custom-table.service';
import { AddStoreComponent } from '../add-store/add-store.component';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { InlineSVGModule } from 'ng-inline-svg-2';

@Component({
  standalone: true,
  imports: [
    TableModule,
    FormsModule,
    CommonModule,
    ButtonModule,
    TranslateModule,
    FormatValuePipe,
    MultiSelectModule,
    NgbPaginationModule,
    ReactiveFormsModule,
    InlineSVGModule,
  ],
  selector: 'app-stores-list',
  templateUrl: './stores-list.component.html',
})
export class StoresListComponent implements OnInit, OnDestroy {
  stores: any[];
  changedColumns: any;
  allColumns: any[] = [];
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  pageNo = 1;
  pageSize = PAGE_SIZE;
  searchControl = new FormControl();
  pagination: IPagination;
  tableStorage = 'stores-list-table';
  defaultStorage = 'stores-list-default-selected';
  defaultSelected: any[] = [
    { field: 'NameAr', header: 'NameAr' },
    { field: 'NameEn', header: 'NameEn' },
    { field: 'CreatedDate', header: 'CreatedDate' },
    { field: 'Notes', header: 'Notes' },
  ];

  modal = inject(NgbModal);
  toast = inject(ToastService);
  route = inject(ActivatedRoute);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  translate = inject(TranslateService);
  loadingService = inject(LoadingService);
  offcanvasService = inject(NgbOffcanvas);
  tableService = inject(CustomTableService);

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.stores),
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
            this.getStores();
          })
        )
        .subscribe()
    );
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
    [this.allColumns, this.changedColumns, this._selectedColumns] =
      await this.tableService.initTableColumns(
        this.stores[0] || this.defaultSelected.map((col) => col.field),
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

  setData(res: any): void {
    this.stores = res.list;
    this.pagination = {
      TotalCount: res.totalCount,
    };
  }

  page(ev: any): void {
    this.pageNo = ev;
    this.getStores();
  }

  getStores(): void {
    this.loadingService.start();
    let params: any = {
      pageNumber: this.pageNo,
      pageSize: this.pageSize,
    };
    if (this.searchControl?.value) {
      params.searchvalue = this.searchControl.value;
    }
    firstValueFrom(
      this.dataService
        .post(`${storesApi}/GetPagedStorageList`, null, {
          params,
        })
        .pipe(
          tap(async (res) => {
            if (res.IsSuccess) {
              this.setData(res.Obj);
              this.loadingService.stop();
              await this.InitTable();
            }
          })
        )
    );
  }

  openTreasuryDrawer(store?: any): void {
    const offCanvasRef = this.offcanvasService.open(AddStoreComponent, {
      position: this.translate.currentLang == 'ar' ? 'start' : 'end',
      scroll: true,
      panelClass: 'w-100 w-md-75 w-lg-50',
    });
    offCanvasRef.componentInstance.store = store;
    offCanvasRef.result.then(async (result) => {
      if (result) {
        this.getStores();
      }
    });
  }

  delete(item: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteStore',
      description: 'areYouSureToDelete',
      name: this.helpers.getTranslatedName(item),
    };
    modalRef.result.then((res) => {
      if (res) {
        this.loadingService.start();
        firstValueFrom(
          this.dataService
            .delete(`${storesApi}/Deletetorage?id=${item.Id}`)
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.loadingService.stop();
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getStores();
                }
              })
            )
        );
      }
    });
  }

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe);
  }
}
