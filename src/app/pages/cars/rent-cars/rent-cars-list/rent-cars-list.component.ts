import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { rentCarsApi } from '@constants/api.constant';
import { PAGE_SIZE } from '@constants/general.constant';
import { Toast } from '@enums/toast.enum';
import { IPagination } from '@models/IPagination.model';
import { NgbModal, NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { TableService } from '@services/table.service';
import { ToastService } from '@services/toast-service';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { NgxSpinnerService } from 'ngx-spinner';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { TableModule } from 'primeng/table';
import { firstValueFrom, map, Subscription, tap } from 'rxjs';

@Component({
  selector: 'app-rent-cars-list',
  standalone: true,
  imports: [
    RouterModule,
    TranslateModule,
    TableModule,
    MultiSelectModule,
    ButtonModule,
    FormsModule,
    CommonModule,
    FormatValuePipe,
    NgbPaginationModule,
    EbtikarInputComponent,
    ReactiveFormsModule,
    InlineSVGModule,
  ],
  templateUrl: './rent-cars-list.component.html',
})
export class RentCarsListComponent implements OnInit {
  changedColumns: any;
  filterForm: FormGroup;
  showClearFilters: boolean;
  filters: any;
  pagination: IPagination;
  pageNo: number = 1;
  allColumns: any[] = [];
  rentCarsList: any;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  tableStorage = 'rent-cars-list-table';
  defaultStorage = 'rent-cars-list-default-selected';
  defaultSelected: any[] = [
    { field: 'DocNo', header: 'serial' },
    { field: 'DocDate', header: 'DocDate' },
    { field: 'TotalInvoice', header: 'TotalPrice' },
    { field: 'RentFromDate', header: 'fromDate' },
    { field: 'RentToDate', header: 'toDate' },
  ];

  route = inject(ActivatedRoute);
  tableService = inject(TableService);
  spinner = inject(NgxSpinnerService);
  translate = inject(TranslateService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  fb = inject(FormBuilder);
  toast = inject(ToastService);
  modal = inject(NgbModal);

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.rentCars),
        tap((res) => {
          if (res?.IsSuccess) {
            this.setData(res.Obj);
          }
        })
      )
    );
    this.initForm();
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
    this.allColumns = this.tableService.tableColumns(
      this.rentCarsList?.length
        ? this.rentCarsList[0]
        : this.defaultSelected.map((col) => col.field),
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

  initForm(): void {
    let fromDate;
    let toDate;
    let SalesManId;
    let branchid;
    this.filterForm = this.fb.group({
      fromDate: [fromDate],
      toDate: [toDate],
      SalesManId: [SalesManId],
      branchid: [branchid],
    });
  }

  applyFilter(): void {
    this.showClearFilters = true;
    this.filters = {
      ...this.filterForm.value,
      toDate: this.helpers.formatDate(this.filterForm.value.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value.fromDate),
    };
    this.helpers.cleanNullValues(this.filters);
    this.getRentCars();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.pageNo = 1;
    this.getRentCars();
  }

  setData(res: any) {
    console.log(res);
    this.rentCarsList = res.RentUnits;
    this.pagination = {
      PageSize: PAGE_SIZE,
      TotalCount: res.TotalRecords,
    };
  }

  page(ev: any) {
    this.pageNo = ev;
    this.getRentCars();
  }

  getRentCars(): void {
    this.spinner.show();
    let params = {
      pageNumber: this.pageNo,
      pageSize: this.pagination.PageSize,
      ...this.filters,
    };
    firstValueFrom(
      this.dataService.post(`${rentCarsApi}/GetPagedRentCar`, params).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.spinner.hide();
            this.setData(res.Obj);
          }
        })
      )
    );
  }

  delete(item: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'delete',
      description: 'areYouSureToDelete',
      name: `${this.translate.instant('receiptVoucherNumber')} ${item.DocNo} `,
    };
    modalRef.result.then((res) => {
      if (res) {
        this.spinner.show();
        firstValueFrom(
          this.dataService
            .delete(`${rentCarsApi}/DeleteRentCar?id=${item.Id}`)
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.spinner.hide();
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getRentCars();
                }
              })
            )
        );
      }
    });
  }
}
