import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import { apiUrl, branchesApi } from '@constants/api.constant';
import { PAGE_SIZE } from '@constants/general.constant';
import { IPagination } from '@models/IPagination.model';
import { NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { TableService } from '@services/table.service';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { TableModule } from 'primeng/table';
import { Subscription, firstValueFrom, tap } from 'rxjs';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { FormatValuePipe } from '@pipes/format-value.pipe';

@Component({
  standalone: true,
  imports: [
    TranslateModule,
    ReactiveFormsModule,
    FormsModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    CommonModule,
    TableModule,
    ButtonModule,
    MultiSelectModule,
    InlineSVGModule,
    FormatValuePipe,
    NgbPaginationModule,
  ],
  selector: 'app-branches-follow-up',
  templateUrl: './branches-follow-up.component.html',
})
export class BranchesFollowUpComponent implements OnInit, OnDestroy {
  filters: any;
  branches: any;
  changedColumns: any;
  showClearFilters: any;
  filterForm: FormGroup;
  pageNo = 1;
  pageSize = PAGE_SIZE;
  allColumns: any[] = [];
  pagination: IPagination;
  subs: Subscription[] = [];
  branchesFollowUp: any[] = [];
  _selectedColumns: any[] = [];
  tableStorage = 'branches-follow-up-list-table';
  defaultStorage = 'branches-follow-up-list-default-selected';
  defaultSelected: any[] = [
    { field: 'BranchId', header: 'BranchName' },
    { field: 'sumTotaBuy', header: 'sumTotaBuy' },
    { field: 'sumTotalBuyCash', header: 'sumTotalBuyCash' },
    { field: 'sumTotalBuyDebit', header: 'sumTotalBuyDebit' },
    { field: 'sumTotalBuyVisa', header: 'sumTotalBuyVisa' },
    { field: 'sumTotalReturnBuy', header: 'sumTotalReturnBuy' },
    { field: 'sumTotalReturnSales', header: 'sumTotalReturnSales' },
    { field: 'sumTotalSales', header: 'sumTotalSales' },
    { field: 'sumTotalSalesCash', header: 'sumTotalSalesCash' },
    { field: 'sumTotalSalesDebit', header: 'sumTotalSalesDebit' },
    { field: 'sumTotalSalesVisa', header: 'sumTotalSalesVisa' },
  ];

  fb = inject(FormBuilder);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  tableService = inject(TableService);
  translate = inject(TranslateService);

  async ngOnInit() {
    this.getBranches();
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
      this.branchesFollowUp?.length
        ? this.branchesFollowUp[0]
        : [
            'BranchId',
            'sumTotaBuy',
            'sumTotalBuyCash',
            'sumTotalBuyDebit',
            'sumTotalBuyVisa',
            'sumTotalReturnBuy',
            'sumTotalReturnSales',
            'sumTotalSales',
            'sumTotalSalesCash',
            'sumTotalSalesDebit',
            'sumTotalSalesVisa',
          ],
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

  initForm(): void {
    let fromDate;
    let toDatate;
    let branches;
    this.filterForm = this.fb.group({
      fromDate: [fromDate],
      toDatate: [toDatate],
      branches: [branches],
    });
  }

  applyFilter(): void {
    this.showClearFilters = true;
    this.filters = {
      ...this.filterForm.value,
      toDatate: this.helpers.formatDate(this.filterForm.value.toDatate),
      fromDate: this.helpers.formatDate(this.filterForm.value.fromDate),
    };
    this.getBranchesFollowUp();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.branchesFollowUp = [];
  }

  getBranchesFollowUp(): void {
    let formValue = {
      ...this.filters,
      pageNumber: this.pageNo,
      pageSize: this.pageSize,
    };
    firstValueFrom(
      this.dataService
        .post(`${apiUrl}/XtraAndPOS_Reports/GetBranchesFollowUp`, formValue)
        .pipe(
          tap(async (res) => {
            if (res?.IsSuccess) {
              this.setData(res);
              await this.InitTable();
            }
          })
        )
    );
  }

  setData(res: any): void {
    this.branchesFollowUp = res.Obj.result;
    this.pagination = {
      TotalCount: res.Obj.totalCount,
    };
  }

  page(ev: any) {
    this.pageNo = ev;
    this.getBranchesFollowUp();
  }

  printPdf(): void {
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPOS_Reports/GetBranchesFollowUpReport`,
          this.filters
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.helpers.getPdfFromBase64(
                res.Obj.LayoutData,
                res.Obj?.DisplayName
              );
            }
          })
        )
    );
  }

  export(): void {
    let data = this.branchesFollowUp.map((obj) => {
      let newObj: any = {
        BranchName: obj.BranchId,
        sumTotaBuy: obj.sumTotaBuy,
        sumTotalBuyCash: obj.sumTotalBuyCash,
        sumTotalBuyDebit: obj.sumTotalBuyDebit,
        sumTotalBuyVisa: obj.sumTotalBuyVisa,
        sumTotalReturnBuy: obj.sumTotalReturnBuy,
        sumTotalReturnSales: obj.sumTotalReturnSales,
        sumTotalSales: obj.sumTotalSales,
        sumTotalSalesCash: obj.sumTotalSalesCash,
        sumTotalSalesDebit: obj.sumTotalSalesDebit,
        sumTotalSalesVisa: obj.sumTotalSalesVisa,
      };
      return this.helpers.translateObjectKeys(newObj);
    });
    this.helpers.exportToExcel(data, 'متابعة الفروع');
  }

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe());
  }
}
