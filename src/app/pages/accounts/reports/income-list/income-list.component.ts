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
  selector: 'app-income-list',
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
  templateUrl: './income-list.component.html',
})
export class IncomeListComponent implements OnInit {
  fb = inject(FormBuilder);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  translate = inject(TranslateService);
  spinner = inject(NgxSpinnerService);
  loadingService = inject(LoadingService);

  accountsApi = `${generalLookupsApi}/GetParentAccountsByTrim?endAccount=1`;
  costCenterApi = `${apiUrl}/ExtraAndPOS_CostCenter/ManagementInfo`;
  datePipe: any;
  branches: any[];
  accounts: any[] = [];

  async ngOnInit() {
    this.getSalesPersons();
    this.getBranches();
    this.getAccounts();
    this.initForm();
  }
  pagination: IPagination;
  pageNo: number = 1;
  pageSize = PAGE_SIZE;
  filterForm: FormGroup;
  incomeData: any[] = [];
  showClearFilters: any;
  filters: any;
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
    // let clientGroupID;

    this.filterForm = this.fb.group({
      branchId: [branchId],
      fromDate: [fromDate],
      isPaged: [isPaged],
      toDate: [toDate],
      costCenterId: [costCenterId],
      // clientGroupID: [clientGroupID],
      accTreeCode: [accTreeCode],
      salesManId: [salesManId],
    });
  }

  getAccounts() {
    firstValueFrom(
      this.dataService
        .get(`${generalLookupsApi}/GetParentAccountsByTrim?endAccount=1`)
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

  getBranches(): void {
    firstValueFrom(
      this.dataService.get(`${branchesApi}/GetAllForDropDown`).pipe(
        tap((res) => {
          this.branches = res;
        })
      )
    );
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
          `${apiUrl}/ExtraAndPOS_TrailBalance/GetIncomeListData`,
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

  printPdf(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/ExtraAndPOS_TrailBalance/PrintIncomeListData`,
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
    this.helpers.exportToExcel(data, 'قائمه دخل ');
  }
}
