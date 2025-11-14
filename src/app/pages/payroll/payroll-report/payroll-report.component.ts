import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import { apiUrl, branchesApi, divisionsApi, financialYearApi, generalLookupsApi, lookupsApi } from '@constants/api.constant';
import { IPagination } from '@models/IPagination.model';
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
  selector: 'app-payroll-report',
  standalone: true,
  imports: [
    TranslateModule,
    ReactiveFormsModule,
    FormsModule,
    EbtikarSelectComponent,
    EbtikarInputComponent,
    CommonModule,
    TableModule,
    ButtonModule,
    MultiSelectModule,
    InlineSVGModule,
    FormatValuePipe,
  ],
  templateUrl: './payroll-report.component.html',
})
export class PayrollReportComponent {
  filters: any;
  divisions: any;
  financialYear: any[];
  yearsList: { id: number; value: number }[] = [];

  branches: any;
  payroll: any[];
  changedColumns: any;
  showClearFilters: any;
  filterForm: FormGroup;
  allColumns: any[] = [];
  pagination: IPagination;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  tableStorage = 'payroll-report-list-table';
  defaultStorage = 'payroll-report-default-selected';
  clientsApi = `${generalLookupsApi}/CustomerByTerm`;
  defaultSelected: any[] = [
    { field: 'PayrollId', header: 'PayrollId' },
    { field: 'PayrollDate', header: 'PayrollDate' },
    { field: 'EmployeeId', header: 'employeeId' },
    { field: 'NameAr', header: 'emplyeename' },
    { field: 'BankAccountId', header: 'Bank' },
    { field: 'BankAccountId', header: 'BankAccountId' },
    { field: 'TotalSalary', header: 'Totalreceivables' },
    { field: 'ToatalRebates', header: 'ToatalRebates' },
    { field: 'netsalary', header: 'netSalary' },
  ];

  statusDisbursment:any[]=[
    { value: false, name: 'لم يتم الصرف ' },
    { value: true, name: 'تم الصرف' },
  ];
  fb = inject(FormBuilder);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  tableService = inject(TableService);
  translate = inject(TranslateService);

  async ngOnInit() {
    this.getData();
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
      this.payroll?.length
        ? this.payroll[0]
        : ['PayrollId', 'PayrollDate', 'EmployeeId', 'NameAr', 'BankAccountId', 'TotalSalary', 'ToatalRebates', 'netsalary'],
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

  getData(): void {
    firstValueFrom(
      this.dataService.get(`${branchesApi}/GetAllForDropDown`).pipe(
        tap((res) => {
          this.branches = res;
        })
      )
    );
    firstValueFrom(
      this.dataService.get(`${divisionsApi}/GetAllForDropDown`).pipe(
        tap((res) => {
          this.divisions = res.Obj.Result;
        })
      )
    );
    firstValueFrom(
      this.dataService.get(`${financialYearApi}/GetAllForDropDown`).pipe(
        tap((res) => {
          this.financialYear = res.Obj;

        })
      )
    );
    this.yearsList = this.getYears();
  }

  initForm(): void {
    let branches;
    let divisions;
    let year;
    let accountingPeriod;
    let FromDate;
    let ToDatate;
    let PayrollDisbursement;

    this.filterForm = this.fb.group({
      branches: [branches],
      divisions: [divisions],
      year: [year],
      accountingPeriod: [accountingPeriod],
      FromDate: [FromDate],
      ToDatate: [ToDatate],
      PayrollDisbursement: [PayrollDisbursement],
    });
  }

  applyFilter() {
    this.showClearFilters = true;
    this.filters = {
      ...this.filterForm.value,
      ToDatate: this.helpers.formatDate(this.filterForm.value.ToDatate),
      FromDate: this.helpers.formatDate(this.filterForm.value.FromDate),
    };
    this.filters.year=String(this.filterForm.get('year')?.value)

    this.getPayroll();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.payroll = [];
  }

  getPayroll(): void {
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPOS_Payroll/PayrollsReportService`,
          this.filters
        )
        .pipe(
          tap(async (res) => {
            if (res?.IsSuccess) {
              this.payroll = res.Obj;
              await this.InitTable();
            }
          })
        )
    );
  }
  getYears(): { id: number; value: number }[] {
    const currentYear = new Date().getFullYear();
    const yearsList: { id: number; value: number }[] = [];

    for (let i = currentYear - 5; i <= currentYear + 5; i++) {
      yearsList.push({ id: i, value: i });
    }

    return yearsList;
  }
  printPdf(): void {
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPosMobileReport/ClientAccountStatementReport`,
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
    let data = this.payroll.map((obj) => {
      let newObj: any = {
        DocNo: obj.DocNo,
        DocType: obj.DocName,
        CrAmount: obj.Credit,
        DrAmount: obj.Debit,
        Notes: obj.Notes,
      };
      return this.helpers.translateObjectKeys(newObj);
    });
    this.helpers.exportToExcel(data, 'كشف رواتب');
  }
}
