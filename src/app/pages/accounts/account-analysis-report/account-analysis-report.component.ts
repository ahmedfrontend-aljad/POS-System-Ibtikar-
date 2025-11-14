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
import { TreeTableModule } from 'primeng/treetable';

@Component({
  standalone: true,
  imports: [
    FormsModule,
    TableModule,
    CommonModule,
    RouterModule,
    TreeTableModule,
    ButtonModule,
    InlineSVGModule,
    TranslateModule,
    FormatValuePipe,
    ReactiveFormsModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
  ],
  providers: [DatePipe],
  selector: 'app-account-analysis-report',
  templateUrl: './account-analysis-report.component.html',
})
export class AccountAnalysisReportComponent implements OnInit {
    accountsApi = `${generalLookupsApi}/GetAllAccountsByTrim`;
  filterForm: FormGroup;
  filters: any;
  branches: any;
  reportData: any[] = [];
  showClearFilters = false;
  dynamicColumns: any[] = [];
  costCenters: any[];
  fb = inject(FormBuilder);
  datePipe = inject(DatePipe);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  translate = inject(TranslateService);
  loadingService = inject(LoadingService);
  spinner = inject(NgxSpinnerService);

  periods = [
    { name: 'شهري', value: 'monthly' },
    { name: 'ربع سنوي', value: 'quarterly' },
    { name: 'سنوي', value: 'yearly' },
  ];

  constructor() {
    this.filterForm = this.fb.group({
      accountId: [0, [Validators.required]],
      branchId: [0],
      costCenterId:[0],
      fromDate: [null],
      toDate: [null],
      periodType: ['quarterly'],
    });
  }

