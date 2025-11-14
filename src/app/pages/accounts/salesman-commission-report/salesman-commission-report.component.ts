import { Component, OnInit, inject } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { firstValueFrom, tap } from 'rxjs';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { Toast } from '@enums/toast.enum';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { LoadingService } from '@services/loading.service';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { apiUrl, generalLookupsApi } from '@constants/api.constant';

@Component({
  standalone: true,
  imports: [
    ReactiveFormsModule,
    TranslateModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    SubmitButtonComponent,
    TableModule,
    ButtonModule,
  ],
  selector: 'app-salesman-commission-report',
  templateUrl: './salesman-commission-report.component.html',
})
export class SalesmanCommissionReportComponent implements OnInit {
  salesmen: any[] = [];
  commissionReport: any = { Transactions: [], TotalCommission: 0 };
  searchForm: FormGroup;

  commissionColumns = [
    { field: 'DocNo', header: 'docNo' },
    { field: 'DocDate', header: 'docDate' },
    { field: 'DocName', header: 'docName' },
    { field: 'Debit', header: 'debit' },
    { field: 'Percentage', header: 'percentage' },
    { field: 'Commission', header: 'commission' },
    { field: 'ClientName', header: 'clientName' },
    { field: 'TreasuryId', header: 'treasuryId' },
  ];

  fb = inject(FormBuilder);
  toast = inject(ToastService);
  dataService = inject(DataService);
  loadingService = inject(LoadingService);
  translate = inject(TranslateService);

  ngOnInit(): void {
    this.initForm();
    this.getSalesPersons();
  }

  initForm(): void {
    this.searchForm = this.fb.group({
      salesmanId: ['', Validators.required],
      fromDate: [''],
      toDate: [''],
    });
  }

  getSalesPersons(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService.get(`${generalLookupsApi}/GetSalesPersons`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.salesmen = res.Obj;
            this.loadingService.stop();
          }
        })
      )
    );
  }

  searchCommissions(): void {
    this.loadingService.start();
    const formValue = this.searchForm.value;
    firstValueFrom(
      this.dataService
        .post(`${apiUrl}/XtraAndPOS_CommissionRates/CalculateSalesmanCommission`, formValue)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.commissionReport = res.Obj;
              this.toast.show(Toast.success, { classname: Toast.success });
            } else {
              this.toast.show(Toast.error, { classname: Toast.error });
            }
            this.loadingService.stop();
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
        <title>${this.translate.instant("salesmanCommissionReport")}</title>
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
          <h2>${this.translate.instant("salesmanCommissionReport")}</h2>
          <table>
            <thead>
              <tr>
                ${this.commissionColumns.map(col => `<th>${this.translate.instant(col.header)}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${this.commissionReport.Transactions.map((row:any) => `
                <tr>
                  <td>${row.DocNo ?? '-'}</td>
                  <td>${new Date(row.DocDate).toLocaleDateString('en-US') ?? '-'}</td>
                  <td>${row.DocName ?? '-'}</td>
                  <td>${row.Debit ?? '-'}</td>
                  <td>${row.Percentage ? row.Percentage + '%' : '-'}</td>
                  <td>${row.Commission ?? '-'}</td>
                  <td>${row.ClientName ?? '-'}</td>
                  <td>${row.TreasuryId ?? '-'}</td>
                </tr>
              `).join('')}
            </tbody>
            <tfoot>
              <tr>
                <td colspan="${this.commissionColumns.length - 1}" style="text-align: right; font-weight: bold;">
                  ${this.translate.instant("totalCommission")}:
                </td>
                <td>${this.commissionReport.TotalCommission}</td>
              </tr>
            </tfoot>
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
}