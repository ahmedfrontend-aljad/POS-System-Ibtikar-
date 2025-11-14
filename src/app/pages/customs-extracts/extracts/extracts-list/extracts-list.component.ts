import { CommonModule } from '@angular/common';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { PAGE_SIZE } from '@constants/general.constant';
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
import { AddPortComponent } from '../../port/add-port/add-port.component';
import { extractsApi } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';

@Component({
  selector: 'app-extracts-list',
  templateUrl: './extracts-list.component.html',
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
    RouterModule,
  ],
})
export class ExtractsListComponent implements OnInit, OnDestroy {
  pageNo = 1;
  extracts: any;
  changedColumns: any;
  pageSize = PAGE_SIZE;
  allColumns: any[] = [];
  pagination: IPagination;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  tableStorage = 'extracts-list-table';
  defaultStorage = 'extracts-list-default-selected';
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
  offcanvasService = inject(NgbOffcanvas);
  loadingService = inject(LoadingService);
  tableService = inject(CustomTableService);

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.extracts),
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
        this.extracts[0] || this.defaultSelected.map((obj) => obj.field),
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

  delete(item: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteShipment',
      description: 'areYouSureToDelete',
      name: this.helpers.getTranslatedName(item),
    };
    modalRef.result.then((res) => {
      if (res) {
        this.loadingService.start();
        firstValueFrom(
          this.dataService
            .delete(`${extractsApi}/DeleteShipment?id=${item.Id}`)
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.loadingService.stop();
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getExtracts();
                }
              })
            )
        );
      }
    });
  }

  setData(res: any) {
    this.extracts = res.Data;
    this.pagination = {
      TotalCount: res.TotalCount,
    };
  }

  page(ev: any): void {
    this.pageNo = ev;
    this.getExtracts();
  }

  getExtracts(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .get(`${extractsApi}/GetPagedShipments`, {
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

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe());
  }
}