  ngOnInit(): void {
    this.getBranches();
    this.getCostCenters();

  }
 getCostCenters(): void {
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/ExtraAndPOS_CostCenter/ManagementInfo`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.costCenters = res.Obj.list;
            }
          })
        )
    );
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

  applyFilter() {
    this.showClearFilters = true;
    this.filters = {
      ...this.filterForm.value,
      fromDate: this.helpers.formatDate(this.filterForm.value.fromDate),
      toDate: this.helpers.formatDate(this.filterForm.value.toDate),
    };
    this.helpers.cleanNullValues(this.filters);
    this.getReport();
  }

  clearFilters(): void {
    this.filterForm.reset({ accountId: 0, branchId: 0, periodType: 'quarterly' });
    this.filters = {};
    this.showClearFilters = false;
    this.reportData = [];
    this.dynamicColumns = [];
  }

  getReport(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService.post(`${apiUrl}/ExtraAndPOS_Gl/GetAccountAnalysis`, this.filters).pipe(
        tap((res: any[]) => {
          this.reportData = this.buildTree(res);
          console.log( this.reportData)
          this.buildDynamicColumns(res);
          this.loadingService.stop();
        })
      )
    ).catch(error => {
      console.error('Error fetching report:', error);
      this.loadingService.stop();
    });
  }
private monthTranslationMap: { [key: string]: string } = {
  'January': 'يناير',
  'February': 'فبراير',
  'March': 'مارس',
  'April': 'أبريل',
  'May': 'مايو',
  'June': 'يونيو',
  'July': 'يوليو',
  'August': 'أغسطس',
  'September': 'سبتمبر',
  'October': 'أكتوبر',
  'November': 'نوفمبر',
  'December': 'ديسمبر'
};
private translatePeriod(period: string): string {
  const [monthName, year] = period.split(' ');
  const translatedMonth = this.monthTranslationMap[monthName] || monthName; // إذا مش موجود، خليه زي ما هو
  return `${translatedMonth} ${year}`;
}

// دالة لتحليل الـ Period للترتيب (بناءً على الإنجليزي)
private parsePeriodForSorting(period: string): Date {
  const [monthName, yearStr] = period.split(' ');
  const year = parseInt(yearStr);
  const englishMonthIndex = Object.keys(this.monthTranslationMap).indexOf(monthName) + 1;

  if (englishMonthIndex > 0) {
    return new Date(year, englishMonthIndex - 1, 1);
  } else {
    // إذا كان ربع أو تنسيق آخر، تعامل معاه هنا (مثال للـ Quarterly إذا كان موجود)
    if (period.startsWith('Q')) {
      const [quarterStr, yearStrQ] = period.split(' ');
      const quarter = parseInt(quarterStr.replace('Q', ''));
      const month = (quarter - 1) * 3 + 1;
      return new Date(parseInt(yearStrQ), month - 1, 1);
    }
    // fallback
    console.warn(`غير قادر على تحليل الفترة للترتيب: ${period}`);
    return new Date(year, 0, 1); // يناير افتراضياً
  }
}
 buildDynamicColumns(data: any[]): void {
  const allPeriods = new Set<string>();
  const flatten = (nodes: any[]) => {
    nodes.forEach(node => {
      Object.keys(node.PeriodBalances || {}).forEach(period => allPeriods.add(period));
      if (node.Children) flatten(node.Children);
    });
  };
  flatten(data);

  // فرز الفترات زمنياً بناءً على الإنجليزي
  const sortedPeriods = Array.from(allPeriods)
    .map(period => ({
      original: period,  // الحفاظ على الأصلي للـ field
      translated: this.translatePeriod(period),  // الترجمة للـ header
      date: this.parsePeriodForSorting(period)  // للترتيب
    }))
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .map(item => item);  // الآن عندنا original و translated مرتبين

  // فلترة الفترات اللي مافيش فيها بيانات (اختياري)
  const activePeriods = sortedPeriods.filter(item =>
    data.some(node => node.PeriodBalances && Object.keys(node.PeriodBalances).includes(item.original))
  );

  // بناء الـ dynamicColumns: field بالإنجليزي، header بالعربي
  this.dynamicColumns = activePeriods.map(item => ({
    field: item.original,  // استخدم الأصلي للوصول إلى البيانات
    header: item.translated  // استخدم المترجم للعرض
  }));

  console.log('الفترات المرتبة بالعربي:', this.dynamicColumns); // للتأكد
}

  buildTree(flatList: any[]): any[] {
    const lookup: { [key: string]: any[] } = {};

    // بناء lookup بناءً على ParentId
    flatList.forEach(item => {
      const key = item.ParentId === null ? 'root' : String(item.ParentId);
      if (!lookup[key]) lookup[key] = [];
      lookup[key].push(item);
    });

    // التحقق من وجود الحساب الرئيسي (ParentId) في البيانات
    const allAccountIds = new Set(flatList.map(item => item.AccountId));
    const roots = flatList.filter(item => item.ParentId === null || !allAccountIds.has(item.ParentId));

    const buildBranch = (parentId: number | null): any[] => {
      const key = parentId === null ? 'root' : String(parentId);
      return (lookup[key] || []).map((node: any) => ({
        data: node, // استخدام العنصر كما هو بدون تغيير هيكل data
        children: buildBranch(node.AccountId)
      }));
    };

    return buildBranch(null).length > 0 ? buildBranch(null) : roots.map(node => ({
      data: node,
      children: buildBranch(node.AccountId)
    }));
  }

  exportToExcel(): void {
    this.loadingService.start();
    const data = this.flattenReportData(this.reportData);
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Account Analysis Report');
    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([excelBuffer], { type: 'application/octet-stream' });
    FileSaver.saveAs(blob, 'Account_Analysis_Report.xlsx');
    this.loadingService.stop();
  }

  flattenReportData(nodes: any[], level = 0): any[] {
  let flat: any[] = [];
  nodes.forEach(node => {
    const row: any = {
      AccountName: '  '.repeat(level) + node.data.AccountName,
    };

    // أضف الـ periods بالعربي في الـ row للـ Excel/Print
    this.dynamicColumns.forEach(col => {
      row[col.header] = node.data.PeriodBalances[col.field];  // القيمة الأصلية، لكن العمود بالعربي
    });

    flat.push(row);
    if (node.children) {
      flat.push(...this.flattenReportData(node.children, level + 1));
    }
  });
  return flat;
}

  openPrintPreview(): void {
    const options: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    };
    const formattedDate = new Date().toLocaleDateString('en-US', options);
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    let htmlContent = `
      <html>
      <head>
        <title>${this.translate.instant("accountAnalysisReport")}</title>
        <style>
          body { font-family: 'Segoe UI', Tahoma, sans-serif; padding:20px; }
          table { width:100%; border-collapse: collapse; margin-top:20px; }
          th, td { border:1px solid #ccc; padding:8px; text-align:center; }
          th { background:#1a73e8; color:#fff; }
          tr:nth-child(even) { background:#f9f9f9; }
        </style>
      </head>
      <body>
        <h2 style="text-align:center">${this.translate.instant("accountAnalysisReport")}</h2>
        <table>
          <thead>
            <tr>
              <th>${this.translate.instant("accountName")}</th>
${this.dynamicColumns.map(col => `<th>${col.header}</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${this.flattenReportData(this.reportData).map(row => `
              <tr>
                <td>${row.AccountName}</td>
${this.dynamicColumns.map(col => `<td>${row[col.header] ? row[col.header].toFixed(2) : '0.00'}</td>`).join('')}
              </tr>`).join('')}
          </tbody>
        </table>
        <div style="margin-top:20px; font-size:12px;">Printed on: ${formattedDate}</div>
        <script>window.onload = () => window.print();</script>
      </body>
      </html>
    `;
    printWindow.document.open();
    printWindow.document.write(htmlContent);
    printWindow.document.close();
  }
}
