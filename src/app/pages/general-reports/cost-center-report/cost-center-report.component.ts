import {
  FormGroup,
  FormBuilder,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { apiUrl } from '@constants/api.constant';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { DataService } from '@services/data.service';
import { TableService } from '@services/table.service';
import { MultiSelectModule } from 'primeng/multiselect';
import { firstValueFrom, Subscription, tap } from 'rxjs';
import { LoadingService } from '@services/loading.service';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { HelpersService } from '@services/helpers.service';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { Movement_Sources, PAGE_SIZE } from '@constants/general.constant';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';

@Component({
  standalone: true,
  imports: [
    FormsModule,
    TableModule,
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
  ],
  selector: 'app-cost-center-report',
  templateUrl: './cost-center-report.component.html',
})
export class CostCenterReportComponent implements OnInit, OnDestroy {
  pageNo = 1;
  changedColumns: any;
  branches: any[] = [];
  pageSize = PAGE_SIZE;
  showClearFilters: any;
  filterForm: FormGroup;
  allColumns: any[] = [];
  costCenters: any[] = [];
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  costCenterReport: any[] = [];
  movementSources = Movement_Sources;
  tableStorage = 'cost-center-report-table';
  defaultStorage = 'cost-center-report-default-selected';
  defaultSelected: any[] = [
    { field: 'DocNo', header: 'DocNo' },
    { field: 'DocName', header: 'DocName' },
    { field: 'AccTreeName', header: 'AccTreeName' },
    { field: 'DocDate', header: 'DocDate' },
    { field: 'Credit', header: 'CrAmount' },
    { field: 'Debit', header: 'DrAmount' },
  ];

  fb = inject(FormBuilder);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  tableService = inject(TableService);
  translate = inject(TranslateService);
  loadingService = inject(LoadingService);

  async ngOnInit() {
    this.getCostCenters();
    this.initForm();
    await this.InitTable();
  }

  getCostCenters(): void {
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPos_GeneralLookups/GetCostCenter`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.costCenters = res?.Obj;
              this.costCenters.forEach((el: any) => {
                el['selectAllGroup'] = 'selectAllGroup';
                el['selected'] = false;
              });
            }
          })
        )
    );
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
      this.costCenterReport?.length
        ? this.costCenterReport[0]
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

  getRoute(docType: number): any {
    return this.movementSources.find((doc) => doc.value == docType)?.route;
  }

  initForm(): void {
    let fromDate;
    let toDate;
    let source;
    let costCenterId;

    this.filterForm = this.fb.group({
      fromDate: [fromDate],
      toDate: [toDate],
      source: [source],
      costCenterId: [costCenterId],
    });
  }

  applyFilter() {
    this.showClearFilters = true;
    this.getCostCenterList();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.showClearFilters = false;
    this.costCenterReport = [];
  }

  page(ev: any): void {
    this.pageNo = ev;
    this.getCostCenterList();
  }

  getCostCenterList(): void {
    let formValue = {
      ...this.filterForm.value,
      toDate: this.helpers.formatDate(this.filterForm.value?.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value?.fromDate),
    };
    this.helpers.cleanNullValues(formValue);
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPos_AccountsReportNew/CostCenterReport`,
          formValue
        )
        .pipe(
          tap(async (res) => {
            if (res?.IsSuccess) {
              this.costCenterReport = res.Obj;
              await this.InitTable();
              this.loadingService.stop();
            }
          })
        )
    );
  }

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe());
  }
}
