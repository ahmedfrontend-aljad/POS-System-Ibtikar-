import { Component, OnInit, inject } from '@angular/core';
import { Subscription, firstValueFrom, tap } from 'rxjs';
import { DataService } from '@services/data.service';
import { IPagination } from '@models/IPagination.model';
import { apiUrl, branchesApi } from '@constants/api.constant';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { TableService } from '@services/table.service';
import { HelpersService } from '@services/helpers.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { TableModule } from 'primeng/table';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { FormatValuePipe } from '@pipes/format-value.pipe';

@Component({
  standalone: true,
  imports: [
    TranslateModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    TableModule,
    CommonModule,
    ButtonModule,
    FormsModule,
    MultiSelectModule,
    InlineSVGModule,
    FormatValuePipe,
  ],
  selector: 'app-shift-reports',
  templateUrl: './shift-reports.component.html',
})
export class ShiftReportsComponent implements OnInit {
  filters: any;
  branches: any;
  shiftReports: any[];
  changedColumns: any;
  showClearFilters: any;
  filterForm: FormGroup;
  allColumns: any[] = [];
  pagination: IPagination;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  tableStorage = 'shift-reports-list-table';
  defaultStorage = 'shift-reports-list-default-selected';
  defaultSelected: any[] = [
    { field: 'UserName', header: 'EmployeeName' },
    { field: 'BranchId', header: 'BranchId' },
    { field: 'CreatedDate', header: 'shiftDate' },
    { field: 'treasuryIn', header: 'debtAmount' },
    { field: 'treasuryOut', header: 'ExpensesAmount' },
    { field: 'InvoicesNo', header: 'InvoicesNo' },
    { field: 'StartCash', header: 'StartCash' },
    { field: 'VisaAmount', header: 'visaAmount' },
    { field: 'BankTransferAmount', header: 'BankTransferAmount' },
    { field: 'DurationCash', header: 'DurationCash' },
    { field: 'EndCash', header: 'totalCash' },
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
      this.shiftReports?.length
        ? this.shiftReports[0]
        : [
            'UserName',
            'BranchId',
            'CreatedDate',
            'treasuryIn',
            'treasuryOut',
            'InvoicesNo',
            'StartCash',
            'VisaAmount',
            'BankTransferAmount',
            'DurationCash',
            'EndCash',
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
    let toDate;
    let branches;
    this.filterForm = this.fb.group({
      fromDate: [fromDate, [Validators.required]],
      toDate: [toDate, [Validators.required]],
      branches: [branches, [Validators.required]],
    });
  }

  applyFilter() {
    this.showClearFilters = true;
    this.filters = {
      ...this.filterForm.value,
      toDate: this.helpers.formatDate(this.filterForm.value.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value.fromDate),
    };
    this.getShiftReports();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.shiftReports = [];
  }

  getShiftReports(): void {
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPOS_NewShiftService/ShiftReportData`,
          this.filters
        )
        .pipe(
          tap(async (res) => {
            if (res?.IsSuccess) {
              this.shiftReports = res.Obj.list;
              await this.InitTable();
            }
          })
        )
    );
  }

  export(): void {
    let data = this.shiftReports.map((obj) => {
      let newObj: any = {
        EmployeeName: obj.UserName,
        BranchId: obj.BranchId,
        debtAmount: obj.treasuryIn,
        ExpensesAmount: obj.treasuryOut,
        InvoicesNo: obj.InvoicesNo,
        StartCash: obj.StartCash,
        visaAmount: obj.visaAmount,
        BankTransferAmount: obj.BankTransferAmount,
        DurationCash: obj.DurationCash,
        totalCash: obj.EndCash,
      };
      return this.helpers.translateObjectKeys(newObj);
    });
    this.helpers.exportToExcel(data, 'تقارير الخزن');
  }
}
