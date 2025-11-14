import { CommonModule } from '@angular/common';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { apiUrl, suppliersApi } from '@constants/api.constant';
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
import {
  debounceTime,
  distinctUntilChanged,
  firstValueFrom,
  map,
  Subscription,
  tap,
} from 'rxjs';

@Component({
  selector: 'app-suppliers-list',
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
    RouterModule,
    EbtikarSelectComponent,
  ],
  templateUrl: './suppliers-list.component.html',
})
export class SuppliersListComponent implements OnInit, OnDestroy {
  suppliers: any[];
  pageNo = 1;
  pageSize = PAGE_SIZE;
  changedColumns: any;
  pagination: IPagination;
  filterForm: FormGroup;
  searchControl = new FormControl();
  allColumns: any[] = [];
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  filters: any;
  showClearFilters: any;
  supplierGroups: any[];
  tableStorage = 'suppliers-list-table';
  defaultStorage = 'suppliers-list-default-selected';
  defaultSelected: any[] = [
    { field: 'NameAr', header: 'NameAr' },
    { field: 'NameEn', header: 'NameEn' },
    { field: 'CreatedDate', header: 'CreatedDate' },
    { field: 'BranchName', header: 'BranchName' },
    { field: 'Notes', header: 'Notes' },
  ];

  requiredExcelCols = [
    'الاسم عربي *',
    'الاسم انجليزي',
    'الكود',
    'معرف المجموعه',
    'الرقم الضريبي',
    'العنوان الوطني',
  ];
  vatSupplier = [
    { name: 'yes', value: true },
    { name: 'no', value: false },
  ];

  route = inject(ActivatedRoute);
  tableService = inject(TableService);
  translate = inject(TranslateService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  spinner = inject(NgxSpinnerService);
  toast = inject(ToastService);
  modal = inject(NgbModal);
  fb = inject(FormBuilder);
  loadingService = inject(LoadingService);

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.suppliers),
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
            this.getSuppliers();
          })
        )
        .subscribe()
    );
    this.initForm();
    this.getSuppliersGroup();
    await this.InitTable();
  }

  getSuppliersGroup(): void {
    firstValueFrom(
      this.dataService.get(`${suppliersApi}/SupplierManagementInit`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.supplierGroups = res.Obj.SupplierManagement;
          }
        })
      )
    );
  }

  initForm(): void {
    let isvat;
    let groupId;
    this.filterForm = this.fb.group({
      isvat: [isvat],
      groupId: [groupId],
    });
  }

  applyFilter(): void {
    this.showClearFilters = true;
    this.pageNo = 1;
    this.helpers.cleanNullValues(this.filterForm.value);
    this.getSuppliers();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.pageNo = 1;
    this.getSuppliers();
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
      this.suppliers?.length
        ? this.suppliers[0]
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

  getSuppliers(): void {
    this.spinner.show();
    let formValue: any = {
      ...this.filterForm.value,
      pageNumber: this.pageNo,
      pageSize: this.pageSize,
    };
    if (this.searchControl?.value) {
      formValue.searchValue = this.searchControl.value;
    }
    firstValueFrom(
      this.dataService
        .post(`${suppliersApi}/GetPagedSupplierData`, formValue)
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
    this.suppliers = res.PagedResult;
    this.pagination = {
      TotalCount: res.TotalCount,
    };
  }

  page(ev: any) {
    this.pageNo = ev;
    this.getSuppliers();
  }

  async importFile(ev: any): Promise<void> {
    const fileInput = ev.target;
    const file: File = fileInput.files[0];

    if (!file) return;
    const { headers, rows } = await this.helpers.importFromExcel(file);

    if (this.helpers.validateExcelColumns(headers, this.requiredExcelCols)) {
      const transformedRows = rows.map((row: any) =>
        this.transformRowData(row)
      );
      // const validRows = transformedRows.filter(
      //   (x) => x.nameAr && x.nameEn && x.code
      // );
      this.uploadItems(transformedRows);
    } else {
      alert('الملف لا يحتوي على الأعمدة المطلوبة: namear, nameen, code');
    }

    fileInput.value = '';
  }

  transformRowData(row: any): any {
    console.log(row);
    return {
      nameAr: String(row['الاسم عربي *'] || '').trim(),
      nameEn: String(row['الاسم انجليزي'] || '').trim(),
      supplierCode: String(row['الكود'] || '').trim(),
      groupId: row['معرف المجموعه'] || 0,
      taxNo: String(row['الرقم الضريبي'] || '').trim(),
      nationalAddress: String(row['العنوان الوطني'] || '').trim(),
      email: String(row['الايميل'] || '').trim(),
      accountCode: String(row['حساب استاذ'] || '').trim(),
    };
  }

  uploadItems(dataList: any): void {
    this.loadingService.start();

    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPOS_SupplierNew/UploadSupplierFromExcel`,
          dataList
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              console.log(res);
              if (
                res.Obj.insertedItems?.length > 0 &&
                res.Obj.duplicateItems?.length == 0
              ) {
                this.toast.show(Toast.added, {
                  classname: Toast.success,
                });
              } else if (
                res.Obj.insertedItems?.length > 0 &&
                res.Obj.duplicateItems?.length > 0
              ) {
                this.toast.show('failedItemsUploaded', {
                  classname: Toast.success,
                });
                let failedItems = res?.Obj?.duplicateItems.map((item: any) => {
                  return { 'Failed ': ` ${item}  duplicated` };
                });
                this.helpers.exportToExcel(failedItems, 'Failed Items');
              } else if (
                res.Obj.insertedItems?.length == 0 &&
                res.Obj.duplicateItems?.length > 0
              ) {
                this.toast.show('failedItemsUploaded', {
                  classname: Toast.error,
                });
                let failedItems = res?.Obj?.duplicateItems.map((item: any) => {
                  return { 'Failed ': ` ${item}  duplicated` };
                });
                this.helpers.exportToExcel(failedItems, 'Failed Items');
              }

              this.getSuppliers();
            } else {
              this.loadingService.stop();
              this.toast.show(Toast.error, {
                classname: Toast.error,
              });
              console.log('فشل في رفع البيانات');
            }
          })
        )
    );
  }

  delete(supplier: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteGroup',
      description: 'areYouSureToDelete',
      name: this.helpers.getTranslatedName(supplier),
    };
    modalRef.result.then((res) => {
      if (res) {
        this.spinner.show();
        firstValueFrom(
          this.dataService
            .delete(`${suppliersApi}/DeleteSupplier?id=${supplier.Id}`)
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.spinner.hide();
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getSuppliers();
                }
              })
            )
        );
      }
    });
  }

  //   DeleteAll(): void {
  //   this.spinner.show();
  //   firstValueFrom(
  //     this.dataService
  //       .delete(`${apiUrl}/XtraAndPOS_SupplierNew/DeleteAllSupplier`)
  //       .pipe(
  //         tap((res) => {
  //           if (res?.IsSuccess) {
  //             console.log(res);
  //                           this.spinner.hide();

  //                               this.getSuppliers();
  //           }
  //         })
  //       )
  //   );
  // }

     DeleteAll(): void {
   
       const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteSupplier',
      description: `areYouSureToDeleteAll`,
    };
    modalRef.result.then((res) => {
      if (res) {
        this.spinner.show();
        firstValueFrom(
          this.dataService
            .delete(`${apiUrl}/XtraAndPOS_SupplierNew/DeleteAllSupplier`
            )
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getSuppliers();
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
