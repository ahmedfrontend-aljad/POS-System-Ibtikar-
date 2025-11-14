import { CommonModule } from '@angular/common';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { shiftsApi } from '@constants/api.constant';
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
import { Subscription, firstValueFrom, map, tap } from 'rxjs';
import { ShiftDetailsComponent } from '../shift-details/shift-details.component';

@Component({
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
    EbtikarInputComponent,
    EbtikarSelectComponent,
    ReactiveFormsModule,
  ],
  selector: 'app-shifts-report',
  templateUrl: './shifts-report.component.html',
})
export class ShiftsReportComponent implements OnInit, OnDestroy {
  pageNo = 1;
  shifts: any;
  filterForm: FormGroup;
  changedColumns: any;
  pageSize = PAGE_SIZE;
  showClearFilters: boolean;
  allColumns: any[] = [];
  pagination: IPagination;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  tableStorage = 'shifts-report-table';
  defaultStorage = 'shifts-report-default-selected';
  shiftStatus = [
    {
      name: 'all',
      value: null,
    },
    {
      name: 'opened',
      value: true,
    },
    {
      name: 'closed',
      value: false,
    },
  ];
  defaultSelected: any[] = [
    { field: 'CreatedDate', header: 'CreatedDate' },
    { field: 'TotalCashAmount', header: 'sumTotalSalesCash' },
    { field: 'TotalVisaAmount', header: 'sumTotalSalesVisa' },
    { field: 'TotalDebtAmount', header: 'sumTotalSalesDebit' },
    { field: 'TotalCashAmountOut', header: 'totalCashAmountOut' },
    { field: 'TotalDebtAmountOut', header: 'totalDebtAmountOut' },
    { field: 'TotalTreasuryInAmount', header: 'totalTreasuryInAmount' },
    { field: 'StartCash', header: 'startCash' },
    { field: 'DurationCash', header: 'durationCash' },
    { field: 'EndCash', header: 'endCash' },
    { field: 'IsOpen', header: 'Status' },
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
  fb = inject(FormBuilder);

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.shifts),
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

  initForm(): void {
    let fromDate;
    let toDate;
    let statues;
    this.filterForm = this.fb.group({
      fromDate: [fromDate],
      toDate: [toDate],
      statues: [statues],
    });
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
        this.shifts[0] || this.defaultSelected.map((obj) => obj.field),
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

  shiftClose(item: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'closeTheShift',
      description: 'areYouSureToCloseShift',
      // name: this.helpers.getTranslatedName(item),
    };
    modalRef.result.then((res) => {
      if (res) {
        this.loadingService.start();
        firstValueFrom(
          this.dataService.get(`${shiftsApi}/CloseShift?id=${item.Id}`).pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.toast.show(Toast.deleted, {
                  classname: Toast.success,
                });
                this.getShifts();
              }
            })
          )
        );
      }
    });
  }

  setData(res: any) {
    this.shifts = res.Data;
    this.pagination = {
      TotalCount: res.TotalCount,
    };
  }

  page(ev: any): void {
    this.pageNo = ev;
    this.getShifts();
  }

  getShifts(): void {
    this.loadingService.start();
    let filters = {
      pageNumber: this.pageNo,
      pageSize: PAGE_SIZE,
      toDate: this.helpers.formatDate(this.filterForm.value.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value.fromDate),
    };
    this.helpers.cleanNullValues(filters);
    firstValueFrom(
      this.dataService
        .post(`${shiftsApi}/GetAllShiftPaged`, null, {
          params: {
            ...filters,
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

  applyFilter() {}

  clearFilters(): void {
    this.showClearFilters = false;
  }

  openShiftDetails(shift: any) {
    const modalRef = this.modal.open(ShiftDetailsComponent, {
      scrollable: true,
      size: 'xl',
    });
    modalRef.componentInstance.shift = shift;
  }

  getStatus(status: boolean): string {
    return status ? 'opened' : 'closed';
  }

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe());
  }
}
