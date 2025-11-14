import {
  FormGroup,
  FormBuilder,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import { apiUrl } from '@constants/api.constant';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { RouterModule } from '@angular/router';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { DataService } from '@services/data.service';
import { TableService } from '@services/table.service';
import { IPagination } from '@models/IPagination.model';
import { MultiSelectModule } from 'primeng/multiselect';
import { CommonModule } from '@angular/common';
import { Subscription, firstValueFrom, tap } from 'rxjs';
import { Component, OnInit, inject } from '@angular/core';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { NgbModal, NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { PAGE_SIZE } from '@constants/general.constant';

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
    EbtikarInputComponent,
    EbtikarSelectComponent,
    NgbPaginationModule,
  ],
  selector: 'app-assets-report',
  templateUrl: './assets-report.component.html',
})
export class AssetsReportComponent implements OnInit {
  filters: any;
  pageNo = 1;
  pageSize = PAGE_SIZE;
  changedColumns: any;
  showClearFilters: any;
  filterForm: FormGroup;
  allColumns: any[] = [];
  pagination: IPagination;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  pageData: any[] = [];
  pageInit: any;
  tableStorage = 'assets-report-list-table';
  defaultStorage = 'assets-report-list-default-selected';
  defaultSelected: any[] = [
    { field: 'NameAr', header: 'NameAr' },
    { field: 'DepreciationStartDate', header: 'depreciationStartDate' },
    { field: 'DepreciableValue', header: 'depreciableValue' },
    { field: 'AnnualDepreciation', header: 'annualDepreciation' },
    // { field: 'DepreciableValueNet', header: 'depreciableValueNet' },
    // { field: 'DepreciableValuePerdate', header: 'depreciableValuePerdate' },
    { field: 'DepreciableValuedaily', header: 'depreciableValuedaily' },
    { field: 'DepreciationRatio', header: 'depreciationRatio' },

    { field: 'DaysCount', header: 'daysCount' },
    { field: 'DepreciationValueForDays', header: 'depreciationValueForDays' },
  ];

  fb = inject(FormBuilder);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  tableService = inject(TableService);
  translate = inject(TranslateService);
  loadingService = inject(LoadingService);
  modal = inject(NgbModal);

  async ngOnInit() {
    this.initForm();
    this.getPageInit();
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
      this.pageData?.length
        ? this.pageData[0]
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
    let assetItemId;

    this.filterForm = this.fb.group({
      fromDate: [fromDate],
      toDate: [toDate],
      assetItemId: [assetItemId],
    });
  }
  getPageInit(): void {
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPOS_AssetReport/AssetItemsReportInit`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.pageInit = res?.Obj.data;
            }
          })
        )
    );
  }

  applyFilter() {
    this.showClearFilters = true;
    this.filters = {
      ...this.filterForm.value,
      toDate: this.helpers.formatDate(this.filterForm.value.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value.fromDate),
    };
    this.getPageData();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.pageData = [];
    this.pagination.TotalCount = 0;
  }

  getPageData(): void {
    this.loadingService.start();
    let formValue = {
      ...this.filters,
      pageNumber: this.pageNo,
      pageSize: this.pageSize,
    };
    this.helpers.cleanNullValues(formValue);
    firstValueFrom(
      this.dataService
        .post(`${apiUrl}/XtraAndPOS_AssetReport/GetAssetItemsReport`, formValue)
        .pipe(
          tap(async (res) => {
            if (res?.IsSuccess) {
              this.setData(res.Obj);
              await this.InitTable();
              this.loadingService.stop();
            }
          })
        )
    );
  }

  setData(res: any): void {
    this.pageData = res.Data;
    this.pagination = {
      TotalCount: res.TotalCount,
    };
  }

  page(ev: any): void {
    this.pageNo = ev;
    this.getPageData();
  }
}
