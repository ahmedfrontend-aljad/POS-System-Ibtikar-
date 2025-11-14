import { CommonModule } from '@angular/common';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { clientStatusApi } from '@constants/api.constant';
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
  Subscription,
  tap,
} from 'rxjs';
import { AddClientStatusComponent } from '../add-client-status/add-client-status.component';

@Component({
  selector: 'app-clients-status-list',
  templateUrl: './clients-status-list.component.html',
  standalone: true,
  imports: [
    TableModule,
    FormsModule,
    ButtonModule,
    CommonModule,
    TranslateModule,
    FormatValuePipe,
    MultiSelectModule,
    NgbPaginationModule,
    InlineSVGModule,
    ReactiveFormsModule,
  ],
})
export class ClientsStatusListComponent implements OnInit, OnDestroy {
  pageNo = 1;
  clientsStatus: any[] = [];
  changedColumns: any;
  pageSize = PAGE_SIZE;
  allColumns: any[] = [];
  pagination: IPagination;
  searchControl = new FormControl();
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  originalData: any[] = [];

  tableStorage = 'clients-status-table';
  defaultStorage = 'clients-status-default-selected';
  defaultSelected: any[] = [
    { field: 'No', header: 'No' },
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
  spinner = inject(NgxSpinnerService);
  translate = inject(TranslateService);
  offcanvasService = inject(NgbOffcanvas);
  tableService = inject(CustomTableService);

  async ngOnInit() {
    await this.loadClientsStatus();
    await this.initTable();

    this.subs.push(
      this.searchControl.valueChanges
        .pipe(
          distinctUntilChanged(),
          debounceTime(500),
          tap((searchValue: string) => {
            this.pageNo = 1;
            this.filterByName(searchValue);
          })
        )
        .subscribe()
    );
  }

  async loadClientsStatus(): Promise<any> {
    this.spinner.show();

    try {
      const res: any = await firstValueFrom(
        this.dataService.post(`${clientStatusApi}/GetPagedClientStatuesData`, {
          pageNumber: this.pageNo,
          pageSize: this.pageSize,
        })
      );

      if (res?.IsSuccess) {
        this.setData(res.Obj);
      } else {
        this.clientsStatus = [];
        this.pagination = { TotalCount: 0 };
      }
    } catch (error) {
      console.error('Error loading client statuses:', error);
      this.clientsStatus = [];
    } finally {
      this.spinner.hide();
    }
  }

  async initTable() {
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
        this.clientsStatus?.length
          ? Object.keys(this.clientsStatus[0])
          : this.defaultSelected.map((col) => col.field),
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

  openDrawer(clientStatus?: any): void {
    const offCanvasRef = this.offcanvasService.open(AddClientStatusComponent, {
      position: this.translate.currentLang == 'ar' ? 'start' : 'end',
      scroll: true,
      panelClass: 'w-100 w-md-75 w-lg-50',
    });
    offCanvasRef.componentInstance.clientStatus = clientStatus;
    offCanvasRef.result.then((result) => {
      if (result) {
        this.loadClientsStatus();
      }
    });
  }

  delete(item: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteBank',
      description: 'areYouSureToDelete',
      name: this.helpers.getTranslatedName(item),
    };
    modalRef.result.then((res) => {
      if (res) {
        this.spinner.show();
        firstValueFrom(
          this.dataService
            .delete(`${clientStatusApi}/DeleteClientStatues?id=${item.Id}`)
            .pipe(
              tap((res) => {
                this.spinner.hide();

                if (res?.IsSuccess) {
                  this.toast.show(Toast.deleted, { classname: Toast.success });
                  this.loadClientsStatus();
                }
              })
            )
        );
      }
    });
  }

  setData(res: any) {
    this.clientsStatus = res?.Data || [];
    this.originalData = [...(res?.Data || [])];
    this.pagination = { TotalCount: res?.TotalCount };
  }

  page(ev: any): void {
    this.pageNo = ev;
    this.loadClientsStatus();
  }

  getDisplayName(row: any, field: string) {
    return row[field];
  }

  filterByName(searchValue: string) {
    if (!searchValue) {
      this.clientsStatus = [...this.originalData];
      return;
    }

    const lowerValue = searchValue.toLowerCase();
    this.clientsStatus = this.originalData.filter(
      (item) =>
        item.NameAr?.toLowerCase().includes(lowerValue) ||
        item.NameEn?.toLowerCase().includes(lowerValue)
    );
  }

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe());
  }
}
