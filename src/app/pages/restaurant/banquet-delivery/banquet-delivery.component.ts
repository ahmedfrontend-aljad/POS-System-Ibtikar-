import { Component, OnInit, inject } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { RouterModule } from '@angular/router';
import { NgbModal, NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { NgxSpinnerService } from 'ngx-spinner';
import { apiUrl, generalLookupsApi } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { firstValueFrom } from 'rxjs';
import { tap } from 'rxjs/operators';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { AssignDriverDrawerComponent } from '../assign-driver-drawer/assign-driver-drawer.component';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';

@Component({
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    TranslateModule,
    NgbPaginationModule,
    EbtikarSelectComponent,
    SubmitButtonComponent,
  ],
  providers: [DatePipe],
  selector: 'app-banquet-delivery',
  templateUrl: './banquet-delivery.component.html',
})
export class BanquetDeliveryComponent implements OnInit {
  invoices: any[] = [];
  drivers: any[] = [];

  dataService = inject(DataService);
  toast = inject(ToastService);
  helpers = inject(HelpersService);
  spinner = inject(NgxSpinnerService);
  translate = inject(TranslateService);
  loadingService = inject(LoadingService);
  modal = inject(NgbModal);
  datePipe = inject(DatePipe);

  ngOnInit(): void {
    this.getBanquetInvoices();
    this.getDrivers();
  }

  getDrivers(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPOS_Driver/GetDriverService`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.drivers = res.Obj?.drivers?.map((driver: any) => ({
                Id: driver.Id,
                NameAr: driver.NameAr,
              }));
            }
          }),
          tap(() => this.spinner.hide())
        )
    );
  }

  getBanquetInvoices(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPos_StoreInvoices/GetBanquetInvoices`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.invoices = res.Obj || [];
            }
          }),
          tap(() => this.spinner.hide())
        )
    );
  }

  GetDriverName(id: number): string {
    if (!id || !Array.isArray(this.drivers) || this.drivers.length === 0) return '-';
    const driver = this.drivers.find((r) => r.Id === id);
    return driver?.NameAr ?? '-';
  }

  openAssignDriverDrawer(invoice: any): void {
    const modalRef = this.modal.open(AssignDriverDrawerComponent, {
      scrollable: true,
      size: 'lg',
    });
    modalRef.componentInstance.invoice = invoice;
    modalRef.result.then((result) => {
      if (result) {
        this.getBanquetInvoices();
      }
    });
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

    const defaultSelected = [
      { field: 'DocNo', header: 'invoiceNo' },
      { field: 'ClientName', header: 'clientName' },
      { field: 'BanquetDate', header: 'banquetDate' },
      { field: 'TotalInvoiceAfterVat', header: 'totalPrice' },
      { field: 'DriverName', header: 'driverName' },
    ];

    let htmlContent = `
      <html>
      <head>
        <title>${this.translate.instant('banquetDelivery')}</title>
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
          <h2>${this.translate.instant('banquetDelivery')}</h2>
          <table>
            <thead>
              <tr>
                ${defaultSelected
                  .map((col) => `<th>${this.translate.instant(col.header)}</th>`)
                  .join('')}
              </tr>
            </thead>
            <tbody>
              ${this.invoices
                .map(
                  (row) => `
                <tr>
                  ${defaultSelected
                    .map(
                      (col) =>
                        `<td>${
                          col.field === 'TotalInvoiceAfterVat'
                            ? (row[col.field] ? Number(row[col.field]).toFixed(2) : '-')
                            : col.field === 'BanquetDate'
                            ? (row[col.field] ? this.datePipe.transform(row[col.field], 'short') : '-')
                            : col.field === 'DriverName'
                            ? (this.GetDriverName(row['DriverId']) || '-')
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
    const data = this.invoices.map((obj) => {
      let newObj: any = {
        DocNo: obj.DocNo || '-',
        ClientName: obj.ClientName || '-',
        BanquetDate: this.datePipe.transform(obj.BanquetDate, 'short') || '-',
        TotalInvoiceAfterVat: obj.TotalInvoiceAfterVat ? Number(obj.TotalInvoiceAfterVat).toFixed(2) : '-',
        DriverName: this.GetDriverName(obj.DriverId) || '-',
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
    FileSaver.saveAs(exportedFile, 'Banquet_Delivery_Report.xlsx');
    this.loadingService.stop();
  }

  pageChange(page: number): void {
    this.getBanquetInvoices();
  }
}