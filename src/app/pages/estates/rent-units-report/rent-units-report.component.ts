import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import { RouterModule } from '@angular/router';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { apiUrl, generalLookupsApi } from '@constants/api.constant';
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
import { firstValueFrom, Subscription, tap } from 'rxjs';

@Component({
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
  selector: 'app-rent-units-report',
  templateUrl: './rent-units-report.component.html',
})
export class RentUnitsReportComponent implements OnInit {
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
  tableStorage = 'rent-units-report-table';
  defaultStorage = 'rent-units-report-default-selected';
  clientsApi = `${generalLookupsApi}/CustomerByTerm`;
  defaultSelected: any[] = [
    { field: 'CreatedDate', header: 'transactionDate' },
    { field: 'DocNo', header: 'DocNo' },
    { field: 'ClientName', header: 'ClientName' },
    { field: 'CostCenterName', header: 'costCenter' },

    { field: 'BuildingName', header: 'buildingName' },
    { field: 'RoomNumber', header: 'roomNumber' },
    { field: 'InsuranceValue', header: 'insuranceValue' },

    { field: 'RentFromDate', header: 'fromDate' },
    { field: 'RentToDate', header: 'toDate' },
    { field: 'DaysCount', header: 'daysCount' },
    { field: 'DailyPrice', header: 'dayPrice' },
    { field: 'TotalInvoice', header: 'TotalInvoice' },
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
    // let rentUnitId;
    let buildingId;
    let costCenterId;
    let floorId;
    let roomId;
    let clientId;
    this.filterForm = this.fb.group({
      fromDate: [fromDate],
      toDate: [toDate],
      floorId: [floorId],
      costCenterId: [costCenterId],
      buildingId: [buildingId],
      roomId: [roomId],
      clientId: [clientId],
    });
  }

  applyFilter() {
    this.showClearFilters = true;
    this.filters = {
      ...this.filterForm.value,
      toDate: this.helpers.formatDate(this.filterForm.value.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value.fromDate),
    };
    this.getRentUnitsReport();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.rentUnitsList = [];
  }

  getRentUnitsReport() {
    this.loadingService.start();
    this.helpers.cleanNullValues(this.filters);
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPOS_RealStateReports/RealStateReport`,
          this.filters
        )
        .pipe(
          tap(async (res) => {
            if (res?.IsSuccess) {
              this.rentUnitsList = res.Obj?.data;
              this.total.setValue(res.Obj?.Total);
              this.count.setValue(res.Obj?.count);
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
