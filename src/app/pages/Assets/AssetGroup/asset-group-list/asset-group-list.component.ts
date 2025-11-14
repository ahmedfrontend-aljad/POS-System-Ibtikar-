import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import {
  NgbModal,
  NgbOffcanvas,
  NgbPaginationModule,
} from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { TableModule } from 'primeng/table';
import { TableService } from '@services/table.service';

import { FormatValuePipe } from '@pipes/format-value.pipe';
import { CommonModule } from '@angular/common';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { MenuModule } from 'primeng/menu';
import {
  debounceTime,
  distinctUntilChanged,
  firstValueFrom,
  map,
  Subscription,
  tap,
} from 'rxjs';
import { apiUrl } from '@constants/api.constant';
import { ActivatedRoute } from '@angular/router';
import { HelpersService } from '@services/helpers.service';
import { DataService } from '@services/data.service';
import { NgxSpinnerService } from 'ngx-spinner';
import { ToastService } from '@services/toast-service';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { AddAssetGroupComponent } from '../add-asset-group/add-asset-group.component';
import { Toast } from '@enums/toast.enum';
import { IPagination } from '@models/IPagination.model';
import { PAGE_SIZE } from '@constants/general.constant';
import { AssetsGroupsTreeComponent } from '../../assets-groups-tree/assets-groups-tree.component';
@Component({
  selector: 'app-asset-group-list',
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
    EbtikarInputComponent,
    MenuModule,
  ],
  templateUrl: './asset-group-list.component.html',
})
export class AssetGroupListComponent implements OnInit, OnDestroy {
  assetGroups: any[];
  pageNo = 1;
  pageSize = PAGE_SIZE;
  changedColumns: any;
  pagination: IPagination;
  sortControl = new FormControl();
  searchControl = new FormControl();
  allColumns: any[] = [];
  subs: Subscription[] = [];
  assetsTree: any;
  _selectedColumns: any[] = [];
  tableStorage = 'asset-groups-list-table';
  defaultStorage = 'asset-groups-list-default-selected';
  defaultSelected: any[] = [
    { field: 'Code', header: 'code' },
    { field: 'NameAr', header: 'NameAr' },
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
        map((res) => res.assetGroups),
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
            this.getAsseGroups();
          })
        )
        .subscribe()
    );
    await this.InitTable();
    this.getAssetsTree();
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
      this.assetGroups?.length
        ? this.assetGroups[0]
        : ['code', 'NameAr', 'CreatedDate', 'Notes'],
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

  getAsseGroups(): void {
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
        .get(`${apiUrl}/ExtraAndPOS_AssetGroup/GetPagedAssetGroup`, {
          params,
        })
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

  resetSortControl(): void {
    this.sortControl.setValue(0);
  }

  updateGroupsSorting(): void {
    this.spinner.show();
    let params: any = {};
    if (this.sortControl!.value) {
      params.startNumber = this.sortControl.value;
    }
    firstValueFrom(
      this.dataService
        .post(`${apiUrl}/XtraAndPos_ItemsGroupNew/UpdateItemGroupNo`, null, {
          params,
        })
        .pipe(
          tap((res) => {
            if (res.IsSuccess) {
              this.spinner.hide();
              this.getAsseGroups();
            }
          })
        )
    );
  }

  setData(res: any): void {
    this.assetGroups = res.Data;
    this.pagination = {
      TotalCount: res.TotalCount,
    };
  }

  page(ev: any) {
    this.pageNo = ev;
    this.getAsseGroups();
  }

  openAsseGroupDrawer(assetGroup?: any): void {
    const offCanvasRef = this.offcanvasService.open(AddAssetGroupComponent, {
      position: this.translate.currentLang == 'ar' ? 'start' : 'end',
      scroll: true,
      panelClass: 'w-100 w-md-75 w-lg-50',
    });
    offCanvasRef.componentInstance.assetGroup = assetGroup;
    offCanvasRef.result.then((result) => {
      if (result) {
        this.getAsseGroups();
      }
    });
  }

  delete(item: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteGroup',
      description: 'areYouSureToDelete',
      name: this.helpers.getTranslatedName(item),
    };
    modalRef.result.then((res) => {
      if (res) {
        this.spinner.show();
        firstValueFrom(
          this.dataService
            .delete(`${apiUrl}/ExtraAndPOS_AssetGroup/DeleteAssetGroup`, {
              params: { id: item.Id },
            })
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.spinner.hide();
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getAsseGroups();
                  this.getAssetsTree();
                }
              })
            )
        );
      }
    });
  }

  getAssetsTree(): void {
    firstValueFrom(
      this.dataService.get(`${apiUrl}/ExtraAndPOS_AssetGroup/AssetInit`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.assetsTree = res.Obj.ItemTree;
            console.log(this.assetsTree);
          }
        })
      )
    );
  }

  openAssetGroupTree(): void {
    const modalRef = this.modal.open(AssetsGroupsTreeComponent, {
      scrollable: true,
      animation: true,
      size: 'lg',
    });
    modalRef.componentInstance.assetsGroupsTree = this.transformTreeData(
      this.assetsTree
    );
  }

  transformTreeData(accountsTree: any[]): any[] {
    return accountsTree?.map((item) => ({
      label: `${item?.NameAr}`,
      expandedIcon: 'pi pi-folder-open',
      collapsedIcon: 'pi pi-folder',
      children: item?.Children ? this.transformTreeData(item?.Children) : [],
    }));
  }

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe);
  }
}
