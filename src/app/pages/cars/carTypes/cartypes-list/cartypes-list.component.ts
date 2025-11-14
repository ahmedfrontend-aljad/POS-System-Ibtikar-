import { CommonModule } from '@angular/common';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule, ActivatedRoute } from '@angular/router';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { bedsApi, CarTypesApi } from '@constants/api.constant';
import { PAGE_SIZE } from '@constants/general.constant';
import { IPagination } from '@models/IPagination.model';
import { NgbPaginationModule, NgbModal, NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { CustomTableService } from '@services/custom-table.service';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { ToastService } from '@services/toast-service';
import { Toast } from '@enums/toast.enum';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { NgxSpinnerService } from 'ngx-spinner';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { TableModule } from 'primeng/table';
import { Subscription, firstValueFrom, map, tap } from 'rxjs';
import { AddCartypeComponent } from '../add-cartype/add-cartype.component';

@Component({
  selector: 'app-cartypes-list',
  standalone: true,
  templateUrl: './cartypes-list.component.html',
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
})

export class CartypesListComponent implements OnInit, OnDestroy {
  pageNo = 1;
  carTypesData: any[];
  changedColumns: any;
  pageSize = PAGE_SIZE;
  allColumns: any[] = [];
  pagination: IPagination;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  tableStorage = 'carTypes-list-table';
  defaultStorage = 'carTypes-list-default-selected';
  defaultSelected: any[] = [
    { field: 'NameAr', header: 'NameAr' },
    { field: 'NameEn', header: 'NameEn' },
    { field: 'CreatedDate', header: 'CreatedDate' },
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
        map((res) => res.carTypes),
        tap((res) => {
          if (res.IsSuccess) {
            if (res?.IsSuccess) {
              console.log("aaaa");
              console.log(res);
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
        this.carTypesData[0] || this.defaultSelected.map((col) => col.field),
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

  getCarTypes(): void {
    this.spinner.show();
    let formValue: any = {
      pageNumber: this.pageNo,
      pageSize: this.pageSize,
    };
    firstValueFrom(
      this.dataService.post(`${CarTypesApi}/GetPagedCarTypeData`, formValue).pipe(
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
    this.carTypesData = res.Data;
    this.pagination = {
      TotalCount: res.TotalCount,
    };
    await this.InitTable();
  }

  page(ev: any): void {
    this.pageNo = ev;
    this.getCarTypes();
  }

  delete(unit: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'delete',
      description: 'areYouSureToDelete',
      name: this.helpers.getTranslatedName(unit),
    };
    modalRef.result.then((res) => {
      if (res) {
        this.spinner.show();
        firstValueFrom(
          this.dataService
            .delete(`${CarTypesApi}/DeleteCarType?id=${unit.Id}`)
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.spinner.hide();
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getCarTypes();
                }
              })
            )
        );
      }
    });
  }

  openBedDrawer(unit?: any): void {
    const offCanvasRef = this.offcanvasService.open(AddCartypeComponent, {
      position: this.translate.currentLang == 'ar' ? 'start' : 'end',
      scroll: true,
      panelClass: 'w-100 w-md-75',
    });
    offCanvasRef.componentInstance.unit = unit;
    offCanvasRef.result.then(async (result) => {
      if (result) {
        this.getCarTypes();
      }
    });
  }

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe);
  }
}