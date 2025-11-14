import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { notificationsTypesApi } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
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
import { Subscription, firstValueFrom, map, tap } from 'rxjs';
import { CommonModule } from '@angular/common';
import { IPagination } from '@models/IPagination.model';
import { PAGE_SIZE } from '@constants/general.constant';
import { AddNotificationTypeComponent } from '../add-notification-type/add-notification-type.component';

@Component({
  selector: 'app-notifications-types-list',
  standalone: true,
  imports: [
    TableModule,
    FormsModule,
    ButtonModule,
    TranslateModule,
    MultiSelectModule,
    FormatValuePipe,
    CommonModule,
    NgbPaginationModule,
  ],
  templateUrl: './notifications-types-list.component.html',
})
export class NotificationsTypesListComponent implements OnInit, OnDestroy {
  alertsTypes: any[];
  pageNo = 1;
  pageSize = PAGE_SIZE;
  pagination: IPagination;
  changedColumns: any;
  allColumns: any[] = [];
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  tableStorage = 'notificationsTypes-list-table';
  defaultStorage = 'notificationsTypes-list-default-selected';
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
  loadingService = inject(LoadingService);
  tableService = inject(CustomTableService);
  translate = inject(TranslateService);
  offcanvasService = inject(NgbOffcanvas);

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.notificationsTypes),
        tap((res) => {
          if (res.IsSuccess) {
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
        this.alertsTypes[0] || ['NameAr', 'NameEn', 'CreatedDate', 'Notes'],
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

  getNotificationsType(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .post(`${notificationsTypesApi}/GeteNotificationTypesServicePaged`, {
          pageNumber: this.pageNo,
          pageSize: PAGE_SIZE,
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

  setData(res: any): void {
    this.alertsTypes = res.PagedResult;
    this.pagination = {
      TotalCount: res.TotalCount,
    };
  }

  page(ev: any): void {
    this.pageNo = ev;
    this.getNotificationsType();
  }

  openNotificationTypeDrawer(notificationType?: any): void {
    const offCanvasRef = this.offcanvasService.open(
      AddNotificationTypeComponent,
      {
        position: this.translate.currentLang == 'ar' ? 'start' : 'end',
        scroll: true,
        panelClass: 'w-100 w-md-75 w-lg-50',
      }
    );
    offCanvasRef.componentInstance.notificationType = notificationType;

    offCanvasRef.result.then(async (result) => {
      if (result) {
        this.getNotificationsType();
      }
    });
  }

  delete(item: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteNotificationType',
      description: 'areYouSureToDelete',
      name: this.helpers.getTranslatedName(item),
    };
    modalRef.result.then((res) => {
      if (res) {
        this.loadingService.start();
        firstValueFrom(
          this.dataService
            .delete(
              `${notificationsTypesApi}/DeleteNotificationService?id=${item.Id}`
            )
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.loadingService.stop();
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getNotificationsType();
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
