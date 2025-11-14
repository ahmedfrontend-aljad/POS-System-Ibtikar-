import { Component, OnInit, ViewChild, inject } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { apiUrl, bankApi, branchesApi, divisionsApi, employeeApi, financialYearApi, lookupsApi, payrollApi } from '@constants/api.constant';
import { IPagination } from '@models/IPagination.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { TableService } from '@services/table.service';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { MultiSelect, MultiSelectModule } from 'primeng/multiselect';
import { TableModule } from 'primeng/table';
import { Subscription, firstValueFrom, tap } from 'rxjs';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { NgxSpinnerService } from 'ngx-spinner';
import { ToastService } from '@services/toast-service';
import { Toast } from '@enums/toast.enum';
import { CommonModule } from '@angular/common';
import { DatePipe } from '@angular/common';

@Component({
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    TranslateModule,
    TableModule,
    ButtonModule,
    MultiSelectModule,
    DialogModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    FormatValuePipe,
  ],
  providers: [DatePipe],
  selector: 'app-payroll',
  templateUrl: './payroll.component.html',
})
export class PayrollComponent implements OnInit {
  fb = inject(FormBuilder);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  tableService = inject(TableService);
  spinner = inject(NgxSpinnerService);
  toast = inject(ToastService);
  translate = inject(TranslateService);
  datePipe = inject(DatePipe);

  filterForm: FormGroup;
  reportForm: FormGroup;
  branches: any[] = [];
  divisions: any[] = [];
  financialYear: any[] = [];
  payrollMonth: any[] = [];
  banksData: any[] = [];
  empData: any[] = [];
  payroll: any[] = [];
  reportData: any[] = [];
  selectedAllowances: any[] = [];
  showAllowanceDialog = false;
  showConfirmDialog = false;
  selectedPayrollId: number | null = null;
  viewMode: 'create' | 'report' = 'create';
  allColumns: any[] = [];
  _selectedColumns: any[] = [];
  changedColumns: any;
  tableStorage = 'payroll-list-table';
  defaultStorage = 'payroll-default-selected';
  pagination: IPagination;
  subs: Subscription[] = [];
  @ViewChild('ms1') ms1!: MultiSelect;

  defaultSelected = [
    { field: 'PayrollId', header: 'PayrollId' },
    { field: 'PayrollDate', header: 'PayrollDate' },
    { field: 'EmployeeId', header: 'emplyeename' },
    { field: 'BankAccountId', header: 'BankAccountId' },
    { field: 'Salary', header: 'BasicSalary' },
    { field: 'AllowanceSum', header: 'AllowenecForEmployee' },
    { field: 'Allowances', header: 'AllowancesDetails' },
    { field: 'TotalProcedureValue', header: 'ProcedureAdd' },
    { field: 'TotalSalary', header: 'Totalreceivables' },
    { field: 'TotalLoan', header: 'loans' },
    { field: 'TotalProcedureDeductValue', header: 'Deduction' },
    { field: 'ToatalRebates', header: 'ToatalRebates' },
    { field: 'netsalary', header: 'netSalary' },
    { field: 'disbursed', header: 'PayrollStatus' },
  ];

  async ngOnInit() {
    this.initForms();
    this.getData();
    await this.initTableColumns();
    this.subs.push(
      this.translate.onLangChange.subscribe(async () => {
        await this.initTableColumns();
      })
    );
  }

  initForms() {
    this.filterForm = this.fb.group({
      branches: [[], Validators.required],
      divisions: [[]],
      payrollMonth: [null, Validators.required],
      accountingPeriod: [null, Validators.required],
      statement: ['', Validators.required],
      notes: [''],
      PayrollDisbursement: [false],
    });

    this.reportForm = this.fb.group({
      branches: [[]],
      fromDate: [null],
      toDate: [null],
      PayrollDisbursement: [null],
    });
  }

  getData() {
    firstValueFrom(this.dataService.get(`${branchesApi}/GetAllForDropDown`).pipe(
      tap(res => this.branches = res)
    ));
    firstValueFrom(this.dataService.get(`${divisionsApi}/GetAllForDropDown`).pipe(
      tap(res => this.divisions = res.Obj.Result)
    ));
    firstValueFrom(this.dataService.get(`${apiUrl}/XtraAndPOS_AccountingPeriods/GetAll`).pipe(
      tap(res => this.financialYear = res.Obj.Periods )
    ));
    firstValueFrom(this.dataService.get(`${lookupsApi}/GetMonthes`).pipe(
      tap(res => this.payrollMonth = res)
    ));
    firstValueFrom(this.dataService.get(`${bankApi}/ManagementInfo`).pipe(
      tap(res => this.banksData = res.Obj?.bank || [])
    ));
    firstValueFrom(this.dataService.get(`${employeeApi}/GetAllForDropDown`).pipe(
      tap(res => this.empData = res.Obj?.Result || [])
    ));
  }

