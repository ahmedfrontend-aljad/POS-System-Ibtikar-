import {
  NgbModal,
  NgbOffcanvas,
  NgbPaginationModule,
} from '@ng-bootstrap/ng-bootstrap';
import { Toast } from '@enums/toast.enum';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { CommonModule } from '@angular/common';
import { NgxSpinnerService } from 'ngx-spinner';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { roomsApi } from '@constants/api.constant';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { MultiSelectModule } from 'primeng/multiselect';
import { IPagination } from '@models/IPagination.model';
import { PAGE_SIZE } from '@constants/general.constant';
import { HelpersService } from '@services/helpers.service';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { firstValueFrom, map, Subscription, tap } from 'rxjs';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { AddRoomComponent } from '../add-room/add-room.component';
import { CustomTableService } from '@services/custom-table.service';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';

@Component({
  standalone: true,
  imports: [
    TableModule,
    FormsModule,
    ButtonModule,
    RouterModule,
    CommonModule,
    FormatValuePipe,
    InlineSVGModule,
    TranslateModule,
    MultiSelectModule,
    NgbPaginationModule,
    ReactiveFormsModule,
  ],
  selector: 'app-rooms-list',
  templateUrl: './rooms-list.component.html',
})
export class RoomsListComponent implements OnInit, OnDestroy {
  pageNo = 1;
  rooms: any[];
  changedColumns: any;
  pageSize = PAGE_SIZE;
  allColumns: any[] = [];
  pagination: IPagination;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  tableStorage = 'rooms-list-table';
  defaultStorage = 'rooms-list-default-selected';
  defaultSelected: any[] = [
    { field: 'NameAr', header: 'NameAr' },
    { field: 'NameEn', header: 'NameEn' },
    { field: 'FloorName', header: 'floorName' },
    { field: 'BuildingName', header: 'buildingName' },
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
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.rooms),
        tap((res) => {
          if (res.IsSuccess) {
            if (res?.IsSuccess) {
              this.setData(res.Obj);
            }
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
        this.rooms[0] || this.defaultSelected.map((col) => col.field),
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

  getRooms(): void {
    this.spinner.show();
    let params: any = {
      pageNumber: this.pageNo,
      pageSize: this.pageSize,
    };
    firstValueFrom(
      this.dataService
        .get(`${roomsApi}/GetAllRoom`, {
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

  async setData(res: any) {
    this.rooms = res.Rooms;
    this.pagination = {
      TotalCount: res.TotalCount,
    };
    await this.InitTable();
  }

  page(ev: any): void {
    this.pageNo = ev;
    this.getRooms();
  }

  delete(unit: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteUnit',
      description: 'areYouSureToDelete',
      name: this.helpers.getTranslatedName(unit),
    };
    modalRef.result.then((res) => {
      if (res) {
        this.spinner.show();
        firstValueFrom(
          this.dataService.delete(`${roomsApi}/DeleteRoom?id=${unit.Id}`).pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.spinner.hide();
                this.toast.show(Toast.deleted, {
                  classname: Toast.success,
                });
                this.getRooms();
              }
            })
          )
        );
      }
    });
  }

  openRoomDrawer(unit?: any): void {
    const offCanvasRef = this.offcanvasService.open(AddRoomComponent, {
      position: this.translate.currentLang == 'ar' ? 'start' : 'end',
      scroll: true,
      panelClass: 'w-100 w-md-75',
    });
    offCanvasRef.componentInstance.unit = unit;
    offCanvasRef.result.then(async (result) => {
      if (result) {
        this.getRooms();
      }
    });
  }

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe);
  }
}
