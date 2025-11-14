import { CommonModule } from '@angular/common';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { suppliersApi } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import {
  NgbModal,
  NgbOffcanvas,
  NgbPaginationModule,
} from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { TableModule } from 'primeng/table';
import {
  debounceTime,
  distinctUntilChanged,
  firstValueFrom,
  map,
  Subscription,
  tap,
} from 'rxjs';
import { AddSupplierGroupComponent } from '../add-supplier-group/add-supplier-group.component';
import { PAGE_SIZE } from '@constants/general.constant';
import { IPagination } from '@models/IPagination.model';
import { ActivatedRoute } from '@angular/router';
import { TableService } from '@services/table.service';
import { HelpersService } from '@services/helpers.service';
import { DataService } from '@services/data.service';
import { NgxSpinnerService } from 'ngx-spinner';
import { ToastService } from '@services/toast-service';

@Component({
  selector: 'app-suppliers-groups-list',
  standalone: true,
  imports: [
    TranslateModule,
    TableModule,
    ButtonModule,
    FormsModule,
    MultiSelectModule,
    FormatValuePipe,
    NgbPaginationModule,
    CommonModule,
    InlineSVGModule,
    ReactiveFormsModule,
  ],
  templateUrl: './suppliers-groups-list.component.html',
})
export class SuppliersGroupsListComponent implements OnInit, OnDestroy {
  suppliersGroups: any[];
  pageNo = 1;
  pageSize = PAGE_SIZE;
  changedColumns: any;
  pagination: IPagination;
  searchControl = new FormControl();
  allColumns: any[] = [];
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  tableStorage = 'suppliers-groups-list-table';
  defaultStorage = 'suppliers-groups-list-default-selected';
  defaultSelected: any[] = [
    { field: 'BranchName', header: 'BranchName' },
    { field: 'NameAr', header: 'NameAr' },
    { field: 'NameEn', header: 'NameEn' },
    { field: 'CreatedDate', header: 'CreatedDate' },
    { field: 'Notes', header: 'Notes' },
  ];

  route = inject(ActivatedRoute);
  tableService = inject(TableService);
  translate = inject(TranslateService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  spinner = inject(NgxSpinnerService);
  toast = inject(ToastService);
  offcanvasService = inject(NgbOffcanvas);
  modal = inject(NgbModal);

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.suppliersGroups),
        tap((res) => {
          if (res.IsSuccess) {
            if (res?.IsSuccess) {
              this.setData(res.Obj);
            }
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
            this.getSuppliersGroups();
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
    this.allColumns = this.tableService.tableColumns(
      this.suppliersGroups?.length
        ? this.suppliersGroups[0]
        : ['NameAr', 'NameEn', 'CreatedDate', 'Notes'],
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

  getSuppliersGroups(): void {
    this.spinner.show();
    let formValue: any = {
      pageNumber: this.pageNo,
      pageSize: this.pageSize,
    };
    if (this.searchControl?.value) {
      formValue.searchValue = this.searchControl.value;
    }
    firstValueFrom(
      this.dataService
        .post(`${suppliersApi}/GetPagedSupplierGroupData`, formValue)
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
    this.suppliersGroups = res.PagedResult;
    this.pagination = {
      TotalCount: res.TotalCount,
    };
  }

  page(ev: any) {
    this.pageNo = ev;
    this.getSuppliersGroups();
  }

  openItemGroupDrawer(supplierGroup?: any): void {
    const offCanvasRef = this.offcanvasService.open(AddSupplierGroupComponent, {
      position: this.translate.currentLang == 'ar' ? 'start' : 'end',
      scroll: true,
      panelClass: 'w-100 w-md-75 w-lg-50',
    });
    offCanvasRef.componentInstance.supplierGroup = supplierGroup;
    offCanvasRef.result.then((result) => {
      if (result) {
        this.getSuppliersGroups();
      }
    });
  }

  delete(supplierGroup: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteGroup',
      description: 'areYouSureToDelete',
      name: this.helpers.getTranslatedName(supplierGroup),
    };
    modalRef.result.then((res) => {
      if (res) {
        this.spinner.show();
        firstValueFrom(
          this.dataService
            .delete(
              `${suppliersApi}/DeleteSupplierGroup?id=${supplierGroup.Id}`
            )
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.spinner.hide();
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getSuppliersGroups();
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
