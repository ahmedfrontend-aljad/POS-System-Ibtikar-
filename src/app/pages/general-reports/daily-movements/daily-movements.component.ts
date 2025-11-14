import {
  FormBuilder,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import {
  debounceTime,
  distinctUntilChanged,
  firstValueFrom,
  Subscription,
  tap,
} from 'rxjs';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { DataService } from '@services/data.service';
import { Movement_Sources, PAGE_SIZE } from '@constants/general.constant';
import { MultiSelectModule } from 'primeng/multiselect';
import { IPagination } from '@models/IPagination.model';
import { HelpersService } from '@services/helpers.service';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import {
  apiUrl,
  branchesApi,
  generalLookupsApi,
} from '@constants/api.constant';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { NgbOffcanvas, NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { DailyMovementDetailsComponent } from '../daily-movement-details/daily-movement-details.component';
import { TableService } from '@services/table.service';

@Component({
  selector: 'app-daily-movements',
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
    NgbPaginationModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
  ],
  templateUrl: './daily-movements.component.html',
})
export class DailyMovementsComponent implements OnInit, OnDestroy {
  pageNo = 1;
  filters: any = {};
  changedColumns: any;
  branches: any[] = [];
  pageSize = PAGE_SIZE;
  showClearFilters: any;
  filterForm: FormGroup;
  dailyMovements: any[] = [];
  allColumns: any[] = [];
  pagination: IPagination;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  salesPersons: any;
  totalDebt = new FormControl(0);
  totalCredit = new FormControl(0);
  searchControl = new FormControl();
  totalTransactions = new FormControl(0);
  tableStorage = 'daily-movements-list-table';
  defaultStorage = 'daily-movements-default-selected';
  defaultSelected: any[] = [
    { field: 'Id', header: 'gl.Id' },
    { field: 'DocNo', header: 'DocNo' },
    { field: 'DocName', header: 'DocName' },
    { field: 'CreatedDate', header: 'CreatedDate' },
    { field: 'CrAmount', header: 'CrAmount' },
    { field: 'DrAmount', header: 'DrAmount' },
  ];
  movementSources = Movement_Sources;

  fb = inject(FormBuilder);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  tableService = inject(TableService);
  translate = inject(TranslateService);
  spinner = inject(NgxSpinnerService);
  offcanvasService = inject(NgbOffcanvas);

  async ngOnInit() {
    this.getBranches();
    this.getSalesPersons();
    this.initForm();
    this.subs.push(
      this.searchControl.valueChanges
        .pipe(
          distinctUntilChanged(),
          debounceTime(500),
          tap(() => {
            this.pageNo = 1;
            this.getDailyMovements();
          })
        )
        .subscribe()
    );
    await this.InitTable();
  }

  getBranches(): void {
    firstValueFrom(
      this.dataService.get(`${branchesApi}/GetAllForDropDown`).pipe(
        tap((res) => {
          this.branches = res;
          this.branches.forEach((el: any) => {
            el['selectAllGroup'] = 'selectAllGroup';
            el['selected'] = false;
          });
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
      this.dailyMovements?.length
        ? this.dailyMovements[0]
        : ['DocNo', 'DocName', 'CreatedDate', 'CrAmount', 'DrAmount'],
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
    let branches;
    let source;
    let SalesManId;
    this.filterForm = this.fb.group({
      fromDate: [fromDate],
      toDate: [toDate],
      branches: [branches],
      source: [source],
      SalesManId: [SalesManId],
    });
  }

  applyFilter() {
    this.showClearFilters = true;
    this.filters = {
      ...this.filterForm.value,
      toDate: this.helpers.formatDate(this.filterForm.value?.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value?.fromDate),
    };
    this.getDailyMovements();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.dailyMovements = [];
    this.pagination.TotalCount = 0;
  }

  page(ev: any): void {
    this.pageNo = ev;
    this.getDailyMovements();
  }

  getDailyMovements(): void {
    let formValue = {
      ...this.filters,
      pageNumber: this.pageNo,
      pageSize: this.pageSize,
    };
    if (this.searchControl?.value) {
      formValue.glNo = this.searchControl.value;
    }
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPos_AccountsReportNew/DailyTrxReport`,
          formValue
        )
        .pipe(
          tap(async (res) => {
            if (res?.IsSuccess) {
              this.setData(res.Obj);
              await this.InitTable();
              this.spinner.hide();
            }
          })
        )
    );
  }

  setData(res: any): void {
    this.dailyMovements = res.Data;
    this.totalCredit.setValue(res.TotalCredit);
    this.totalDebt.setValue(res.TotalDebit);
    this.totalTransactions.setValue(res.TotalRecords);
    this.pagination = {
      TotalCount: res.TotalRecords,
    };
  }

  openDailyMovementDetails(id: number): void {
    const offCanvasRef = this.offcanvasService.open(
      DailyMovementDetailsComponent,
      {
        position: this.translate.currentLang == 'ar' ? 'start' : 'end',
        scroll: true,
        panelClass: 'w-100 w-md-75',
        animation: true,
      }
    );
    offCanvasRef.componentInstance.id = id;
  }

  getRoute(docType: number): any {
    return this.movementSources.find((doc) => doc.value == docType)?.route;
  }

  getSalesPersons(): void {
    firstValueFrom(
      this.dataService.get(`${generalLookupsApi}/GetSalesPersons`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.salesPersons = res.Obj;
          }
        })
      )
    );
  }

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe());
  }
}
