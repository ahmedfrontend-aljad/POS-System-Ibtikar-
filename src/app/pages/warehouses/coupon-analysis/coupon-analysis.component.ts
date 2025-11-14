import {
  FormGroup,
  FormsModule,
  FormBuilder,
  ReactiveFormsModule,
} from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { RouterModule } from '@angular/router';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { DataService } from '@services/data.service';
import { MultiSelectModule } from 'primeng/multiselect';
import { IPagination } from '@models/IPagination.model';
import { CommonModule, DatePipe } from '@angular/common';
import { Subscription, firstValueFrom, tap } from 'rxjs';
import { Component, OnInit, inject } from '@angular/core';
import { HelpersService } from '@services/helpers.service';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import {
  apiUrl,
  branchesApi,
  generalLookupsApi,
} from '@constants/api.constant';
import { CustomTableService } from '@services/custom-table.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { NgxSpinnerService } from 'ngx-spinner';
import { LoadingService } from '@services/loading.service';
import { MessageService } from 'primeng/api'; // Import PrimeNG MessageService
import { ToastModule } from 'primeng/toast'; // Import PrimeNG ToastModule
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';

@Component({
  standalone: true,
  imports: [
    FormsModule,
    TableModule,
    CommonModule,
    RouterModule,
    ButtonModule,
    InlineSVGModule,
    TranslateModule,
    FormatValuePipe,
    MultiSelectModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    ToastModule, // Add ToastModule
  ],
  providers: [DatePipe, MessageService], // Add MessageService
  selector: 'app-coupon-analysis',
  templateUrl: './coupon-analysis.component.html',
})
export class CouponAnalysisComponent implements OnInit {
  filters: any;
  branches: any;
  clientGroups: any[];
  changedColumns: any;
  showClearFilters: any;
  filterForm: FormGroup;
  allColumns: any[] = [];
  pagination: IPagination;
  subs: Subscription[] = [];
  salesPersons: any[];
  items: any[];
  totals: any = {};

  _selectedColumns: any[] = [];
  couponAnalysisData: any[];
  clientsApi = `${generalLookupsApi}/CustomerByTerm`;
  itemsApi = `${generalLookupsApi}/GetAllItemsByTrim`;
  tableStorage = 'coupon-analysis-table';
  defaultStorage = 'coupon-analysis-default-selected';
  defaultSelected: any[] = [
    { field: 'SpendOrderId', header: 'SpendOrderId' },
    { field: 'InvoiceDate', header: 'InvoiceDate' },
    { field: 'ItemName', header: 'ItemName' },
    { field: 'OriginalQuantity', header: 'OriginalQuantity' },
    { field: 'SpentQuantity', header: 'SpentQuantity' },
    { field: 'RemainingQuantity', header: 'RemainingQuantity' },
    { field: 'SpendDate', header: 'SpendDate' },
    { field: 'SalesManId', header: 'SalesManId' },
    { field: 'SalesManName', header: 'SalesManName' },
    { field: 'SpentPercentage', header: 'SpentPercentage' },
  ];

  fb = inject(FormBuilder);
  datePipe = inject(DatePipe);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  tableService = inject(CustomTableService);
  translate = inject(TranslateService);
  loadingService = inject(LoadingService);
  spinner = inject(NgxSpinnerService);
  messageService = inject(MessageService); // Inject MessageService

  async ngOnInit() {
    this.getClientGroup();
    this.getBranches();
    this.getSalesPersons();
    this.getItems();
    this.initForm();
    this.setupValueChanges();
    await this.initTable();
  }

  setupValueChanges() {
    this.filterForm.get('salesManId')!.valueChanges.subscribe(val => {
      if (val) {
        this.filterForm.patchValue({ clientId: 0, groupId: 0 }, { emitEvent: false });
      }
    });

    this.filterForm.get('clientId')!.valueChanges.subscribe(val => {
      if (val) {
        this.filterForm.patchValue({ salesManId: 0, groupId: 0 }, { emitEvent: false });
      }
    });

    this.filterForm.get('groupId')!.valueChanges.subscribe(val => {
      if (val) {
        this.filterForm.patchValue({ clientId: 0, salesManId: 0 }, { emitEvent: false });
      }
    });
  }

  async initTable() {
    await this.initTableColumns();
    this.subs.push(
      this.translate.onLangChange.subscribe(async () => {
        await this.initTableColumns();
      })
    );
  }

