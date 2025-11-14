import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import {
  FormsModule,
  ReactiveFormsModule,
  FormGroup,
  FormControl,
  FormBuilder,
} from '@angular/forms';
import { RouterModule } from '@angular/router';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { generalLookupsApi, apiUrl } from '@constants/api.constant';
import { NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { TableService } from '@services/table.service';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { TableModule } from 'primeng/table';
import { Subscription, firstValueFrom, tap } from 'rxjs';

@Component({
  selector: 'app-rooms-report',
  standalone: true,
  imports: [
    TableModule,
    FormsModule,
    ButtonModule,
    CommonModule,
    RouterModule,
    TranslateModule,
    InlineSVGModule,
    FormatValuePipe,
    MultiSelectModule,
    ReactiveFormsModule,
    NgbPaginationModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
  ],
  templateUrl: './rooms-report.component.html',
})
export class RoomsReportComponent implements OnInit {
  rentUnitsList: any[] = [];
  pageNo = 1;
  _selectedColumns: any[] = [];
  filters: any;
  rentUnitReportInit: any;
  showClearFilters: any;
  filterForm: FormGroup;
  allColumns: any[] = [];
  subs: Subscription[] = [];
  changedColumns: any;
  total = new FormControl(0);
  count = new FormControl(0);
  tableStorage = 'rooms-report-table';
  defaultStorage = 'rooms-report-default-selected';
  clientsApi = `${generalLookupsApi}/CustomerByTerm`;
  defaultSelected: any[] = [
    { field: 'CreatedDate', header: 'transactionDate' },
    { field: 'NameAr', header: 'NameAr' },
    { field: 'RoomNumber', header: 'roomNumber' },
    { field: 'CostCenterName', header: 'costCenter' },
    { field: 'Statues', header: 'status' },
  ];

  status = [
    {
      name: 'available',
      value: 1,
    },
    {
      name: 'rented',
      value: 2,
    },
  ];

  translate = inject(TranslateService);
  dataService = inject(DataService);
  tableService = inject(TableService);
  helpers = inject(HelpersService);
  fb = inject(FormBuilder);
  loadingService = inject(LoadingService);

  async ngOnInit() {
    this.initForm();
    this.getReportInit();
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
      this.rentUnitsList?.length
        ? this.rentUnitsList[0]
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

  getReportInit() {
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPOS_RealStateReports/RentUnitReportInit`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.rentUnitReportInit = res?.Obj;
            }
          })
        )
    );
  }

  initForm(): void {
    let fromDate;
    let toDate;
    let buildingId;
    let floorId;
    let roomId;
    let statusId;
    this.filterForm = this.fb.group({
      fromDate: [fromDate],
      toDate: [toDate],
      floorId: [floorId],
      buildingId: [buildingId],
      roomId: [roomId],
      statusId: [statusId],
    });
  }

  applyFilter() {
    this.showClearFilters = true;
    this.filters = {
      ...this.filterForm.value,
      toDate: this.helpers.formatDate(this.filterForm.value.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value.fromDate),
    };
    this.getRoomsReport();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.rentUnitsList = [];
  }

  getRoomsReport() {
    this.loadingService.start();
    this.helpers.cleanNullValues(this.filters);
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPOS_RealStateReports/RealStateReportavailableRooms`,
          this.filters
        )
        .pipe(
          tap(async (res) => {
            if (res?.IsSuccess) {
              this.rentUnitsList = res.Obj?.AllRooms;
              await this.InitTable();
              this.loadingService.stop();
            }
          })
        )
    );
  }

  page(ev: any) {
    this.pageNo = ev;
  }
}
