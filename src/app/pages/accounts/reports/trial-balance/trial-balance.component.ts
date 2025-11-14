import {
  FormGroup,
  FormBuilder,
  FormControl,
  ReactiveFormsModule,
} from '@angular/forms';
import { CommonModule } from '@angular/common';
import { NgxSpinnerService } from 'ngx-spinner';
import { apiUrl, generalLookupsApi } from '@constants/api.constant';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { TreeTableModule } from 'primeng/treetable';
import { DataService } from '@services/data.service';
import { TableService } from '@services/table.service';
import { IPagination } from '@models/IPagination.model';
import { Subscription, firstValueFrom, tap } from 'rxjs';
import { Component, OnInit, inject } from '@angular/core';
import { LoadingService } from '@services/loading.service';
import { HelpersService } from '@services/helpers.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';

@Component({
  standalone: true,
  imports: [
    CommonModule,
    TranslateModule,
    InlineSVGModule,
    TreeTableModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
  ],
  selector: 'app-trial-balance',
  templateUrl: './trial-balance.component.html',
})
export class TrialBalanceComponent implements OnInit {
  filters: any;
  costCenters: any[];
  branches: any;
  salesPersons: any[];
  clientGroups: any[];
  changedColumns: any;
  showClearFilters: any;
  filterForm: FormGroup;
  allColumns: any[] = [];
  mainTrialBalance: any[];
  trialBalanceTree: any[];
  pagination: IPagination;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  totalCredit = new FormControl(0);
  totalDebt = new FormControl(0);
  balanceStatus = new FormControl(false);
  tableStorage = 'trial-balance-list-table';
  defaultStorage = 'trial-balance-default-selected';
  clientGroupApi = `${apiUrl}/ExtraAndPOS_Gl/AccountStatementInfo`;
  costCenterApi = `${apiUrl}/ExtraAndPOS_CostCenter/ManagementInfo`;
  branchesApi = `${apiUrl}/XtraAndPos_GeneralLookups/GetUserBranches`;

  accountsApi = `${generalLookupsApi}/GetAllAccountsByTrim`;
  defaultSelected: any[] = [
    { field: 'AccTreeCode', header: 'AccTreeCode' },
    { field: 'AccTreeName', header: 'AccTreeName' },
    { field: 'BalanceDebitBefore', header: 'balanceDebitBefore' },
    { field: 'BalanceCreditBefore', header: 'balanceCreditBefore' },
    { field: 'Debit', header: 'balancePeriodInDebt' },
    { field: 'Credit', header: 'balancePeriodInCredit' },
    { field: 'Balance', header: 'balance' },
    { field: 'FinalBalanceDebit', header: 'finalBalanceDebit' },
    { field: 'FinalBalanceCredit', header: 'finalBalanceCredit' },
  ];
  balanceStatusList = [
    { name: 'balanced', value: true },
    { name: 'unBalanced', value: false },
  ];

  fb = inject(FormBuilder);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  tableService = inject(TableService);
  translate = inject(TranslateService);
  spinner = inject(NgxSpinnerService);
  loadingService = inject(LoadingService);

  async ngOnInit() {
    this.getSalesPersons();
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
      this.trialBalanceTree?.length
        ? this.trialBalanceTree[0]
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

  initForm(): void {
    let fromDate;
    let toDate;
    let costCenterId;
    let branchId;
    let accTreeCode;
    let salesManId;
    // let clientGroupID;

    this.filterForm = this.fb.group({
      fromDate: [fromDate],
      toDate: [toDate],
      costCenterId: [costCenterId],
      branchId: [branchId],
      // clientGroupID: [clientGroupID],
      accTreeCode: [accTreeCode],
      salesManId: [salesManId],
    });
  }

  applyFilter() {
    this.showClearFilters = true;
    this.filters = {
      ...this.filterForm.value,
      toDate: this.helpers.formatDate(this.filterForm.value.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value.fromDate),
    };
    this.getTrialBalance();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.trialBalanceTree = [];
  }

  getTrialBalance(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/ExtraAndPOS_TrailBalance/GetTrailBAlance`,
          this.filters
        )
        .pipe(
          tap(async (res) => {
            if (res?.IsSuccess) {
              this.mainTrialBalance = this.extractChildren(res.Obj.newSortList);
              this.trialBalanceTree = this.transformData(res.Obj.newSortList);
              this.balanceStatus.setValue(res.Obj.Balanced);
              this.totalCredit.setValue(res.Obj.TotalCredit);
              this.totalDebt.setValue(res.Obj.TotalDebit);
              await this.InitTable();
              this.spinner.hide();
            }
          })
        )
    );
  }

  export(): void {
    let data = this.mainTrialBalance.map((obj) => {
      let newObj: any = {
        AccTreeCode: obj.AccTreeCode,
        AccTreeName: obj.AccTreeName,
        balanceDebitBefore: obj.BalanceDebitBefore,
        balanceCreditBefore: obj.BalanceCreditBefore,
        balancePeriodInDebt: obj.Debit,
        balancePeriodInCredit: obj.Credit,
        balance: obj.Balance,
        finalBalanceDebit: obj.FinalBalanceDebit,
        finalBalanceCredit: obj.FinalBalanceCredit,
      };
      return this.helpers.translateObjectKeys(newObj);
    });
    this.helpers.exportToExcel(data, 'ميزان المراجعة');
  }

  extractChildren(inputArray: any[]): any[] {
    let result: any[] = [];
    inputArray.forEach((item) => {
      let newItem = { ...item };
      delete newItem.Children;
      result.push(newItem);
      if (item.Children && item.Children.length > 0) {
        result = result.concat(this.extractChildren(item.Children));
      }
    });
    return result;
  }

  transformData(inputArray: any[], level: number = 0): any[] {
    return inputArray.map((item) => {
      const node: any = {
        data: { ...item },
        level: level,
        expanded: true,
        children: item.Children
          ? this.transformData(item.Children, level + 1)
          : undefined,
      };
      delete node.data.Children;
      return node;
    });
  }

  printPdf(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/ExtraAndPOS_TrailBalance/PrintTrailBAlance`,
          this.filters
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.helpers.getPdfFromBase64(
                res.Obj.LayoutData,
                res.Obj?.DisplayName
              );
            }
          })
        )
    );
  }
}
