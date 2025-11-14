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
  selector: 'app-supplier-aging-statement',
  templateUrl: './supplier-aging-statement.component.html',
  imports: [
    ReactiveFormsModule,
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
})
export class SupplierAgingStatementComponent implements OnInit {
  filters: any;
  branches: any;
  showClearFilters: any;
  filterForm: FormGroup;
  supplierAccountStatement: any[] = [];
  suppliersApi = `${apiUrl}/XtraAndPOS_Global/SupplierByTerm`;
  paymentTypes = [
    { name: 'cash', value: 2 },
    { name: 'debt', value: 1 },
    { name: 'both', value: 3 },
  ];

  fb = inject(FormBuilder);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  tableService = inject(CustomTableService);
  translate = inject(TranslateService);
  loadingService = inject(LoadingService);
  spinner = inject(NgxSpinnerService);

  async ngOnInit() {
    this.getBranches();
    this.initForm();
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
    let supplierId = 0;
    let branchId;
    this.filterForm = this.fb.group({
      toDate: [toDate],
      payment: [payment],
      supplierId: [supplierId],
      fromDate: [fromDate],
      branchId: [branchId],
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
    this.getSupplierAccountStatement();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.supplierAccountStatement = [];
  }

  getSupplierAccountStatement(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/ExtraAndPOS_Gl/SupplierAgingReport`,
          this.filters
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.supplierAccountStatement = res.Obj;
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
    let htmlContent = `
      <html>
      <head>
        <title>${this.translate.instant("suppliersAgingStatement")}</title>
        <style>
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 20px; background-color: #f9fafb; color: #333; }
          .container { background: #ffffff; padding: 30px; border-radius: 12px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1); max-width: max-content; margin: 0 auto; }
          h2 { color: #1a73e8; font-size: 24px; font-weight: 600; margin-bottom: 20px; text-align: center; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; background-color: #fff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1); }
          th, td { padding: 14px; text-align: center; border: 1px solid #e0e0e0; }
          th { background-color: #1a73e8; color: #fff; font-weight: 600; text-transform: uppercase; font-size: 14px; }
          tr:nth-child(even) { background-color: #f8f9fa; }
          tr:hover { background-color: #f1f3f4; }
          .footer { margin-top: 30px; font-size: 12px; color: #666; text-align: center; border-top: 1px solid #e0e0e0; padding-top: 15px; }
          @media print { body { background-color: #fff; padding: 0; } .container { box-shadow: none; border-radius: 0; padding: 10px; } table { box-shadow: none; } .footer { border-top: none; } }
        </style>
      </head>
      <body>
        <div class="container">
          <h2>${this.translate.instant("suppliersAgingStatement")}</h2>
          <table>
            <thead>
              <tr>
                <th>${this.translate.instant("SupplierName")}</th>
                <th>${this.translate.instant("TotalDebit")}</th>
                <th>${this.translate.instant("TotalCredit")}</th>
                <th>${this.translate.instant("TotalReturns")}</th>
                <th>${this.translate.instant("TotalPayments")}</th>
                <th>${this.translate.instant("RemainingBalance")}</th>
                <th>${this.translate.instant("Age_0_30")}</th>
                <th>${this.translate.instant("Age_31_60")}</th>
                <th>${this.translate.instant("Age_61_90")}</th>
                <th>${this.translate.instant("Age_90_Plus")}</th>
              </tr>
            </thead>
            <tbody>
              ${this.supplierAccountStatement.map(row => `
                <tr>
                  <td>${row.SupplierName ?? '-'}</td>
                  <td>${row.TotalDebit ?? '-'}</td>
                  <td>${row.TotalCredit ?? '-'}</td>
                  <td>${row.TotalReturns ?? '-'}</td>
                  <td>${row.TotalPayments ?? '-'}</td>
                  <td>${row.RemainingBalance ?? '-'}</td>
                  <td>${row.Age_0_30 ?? '-'}</td>
                  <td>${row.Age_31_60 ?? '-'}</td>
                  <td>${row.Age_61_90 ?? '-'}</td>
                  <td>${row.Age_90_Plus ?? '-'}</td>
                </tr>
              `).join('')}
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
    const data = this.supplierAccountStatement.map((obj) => {
      let newObj: any = {
        SupplierName: obj.SupplierName,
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

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1');
    const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const exportedFile: Blob = new Blob([excelBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    FileSaver.saveAs(exportedFile, 'Supplier_Aging_Statement.xlsx');
    this.loadingService.stop();
  }
}
