import { CommonModule } from '@angular/common';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { FileUploadComponent } from '@components/file-upload/file-upload.component';
import { apiUrl } from '@constants/api.constant';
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
import * as XLSX from 'xlsx';
import {
  debounceTime,
  distinctUntilChanged,
  firstValueFrom,
  map,
  Subscription,
  tap,
} from 'rxjs';
import { ConfirmModalComponent } from 'src/app/shared/components/confirm-modal/confirm-modal.component';
import { FormatValuePipe } from 'src/app/shared/pipes/format-value.pipe';
import { ItemsTreeComponent } from '../../item-groups/items-tree/items-tree.component';

@Component({
  selector: 'app-items-list',
  standalone: true,
  imports: [
    TranslateModule,
    TableModule,
    ButtonModule,
    MultiSelectModule,
    FormsModule,
    RouterModule,
    FormatValuePipe,
    CommonModule,
    NgbPaginationModule,
    InlineSVGModule,
    ReactiveFormsModule,
    FileUploadComponent,
  ],
  templateUrl: './items-list.component.html',
})
export class ItemsListComponent implements OnInit, OnDestroy {
  changedColumns: any;
  itemsList: any;
  allColumns: any[] = [];
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  searchControl = new FormControl();
  pagination: IPagination;
  pageNo = 1;
  pageSize = PAGE_SIZE;
  itemsTree: any;
  tableStorage = 'items-list-table';
  defaultStorage = 'items-list-default-selected';
  defaultSelected: any[] = [
    { field: 'Code', header: 'itemCode' },
    { field: 'NameAr', header: 'NameAr' },
    { field: 'CreatedDate', header: 'CreatedDate' },
  ];

