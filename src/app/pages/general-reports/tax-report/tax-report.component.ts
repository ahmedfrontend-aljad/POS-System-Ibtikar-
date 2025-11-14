import {
  FormGroup,
  FormsModule,
  FormBuilder,
  FormControl,
  ReactiveFormsModule,
} from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { RouterModule } from '@angular/router';
import { apiUrl } from '@constants/api.constant';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { DataService } from '@services/data.service';
import { TableService } from '@services/table.service';
import { MultiSelectModule } from 'primeng/multiselect';
import { firstValueFrom, Subscription, tap } from 'rxjs';
import { CommonModule, DatePipe } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { LoadingService } from '@services/loading.service';
import { HelpersService } from '@services/helpers.service';
import { NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';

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
    NgbPaginationModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
  ],
  providers: [DatePipe],
  selector: 'app-tax-report',
  templateUrl: './tax-report.component.html',
})
export class TaxReportComponent implements OnInit {
  pageNo = 1;
  filters: any;
  changedColumns: any;
  taxList: any[] = [];
  showClearFilters: any;
  filterForm: FormGroup;
  allColumns: any[] = [];
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  totalDebt = new FormControl(0);
  totalCredit = new FormControl(0);
  totalTaxAmount = new FormControl(0);
  tableStorage = 'tax-report-table';
  defaultStorage = 'tax-report-default-selected';
  defaultSelected: any[] = [
    { field: 'CreatedDate', header: 'CreatedDate' },
    { field: 'DocNo', header: 'DocNo' },
    { field: 'DocName', header: 'DocName' },
    { field: 'Debit', header: 'DrAmount' },
    { field: 'Credit', header: 'CrAmount' },
  ];
  taxTypeList = [
    {
      name: 'all',
      value: 0,
    },
    {
      name: 'saleTax',
      value: 1,
    },
    {
      name: 'saleReturnTax',
      value: 2,
    },
    {
      name: 'buyTax',
      value: 3,
    },
    {
      name: 'buyReturnTax',
      value: 4,
    },
    {
      name: 'spendTax',
      value: 5,
    },
    {
      name: 'GlTax',
      value: 6,
    },
  ];

  fb = inject(FormBuilder);
  datePipe = inject(DatePipe);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  tableService = inject(TableService);
  translate = inject(TranslateService);
  loadingService = inject(LoadingService);

  async ngOnInit() {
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
      this.taxList?.length
        ? this.taxList[0]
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
    let taxType;
    this.filterForm = this.fb.group({
      fromDate: [fromDate],
      toDate: [toDate],
      taxType: [taxType],
    });
  }

  applyFilter(): void {
    this.showClearFilters = true;
    this.filters = {
      ...this.filterForm.value,
      toDate: this.helpers.formatDate(this.filterForm.value.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value.fromDate),
    };
    this.getTaxList();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
  }

  getTaxList(): void {
    this.loadingService.start();
    this.helpers.cleanNullValues(this.filters);
    firstValueFrom(
      this.dataService
        .post(`${apiUrl}/XtraAndPos_AccountsReportNew/TaxReport`, this.filters)
        .pipe(
          tap(async (res) => {
            if (res?.IsSuccess) {
              this.totalCredit.setValue(res.Obj.Credit);
              this.totalDebt.setValue(res.Obj.Debit);
              this.totalTaxAmount.setValue(res.Obj.Total);
              this.taxList = res.Obj.list;
              await this.InitTable();
              this.loadingService.stop();
            }
          })
        )
    );
  }

  export(): void {
    let data = this.taxList.map((obj: any) => {
      let newObj: any = {
        CreatedDate: this.datePipe.transform(obj.CreatedDate, 'dd/MM/yyyy')!,
        DocNo: obj.DocNo,
        DocName: obj?.DocName,
        DrAmount: obj?.Debit,
        CrAmount: obj?.Credit,
      };
      return this.helpers.translateObjectKeys(newObj);
    });
    this.helpers.exportToExcel(data, 'تقارير الضريبة');
  }

  printPdf(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPos_AccountsReportNew/PrintTaxReport`,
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

  page(ev: any): void {
    this.pageNo = ev;
  }
}