  getSalesPersons(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService.get(`${generalLookupsApi}/GetSalesPersons`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.salesPersons = res.Obj;
            this.loadingService.stop();
          }
        })
      )
    );
  }

  getItems(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService.get(`${this.itemsApi}`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.items = res.Obj;
            this.loadingService.stop();
          }
        })
      )
    );
  }

  async initTableColumns() {
    [this.allColumns, this.changedColumns, this._selectedColumns] =
      await this.tableService.initTableColumns(
        this.couponAnalysisData?.length
          ? this.couponAnalysisData[0]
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
    let toDate;
    let fromDate;
    let clientId = 0;
    let groupId = 0;
    let branchId;
    let salesManId = 0;
    let itemId = 0;
    this.filterForm = this.fb.group({
      toDate: [toDate],
      fromDate: [fromDate],
      clientId: [clientId],
      groupId: [groupId],
      branchId: [branchId],
      salesManId: [salesManId],
      itemId: [itemId],
    });
  }

  applyFilter() {
    this.showClearFilters = true;
    this.filters = {
      ...this.filterForm.value,
      toDate: this.helpers.formatDate(this.filterForm.value.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value.fromDate),
    };
    this.helpers.cleanNullValues(this.filters);
    this.getCouponAnalysis();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.couponAnalysisData = [];
    this.totals = {};
  }

  getCouponAnalysis(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/ExtraAndPOS_Gl/CouponAnalysisReport`,
          this.filters
        )
        .pipe(
          tap(async (res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.couponAnalysisData = res.Obj;
              this.totals = res.Obj.totals;
              await this.initTable();
            } else {
              this.loadingService.stop();
              this.messageService.add({
                severity: 'error',
                summary: this.translate.instant('error'),
                detail: this.translate.instant(res.Message)
              });
            }
          })
        )
    );
  }

  openPrintPreview(): void {
    const options: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    };

    const formattedDate = new Date().toLocaleDateString('en-US', options);
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    // الأعمدة المختارة اللي المستخدم ظاهرها
    const visibleCols = this._selectedColumns.length
      ? this._selectedColumns
      : this.defaultSelected;

    let htmlContent = `
      <html>
      <head>
        <title>${this.translate.instant("couponAnalysis")}</title>
        <style>
          body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            margin: 0;
            padding: 20px;
            background-color: #f9fafb;
            color: #333;
          }
          .container {
            background: #ffffff;
            padding: 30px;
            border-radius: 12px;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            max-width: max-content;
            margin: 0 auto;
          }
          h2 {
            color: #1a73e8;
            font-size: 24px;
            font-weight: 600;
            margin-bottom: 20px;
            text-align: center;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 20px;
            background-color: #fff;
            border-radius: 8px;
            overflow: hidden;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
          }
          th, td {
            padding: 14px;
            text-align: center;
            border: 1px solid #e0e0e0;
          }
          th {
            background-color: #1a73e8;
            color: #fff;
            font-weight: 600;
            text-transform: uppercase;
            font-size: 14px;
          }
          tr:nth-child(even) {
            background-color: #f8f9fa;
          }
          tr:hover {
            background-color: #f1f3f4;
          }
          .footer {
            margin-top: 30px;
            font-size: 12px;
            color: #666;
            text-align: center;
            border-top: 1px solid #e0e0e0;
            padding-top: 15px;
          }
          .total-row {
            background-color: #e8f0fe;
            font-weight: bold;
          }
          @media print {
            body { background-color: #fff; padding: 0; }
            .container { box-shadow: none; border-radius: 0; padding: 10px; }
            table { box-shadow: none; }
            .footer { border-top: none; }
          }
        </style>
      </head>
      <body>
        <div class="container">
          <h2>${this.translate.instant("couponAnalysis")}</h2>
          <table>
            <thead>
              <tr>
                ${visibleCols.map(col => `<th>${this.translate.instant(col.header)}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${this.couponAnalysisData.map(row => `
                <tr>
                  ${visibleCols.map(col => {
                    let value = row[col.field];
                    if (col.field === 'InvoiceDate' || col.field === 'SpendDate') {
                      value = value ? this.datePipe.transform(value, 'short') : '-';
                    } else if (col.field === 'SpentPercentage') {
                      value = value ? value.toFixed(2) + '%' : '-';
                    } else {
                      value = value ?? '-';
                    }
                    return `<td>${value}</td>`;
                  }).join('')}
                </tr>
              `).join('')}

            </tbody>
          </table>
          <div class="footer">
            Printed on: ${formattedDate}
          </div>
        </div>
        <script>window.onload = function(){ window.print(); }</script>
      </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(htmlContent);
    printWindow.document.close();
  }


  getClientGroup(): void {
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/ExtraAndPOS_Gl/AccountStatementInfo`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.clientGroups = res.Obj.clientGroupss;
            }
          })
        )
    );
  }

  exportToExcel(): void {
    this.loadingService.start();

    const visibleCols = this._selectedColumns.length
      ? this._selectedColumns
      : this.defaultSelected;

    const data = this.couponAnalysisData.map(row => {
      const newObj: any = {};
      visibleCols.forEach(col => {
        let value = row[col.field];
        if (col.field === 'InvoiceDate' || col.field === 'SpendDate') {
          value = value ? this.datePipe.transform(value, 'short') : '-';
        } else if (col.field === 'SpentPercentage') {
          value = value ? value.toFixed(2) + '%' : '-';
        } else {
          value = value ?? '-';
        }
        newObj[this.translate.instant(col.header)] = value;
      });
      return newObj;
    });

    // Add totals row
    const totalsRow: any = {};
    visibleCols.forEach(col => {
      if (col.field === 'OriginalQuantity') totalsRow[this.translate.instant(col.header)] = this.totals.OriginalQuantity ?? '-';
      else if (col.field === 'SpentQuantity') totalsRow[this.translate.instant(col.header)] = this.totals.SpentQuantity ?? '-';
      else if (col.field === 'RemainingQuantity') totalsRow[this.translate.instant(col.header)] = this.totals.RemainingQuantity ?? '-';
      else if (col.field === 'SpentPercentage') totalsRow[this.translate.instant(col.header)] = this.totals.SpentPercentage ? this.totals.SpentPercentage.toFixed(2) + '%' : '-';
      else totalsRow[this.translate.instant(col.header)] = '-';
    });
    data.push(totalsRow);

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1');
    const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const exportedFile: Blob = new Blob([excelBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    FileSaver.saveAs(exportedFile, 'Coupon_Analysis.xlsx');

    this.loadingService.stop();
  }

}