import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, ViewChild, inject } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { apiUrl, bankApi, branchesApi, divisionsApi, employeeApi, financialYearApi, generalLookupsApi, lookupsApi, payrollApi } from '@constants/api.constant';
import { IPagination } from '@models/IPagination.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { TableService } from '@services/table.service';
import { ButtonModule } from 'primeng/button';
import { MultiSelect, MultiSelectModule } from 'primeng/multiselect';
import { TableModule } from 'primeng/table';
import { Subscription, firstValueFrom, tap } from 'rxjs';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { NgxSpinnerService } from 'ngx-spinner';
import { Router } from '@angular/router';
import { ToastService } from '@services/toast-service';
import { Toast } from '@enums/toast.enum';
import { DialogModule } from "primeng/dialog";

@Component({
  selector: 'app-payroll-disbursement',
  standalone: true,
  providers: [DatePipe],
  imports: [
    TranslateModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    CommonModule,
    TableModule,
    ButtonModule,
    MultiSelectModule,
    FormsModule,
    FormatValuePipe,
    DialogModule
],
  templateUrl: './payroll-disbursement.component.html',
})
export class PayrollDisbursementComponent implements OnInit {
  fb = inject(FormBuilder);
  dataService = inject(DataService);
  helpers = inject(HelpersService);
  spinner = inject(NgxSpinnerService);
  toast = inject(ToastService);
  translate = inject(TranslateService);
  datePipe = inject(DatePipe);

  filterForm: FormGroup;
  branches: any[] = [];
  payrollData: any[] = [];
  financialYear: any[] = [];
  showAllowanceDialog = false;
  selectedAllowances: any[] = [];

  async ngOnInit() {
    this.initForms();
    this.getBranches();
  }

  initForms() {
    this.filterForm = this.fb.group({
      BranchId: [null, Validators.required],
      AccountingPeriod: [null, Validators.required],
    });
  }

  getBranches() {
    firstValueFrom(this.dataService.get(`${branchesApi}/GetAllForDropDown`).pipe(
      tap(res => this.branches = res)
    ));
    firstValueFrom(this.dataService.get(`${apiUrl}/XtraAndPOS_AccountingPeriods/GetAll`).pipe(
      tap(res => this.financialYear = res.Obj.Periods )
    ));
  }

  applyFilter() {
    if (this.filterForm.valid) {
      this.spinner.show();
      const formValue = this.filterForm.value;
      firstValueFrom(this.dataService.post(`${payrollApi}/GetPayrollReportViewData`, formValue).pipe(
        tap(res => {
          if (res?.IsSuccess) {
            this.payrollData = res.Obj;
            this.spinner.hide();
            this.toast.show('تم عرض البيانات بنجاح', { classname: Toast.success });
          } else {
            this.spinner.hide();
            this.toast.show(res.Message || Toast.error, { classname: Toast.error });
          }
        })
      ));
    }
  }

  createPayroll() {
    if (this.filterForm.valid) {
      this.spinner.show();
      const formValue = this.filterForm.value;
      firstValueFrom(this.dataService.post(`${payrollApi}/CreatePayrollFromReport`, formValue).pipe(
        tap(res => {
          if (res?.IsSuccess) {
            this.payrollData = res.Obj;
            this.spinner.hide();
            this.toast.show('تم إنشاء مسير الرواتب بنجاح', { classname: Toast.success });
          } else {
            this.spinner.hide();
            this.toast.show(res.Message || 'فشل إنشاء مسير الرواتب', { classname: Toast.error });
          }
        })
      ));
    }
  }

  openPrintPreview(): void {
    if (!this.payrollData?.length) {
      this.toast.show('لا توجد بيانات للطباعة', { classname: Toast.error });
      return;
    }

    const options: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    };

    const formattedDate = new Date().toLocaleDateString('ar-EG', options);
    const printWindow = window.open('', '_blank', 'width=1200,height=800');
    if (!printWindow) {
      this.toast.show('فشل فتح نافذة الطباعة', { classname: Toast.error });
      return;
    }

