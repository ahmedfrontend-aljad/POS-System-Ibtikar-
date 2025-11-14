import { CommonModule } from '@angular/common';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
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
import { AccountsTreeComponent } from '../accounts-tree/accounts-tree.component';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { AccountSettlementComponent } from '../account-settlement/account-settlement.component';
import { LoadingService } from '@services/loading.service';

@Component({
  selector: 'app-accounts-guide',
  standalone: true,
  imports: [
    TableModule,
    ButtonModule,
    MultiSelectModule,
    TranslateModule,
    FormsModule,
    ReactiveFormsModule,
    InlineSVGModule,
    RouterModule,
    FormatValuePipe,
    CommonModule,
    NgbPaginationModule,
  ],
  templateUrl: './accounts-guide.component.html',
})
export class AccountsGuideComponent implements OnInit, OnDestroy {
  pageNo = 1;
  accountsTree: any;
  changedColumns: any;
  searchControl = new FormControl();
  allColumns: any[] = [];
  pagination: IPagination;
  subs: Subscription[] = [];
  accountsGuide: any[];
  _selectedColumns: any[] = [];
  tableStorage = 'accountsGuide-list-table';
  defaultStorage = 'accountsGuide-list-default-selected';
  defaultSelected: any[] = [
    { field: 'AccCode', header: 'AccTreeCode' },
    { field: 'NameAr', header: 'AccTreeName' },
    { field: 'Level', header: 'level' },
  ];

  modal = inject(NgbModal);
  toast = inject(ToastService);
  route = inject(ActivatedRoute);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  tableService = inject(TableService);
  spinner = inject(NgxSpinnerService);
  translate = inject(TranslateService);
  loadingService = inject(LoadingService);

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.accountsGuide),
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
            this.getAccountsGuide();
          })
        )
        .subscribe()
    );
    this.getAccountsTree();
    await this.InitTable();
  }


    requiredExcelCols= ['اسم الحساب  *','اسم الحساب بالانجليزي' ,'كود الحساب ', 
      'كود الأب ','الحساب الختامي'];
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
      this.accountsGuide[0],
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

  setData(res: any): void {
    this.accountsGuide = res.data;
    this.pagination = {
      PageSize: PAGE_SIZE,
      TotalCount: res.recordsTotal,
    };
  }

  page(ev: any) {
    this.pageNo = ev;
    this.getAccountsGuide();
  }

  getAccountsGuide(): void {
    this.spinner.show();
    let params: any = {
      pageNumber: this.pageNo,
      pageSize: this.pagination.PageSize,
    };
    if (this.searchControl?.value) {
      params.searchValue = this.searchControl.value;
    }
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPos_AccountsNew/GetPagedAccTree2`, { params })
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.spinner.hide();
              this.setData(res.Obj);
            }
          })
        )
    );
  }

  delete(item: any) {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteAccountGuide',
      description: 'areYouSureToDelete',
      name: this.helpers.getTranslatedName(item),
    };
    modalRef.result.then((res) => {
      if (res) {
        this.spinner.show();
        firstValueFrom(
          this.dataService
            .delete(`${apiUrl}/ExtraAndPOS_AccTree/Delete?id=${item.Id}`)
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.spinner.hide();
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getAccountsGuide();
                }
              })
            )
        );
      }
    });
  }

  deleteAll() {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteAll',
      description: 'areYouSureToDeleteAll',
    };
    modalRef.result.then((res) => {
      if (res) {
        this.spinner.show();
        firstValueFrom(
          this.dataService
            .delete(`${apiUrl}/ExtraAndPOS_AccTree/DeleteAll`)
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.spinner.hide();
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getAccountsGuide();
                }
              })
            )
        );
      }
    });
  }

  getAccountsTree(): void {
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPos_AccountsNew/AccountsInit`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.accountsTree = res.Obj.treeData;
            }
          })
        )
    );
  }

  opecAccountsTree(): void {
    const modalRef = this.modal.open(AccountsTreeComponent, {
      scrollable: true,
      animation: true,
      size: 'lg',
    });
    modalRef.componentInstance.accountsTree = this.transformTreeData(
      this.accountsTree
    );
  }

  openSettlementAccount(): void {
    this.modal.open(AccountSettlementComponent, {
      scrollable: true,
      animation: true,
      size: 'lg',
    });
  }

  transformTreeData(accountsTree: any[]): any[] {
    return accountsTree?.map((item) => ({
      label: `${item?.Name} - ${item?.AccCode}`,
      expandedIcon: 'pi pi-folder-open',
      collapsedIcon: 'pi pi-folder',
      children: item?.Children ? this.transformTreeData(item?.Children) : [],
    }));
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
      nameAr: String(row['اسم الحساب  *'] || '').trim(),
      nameEn: String(row['اسم الحساب بالانجليزي'] || '').trim(),
      accCode: String(row['كود الحساب '] || '').trim(),
      parentCode:String(row['كود الأب '] || '').trim(),
      endAcc: row['الحساب الختامي'] || 0,
    };
  }

  uploadItems(dataList: any): void {
    console.log(dataList);
    this.loadingService.start();

    firstValueFrom(
      this.dataService
        .post(`${apiUrl}/XtraAndPOS_AccTreeNew/UploadAccountTree`, dataList)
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

              this.getAccountsTree();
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

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe());
  }
}
