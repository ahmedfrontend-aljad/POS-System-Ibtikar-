import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { generalLookupsApi, realEstatReports } from '@constants/api.constant';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import * as FileSaver from 'file-saver';
import { firstValueFrom } from 'rxjs';
import * as XLSX from 'xlsx';

@Component({
  selector: 'app-contracts-reports',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    TranslateModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
  ],
  providers: [DatePipe],
  templateUrl: './contracts-reports.component.html',
})
export class ContractsReportsComponent implements OnInit {
  filterForm: FormGroup;
  reportData: any[] = [];
  showClearFilters = false;

  private fb = inject(FormBuilder);
  private dataService = inject(DataService);
  private helpers = inject(HelpersService);
  private loadingService = inject(LoadingService);
  translate = inject(TranslateService);
  private datePipe = inject(DatePipe);

  clientsApi = `${generalLookupsApi}/CustomerByTerm`;
  totals = {
    totalValue: 0,
    paidAmount: 0,
    outstanding: 0,
  };
  ngOnInit(): void {
    this.initForm();
  }

  private initForm(): void {
    this.filterForm = this.fb.group({
      clientId: [0],
      fromDate: [null],
      toDate: [null],
    });
  }

  applyFilter(): void {
    this.showClearFilters = true;
    this.getContractsReport();
  }

  clearFilters(): void {
    this.filterForm.reset({ clientId: 0, fromDate: null, toDate: null });
    this.reportData = [];
    this.showClearFilters = false;
  }

  getContractsReport(): void {
    this.loadingService.start();
    const formValue = this.filterForm.value;
    const body = {
      clientId: formValue.clientId || 0,
      fromDate: this.helpers.formatDate(formValue.fromDate),
      toDate: this.helpers.formatDate(formValue.toDate),
    };

    firstValueFrom(
      this.dataService.post(`${realEstatReports}/ContractsReport`, body)
    )
      .then((res: any) => {
        if (res?.IsSuccess && Array.isArray(res.Obj)) {
          this.reportData = res.Obj;
          this.calculateTotals();
        } else {
          this.reportData = [];
        }
      })
      .finally(() => this.loadingService.stop());
  }

  private calculateTotals(): void {
    this.totals.totalValue = this.reportData.reduce(
      (sum, item) => sum + (item.TotalValue || 0),
      0
    );
    this.totals.paidAmount = this.reportData.reduce(
      (sum, item) => sum + (item.PaidAmount || 0),
      0
    );
    this.totals.outstanding = this.reportData.reduce(
      (sum, item) => sum + (item.Outstanding || 0),
      0
    );
  }

  exportToExcel(): void {
    if (!this.reportData?.length) return;
    this.loadingService.start();

    const dataToExport = this.reportData.map((contract) =>
      this.helpers.translateObjectKeys({
        'Tenant Name': contract.TenantName,
        'Contract Number': contract.ContractNumber,
        'Unit Name': contract.UnitName,
        'Start Date': this.datePipe.transform(contract.StartDate, 'yyyy-MM-dd'),
        'End Date': this.datePipe.transform(contract.EndDate, 'yyyy-MM-dd'),
        'Remaining Days': contract.RemainingDays,
        'Total Value': contract.TotalValue,
        'Paid Amount': contract.PaidAmount,
        Outstanding: contract.Outstanding,
      })
    );

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Contracts Report');
    const excelBuffer: any = XLSX.write(workbook, {
      bookType: 'xlsx',
      type: 'array',
    });
    const blob: Blob = new Blob([excelBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    FileSaver.saveAs(blob, 'Contracts_Report.xlsx');
    this.loadingService.stop();
  }

  openPrintPreview(): void {
    if (!this.reportData?.length) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const tableRows = this.reportData
      .map(
        (contract, i) => `
        <tr>
          <td>${i + 1}</td>
          <td>${contract.TenantName}</td>
          <td>${contract.ContractNumber}</td>
          <td>${contract.UnitName}</td>
          <td>${this.datePipe.transform(contract.StartDate, 'yyyy-MM-dd')}</td>
          <td>${this.datePipe.transform(contract.EndDate, 'yyyy-MM-dd')}</td>
          <td>${contract.RemainingDays}</td>
          <td>${contract.TotalValue}</td>
          <td>${contract.PaidAmount}</td>
          <td>${contract.Outstanding}</td>
        </tr>`
      )
      .join('');

    const htmlContent = `
      <html>
        <head>
          <title>${this.translate.instant('contractsReports')}</title>
          <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css">
          <style>
            body { font-family: 'Segoe UI', sans-serif; padding: 20px; }
            h2 { text-align: center; margin-bottom: 20px; }
            table { width: 100%; border-collapse: collapse; font-size: 12px; }
            th, td { border: 1px solid #dee2e6; padding: 8px; text-align: center; }
            th { background-color: #f8f9fa; }
          </style>
        </head>
        <body>
          <h2>${this.translate.instant('contractsReports')}</h2>
          <table class="table table-bordered">
            <thead>
              <tr>
                <th>#</th>
                <th>${this.translate.instant('TenantName')}</th>
                <th>${this.translate.instant('ContractNumber')}</th>
                <th>${this.translate.instant('UnitName')}</th>
                <th>${this.translate.instant('StartDate')}</th>
                <th>${this.translate.instant('EndDate')}</th>
                <th>${this.translate.instant('RemainingDays')}</th>
                <th>${this.translate.instant('TotalValue')}</th>
                <th>${this.translate.instant('PaidAmount')}</th>
                <th>${this.translate.instant('Outstanding')}</th>
              </tr>
            </thead>
            <tbody>
              ${tableRows}
            </tbody>
          </table>
          <script> window.onload = () => window.print(); </script>
        </body>
      </html>`;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
  }
}
