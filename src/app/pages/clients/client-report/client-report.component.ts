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
  ],
  providers: [DatePipe],
  selector: 'app-client-report',
  templateUrl: './client-report.component.html',
})
export class ClientReportComponent implements OnInit {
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
  totals: any = {}; // Store column totals, mainly for balance

  _selectedColumns: any[] = [];
  clientReport: any[];
  clientsApi = `${generalLookupsApi}/CustomerByTerm`;
  tableStorage = 'client-report-list-table';
  defaultStorage = 'client-report-default-selected';
  defaultSelected: any[] = [
    { field: 'ClientName', header: 'ClientName' },
    { field: 'Balance', header: 'Balance' },
    { field: 'SalesManName', header: 'SalesManName' },
    { field: 'Phone', header: 'Phone' },
    { field: 'LastPayment', header: 'LastPayment' },
    { field: 'LastPaymentDate', header: 'LastPaymentDate' },
    { field: 'LastReturn', header: 'LastReturn' },
    { field: 'LastReturnDate', header: 'LastReturnDate' },
  ];
  paymentTypes = [
    { name: 'cash', value: 2 },
    { name: 'debt', value: 1 },
    { name: 'both', value: 3 },
  ];

  fb = inject(FormBuilder);
  datePipe = inject(DatePipe);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  tableService = inject(CustomTableService);
  translate = inject(TranslateService);
  loadingService = inject(LoadingService);
  spinner = inject(NgxSpinnerService);

  async ngOnInit() {
    this.getClientGroup();
    this.getBranches();
    this.getSalesPersons();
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

  async initTableColumns() {
    [this.allColumns, this.changedColumns, this._selectedColumns] =
      await this.tableService.initTableColumns(
        this.clientReport?.length
          ? this.clientReport[0]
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
    let payment;
    let fromDate;
    let clientId = 0;
    let groupId = 0;
    let branchId;
    let salesManId = 0;
    this.filterForm = this.fb.group({
      toDate: [toDate],
      payment: [payment],
      clientId: [clientId],
      fromDate: [fromDate],
      groupId: [groupId],
      branchId: [branchId],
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
    this.helpers.cleanNullValues(this.filters);
    this.getClientReport();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.clientReport = [];
    this.totals = {}; // Reset totals
  }

  getClientReport(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/ExtraAndPOS_Gl/ClientReport`,
          this.filters
        )
        .pipe(
          tap(async (res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.clientReport = res.Obj.data;
              this.totals = res.Obj.totals; // Store totals, e.g., for Balance
              await this.initTable();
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
    const formattedTime = new Date().toLocaleTimeString('en-US', options);
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    let htmlContent = `
      <html>
      <head>
        <title>${this.translate.instant("clientReport")}</title>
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
          .logo {
            width: 120px;
            display: block;
            margin: 0 auto 20px;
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
            body {
              background-color: #fff;
              padding: 0;
            }
            .container {
              box-shadow: none;
              border-radius: 0;
              padding: 10px;
            }
            table {
              box-shadow: none;
            }
            .footer {
              border-top: none;
            }
          }
        </style>
      </head>
      <body>
        <div class="container">
          <h2>${this.translate.instant("clientReport")}</h2>
          <table>
            <thead>
              <tr>
                ${this.defaultSelected.map(col => `<th>${this.translate.instant(col.header)}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${this.clientReport.map(row => `
                <tr>
                  ${this.defaultSelected.map(col => `<td>${row[col.field] ? (col.field.includes('Date') ? this.datePipe.transform(row[col.field], 'shortDate') : (col.field.includes('Payment') || col.field.includes('Return') || col.field === 'Balance' ? row[col.field].toFixed(2) : row[col.field])) : '-'}</td>`).join('')}
                </tr>
              `).join('')}
              <tr class="total-row">
                <td>${this.translate.instant('total')}</td>
                <td>${this.totals.Balance ? (this.totals.Balance).toFixed(2) : '-'}</td>
                <td colspan="6"></td>
              </tr>
            </tbody>
          </table>
          <div class="footer">
            Printed on: ${formattedDate}
          </div>
        </div>
        <script>
          window.onload = function() {
            window.print();
          }
        </script>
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
    const data = this.clientReport.map((obj) => {
      let newObj: any = {
        ClientName: obj.ClientName,
        Balance: obj.Balance,
        SalesManName: obj.SalesManName,
        Phone: obj.Phone,
        LastPayment: obj.LastPayment,
        LastPaymentDate: this.datePipe.transform(obj.LastPaymentDate, 'shortDate'),
        LastReturn: obj.LastReturn,
        LastReturnDate: this.datePipe.transform(obj.LastReturnDate, 'shortDate'),
      };
      return this.helpers.translateObjectKeys(newObj);
    });

    // Add totals row
    const totalsRow = this.helpers.translateObjectKeys({
      ClientName: this.translate.instant('total'),
      Balance: this.totals.Balance,
      SalesManName: '',
      Phone: '',
      LastPayment: '',
      LastPaymentDate: '',
      LastReturn: '',
      LastReturnDate: '',
    });
    data.push(totalsRow);

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1');
    const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const exportedFile: Blob = new Blob([excelBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    FileSaver.saveAs(exportedFile, 'Client_Report.xlsx');
    this.loadingService.stop();
  }
}