  async initTableColumns() {
    this.allColumns = this.tableService.tableColumns(
      this.payroll?.length ? this.payroll[0] : this.defaultSelected.map(c => c.field),
      this.defaultSelected
    );
    [this.changedColumns, this._selectedColumns] = await this.tableService.storageFn(
      this.defaultSelected,
      this.defaultStorage,
      this._selectedColumns
    );
  }

  changeInHideShow(ev: any) {
    this._selectedColumns = ev.value;
    this.helpers.setItemToLocalStorage(this.defaultStorage, this._selectedColumns);
    if (this.helpers.checkItemFromLocalStorage(this.tableStorage)) {
      let ts = this.helpers.getItemFromLocalStorage(this.tableStorage);
      let tsIndex = ts?.columnOrder.findIndex((el: any) => el === ev.itemValue.field);
      if (tsIndex >= 0) {
        ts.columnOrder.splice(tsIndex, 1);
      } else {
        ts.columnOrder.push(ev.itemValue.field);
      }
      this.helpers.setItemToLocalStorage(this.tableStorage, ts);
    }
  }



  generateReport() {
    if (this.reportForm.valid) {
      this.spinner.show();
      firstValueFrom(this.dataService.post(`${payrollApi}/PayrollsReportService`, this.reportForm.value).pipe(
        tap(res => {
          if (res?.IsSuccess) {
            this.reportData = res.Obj;
            this.payroll = this.reportData;
            console.log('Report Data:', this.reportData);
            console.log('Allowances:', this.reportData.map(p => ({
              EmployeeId: p.EmployeeId,
              Allowances: p.Allowances
            })));
            console.log('BasicSalary:', this.reportData.map(p => ({
              EmployeeId: p.EmployeeId,
              Salary: p.Salary
            })));
            this.spinner.hide();
            this.toast.show('تم عرض التقرير بنجاح', { classname: Toast.success });
          } else {
            this.spinner.hide();
            this.toast.show(Toast.error, { classname: Toast.error });
          }
        })
      ));
    }
  }

