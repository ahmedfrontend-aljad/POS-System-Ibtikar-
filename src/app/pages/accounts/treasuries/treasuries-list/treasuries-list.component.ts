import { Toast } from '@enums/toast.enum';
import { TableModule } from 'primeng/table';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { ActivatedRoute } from '@angular/router';
import { apiUrl, treasuriesApi } from '@constants/api.constant';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { MultiSelectModule } from 'primeng/multiselect';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import {
  debounceTime,
  distinctUntilChanged,
  firstValueFrom,
  map,
  Subscription,
  tap,
} from 'rxjs';
import {
  NgbModal,
  NgbOffcanvas,
  NgbPaginationModule,
} from '@ng-bootstrap/ng-bootstrap';
import { CustomTableService } from '@services/custom-table.service';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { AddTreasuryComponent } from '../add-treasury/add-treasury.component';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { PAGE_SIZE } from '@constants/general.constant';
import { IPagination } from '@models/IPagination.model';
import { CommonModule } from '@angular/common';
import { InlineSVGModule } from 'ng-inline-svg-2';

@Component({
  standalone: true,
  imports: [
    TableModule,
    FormsModule,
    ButtonModule,
    TranslateModule,
    FormatValuePipe,
    MultiSelectModule,
    CommonModule,
    NgbPaginationModule,
    ReactiveFormsModule,
    InlineSVGModule,
  ],
  selector: 'app-treasuries-list',
  templateUrl: './treasuries-list.component.html',
})
export class TreasuriesListComponent implements OnInit, OnDestroy {
  treasuries: any[];
  changedColumns: any;
  allColumns: any[] = [];
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  pageNo = 1;
  pageSize = PAGE_SIZE;
  searchControl = new FormControl();
  pagination: IPagination;
  tableStorage = 'treasuries-list-table';
  defaultStorage = 'treasuries-list-default-selected';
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
        map((res) => res.treasuries),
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
            this.getTreasuries();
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
    [this.allColumns, this.changedColumns, this._selectedColumns] =
      await this.tableService.initTableColumns(
        this.treasuries[0] || this.defaultSelected.map((col) => col.field),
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

  getTreasuries(): void {
    let params: any = {
      pageNumber: this.pageNo,
      pageSize: this.pageSize,
    };
    if (this.searchControl?.value) {
      params.searchvalue = this.searchControl.value;
    }
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .post(`${treasuriesApi}/GetPagedTreasuryList`, null, { params })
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
    this.treasuries = res.list;
    this.pagination = {
      TotalCount: res.totalCount,
    };
  }

  openTreasuryDrawer(treasury?: any): void {
    const offCanvasRef = this.offcanvasService.open(AddTreasuryComponent, {
      position: this.translate.currentLang == 'ar' ? 'start' : 'end',
      scroll: true,
      panelClass: 'w-100 w-md-75 w-lg-50',
    });
    offCanvasRef.componentInstance.treasury = treasury;
    offCanvasRef.result.then(async (result) => {
      if (result) {
        this.getTreasuries();
      }
    });
  }

  delete(item: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteTreasury',
      description: 'areYouSureToDelete',
      name: this.helpers.getTranslatedName(item),
    };
    modalRef.result.then((res) => {
      if (res) {
        this.loadingService.start();
        firstValueFrom(
          this.dataService
            .delete(`${treasuriesApi}/DeleteTreasury?id=${item.Id}`)
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.loadingService.stop();
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getTreasuries();
                }
              })
            )
        );
      }
    });
  }

  page(ev: any): void {
    this.pageNo = ev;
    this.getTreasuries();
  }

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe);
  }
}
