import {
  FormGroup,
  FormsModule,
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { RouterModule } from '@angular/router';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { DataService } from '@services/data.service';
import { MultiSelectModule } from 'primeng/multiselect';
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
import { ToastService } from '@services/toast-service';
import { Toast } from '@enums/toast.enum';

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
  selector: 'app-driver-invoices-report',
  templateUrl: './driver-invoices-report.component.html',
})
export class DriverInvoicesReportComponent implements OnInit {
  filters: any;
  branches: any;
  showClearFilters: boolean = false;
  filterForm: FormGroup;
  allColumns: any[] = [];
  pagination: any = {};
  subs: Subscription[] = [];
  drivers: any[] = [];
  driverInvoices: any[] = [];
  totals: any;

  _selectedColumns: any[] = [];
  tableStorage = 'driver-invoices-report-table';
  defaultStorage = 'driver-invoices-report-default-selected';
  defaultSelected: any[] = [
    { field: 'DriverName', header: 'driverName' },
    { field: 'DocNo', header: 'invoiceNo' },
    { field: 'ClientName', header: 'clientName' },
    { field: 'ClientAddress', header: 'clientAddress' },
    { field: 'Cash', header: 'cash' },
    { field: 'Debt', header: 'debt' },
    { field: 'Visa', header: 'visa' },
    { field: 'TotalInvoiceAfterVat', header: 'totalPrice' },
  ];

  fb = inject(FormBuilder);
  datePipe = inject(DatePipe);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  tableService = inject(CustomTableService);
  translate = inject(TranslateService);
  loadingService = inject(LoadingService);
  spinner = inject(NgxSpinnerService);
  toast = inject(ToastService);

  async ngOnInit() {
    this.getDrivers();
    this.initForm();
    await this.initTable();
  }

  async initTable() {
    await this.initTableColumns();
    this.subs.push(
      this.translate.onLangChange.subscribe(async () => {
        await this.initTableColumns();
      })
    );
  }

  async initTableColumns() {
    [this.allColumns, , this._selectedColumns] =
      await this.tableService.initTableColumns(
        this.driverInvoices?.length
          ? this.driverInvoices[0]
          : this.defaultSelected.map((col) => col.field),
        this.defaultSelected,
        this.defaultStorage,
        this._selectedColumns
      );
  }

  getDrivers(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService.get(`${apiUrl}/XtraAndPOS_Driver/GetDriverService`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.drivers = res.Obj.drivers;
            this.loadingService.stop();
          }
        })
      )
    );
  }

  initForm(): void {
    this.filterForm = this.fb.group({
      driverId: [null, Validators.required],
    });
  }

  applyFilter() {
    if (this.filterForm.invalid) {
      this.filterForm.markAllAsTouched();
      this.toast.show('driverRequired', { classname: Toast.error });
      return;
    }

    this.showClearFilters = true;
    this.filters = this.filterForm.get('driverId')?.value;
    this.helpers.cleanNullValues(this.filters);
    this.getDriverInvoices();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.driverInvoices = [];
  }

  getDriverInvoices(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPOS_Driver/GetInvoicesByDriverService?id=${this.filters}`)
        .pipe(
          tap(async (res) => {
            if (res?.IsSuccess) {
              this.driverInvoices = res.Obj.Invoices || [];
              this.totals = res.Obj.Totals;
              this.loadingService.stop();
              await this.initTable();
            }else{
              this.driverInvoices =  [];
            }
          })
        )
    );
  }

  // Updates TotalInvoiceAfterVat as the sum of Cash, Debt, and Visa
  updateTotal(index: number): void {
    const item = this.driverInvoices[index];
    const cash = Number(item.Cash) || 0;
    const debt = Number(item.Debt) || 0;
    const visa = Number(item.Visa) || 0;
    item.TotalInvoiceAfterVat = (cash + debt + visa).toFixed(2);
  }

  updateInvoice(item: any): void {
    this.loadingService.start();
    const cash = Number(item.Cash) || 0;
    const debt = Number(item.Debt) || 0;
    const visa = Number(item.Visa) || 0;

    const payload = {
      InvoiceId: item.InvoiceId,
      Cash: cash,
      Debt: debt,
      Visa: visa,
    };

    firstValueFrom(
      this.dataService
        .post(`${apiUrl}/XtraAndPOS_Driver/UpdateDriversInvoicesService`, payload)
        .pipe(
          tap((res) => {
            this.loadingService.stop();
            if (res?.IsSuccess) {
              this.toast.show('invoiceUpdatedSuccessfully', { classname: Toast.success });
              this.getDriverInvoices(); // Refresh data to reflect updates
            } else {
              this.toast.show('updateFailed', { classname: Toast.error });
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
      hour12: true,
    };

    const formattedDate = new Date().toLocaleDateString('en-US', options);
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    let htmlContent = `
      <html>
      <head>
        <title>${this.translate.instant('driverInvoicesReport')}</title>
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
            font-size: 14px;
            color: #333;
            text-align: center;
            border-top: 1px solid #e0e0e0;
            padding-top: 15px;
          }
          .totals-footer {
            margin-top: 20px;
            font-size: 16px;
            font-weight: 600;
            text-align: right;
            padding: 10px;
            background-color: #f8f9fa;
            border: 1px solid #e0e0e0;
            border-radius: 8px;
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
            .footer, .totals-footer {
              border-top: none;
            }
          }
        </style>
      </head>
      <body>
        <div class="container">
          <h2>${this.translate.instant('driverInvoicesReport')}</h2>
          <table>
            <thead>
              <tr>
                ${this.defaultSelected
                  .map((col) => `<th>${this.translate.instant(col.header)}</th>`)
                  .join('')}
              </tr>
            </thead>
            <tbody>
              ${this.driverInvoices
                .map(
                  (row) => `
                <tr>
                  ${this.defaultSelected
                    .map(
                      (col) =>
                        `<td>${
                          col.field === 'TotalInvoiceAfterVat'
                            ? (row[col.field] ? Number(row[col.field]).toFixed(2) : '-')
                            : (row[col.field] ? row[col.field] : '-')
                        }</td>`
                    )
                    .join('')}
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
          <div class="totals-footer">
            <div>Total Cash: ${this.totals?.TotalCash ? Number(this.totals.TotalCash).toFixed(2) : '0.00'}</div>
            <div>Total Debt: ${this.totals?.TotalDebt ? Number(this.totals.TotalDebt).toFixed(2) : '0.00'}</div>
            <div>Total Visa: ${this.totals?.TotalVisa ? Number(this.totals.TotalVisa).toFixed(2) : '0.00'}</div>
          </div>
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

  exportToExcel(): void {
    this.loadingService.start();
    const data = this.driverInvoices.map((obj) => {
      let newObj: any = {
        DriverName: obj.DriverName,
        DocNo: obj.DocNo,
        ClientName: obj.ClientName,
        ClientAddress: obj.ClientAddress || '-',
        Cash: obj.Cash,
        Debt: obj.Debt,
        Visa: obj.Visa,
        TotalInvoiceAfterVat: obj.TotalInvoiceAfterVat,
      };
      return this.helpers.translateObjectKeys(newObj);
    });

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1');
    const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const exportedFile: Blob = new Blob([excelBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    FileSaver.saveAs(exportedFile, 'Driver_Invoices_Report.xlsx');
    this.loadingService.stop();
  }
}