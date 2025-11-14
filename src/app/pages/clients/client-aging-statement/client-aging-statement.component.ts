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
  selector: 'app-client-aging-statement',
  templateUrl: './client-aging-statement.component.html',
})
export class ClientAgingStatementComponent implements OnInit {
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
  totals: any = {}; // Store column totals

  _selectedColumns: any[] = [];
  customerAccountStatement: any[];
  clientsApi = `${generalLookupsApi}/CustomerByTerm`;
  tableStorage = 'customer-account-statement-list-table';
  defaultStorage = 'customer-account-statement-default-selected';
  defaultSelected: any[] = [
    { field: 'ClientName', header: 'ClientName' },
    { field: 'TotalDebit', header: 'TotalDebit' },
    { field: 'TotalCredit', header: 'TotalCredit' },
    { field: 'TotalReturns', header: 'TotalReturns' },
    { field: 'TotalPayments', header: 'TotalPayments' },
    { field: 'RemainingBalance', header: 'RemainingBalance' },
    { field: 'Age_0_30', header: 'Age_0_30' },
    { field: 'Age_31_60', header: 'Age_31_60' },
    { field: 'Age_61_90', header: 'Age_61_90' },
    { field: 'Age_90_Plus', header: 'Age_90_Plus' },
  ];
  paymentTypes = [
    { name: 'cash', value: 2 },
    { name: 'debt', value: 1 },
    { name: 'both', value: 3 },
  ];
  invoicesRoutes = [
    {
      docType: 1,
      route: '/sales-invoice',
    },
    {
      docType: 20,
      route: '/sales-invoice',
    },
    {
      docType: 2,
      route: '/sales-return',
    },
    {
      docType: 22,
      route: '/received-cheques',
    },
    {
      docType: 23,
      route: '/exchange-cheques',
    },
    {
      docType: 24,
      route: '/rent-units',
    },
    {
      docType: 7,
      route: '/manual-restrictions',
    },
    {
      docType: 16,
      route: '/receipt-vouchers',
    },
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
        this.customerAccountStatement?.length
          ? this.customerAccountStatement[0]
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
    this.getCustomerAccountStatement();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.customerAccountStatement = [];
    this.totals = {}; // Reset totals
  }

  getCustomerAccountStatement(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/ExtraAndPOS_Gl/ClientAgingReport`,
          this.filters
        )
        .pipe(
          tap(async (res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.customerAccountStatement = res.Obj.data;
              this.totals = res.Obj.totals; // Store totals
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
        <title>${this.translate.instant("customersAgingStatement")}</title>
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
          <h2>${this.translate.instant("customersAgingStatement")}</h2>
          <table>
            <thead>
              <tr>
                ${this.defaultSelected.map(col => `<th>${this.translate.instant(col.header)}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${this.customerAccountStatement.map(row => `
                <tr>
                  ${this.defaultSelected.map(col => `<td>${row[col.field] ?? '-'}</td>`).join('')}
                </tr>
              `).join('')}
              <tr class="total-row">
                <td>${this.translate.instant('total')}</td>
                ${this.defaultSelected.slice(1).map(col => `<td>${this.totals[col.field] ? (this.totals[col.field]).toFixed(2) : '-'}</td>`).join('')}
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
    const data = this.customerAccountStatement.map((obj) => {
      let newObj: any = {
        ClientName: obj.ClientName,
        TotalDebit: obj.TotalDebit,
        TotalCredit: obj.TotalCredit,
        TotalReturns: obj.TotalReturns,
        TotalPayments: obj.TotalPayments,
        RemainingBalance: obj.RemainingBalance,
        Age_0_30: obj.Age_0_30,
        Age_31_60: obj.Age_31_60,
        Age_61_90: obj.Age_61_90,
        Age_90_Plus: obj.Age_90_Plus,
      };
      return this.helpers.translateObjectKeys(newObj);
    });

    // Add totals row
    const totalsRow = this.helpers.translateObjectKeys({
      ClientName: this.translate.instant('total'),
      TotalDebit: this.totals.TotalDebit,
      TotalCredit: this.totals.TotalCredit,
      TotalReturns: this.totals.TotalReturns,
      TotalPayments: this.totals.TotalPayments,
      RemainingBalance: this.totals.RemainingBalance,
      Age_0_30: this.totals.Age_0_30,
      Age_31_60: this.totals.Age_31_60,
      Age_61_90: this.totals.Age_61_90,
      Age_90_Plus: this.totals.Age_90_Plus,
    });
    data.push(totalsRow);

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1');
    const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const exportedFile: Blob = new Blob([excelBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    FileSaver.saveAs(exportedFile, 'Client_Aging_Statement.xlsx');
    this.loadingService.stop();
  }

  getRoute(docType: number): any {
    return this.invoicesRoutes.find((doc) => doc.docType == docType)?.route;
  }
}