import { Component, inject, OnInit } from '@angular/core';
import { apiUrl } from '@constants/api.constant';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { NgxSpinnerService } from 'ngx-spinner';
import { firstValueFrom, tap } from 'rxjs';
import { NgbNavModule, NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { ToastService } from '@services/toast-service';
import { TableModule } from 'primeng/table';
import { CommonModule } from '@angular/common';
import * as FileSaver from 'file-saver';
import * as XLSX from 'xlsx';
import { Toast } from '@enums/toast.enum';

@Component({
  selector: 'app-upload-items',
  standalone: true,
  imports: [
    InlineSVGModule,
    TranslateModule,
    NgbNavModule,
    TableModule,
    CommonModule,
  ],
  templateUrl: './guide-information.component.html',
})
export class guideInformationComponent implements OnInit {
  guideInfo: any;

  itemPlaces = [
    { name: 'market', value: 1 },
    { name: 'accounting', value: 2 },
    { name: 'both', value: 3 },
  ];

  
  itemTypes = [
    { name: 'myStore', value: 1 },
    { name: 'myService', value: 2 },
  ];
  
  excelFiles = [
    {
      name: 'pricingListItems',
      columns: [
        'الباركود *',
        'كود مجموعة الصنف',
        'السعر',
        'اقصى سعر',
        'اقل سعر',
        'نسبة العمولة',
        'قيمة العمولة',
      ],
    },
    {
      name: 'transferUnderProcedureItems',
      columns: ['الباركود *', 'من فرع رقم *', 'من مخزن رقم *', 'الكمية *'],
    },
    {
      name: 'purchasesInvoiceItems',
      columns: [
        'الباركود *',
        'الكمية',
        'السعر',
        'تاريخ إنتهاء الصلاحية',
        'التشغيلة',
      ],
    },
    {
      name: 'purchaseReturn',
      columns: [
        'الباركود *',
        'الكمية',
        'السعر',
        'تاريخ إنتهاء الصلاحية',
        'التشغيلة',
      ],
    },
    {
      name: 'spendOrder',
      columns: [
        'الباركود *',
        'الكمية',
        'السعر',
        'تاريخ إنتهاء الصلاحية',
        'التشغيلة',
      ],
    },
    {
      name: 'receiveOrder',
      columns: [
        'الباركود *',
        'الكمية',
        'السعر',
        'تاريخ إنتهاء الصلاحية',
        'التشغيلة',
      ],
    },
    {
      name: 'itemsOpeningBalances',
      columns: [
        'الباركود *',
        'الكمية',
        'السعر',
        'تاريخ إنتهاء الصلاحية',
        'التشغيلة',
      ],
    },
    {
      name: 'items',
      columns: [
        'كود الصنف *',
        'إسم الصنف بالعربى *',
        'إسم الصنف بالإنجليزى',
        'كود مجموعة الصنف *',
        'كود مكان الصنف *',
        'نوع الصنف *',
        'ضريبة الصنف',
        'الباركود *',
        'إسم الوحدة',
        'كود الوحدة *',
        'معامل الوحدة *',
        'السعر',
        'التكلفة الإفتراضية',
        //
        'الباركود الوحده الثانيه',
        'اسم الوحده الثانيه',
        'كود الوحدة الثانيه',
        'معامل الوحدة الثانيه',
        'سعر الوحده الثانية',
        'التكلفة الإفتراضية للوحده الثانية',
        'الباركود الوحدة الثالثة',
        'إسم الوحدة الثالثة',
        'كود الوحدة الثالثة',
        'معامل الوحدة الثالثة',
        'سعر الوحده الثالثة',
        'التكلفة الإفتراضية للوحده الثالثة',
        //
        'الباركود الوحده الرابعة',
        'إسم الوحدة الرابعة',
        'كود الوحدة الرابعة',
        'معامل الوحدة الرابعة',
        'سعر الوحده الرابعة',
        'التكلفة الإفتراضية للوحده الرابعة',
        //
        'الباركود الوحده الخامسة',
        'إسم الوحدة الخامسة',
        'كود الوحدة الخامسة',
        'معامل الوحدة الخامسة',
        'سعر الوحده الخامسة',
        'التكلفة الإفتراضية للوحده الخامسة',
        //
        'الباركود الوحده السادسة',
        'إسم الوحدة السادسة',
        'كود الوحدة السادسة',
        'معامل الوحدة السادسة',
        'سعر الوحده السادسة',
        'التكلفة الإفتراضية للوحده السادسة',
        //
        'الباركود الوحده السابعة',
        'إسم الوحدة السابعة',
        'كود الوحدة السابعة',
        'معامل الوحدة السابعة',
        'سعر الوحده السابعة',
        'التكلفة الإفتراضية للوحده السابعة',
        //
        'Gtin',
      ],
    },
    {
      name: 'productsOffers',
      columns: ['الباركود *', 'نسبة العرض'],
    },
    {
      name: 'UploadEmployee',
      columns: [
        'اسم الموظف *',
        'الرقم التسلسلي',
        'رقم الهوية',
        '(الرقم)العملة',
        '(الرقم)الفرع',
        '(الرقم)الجنسية',
        'تاريخ انتهاء الهوية',
      ],
    },
    {
      name: 'UploadContract',
      columns: [
        'رقم الموظف *',
        'رقم العقد',
        'تاريخ بداية العقد',
        'مدة العقد',
        'تاريخ نهاية العقد',
        'الراتب',
        '(الرقم)العملة',
      ],
    },
    {
      name: 'UploadNavigations',
      columns: ['الاسم عربي *', 'الاسم انجليزي', 'الكود'],
    },
    {
      name: 'uploadPorts',
      columns: ['الاسم عربي *', 'الاسم انجليزي', 'الكود'],
    },
    {
      name: 'uploadClients',
      columns: [
        'الاسم عربي *',
        'الاسم انجليزي',
        'الكود',
        'كود المجموعه',
        'معرف المندوب',
        'الرقم الضريبي',
        'العنوان الوطني',
        'كود الحساب',
      ],
    },
    {
      name: 'uploadSuppliers',
      columns: [
        'الاسم عربي *',
        'الاسم انجليزي',
        'الكود',
        'معرف المجموعه',
        'الرقم الضريبي',
        'العنوان الوطني',
        'الايميل',
        'حساب استاذ',
      ],
    },
    {
      name: 'uploadAccountTree',
      columns: [
        'اسم الحساب  *',
        'اسم الحساب بالانجليزي',
        'كود الحساب ',
        'كود الأب ',
        'الحساب الختامي',
      ],
    },
  ];

  dataService = inject(DataService);
  spinner = inject(NgxSpinnerService);
  helpers = inject(HelpersService);
  offcanvasService = inject(NgbOffcanvas);
  translate = inject(TranslateService);
  toast = inject(ToastService);

  ngOnInit(): void {
    this.getGuidesInfo();
  }

  getGuidesInfo(): void {
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPos_ItemsNew/GetUnitsAndItemGroups`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.guideInfo = res.Obj;
            }
          })
        )
    );
  }

  createExcelFile(columns: any[], excelFileName: string): void {
    const wsData = [columns];
    const worksheet: any = XLSX.utils.aoa_to_sheet(wsData);
    let maxRows: any[] = [];
    for (let i = 0; i <= 2000; i++) {
      maxRows.push({
        name: '',
        key: '',
      });
    }
    worksheet['!cols'] = columns.map(() => ({ wch: 20 }));
    worksheet['!rows'] = maxRows.map(() => ({ hpx: 17 }));

    const workbook: XLSX.WorkBook = {
      Sheets: { Sheet1: worksheet },
      SheetNames: ['Sheet1'],
      Workbook: {
        Views: [{ RTL: true }],
      },
    };
    const wbout = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([wbout], { type: 'application/octet-stream' });
    this.toast.show(Toast.downloaded, { classname: Toast.success });
    FileSaver.saveAs(blob, `${this.translate.instant(excelFileName)}.xlsx`);
  }
}
