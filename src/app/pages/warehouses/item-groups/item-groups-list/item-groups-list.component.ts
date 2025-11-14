import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { apiUrl } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import {
  NgbModal,
  NgbOffcanvas,
  NgbPaginationModule,
} from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { TableService } from '@services/table.service';
import { ToastService } from '@services/toast-service';
import { NgxSpinnerService } from 'ngx-spinner';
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
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { AddItemGroupComponent } from '../add-item-group/add-item-group.component';
import { IPagination } from '@models/IPagination.model';
import { CommonModule } from '@angular/common';
import { PAGE_SIZE } from '@constants/general.constant';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { MenuModule } from 'primeng/menu';
import { ItemsGroupsTreeComponent } from '../items-groups-tree/items-groups-tree.component';

@Component({
  selector: 'app-item-groups-list',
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
  templateUrl: './item-groups-list.component.html',
})
export class ItemGroupsListComponent implements OnInit, OnDestroy {
  itemGroups: any[];
  pageNo = 1;
  pageSize = PAGE_SIZE;
  changedColumns: any;
  pagination: IPagination;
  sortControl = new FormControl();
  searchControl = new FormControl();
  allColumns: any[] = [];
  subs: Subscription[] = [];
  itemsGroupsTree: any;
  _selectedColumns: any[] = [];
  tableStorage = 'item-groups-list-table';
  defaultStorage = 'item-groups-list-default-selected';
  defaultSelected: any[] = [
    { field: 'No', header: 'code' },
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
        map((res) => res.itemGroups),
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
            this.getItemGroups();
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
      this.itemGroups?.length
        ? this.itemGroups[0]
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

  getItemGroups(): void {
    this.spinner.show();
    let params: any = {
      pageNumber: this.pageNo,
      pageSize: this.pageSize,
    };
    if (this.searchControl?.value) {
      params.searchTerm = this.searchControl.value;
    }
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPos_ItemsGroupNew/GetPagedItemGrpups`, {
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
              this.getItemGroups();
            }
          })
        )
    );
  }

  setData(res: any): void {
    this.itemGroups = res.PagedResult;
    this.pagination = {
      TotalCount: res.TotalCount,
    };
  }

  page(ev: any) {
    this.pageNo = ev;
    this.getItemGroups();
  }

  openItemGroupDrawer(itemGroup?: any): void {
    const offCanvasRef = this.offcanvasService.open(AddItemGroupComponent, {
      position: this.translate.currentLang == 'ar' ? 'start' : 'end',
      scroll: true,
      panelClass: 'w-100 w-md-75 w-lg-50',
    });
    offCanvasRef.componentInstance.itemGroup = itemGroup;
    offCanvasRef.result.then((result) => {
      if (result) {
        this.getItemGroups();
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
            .delete(`${apiUrl}/XtraAndPos_ItemsGroupNew/DeleteItemGroup`, {
              params: { id: item.Id },
            })
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.spinner.hide();
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getItemGroups();
                }
              })
            )
        );
      }
    });
  }

  openItemsGroupsTree(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService.get(`${apiUrl}/XtraAndPos_ItemsNew/ItemsInit`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.itemsGroupsTree = res.Obj.groupsTree;
            const modalRef = this.modal.open(ItemsGroupsTreeComponent, {
              scrollable: true,
              animation: true,
              size: 'lg',
            });
            modalRef.componentInstance.itemsGroupsTree = this.transformTreeData(
              this.itemsGroupsTree
            );
            this.spinner.hide();
          }
        })
      )
    );
  }

  transformTreeData(accountsTree: any[]): any[] {
    return accountsTree?.map((item) => {
      const hasChildren = Array.isArray(item?.Item);
      return {
        label: item?.NameAr || '',
        expandedIcon: hasChildren
          ? 'pi pi-th-large fs-2  text-warning'
          : 'pi pi-box text-success fs-3',
        collapsedIcon: hasChildren
          ? 'pi pi-th-large fs-2 text-warning'
          : 'pi pi-box text-primary fs-3',
        children: hasChildren ? this.transformTreeData(item?.Item) : [],
      };
    });
  }

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe);
  }
}
