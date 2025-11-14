import { Component, inject, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  apiUrl,
  branchesApi,
  generalLookupsApi,
} from '@constants/api.constant';
import { IPagination } from '@models/IPagination.model';
import { NgbModal, NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { NgxSpinnerService } from 'ngx-spinner';
import { firstValueFrom, Subscription, tap } from 'rxjs';
import { AccountTransactionsComponent } from '../account-transactions/account-transactions.component';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { CommonModule } from '@angular/common';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { CustomTableService } from '@services/custom-table.service';
import { ReportOptionsComponent } from '../report-options/report-options.component';

@Component({
  standalone: true,
  imports: [
    ReactiveFormsModule,
    FormsModule,
    TableModule,
    ButtonModule,
    MultiSelectModule,
    TranslateModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    CommonModule,
    InlineSVGModule,
    FormatValuePipe,
  ],
  selector: 'app-ledger-list',
  templateUrl: './ledger-list.component.html',
})
export class LedgerListComponent implements OnInit {
  filters: any = {};
  branches: any[] = [];
  treasuries: any;
  costCenters: any[];
  changedColumns: any;
  showClearFilters: any;
  filterForm: FormGroup;
  ledgerList: any[];
  salesPersons: any;
  allColumns: any[] = [];
  pagination: IPagination;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  tableStorage = 'ledger-list-table';
  defaultStorage = 'ledger-default-selected';
  clientsApi = `${generalLookupsApi}/CustomerByTerm`;
  accountsApi = `${generalLookupsApi}/GetAllAccountsByTrim`;
  defaultSelected: any[] = [
    { field: 'AccTreeCode', header: 'AccTreeCode' },
    { field: 'AccTreeName', header: 'AccTreeName' },
    { field: 'DrPrevious', header: 'drPrevious' },
    { field: 'CrPrevious', header: 'crPrevious' },
    { field: 'PreviousBalance', header: 'previousBalance' },
    { field: 'DrAmount', header: 'DrAmount' },
    { field: 'CrAmount', header: 'CrAmount' },
    { field: 'Balance', header: 'balance' },
  ];
  movementSources = [
    {
      name: 'salesInvoice',
      value: 1,
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      name: 'salesReturn',
      value: 2,
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      name: 'purchasesInvoice',
      value: 3,
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      name: 'purchasesReturn',
      value: 4,
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      name: 'manualRestrictions',
      value: 7,
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      name: 'paymentVouchers',
      value: 15,
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      name: 'receiptVouchers',
      value: 16,
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
  ];

  fb = inject(FormBuilder);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  tableService = inject(CustomTableService);
  translate = inject(TranslateService);
  spinner = inject(NgxSpinnerService);
  offcanvasService = inject(NgbOffcanvas);
  modal = inject(NgbModal);

  async ngOnInit() {
    this.getCostCenters();
    this.getSalesPersons();
    this.getTreasuries();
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
    [this.allColumns, this.changedColumns, this._selectedColumns] =
      await this.tableService.initTableColumns(
        this.ledgerList?.length
          ? this.ledgerList[0]
          : this.defaultSelected.map((col) => col.field),
        this.defaultSelected,
        this.defaultStorage,
        this._selectedColumns
      );
  }

  changeInHideShow(ev: any): void {
    this._selectedColumns = this.tableService.hideShowColumns(
      ev,
      this._selectedColumns,
      this.defaultStorage,
      this.tableStorage
    );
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
        })
      )
    );
  }

  initForm(): void {
    let fromDate;
    let toDate;
    let costCenterId;
    let accTreeId;
    let accTreeCode;
    let clientId;
    let branchId;
    let salesmanId;
    let treasuryId;
    let docTypes;
    let showPreviousBalance;
    this.filterForm = this.fb.group({
      toDate: [toDate],
      branchId: [branchId],
      clientId: [clientId],
      fromDate: [fromDate],
      treasuryId: [treasuryId],
      salesmanId: [salesmanId],
      accTreeCode: [accTreeCode],
      costCenterId: [costCenterId],
      docTypes: [docTypes],
      accTreeId: [accTreeId, [Validators.required]],
      showPreviousBalance: [showPreviousBalance],
    });
  }

  applyFilter() {
    this.showClearFilters = true;
    this.filters = {
      ...this.filterForm.value,
      toDate: this.helpers.formatDate(this.filterForm.value?.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value?.fromDate),
    };
    this.helpers.cleanNullValues(this.filters);
    this.getLedgerList();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.ledgerList = [];
  }

  getCostCenters(): void {
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/ExtraAndPOS_CostCenter/ManagementInfo`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.costCenters = res.Obj.list;
            }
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

  getTreasuries(): void {
    firstValueFrom(
      this.dataService.get(`${apiUrl}/Treasury/GetAllForDropDown`).pipe(
        tap((res) => {
          this.treasuries = res;
        })
      )
    );
  }

  selectAccount(ev: any) {
    this.filterForm.patchValue({ accTreeCode: ev?.AccCode });
  }

  getLedgerList(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService.post(`${apiUrl}/Ldger/AccBalance`, this.filters).pipe(
        tap(async (res) => {
          if (res?.IsSuccess) {
            this.ledgerList = res.Obj.balanceGls;
            await this.InitTable();
            this.spinner.hide();
          }
        })
      )
    );
  }

  showAccountTransactions(): void {
    const offCanvasRef = this.offcanvasService.open(
      AccountTransactionsComponent,
      {
        position: this.translate.currentLang == 'ar' ? 'start' : 'end',
        scroll: true,
        panelClass: 'w-100 w-md-75',
        animation: true,
      }
    );
    offCanvasRef.componentInstance.filters = this.filters;
  }

  export(): void {
    let data = this.ledgerList.map((obj) => {
      let newObj: any = {
        AccTreeCode: obj.AccTreeCode,
        AccTreeName: obj.AccTreeName,
        drPrevious: obj.DrPrevious,
        crPrevious: obj.CrPrevious,
        previousBalance: obj.PreviousBalance,
        CrAmount: obj.CrAmount,
        DrAmount: obj.DrAmount,
        balance: obj.Balance,
      };
      return this.helpers.translateObjectKeys(newObj);
    });
    this.helpers.exportToExcel(data, 'دفتر الاستاذ');
  }

  printPdf(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPos_AccountsReportNew/PrintLedgerReport`,
          this.filters
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.helpers.getPdfFromBase64(
                res.Obj.LayoutData,
                res.Obj.DisplayName
              );
              this.spinner.hide();
            }
          })
        )
    );
  }

  openOtherOptions(): void {
    const modalRef = this.modal.open(ReportOptionsComponent, {
      windowClass: 'lg',
    });
    modalRef.componentInstance.form = this.filterForm;
    modalRef.result.then((res) => {
      if (res) {
        this.filters = {
          ...this.filters,
          ...res,
        };
      }
    });
  }
}