  openPrintPreview(): void {
    if (!this.reportData?.length) {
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
        <title>${this.translate.instant('payrollReport')}</title>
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
            table-layout: fixed; /* تثبيت عرض الأعمدة */
            page-break-inside: auto; /* دفع الجدول للتقسيم عبر الصفحات */
          }
          th, td {
            padding: 10px; /* تقليل التباعد لتوفير مساحة */
            text-align: center;
            border: 1px solid #e0e0e0;
            word-wrap: break-word; /* كسر الكلمات الطويلة */
            page-break-inside: avoid; /* منع تقسيم الخلايا داخل الصفحة */
          }
          th {
            background-color: #1a73e8;
            color: #fff;
            font-weight: 600;
            text-transform: uppercase;
            font-size: 12px; /* تقليل حجم الخط لتوفير مساحة */
          }
          tr {
            page-break-inside: avoid; /* منع تقسيم الصف داخل الصفحة */
            min-height: 0.1px; /* منع الارتفاع الزائد */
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
          .totals-footer {
            margin-top: 20px;
            font-size: 16px;
            font-weight: 600;
            text-align: left;
            padding: 10px;
            background-color: #f8f9fa;
            border: 1px solid #e0e0e0;
            border-radius: 8px;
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
              font-size: 10px; /* تقليل الحجم أكتر في الطباعة */
              padding: 5px; /* تقليل التباعد أكتر */
              page-break-inside: avoid;
            }
            tr {
              page-break-inside: avoid;
            }
            .footer, .totals-footer {
              border-top: none;
              page-break-after: avoid;
            }
            @page {
              size: A4;
              margin: 10mm 10mm 10mm 10mm; /* هامش 10 ملم من كل جانب */
              orphans: 3; /* الحد الأدنى لعدد الأسطر في نهاية الصفحة */
              widows: 3; /* الحد الأدنى لعدد الأسطر في بداية الصفحة */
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
          <h2>${this.translate.instant('payrollReport')}</h2>
          <table>
            <thead>
              <tr>
                ${this.defaultSelected
                  .map((col) => `<th style="width: ${100 / this.defaultSelected.length}%;">${this.translate.instant(col.header)}</th>`)
                  .join('')}
              </tr>
            </thead>
            <tbody>
              ${this.reportData
                .map(
                  (row) => `
                <tr>
                  ${this.defaultSelected
                    .map((col) => {
                      if (col.field === 'EmployeeId') {
                        return `<td>${this.getEmplyeename(row[col.field])}</td>`;
                      } else if (col.field === 'BankAccountId') {
                        return `<td>${this.getBankname(row[col.field])}</td>`;
                      } else if (col.field === 'PayrollDate') {
                        return `<td>${this.datePipe.transform(row[col.field], 'shortDate')}</td>`;
                      } else if (col.field === 'Allowances') {
                        return `<td>${formatAllowances(row[col.field])}</td>`;
                      } else if (col.field === 'disbursed') {
                        return `<td>${row[col.field] ? this.translate.instant('disbursed') : this.translate.instant('notDisbursed')}</td>`;
                      } else {
                        return `<td>${row[col.field] ? Number(row[col.field]).toFixed(2) : '-'}</td>`;
                      }
                    })
                    .join('')}
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
          <div class="totals-footer">
            <div>إجمالي الراتب الأساسي: ${this.reportData
              .reduce((sum, row) => sum + (Number(row.Salary) || 0), 0)
              .toFixed(2)}</div>
            <div>إجمالي البدلات: ${this.reportData
              .reduce((sum, row) => sum + (Number(row.AllowanceSum) || 0), 0)
              .toFixed(2)}</div>
            <div>إجمالي الإضافات: ${this.reportData
              .reduce((sum, row) => sum + (Number(row.TotalProcedureValue) || 0), 0)
              .toFixed(2)}</div>
            <div>إجمالي المستحقات: ${this.reportData
              .reduce((sum, row) => sum + (Number(row.TotalSalary) || 0), 0)
              .toFixed(2)}</div>
            <div>إجمالي القروض: ${this.reportData
              .reduce((sum, row) => sum + (Number(row.TotalLoan) || 0), 0)
              .toFixed(2)}</div>
            <div>إجمالي الخصومات: ${this.reportData
              .reduce((sum, row) => sum + (Number(row.TotalProcedureDeductValue) || 0), 0)
              .toFixed(2)}</div>
            <div>إجمالي الخصومات الكلية: ${this.reportData
              .reduce((sum, row) => sum + (Number(row.ToatalRebates) || 0), 0)
              .toFixed(2)}</div>
            <div>إجمالي الرواتب الصافية: ${this.reportData
              .reduce((sum, row) => sum + (Number(row.netsalary) || 0), 0)
              .toFixed(2)}</div>
          </div>
          <div class="footer">
            تمت الطباعة في: ${formattedDate}
          </div>
        </div>
        <script>
          window.onload = function() {
            window.print();
            // إغلاق النافذة بعد الطباعة تلقائيًا (اختياري)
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
    console.log('Allowances:', allowances);
    this.selectedAllowances = allowances && Array.isArray(allowances) ? allowances : [];
    this.showAllowanceDialog = true;
    if (!this.selectedAllowances.length) {
      this.toast.show('لا توجد بدلات متاحة', { classname: Toast.error });
    }
  }

  DisbursForPayrollCalc(id: number) {
    this.selectedPayrollId = id;
    this.showConfirmDialog = true;
  }
  clearFilters() {
    if (this.payroll.length > 0) {
      this.spinner.show();
      const payrollId = this.payroll[0]?.PayrollId;
      firstValueFrom(this.dataService.delete(`${payrollApi}/DeletePayrollsService?id=${payrollId}`).pipe(
        tap(res => {
          if (res?.IsSuccess) {
            this.payroll = [];
            this.filterForm.reset();
            this.spinner.hide();
            this.toast.show(Toast.deleted, { classname: Toast.success });
          } else {
            this.spinner.hide();
            this.toast.show(Toast.error, { classname: Toast.error });
          }
        })
      ));
    } else {
      this.toast.show(Toast.error, { classname: Toast.error });
    }}
  confirmDisbursement() {
    if (this.selectedPayrollId) {
      this.spinner.show();
      firstValueFrom(this.dataService.get(`${payrollApi}/DisbursForPayrollCalc?id=${this.selectedPayrollId}`).pipe(
        tap(res => {
          if (res?.IsSuccess) {
            this.payroll = this.payroll.map(p => p.PayrollId === this.selectedPayrollId ? { ...p, disbursed: true } : p);
            this.spinner.hide();
            this.toast.show('تم صرف الرواتب بنجاح', { classname: Toast.success });
          } else {
            this.spinner.hide();
            this.toast.show(res.Message || 'فشل الصرف', { classname: Toast.error });
          }
          this.showConfirmDialog = false;
          this.selectedPayrollId = null;
        })
      ));
    }
  }

  getBankname(id: any) {
    return this.banksData.find(r => r.Id === id)?.BankName || '-';
  }

  getEmplyeename(id: any) {
    if (!id) {
      return 'غير معروف';
    }
    const employee = this.empData.find(r => r.Id === id || r.Id === Number(id));
    return employee?.NameAr || 'غير معروف';
  }

  trackByIndex(index: number, item: any): any {
    return index;
  }


}