    const formatAllowances = (allowances: any[]) => {
      return allowances?.length
        ? allowances
            .map((a) => `${a.AllowanceName}: ${Number(a.AllowanceValue).toFixed(2)}`)
            .join(', ')
        : '-';
    };

    let htmlContent = `
      <html>
      <head>
        <title>${this.translate.instant('payrollDisbursement')}</title>
        <style>
          body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            margin: 0;
            padding: 20px;
            background-color: #f9fafb;
            color: #333;
            direction: rtl;
            text-align: right;
            height: 100%;
          }
          .container {
            background: #ffffff;
            padding: 30px;
            border-radius: 12px;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            width: 100%;
            margin: 0 auto;
            overflow: auto;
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
            table-layout: fixed;
            page-break-inside: auto;
          }
          th, td {
            padding: 10px;
            text-align: center;
            border: 1px solid #e0e0e0;
            word-wrap: break-word;
            page-break-inside: avoid;
          }
          th {
            background-color: #1a73e8;
            color: #fff;
            font-weight: 600;
            text-transform: uppercase;
            font-size: 12px;
          }
          tr {
            page-break-inside: avoid;
            min-height: 0.1px;
          }
          tr:nth-child(even) {
            background-color: #f8f9fa;
          }
          .footer {
            margin-top: 30px;
            font-size: 14px;
            color: #333;
            text-align: center;
            border-top: 1px solid #e0e0e0;
            padding-top: 15px;
          }
          @media print {
            body {
              background-color: #fff;
              padding: 0;
              margin: 0;
              height: 100%;
            }
            .container {
              box-shadow: none;
              border-radius: 0;
              padding: 0;
              width: 100%;
              margin: 0;
              overflow: visible;
            }
            table {
              box-shadow: none;
              width: 100%;
              page-break-inside: auto;
              table-layout: fixed;
            }
            th, td {
              font-size: 10px;
              padding: 5px;
              page-break-inside: avoid;
            }
            tr {
              page-break-inside: avoid;
            }
            .footer {
              border-top: none;
              page-break-after: avoid;
            }
            @page {
              size: A4;
              margin: 10mm 10mm 10mm 10mm;
              orphans: 3;
              widows: 3;
            }
            html, body {
              height: 100%;
              margin: 0;
              padding: 0;
            }
          }
        </style>
      </head>
      <body>
        <div class="container">
          <h2>${this.translate.instant('payrollReportView')}</h2>
          <table>
            <thead>
              <tr>
                <th>${this.translate.instant('employeeName')}</th>
                <th>${this.translate.instant('BasicSalary')}</th>
                <th>${this.translate.instant('loans')}</th>
                <th>${this.translate.instant('AllowenecForEmployee')}</th>
                <th>${this.translate.instant('AllowancesDetails')}</th>
              </tr>
            </thead>
            <tbody>
              ${this.payrollData
                .map(
                  (row) => `
                <tr>
                  <td>${row.EmployeeName}</td>
                  <td>${row.Salary}</td>
                  <td>${row.TotalLoan ? Number(row.TotalLoan).toFixed(2) : '-'}</td>
                  <td>${row.AllowanceSum ? Number(row.AllowanceSum).toFixed(2) : '-'}</td>
                  <td>${formatAllowances(row.Allowances)}</td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
          <div class="footer">
            تمت الطباعة في: ${formattedDate}
          </div>
        </div>
        <script>
          window.onload = function() {
            window.print();
            // window.onafterprint = window.close;
          }
        </script>
      </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(htmlContent);
    printWindow.document.close();
  }

  showAllowanceDetails(allowances: any[]) {
    this.selectedAllowances = allowances && Array.isArray(allowances) ? allowances : [];
    this.showAllowanceDialog = true;
    if (!this.selectedAllowances.length) {
      this.toast.show('لا توجد بدلات متاحة', { classname: Toast.error });
    }
  }
}
