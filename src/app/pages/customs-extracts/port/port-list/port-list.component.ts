import { CommonModule } from '@angular/common';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { apiUrl, portsApi } from '@constants/api.constant';
import { PAGE_SIZE } from '@constants/general.constant';
import { Toast } from '@enums/toast.enum';
import { IPagination } from '@models/IPagination.model';
import {
  NgbModal,
  NgbOffcanvas,
  NgbPaginationModule,
} from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { CustomTableService } from '@services/custom-table.service';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { ToastService } from '@services/toast-service';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { TableModule } from 'primeng/table';
import { firstValueFrom, map, Subscription, tap } from 'rxjs';
import { AddPortComponent } from '../add-port/add-port.component';

@Component({
  selector: 'app-port-list',
  standalone: true,
  imports: [
    TableModule,
    FormsModule,
    ButtonModule,
    CommonModule,
    FormatValuePipe,
    TranslateModule,
    MultiSelectModule,
    NgbPaginationModule,
  ],
  templateUrl: './port-list.component.html',
})
export class PortListComponent implements OnInit, OnDestroy {
  pageNo = 1;
  ports: any;
  changedColumns: any;
  pageSize = PAGE_SIZE;
  allColumns: any[] = [];
  pagination: IPagination;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  tableStorage = 'port-list-table';
  defaultStorage = 'port-list-default-selected';
  defaultSelected: any[] = [
    { field: 'NameAr', header: 'NameAr' },
    { field: 'NameEn', header: 'NameEn' },
    { field: 'CreatedDate', header: 'CreatedDate' },
    { field: 'Code', header: 'code' },
    { field: 'Notes', header: 'Notes' },
  ];
  requiredExcelCols = ['الاسم عربي *', 'الاسم انجليزي', 'الكود'];

  modal = inject(NgbModal);
  toast = inject(ToastService);
  route = inject(ActivatedRoute);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  translate = inject(TranslateService);
  offcanvasService = inject(NgbOffcanvas);
  loadingService = inject(LoadingService);
  tableService = inject(CustomTableService);

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.ports),
        tap((res) => {
          if (res?.IsSuccess) {
            this.setData(res.Obj);
          }
        })
      )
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
        this.ports[0] || this.defaultSelected.map((obj) => obj.field),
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

  openDrawer(port?: any): void {
    const offCanvasRef = this.offcanvasService.open(AddPortComponent, {
      position: this.translate.currentLang == 'ar' ? 'start' : 'end',
      scroll: true,
      panelClass: 'w-100 w-md-75 w-lg-50',
    });
    offCanvasRef.componentInstance.port = port;
    offCanvasRef.result.then((result) => {
      if (result) {
        this.getPorts();
      }
    });
  }

  delete(item: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteNavigationPort',
      description: 'areYouSureToDelete',
      name: this.helpers.getTranslatedName(item),
    };
    modalRef.result.then((res) => {
      if (res) {
        this.loadingService.start();
        firstValueFrom(
          this.dataService.delete(`${portsApi}/DeletePort?id=${item.Id}`).pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.toast.show(Toast.deleted, {
                  classname: Toast.success,
                });
                this.getPorts();
              }
            })
          )
        );
      }
    });
  }

  setData(res: any) {
    this.ports = res.Data;
    this.pagination = {
      TotalCount: res.TotalCount,
    };
  }

  page(ev: any): void {
    this.pageNo = ev;
    this.getPorts();
  }

  getPorts(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .get(`${portsApi}/GetPagedPorts`, {
          params: {
            pageNumber: this.pageNo,
            pageSize: PAGE_SIZE,
          },
        })
        .pipe(
          tap(async (res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.setData(res.Obj);
              await this.InitTable();
            }
          })
        )
    );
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
    return {
      nameAr: String(row['الاسم عربي *'] || '').trim(),
      nameEn: String(row['الاسم انجليزي'] || '').trim(),
      code: String(row['الكود'] || '').trim(),
    };
  }

  uploadItems(dataList: any): void {
    this.loadingService.start();

    firstValueFrom(
      this.dataService
        .post(`${apiUrl}/ExtraAndPOS_Port/UploadPortFromExcel`, dataList)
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

              this.getPorts();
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