  route = inject(ActivatedRoute);
  tableService = inject(TableService);
  translate = inject(TranslateService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  spinner = inject(NgxSpinnerService);
  modal = inject(NgbModal);
  toast = inject(ToastService);

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.items),
        tap((res) => {
          if (res.IsSuccess) {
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
            this.getItems();
          })
        )
        .subscribe()
    );
    await this.InitTable();
    this.getItemsTree();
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
      this.itemsList?.length ? this.itemsList[0] : ['NameAr', 'CreatedDate'],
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

  page(ev: any) {
    this.pageNo = ev;
    this.getItems();
  }

  getItems(): void {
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
        .get(`${apiUrl}/XtraAndPos_ItemsNew/GetPagedItems`, {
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
    this.itemsList = res.Obj.PagedResult;
    this.pagination = {
      TotalCount: res.Obj.TotalCount,
    };
  }

  delete(item: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteItem',
      description: `areYouSureToDelete`,
      name: this.helpers.getTranslatedName(item),
    };
    modalRef.result.then((res) => {
      if (res) {
        this.spinner.show();
        firstValueFrom(
          this.dataService
            .delete(`${apiUrl}/XtraAndPos_ItemsNew/DeleteItem`, {
              params: { id: item.Id },
            })
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getItems();
                }
              })
            )
        );
      }
    });
  }

   DeleteAll(): void {
   
       const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteItem',
      description: `areYouSureToDeleteAll`,
    };
    modalRef.result.then((res) => {
      if (res) {
        this.spinner.show();
        firstValueFrom(
          this.dataService
            .delete(`${apiUrl}/XtraAndPos_ItemsNew/DeleteAllItem`
            )
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getItems();
                }
              })
            )
        );
      }
    });
  }

  export(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .post(`${apiUrl}/XtraAndPos_ItemsNew/ExportItemsToExcel`, null)
        .pipe(
          tap((res) => {
            if (res.IsSuccess) {
              console.log(res);
              this.spinner.hide();
              let exportedData = res?.Obj?.list?.map((obj: any) => {
                let newObj: any = {
                  itemCode: obj.Code,
                  NameAr: obj.NameAr,
                  CreatedDate: obj.CreatedDate,
                };
                return this.helpers.translateObjectKeys(newObj);
              });
              this.helpers.exportToExcel(exportedData, 'الأصناف');
            }
          })
        )
    );
  }

  selectedFile(file: any): void {
    let fileData;
    const reader = new FileReader();
    reader.onload = (e: any) => {
      const binaryString = e.target.result;
      const workbook = XLSX.read(binaryString, { type: 'binary' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      let headers: any = XLSX.utils.sheet_to_json(worksheet, { header: 1 })[0];
      fileData = XLSX.utils.sheet_to_json(worksheet, {
        raw: true,
      });
      let exactColumns = [
        'كود الصنف *',
        'إسم الصنف بالعربى *',
        'إسم الصنف بالإنجليزى',
        'كود مجموعة الصنف *',
        'كود مكان الصنف *',
        'نوع الصنف *',
        'ضريبة الصنف',
        'الباركود *',
        'إسم الوحدة',
        'كود الوحدة *',
        'معامل الوحدة *',
        'السعر',
        'التكلفة الإفتراضية',
        //
        'الباركود الوحده الثانيه',
        'اسم الوحده الثانيه',
        'كود الوحدة الثانيه',
        'معامل الوحدة الثانيه',
        'سعر الوحده الثانية',
        'التكلفة الإفتراضية للوحده الثانية',
        'الباركود الوحدة الثالثة',
        'إسم الوحدة الثالثة',
        'كود الوحدة الثالثة',
        'معامل الوحدة الثالثة',
        'سعر الوحده الثالثة',
        'التكلفة الإفتراضية للوحده الثالثة',
        //

        //
        'الباركود الوحده الرابعة',
        'إسم الوحدة الرابعة',
        'كود الوحدة الرابعة',
        'معامل الوحدة الرابعة',
        'سعر الوحده الرابعة',
        'التكلفة الإفتراضية للوحده الرابعة',
        //
        'الباركود الوحده الخامسة',
        'إسم الوحدة الخامسة',
        'كود الوحدة الخامسة',
        'معامل الوحدة الخامسة',
        'سعر الوحده الخامسة',
        'التكلفة الإفتراضية للوحده الخامسة',
        //
        'الباركود الوحده السادسة',
        'إسم الوحدة السادسة',
        'كود الوحدة السادسة',
        'معامل الوحدة السادسة',
        'سعر الوحده السادسة',
        'التكلفة الإفتراضية للوحده السادسة',
        //
        'الباركود الوحده السابعة',
        'إسم الوحدة السابعة',
        'كود الوحدة السابعة',
        'معامل الوحدة السابعة',
        'سعر الوحده السابعة',
        'التكلفة الإفتراضية للوحده السابعة',
        //
        'Gtin',
      ];
      let isValidExcel = headers.every((el: any) => exactColumns.includes(el));
      if (!isValidExcel) {
        this.toast.show('invalidFile', {
          classname: Toast.error,
        });
        return;
      }
      fileData = fileData.map((row: any) => {
        return {
          code: row['كود الصنف *'] ? `${row['كود الصنف *']}` : '',
          manualCode: row['كود الصنف *'] ? `${row['كود الصنف *']}` : '',
          barcode: row['الباركود *'] ? `${row['الباركود *']}` : '',
          nameAr: `${row['إسم الصنف بالعربى *']}` || '',
          nameEn: `${row['إسم الصنف بالإنجليزى']}` || '',
          itemGroupCode: row['كود مجموعة الصنف *']
            ? `${row['كود مجموعة الصنف *']}`
            : null,
          itemPlace: row['كود مكان الصنف *'] || 0,
           itemType: row['نوع الصنف *'] || 0,
          vat: row[`ضريبة الصنف`] || 0,
          unitId: row['كود الوحدة *'] || 0,
          factor: row['معامل الوحدة *'] || 0,
          price: row['السعر'] || 0,
          defaultCost: row['التكلفة الإفتراضية'] || 0,
          //
          unitId2: row['كود الوحدة الثانيه'] || 0,
          barcode2: row['الباركود الوحده الثانيه']
            ? `${row['الباركود الوحده الثانيه']}`
            : '',
          factor2: row['معامل الوحدة الثانيه'] || 0,
          price2: row['سعر الوحده الثانية'] || 0,
          defaultCost2: row['التكلفة الإفتراضية للوحده الثانية'] || 0,
          unitId3: row['كود الوحدة الثالثة'] || 0,
          barcode3: row['الباركود الوحدة الثالثة']
            ? `${row['الباركود الوحدة الثالثة']}`
            : '',
          factor3: row['معامل الوحدة الثالثة'] || 0,
          price3: row['سعر الوحده الثالثة'] || 0,
          defaultCost3: row['التكلفة الإفتراضية للوحده الثالثة'] || 0,
          //

          unitId4: row['كود الوحدة الرابعة'] || 0,
          barcode4: row['الباركود الوحده الرابعة']
            ? `${row['الباركود الوحده الرابعة']}`
            : '',
          factor4: row['معامل الوحدة الرابعة'] || 0,
          price4: row['سعر الوحده الرابعة'] || 0,
          defaultCost4: row['التكلفة الإفتراضية للوحده الرابعة'] || 0,
          //

          unitId5: row['كود الوحدة الخامسة'] || 0,
          barcode5: row['الباركود الوحده الخامسة']
            ? `${row['الباركود الوحده الخامسة']}`
            : '',
          factor5: row['معامل الوحدة الخامسة'] || 0,
          price5: row['سعر الوحده الخامسة'] || 0,
          defaultCost5: row['التكلفة الإفتراضية للوحده الخامسة'] || 0,
          //

          unitId6: row['كود الوحدة السادسة'] || 0,
          barcode6: row['الباركود الوحده السادسة']
            ? `${row['الباركود الوحده السادسة']}`
            : '',
          factor6: row['معامل الوحدة السادسة'] || 0,
          price6: row['سعر الوحده السادسة'] || 0,
          defaultCost6: row['التكلفة الإفتراضية للوحده السادسة'] || 0,
          //

          unitId7: row['كود الوحدة السابعة'] || 0,
          barcode7: row['الباركود الوحده السابعة']
            ? `${row['الباركود الوحده السابعة']}`
            : '',
          factor7: row['معامل الوحدة السابعة'] || 0,
          price7: row['سعر الوحده السابعة'] || 0,
          defaultCost7: row['التكلفة الإفتراضية للوحده السابعة'] || 0,
          //

          gtin: row['Gtin'] ? `${row['Gtin']}` : '',
        };
      });
      this.uploadItems(fileData);
    };
    reader.readAsArrayBuffer(file);
  }

  uploadItems(items: any) {
    this.spinner.show();
    this.helpers.cleanNullValues(items);
    firstValueFrom(
      this.dataService
        .post(`${apiUrl}/XtraAndPos_ItemsNew/UploadItemsFromExcel2`, items)
        .pipe(
          tap((res) => {
            this.spinner.hide();
            if (res?.IsSuccess) {
              if (res?.Obj?.ToastSuccess) {
                this.toast.show(res.Message, {
                  classname: Toast.success,
                });
              }
              this.getItems();
              if (!res?.Obj?.ToastSuccess) {
                this.toast.show(res.Message, {
                  classname: Toast.error,
                });
              }
              if (res?.Obj?.failedItems?.length) {
                let failedItems = res?.Obj?.failedItems.map((item: any) => {
                  return { 'Failed Items': item };
                });
                this.toast.show(
                  'someItemsNotAddedCheckDownloadsToKnowFailedItems',
                  {
                    classname: Toast.error,
                  }
                );
                this.helpers.exportToExcel(failedItems, 'Failed Items');
              }
            }
          })
        )
    );
  }

  getItemsTree(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService.get(`${apiUrl}/XtraAndPos_ItemsNew/ItemsInit`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.spinner.hide();
            this.itemsTree = res.Obj.ItemTree;
          }
        })
      )
    );
  }

  openItemsTree(): void {
    const modalRef = this.modal.open(ItemsTreeComponent, {
      scrollable: true,
      animation: true,
      size: 'lg',
    });
    console.log(this.itemsTree);

    modalRef.componentInstance.itemsTree = this.transformTreeData(
      this.itemsTree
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
