import { Component, inject, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { NgxSpinnerService } from 'ngx-spinner';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { firstValueFrom, tap } from 'rxjs';
import {
  apiUrl,
  branchesApi,
  generalLookupsApi,
} from '@constants/api.constant';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { IPagination } from '@models/IPagination.model';
import { CommonModule } from '@angular/common';
import { PAGE_SIZE } from '@constants/general.constant';

@Component({
  selector: 'app-balance-sheet',
  standalone: true,
  imports: [
    EbtikarSelectComponent,
    EbtikarInputComponent,
    TranslateModule,
    ReactiveFormsModule,
    TableModule,
    ButtonModule,
    NgbPaginationModule,
    CommonModule,
  ],
  templateUrl: './balance-sheet.component.html',
})
export class BalanceSheetComponent implements OnInit {
  fb = inject(FormBuilder);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  translate = inject(TranslateService);
  spinner = inject(NgxSpinnerService);
  loadingService = inject(LoadingService);

  accountsApi = `${generalLookupsApi}/GetParentAccountsByTrim?endAccount=2`;
  costCenterApi = `${apiUrl}/ExtraAndPOS_CostCenter/ManagementInfo`;
  datePipe: any;
  accounts: any[];

  async ngOnInit() {
    this.getSalesPersons();
    this.getBranches();
    this.getAccounts();
    this.initForm();
  }
  pagination: IPagination;
  pageNo: number = 1;
  branches: any[];
  filterForm: FormGroup;
  incomeData: any[] = [];
  showClearFilters: any;
  filters: any;
  pageSize = PAGE_SIZE;
  salesPersons: any[];
  totalCredit = new FormControl(0);
  totalDebt = new FormControl(0);
  Balance = new FormControl(0);
  showPrint = false;
  cols: any[] = [
    { field: 'AccTreeCode', header: 'AccTreeCode' },
    { field: 'AccTreeName', header: 'AccTreeName' },
    { field: 'Debit', header: 'DrAmount' },
    { field: 'Credit', header: 'CrAmount' },
    { field: 'FinalBalanceDebit', header: 'finalBalanceDebit' },
    { field: 'FinalBalanceCredit', header: 'finalBalanceCredit' },
    { field: 'Balance', header: 'finalBalance' },
  ];
  initForm(): void {
    let fromDate;
    let toDate;
    let costCenterId;
    let accTreeCode;
    let salesManId;
    let branchId;
    let isPaged = true;
    this.filterForm = this.fb.group({
      fromDate: [fromDate],
      toDate: [toDate],
      costCenterId: [costCenterId],
      accTreeCode: [accTreeCode],
      salesManId: [salesManId],
      branchId: [branchId],
      isPaged: [isPaged],
    });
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

  page(ev: any): void {
    this.pageNo = ev;
  }

  isPagedChange(ev: any): void {
    if (!ev.target.checked) {
      this.pageNo = 1;
    }
  }

  applyFilter() {
    this.showClearFilters = true;
    this.filters = {
      ...this.filterForm.value,
      toDate: this.helpers.formatDate(this.filterForm.value.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value.fromDate),
    };
    this.getIncomeListData();
  }

  getIncomeListData(): void {
    console.log(this.filters);
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/ExtraAndPOS_TrailBalance/GetGeneralBudgetData`,
          this.filters
        )
        .pipe(
          tap(async (res) => {
            if (res?.IsSuccess) {
              this.spinner.hide();
              this.incomeData = res.Obj.newSortList;
              this.showPrint = true;
              this.totalDebt.setValue(res.Obj.TotalDebit);
              this.totalCredit.setValue(res.Obj.TotalCredit);
              this.Balance.setValue(res.Obj.Balance);
            }
          })
        )
    );
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
  }

  getBranches(): void {
    firstValueFrom(
      this.dataService.get(`${branchesApi}/GetAllForDropDown`).pipe(
        tap((res) => {
          this.branches = res;
        })
      )
    );
  }

  printPdf(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/ExtraAndPOS_TrailBalance/PrintGeneralBudgetData`,
          this.filters
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.spinner.hide();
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
    let data = this.incomeData.map((obj) => {
      let newObj: any = {
        AccTreeCode: obj.AccTreeCode,
        AccTreeName: obj.AccTreeName,
        Debit: obj.Debit,
        Credit: obj.Credit,
      };
      return this.helpers.translateObjectKeys(newObj);
    });
    this.helpers.exportToExcel(data, 'ميزانية عمومية');
  }

  getAccounts() {
    firstValueFrom(
      this.dataService
        .get(`${generalLookupsApi}/GetParentAccountsByTrim?endAccount=2`)
        .pipe(
          tap((res) => {
            if (res.IsSuccess) {
              this.accounts = res.Obj;
              this.accounts.forEach((el: any) => {
                el['selectAllGroup'] = 'selectAllGroup';
                el['selected'] = false;
              });
            }
          })
        )
    );
  }
}
