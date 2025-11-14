import {
  inject,
  OnInit,
  OnDestroy,
  QueryList,
  Component,
  ElementRef,
  HostListener,
  ViewChildren,
  AfterViewChecked,
} from '@angular/core';
import {
  FormArray,
  FormGroup,
  FormsModule,
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  apiUrl,
  extractsApi,
  generalLookupsApi,
} from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { NgxSpinnerService } from 'ngx-spinner';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { DataService } from '@services/data.service';
import { TableService } from '@services/table.service';
import { ToastService } from '@services/toast-service';
import { MultiSelectModule } from 'primeng/multiselect';
import { CommonModule, DatePipe } from '@angular/common';
import { ColumnValuePipe } from '@pipes/column-value.pipe';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { firstValueFrom, map, Subscription, tap } from 'rxjs';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { AppArrowFocusDirective } from '@directives/app-arrow-focus.directive';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';

@Component({
  selector: 'app-add-extract',
  templateUrl: './add-extract.component.html',
  standalone: true,
  imports: [
    FormsModule,
    TableModule,
    CommonModule,
    ButtonModule,
    RouterModule,
    FormatValuePipe,
    InlineSVGModule,
    TranslateModule,
    ColumnValuePipe,
    MultiSelectModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
    EbtikarSelectComponent,
    AppArrowFocusDirective,
  ],
})
export class AddExtractComponent
  implements OnInit, AfterViewChecked, OnDestroy
{
  @ViewChildren('selectComponent')
  selects: QueryList<EbtikarSelectComponent>;
  extract: any;
  pageInit: any;
  changedColumns: any;
  shouldFocus = false;
  roundToTwoNums: any;
  defaultCurrency: any;
  invoiceLineKeys: any[];
  allColumns: any[] = [];
  currencies: any[] = [];
  extractForm: FormGroup;
  subs: Subscription[] = [];
  supplierDiscountPercent = 0;
  _selectedColumns: any[] = [];
  portalApi = `${generalLookupsApi}/SearchPortLookup`;
  tableStorage = 'shipping-extract-table';
  banksApi = `${generalLookupsApi}/GetBanksByBranch`;
  portShipmentApi = `${generalLookupsApi}/PortLookup`;
  NavigationLookupApi = `${generalLookupsApi}/NavigationLookup`;
  defaultStorage = 'shipping-extract-default-selected';
  containerApi = `${generalLookupsApi}/ContainerLookup`;
  suppliersApi = `${apiUrl}/XtraAndPOS_Global/SupplierByTerm`;
  countriesApi = `${apiUrl}/XtraAndPos_GeneralLookups/CountryLookup`;
  customArrivalName: any[] = [];
  customShipment: any[] = [];
  paymentTypes = [
    { name: 'OPEN ACCOUNT', value: 1 },
    { name: 'ADVANCE PAYMENT', value: 2 },
    { name: 'BILLS FOR COLLECTION', value: 3 },
    { name: 'CASH AGAINST DOCUMENTS', value: 4 },
    { name: 'DOCUMENTS AGAINST ACCEPTANCE', value: 5 },
    { name: 'LETTER OF CREDIT', value: 6 },
  ];
  paymentTConditions = [
    { name: 'CFR', value: 1 },
    { name: 'DPU', value: 2 },
    { name: 'CPT', value: 3 },
    { name: 'DDP', value: 4 },
    { name: 'CIP', value: 5 },
    { name: 'FAS', value: 6 },
    { name: 'FOB', value: 7 },
    { name: 'CIF', value: 8 },
    { name: 'EXW', value: 9 },
    { name: 'DAP', value: 10 },
    { name: 'FCA', value: 11 },
  ];
  // invCustomsType = [
  //   {
  //     name: 'init',
  //     value: 1,
  //   },
  //   {
  //     name: 'commercial',
  //     value: 2,
  //   },
  //   { name: 'PORTSAID', value: 300 },
  //   { name: 'ELSOKHNA', value: 407 },
  //   { name: 'ALEXANDRIA', value: 201 },
  //   { name: 'DAMITTA', value: 600 },
  // ];

  invCustomsType = [
    { name: 'TransferFreeZoneToFreeZone', value: 102 }, // نقل بضائع من منطقة حرة الى منطقة حرة أخرى
    { name: 'TransitStoredMessages', value: 1101 }, // نقل بنظام الترانزيت لرسائل مخزنة
    { name: 'PortSaidToPortSaidInvestment', value: 1111 }, // نقل بضائع من ج بورسعيد إلى م ح بورسعيد /برش/بر غ/ج إستثمار
    { name: 'TransitDomesticCircles', value: 1199 }, // نقل من دائرةالى دائرةأخرى داخل البلاد ترانزيت
    { name: 'TransitShipSupplies', value: 1299 }, // البضائع العابرة ترانزيت كتموين سفن
    { name: 'TransitImportFromPortToPort', value: 1196 }, // استيرادبرسم ترانزيت من ميناء لميناءخارج بلاد
    { name: 'ImportDrawbackFreeZone', value: 115 }, // وارد برسم رد الضريبة دروباك من منطقة حره
    { name: 'ImportDrawback', value: 1599 }, // وارد بنظام رد الضريبة [الدروباك]
    { name: 'TemporaryImportExhibition', value: 2499 }, // استيراد مؤقت برسم العرض بالمعارض
    { name: 'ImportFreeMarketsDeposit', value: 2599 }, // استيراد برسم أسواق حرةلتخزينها بايداعات أ.حرة
    { name: 'FinalImportStoredFreeZone', value: 301 }, // استيراد نهائى لبضائع سبق تخزينها بالمناطق حرة
    { name: 'FinalImportManufacturedFreeZone', value: 302 }, // استيراد نهائى سبق تصنيعها بالمناطق الحرة
    { name: 'FinalImportFromPortSaidFreeCity', value: 303 }, // استيراد نهائى للبلاد قادم من مدينةحرة بورسعيد
    { name: 'FinalImportAfterTemporaryRelease', value: 304 }, // وارد بنظام وارد نهائى بعد تطبيق الافراج المؤقت
    { name: 'FinalImportAfterTemporaryPermit', value: 305 }, // واردبنظام وارد نهائى سبق ادخاله سماح مؤقت
    { name: 'ReImportAfterFinalExport', value: 306 }, // اعادة استيراد بضائع سبق تصديرها صادر نهائى
    { name: 'FinalImportGoodsReexported', value: 307 }, // وارد نظام نهائى بضائع بحالتهاسبق تصديرهامؤقتا
    { name: 'ReImportForRepair', value: 308 }, // اعادةاستيراد لبضائع سبق تصديرها للإصلاح
    { name: 'WithdrawFinalDepositPublic', value: 309 }, // سحب بضائع و.نهائى بضائع سبق تخزينها ايداع عام
    { name: 'ByProductsEconomicZones', value: 1399 }, // منتجات مخلفة من مشروعات المناطق الإقتصادية
    { name: 'FinalImportStoredFreeMarkets', value: 311 }, // وارد نهائى سبق تخزينه بفروع الأسواق الحرة
    { name: 'ReImportForCompletion', value: 312 }, // إعادة إستيراد سبق تصديرها تكملة الصنع
    { name: 'FinalImportEconomicZones', value: 313 }, // وارد نهائى للبلاد من المناطق الإقتصادية
    { name: 'WithdrawImportDepositFreeMarkets', value: 325 }, // سحب نظام وارد ايداعات خ بنظام اسواق حرة
    { name: 'FinalImportExhibition', value: 350 }, // وارد نهائى سبق تصديرةلعرض بالمعارض
    { name: 'FinalImportNoPreviousSystem', value: 399 }, // وارد نهائى دون نظام جمركى سابق
    { name: 'ExportFromFreeZonesAfterRepair', value: 634 }, // خروج بضائع من المناطق الحرة بعد الاصلاح
    { name: 'WarehouseTransfer', value: 101 }, // الخروج من مخزن بغرض التخزين فى موقع لآخر
    { name: 'WithdrawFinalDepositPrivate', value: 310 }, // سحب بضائع و.نهائى بضائع سبق تخزينها ايداع خاص
    { name: 'FinalImportStoredTobacco', value: 3101 }, // استيراد نهائى دخان سبق تخزينه
    { name: 'StoreTobaccoNoSystem', value: 3199 }, // تخزين دخان بدون نظام جمركى سابق
    { name: 'TempImportRepairNoSystem', value: 3499 }, // استيراد مؤقت برسم للاصلاح و الاعادة دون نظام سابق
    { name: 'ImportFreeZones', value: 106 }, // وارد برسم المناطق الحرة
    { name: 'StorePrivateFreeZones', value: 197 }, // تخزين بضائع بالمناطق الحرة الخاصة دون نظام
    { name: 'StoreFreeZones', value: 199 }, // تخزين بضائع بالمناطق الحرة
    { name: 'TransitManufacturedFreeZones', value: 202 }, // ترانزيت بضائع تصنيع الىم.حرةسبق تصنيعها م.حرة
    { name: 'ImportForManufacturingAfterExport', value: 206 }, // ادخال بضائع للتصنيع فى المنطقة الحرة بعد التصدير النهائى
    { name: 'ImportFreeZoneNoSystem', value: 299 }, // إدخال بضائع للمنطقةحرةتصنيع دون نظام ج. سابق
    { name: 'CarOwnershipTransferPortSaid', value: 9025 }, // نقل ملكية سيارة رسم م. حرة بين مواطنى بورسعيد
    { name: 'ImportFreeCity', value: 388 }, // إإستيراد برسم المدينة الحرة
    { name: 'ImportTempReleaseNoSystem', value: 499 }, // استيراد افراج مؤقت دون نظام سابق
    { name: 'TempReleaseForProjects', value: 4499 }, // افراج مؤقت رسم استعمال فى المشروعات
    { name: 'TempImportWorkAndRent', value: 1499 }, // استيراد مؤقت بغرض العمل والتاجير
    { name: 'TempImportForRentOrProjects', value: 1699 }, // استيراد مؤقت للتأجير أو لحساب مشروع منطقة حرة والإعادة
    { name: 'PublicDepositManufacturedFreeZone', value: 902 }, // ايداع عام سبق تصنيعه فى منطقة حره
    { name: 'PublicDepositTempExport', value: 907 }, // ايداع عام سبق تصديره تحت نظام تصدير مؤقت
    { name: 'PublicDepositRepairCompletion', value: 908 }, // ايداع عام سبق تصديره للاصلاح وتكمله الصنع
    { name: 'ImportPublicDepositNoSystem', value: 999 }, // ادخال بضائع للايداع العام دون نظام سابق
    { name: 'ImportPublicDeposit', value: 1198 }, // استيراد بضائع برسم الايداع عام
    { name: 'ImportPrivateDepositNoSystem', value: 1099 }, // ادخال بضائع للايداع الخاص دون نظام سابق
    { name: 'ImportPrivateDeposit', value: 1197 }, // استيراد بضائع برسم إيداع خاص
    { name: 'TempImportManufacturedFreeZone', value: 502 }, // وارد سماح مؤقت سبق تصنيعه منطقة حرة
    { name: 'TempImportRepairAndManufacture', value: 508 }, // استيراد بضائع سماح.م سبق تصديرها اصلاح وتصنيع
    { name: 'TempImportNoSystem', value: 599 }, // وارد سماح مؤقت دون نظام جمركى سابق
    { name: 'TempImportAfterTempExport', value: 505 }, // وارد سماح مؤقت سبق تصديره سماح مؤقت
    { name: 'ImportFreeZoneBusiness', value: 3601 }, // وارد المنطقة الحرة لمزاولةنشاطها
    { name: 'ImportNationalGoodsFreeZone', value: 3501 }, // استيراد بضائع وطنية مخزنة بالمنطقة الحرة
  ];

  versionTypes = [
    {
      name: 'SWIFT',
      value: 1,
    },
    {
      name: 'FORM4',
      value: 2,
    },
    {
      name: 'SWIFT_FORM4',
      value: 3,
    },

    // {
    //   name: 'CFR',
    //   value: 1,
    // },
    // {
    //   name: 'DPU',
    //   value: 2,
    // },
    // {
    //   name: 'CPT',
    //   value: 3,
    // },
    // {
    //   name: 'DDP',
    //   value: 4,
    // },
    // {
    //   name: 'CIP',
    //   value: 5,
    // },
    // {
    //   name: 'FAS',
    //   value: 6,
    // },

    // {
    //   name: 'CFR',
    //   value: 7,
    // },
    // {
    //   name: 'FOB',
    //   value: 8,
    // },

    // {
    //   name: 'CIF',
    //   value: 9,
    // },
    // {
    //   name: 'EXW',
    //   value: 10,
    // },

    // {
    //   name: 'DAP',
    //   value: 11,
    // },
    // {
    //   name: 'FCA',
    //   value: 12,
    // },
    // {
    //   name: 'DPU',
    //   value: 13,
    // },
  ];
  defaultSelected: any[] = [
    { field: 'ContainerId', header: 'container' },
    { field: 'Price', header: 'price' },
    { field: 'Quantity', header: 'quantity' },
    { field: 'Discount', header: 'Discount' },
    { field: 'DiscountPercent', header: 'DiscountPercent' },
    { field: 'Vat', header: 'Vat' },
    { field: 'TotalPrice', header: 'TotalPrice' },
    { field: 'TotalPriceAfterDiscount', header: 'TotalPriceAfterDiscount' },
    { field: 'TotalPriceAfterVat', header: 'TotalPriceAfterVat' },
  ];

  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent) {
    if (event.key === 'ArrowDown') {
      if (!this.checkHasEmptyLine()) {
        this.addNewLine();
      }
    }
  }
  router = inject(Router);
  fb = inject(FormBuilder);
  toast = inject(ToastService);
  route = inject(ActivatedRoute);
  elementRef = inject(ElementRef);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  spinner = inject(NgxSpinnerService);
  tableService = inject(TableService);
  translate = inject(TranslateService);
  loadingService = inject(LoadingService);

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.extract),
        tap((res) => {
          if (res?.IsSuccess) {
            this.extract = res.Obj;
          }
        })
      )
    );
    this.getCurrencies();
    this.getPageInit();
    this.initForm();
    await this.InitTable();
  }

  getPageInit(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService.get(`${extractsApi}/CustomesInit`).pipe(
        tap(async (res) => {
          if (res?.IsSuccess) {
            this.spinner.hide();
            this.pageInit = res?.Obj;
            this.invoiceLineKeys = res?.Obj.DetailsColumns;
            await this.InitTable();
          }
        })
      )
    );
  }

  ngAfterViewChecked(): void {
    if (this.shouldFocus) {
      setTimeout(() => {
        let selectsArr: any[] = this.selects.toArray();
        let fieldIndex = selectsArr.length - 2;
        selectsArr[fieldIndex].ngSelect.focus();
        this.shouldFocus = false;
      }, 0);
    }
  }

  async InitTable() {
    await this.initTableColumns();
    this.subs.push(
      this.translate.onLangChange.subscribe(async () => {
        await this.initTableColumns();
      })
    );
  }

  async initTableColumns() {
    this.allColumns = this.tableService.tableColumns(
      this.invoiceLineKeys,
      this.defaultSelected
    );
    [this.changedColumns, this._selectedColumns] =
      await this.tableService.storageFn(
        this.defaultSelected,
        this.defaultStorage,
        this._selectedColumns
      );
  }

  get linesArray(): FormArray {
    return this.extractForm.get('shipmentDetails') as FormArray;
  }

  changeInHideShow(ev: any): void {
    this._selectedColumns = ev.value;
    this.helpers.setItemToLocalStorage(
      this.defaultStorage,
      this._selectedColumns
    );
    if (this.helpers.checkItemFromLocalStorage(this.tableStorage)) {
      let ts = this.helpers.getItemFromLocalStorage(this.tableStorage);
      let tsIndex: any = ts?.columnOrder.findIndex(
        (el: any) => el === ev.itemValue.field
      );
      if (tsIndex >= 0) {
        ts.columnOrder.splice(tsIndex, 1);
      } else {
        ts.columnOrder.push(ev.itemValue.field);
      }
      this.helpers.setItemToLocalStorage(this.tableStorage, ts);
    }
  }

  columnsReorder(ev: any): void {
    this._selectedColumns = ev.columns;
    this.helpers.setItemToLocalStorage(this.defaultStorage, ev.columns);
  }

  getCurrencies(): void {
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPOS_HREmployee/GetCurrencyForDropDown`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.currencies = res.Obj.Currencies;
              if (!this.extract) {
                let defaultCurrency = this.currencies.find(
                  (el: any) => el.IsDefault
                );
                this.extractForm.patchValue({
                  currencyId: defaultCurrency?.Id,
                });
              }
            }
          })
        )
    );
  }

  remove(i: number) {
    this.linesArray.removeAt(i);
    this.getTotalsOfInvoice();
  }

  initForm(): void {
    let porShipmentName;
    let porArrivalName;
    let id;
    let nameAr;
    let nameEn;
    let branchId;
    let code;
    let notes;
    let supplierId;
    let acidNo;
    let hsCode;
    let weight;
    let count;
    let uniteId;
    let currencyId;
    let invCustomsType;
    let docDate: any = new Date();
    let paymentType = 1;
    let paymentTCondition = 1;
    let dueDate;
    let invoiceNo;
    let bankId;
    let versionNo;
    let versionType;
    let versionDate;
    let porShipmentId;
    let porArrivalId;
    let NavigationId;
    let shipmentDate;
    let arrivalDate;
    let containerId;
    let no46;
    let date46;
    let dateDetection;
    let dateAdoption;
    let claimnumber;
    let finalValue;
    let dueValue;
    let datePayment;
    let dateDisbursement;
    let invoiceValue = 0;
    let totalInvoice = 0;
    let totalDisc = 0;
    let totalInvoiceAfterDisc = 0;
    let totalInvoiceVatAmount = 0;
    let totalInvoiceAfterVat = 0;
    let cash;
    let visa;
    let debt;
    let countryCode;
    let countryName;
    // not in api
    let supplierDiscount = 0;
    if (this.extract) {
      countryCode = this.extract.CountryCode;
      countryName = this.extract.CountryName;
      id = this.extract.Id;
      nameAr = this.extract.NameAr;
      nameEn = this.extract.NameEn;
      branchId = this.extract.BranchId;
      code = this.extract.Code;
      notes = this.extract.Notes;
      supplierId = this.extract.supplierId;
      acidNo = this.extract.AcidNo;
      hsCode = this.extract.HsCode;
      weight = this.extract.Weight;
      count = this.extract.count;
      uniteId = this.extract.UniteId;
      currencyId = this.extract.CurrencyId;
      invCustomsType = this.extract.invCustomsType;
      docDate = this.extract.DocDate ? new Date(this.extract.DocDate) : null;
      paymentType = this.extract.PaymentType;
      paymentTCondition = this.extract.paymentTCondition;
      dueDate = this.extract.DueDate ? new Date(this.extract.DueDate) : null;
      invoiceNo = this.extract.InvoiceNo;
      bankId = this.extract.BankId;
      versionNo = this.extract.VersionNo;
      versionType = this.extract.VersionType;
      versionDate = this.extract.VersionDate
        ? new Date(this.extract.VersionDate)
        : null;
      porShipmentId = this.extract.PorShipmentId;
      porArrivalId = this.extract.PorArrivalId;
      NavigationId = this.extract.NavigationId;
      shipmentDate = this.extract.ShipmentDate
        ? new Date(this.extract.ShipmentDate)
        : null;
      arrivalDate = this.extract.ArrivalDate
        ? new Date(this.extract.ArrivalDate)
        : null;
      containerId = this.extract.ContainerId;
      no46 = this.extract.No46;
      date46 = this.extract.Date46 ? new Date(this.extract.Date46) : null;
      dateDetection = this.extract.DateDetection
        ? new Date(this.extract.DateDetection)
        : null;
      dateAdoption = this.extract.dateAdoption
        ? new Date(this.extract.dateAdoption)
        : null;
      claimnumber = this.extract.Claimnumber;
      finalValue = this.extract.FinalValue;
      dueValue = this.extract.DueValue;
      datePayment = this.extract.DatePayment
        ? new Date(this.extract.DatePayment)
        : null;
      dateDisbursement = this.extract.DateDisbursement
        ? new Date(this.extract.DateDisbursement)
        : null;
      invoiceValue = this.extract.InvoiceValue;
      totalInvoice = this.extract.TotalInvoice;
      totalDisc = this.extract.TotalDisc;
      totalInvoiceAfterDisc = this.extract.TotalInvoiceAfterDisc;
      totalInvoiceVatAmount = this.extract.TotalInvoiceVatAmount;
      totalInvoiceAfterVat = this.extract.TotalInvoiceAfterVat;
      cash = this.extract.Cash;
      visa = this.extract.Visa;
      debt = this.extract.Debt;
      porArrivalName = this.extract.PorArrivalName;
      porShipmentName = this.extract.PorShipmentName;

      this.customArrivalName = [
        { Id: this.extract.PorArrivalId, NameAr: porArrivalName },
      ];
      this.customShipment = [
        { Id: this.extract.PorShipmentId, NameAr: porShipmentName },
      ];
    }
    this.extractForm = this.fb.group({
      porArrivalName: [porArrivalName],
      porShipmentName: [porShipmentName],
      supplierDiscount: [supplierDiscount],
      countryCode: [countryCode],
      countryName: [countryCode],
      id: [id],
      nameAr: [nameAr, [Validators.required]],
      nameEn: [nameEn],
      branchId: [branchId],
      code: [code],
      notes: [notes],
      supplierId: [supplierId, [Validators.required]],
      acidNo: [acidNo],
      hsCode: [hsCode],
      weight: [weight],
      count: [count],
      uniteId: [uniteId],
      currencyId: [currencyId],
      invCustomsType: [invCustomsType],
      docDate: [docDate],
      paymentType: [paymentType],
      paymentTCondition: [paymentTCondition],
      dueDate: [dueDate],
      invoiceNo: [invoiceNo],
      bankId: [bankId],
      versionNo: [versionNo],
      versionType: [versionType],
      versionDate: [versionDate],
      porShipmentId: [porShipmentId],
      porArrivalId: [porArrivalId],
      NavigationId: [NavigationId],
      shipmentDate: [shipmentDate],
      arrivalDate: [arrivalDate],
      containerId: [containerId],
      no46: [no46],
      date46: [date46],
      dateDetection: [dateDetection],
      dateAdoption: [dateAdoption],
      claimnumber: [claimnumber],
      finalValue: [finalValue],
      dueValue: [dueValue],
      datePayment: [datePayment],
      dateDisbursement: [dateDisbursement],
      invoiceValue: [invoiceValue],
      totalInvoice: [totalInvoice],
      totalDisc: [totalDisc],
      totalInvoiceAfterDisc: [totalInvoiceAfterDisc],
      totalInvoiceVatAmount: [totalInvoiceVatAmount],
      totalInvoiceAfterVat: [totalInvoiceAfterVat],
      cash: [cash],
      visa: [visa],
      debt: [debt],
      shipmentDetails: this.fb.array([this.newLine()]),
    });

    if (this.extract?.ShipmentDetails?.length) {
      this.linesArray.clear();
      this.extract.ShipmentDetails.forEach((line: any) => {
        this.addNewLine(line);
      });
      this.addNewLine();
    }
  }

  newLine(value?: any): FormGroup {
    let id;
    let nameAr = 'مستخلص جمركى';
    let nameEn;
    let branchId;
    let notes;
    let shipmentId;
    let containerId;
    let containerCode;
    let containerName;
    let price = 0;
    let quantity = 0;
    let totalPrice = 0;
    let totalPriceAfterVat = 0;
    let totalPriceAfterDiscount = 0;
    let discount = 0;
    let discountPercent = 0;
    let supplierDiscount = 0;
    let vat = 0;
    let vatAmount = 0;
    let totalDisc = 0;
    if (value) {
      id = value?.Id;
      nameAr = value?.NameAr;
      nameEn = value?.NameEn;
      branchId = value?.BranchId;
      notes = value?.Notes;
      shipmentId = value?.ShipmentId;
      containerId = value?.ContainerId;
      containerCode = value?.ContainerCode;
      containerName = value?.ContainerName;
      price = value?.Price;
      quantity = value?.Quantity;
      totalPrice = value?.TotalPrice;
      totalPriceAfterVat = value?.TotalPriceAfterVat;
      totalPriceAfterDiscount = value?.TotalPriceAfterDiscount;
      discount = value?.Discount;
      discountPercent = value?.DiscountPercent;
      supplierDiscount = value?.SupplierDiscount;
      vat = value?.Vat;
      vatAmount = value?.VatAmount;
      totalDisc = value?.TotalDisc;
    }
    return this.fb.group({
      id: [id],
      nameAr: [nameAr],
      nameEn: [nameEn],
      branchId: [branchId],
      notes: [notes],
      shipmentId: [shipmentId],
      containerId: [containerId],
      containerCode: [containerCode],
      containerName: [containerName],
      price: [price],
      quantity: [quantity],
      totalPrice: [totalPrice],
      totalPriceAfterVat: [totalPriceAfterVat],
      totalPriceAfterDiscount: [totalPriceAfterDiscount],
      discount: [discount],
      discountPercent: [discountPercent],
      supplierDiscount: [supplierDiscount],
      vat: [vat],
      vatAmount: [vatAmount],
      totalDisc: [totalDisc],
    });
  }

  addNewLine(value?: any): void {
    if (value) {
      this.linesArray.push(this.newLine(value));
      return;
    }
    this.shouldFocus = true;
    this.linesArray.push(this.newLine());
  }

  selectedContainer(ev: any, i: number): void {
    let form = this.linesArray.controls[i];
    form.patchValue({
      containerCode: ev?.code || null,
      containerName: ev?.Name || null,
    });
    if (!this.checkHasEmptyLine()) {
      this.addNewLine();
    }
  }

  selectedSupplier(ev: any): void {
    this.supplierDiscountPercent = ev?.DiscountPercentage || 0;
    this.getSupplierDiscount();
  }

  getLinesArrayTotalBeforeDiscount() {
    return this.linesArray.controls
      .map((line: any) => line.value?.['price'] * line.value?.['quantity'] || 0)
      .reduce((acc, curr) => acc + curr, 0);
  }

  getSupplierDiscount(): void {
    let totalPrice = this.helpers.formArrayTotals(
      this.linesArray,
      'totalPrice'
    );
    let supplierDiscount = (this.supplierDiscountPercent / 100) * totalPrice;
    this.extractForm.patchValue({
      supplierDiscount,
    });
    this.linesArray.controls.forEach((control, i: number) => {
      let price = control.get('price')?.value;
      let quantity = control.get('quantity')?.value;
      let totalBeforeDiscount = price * quantity;
      let p1 = this.getLinesArrayTotalBeforeDiscount()
        ? totalBeforeDiscount / this.getLinesArrayTotalBeforeDiscount()
        : 0;
      control.patchValue({
        supplierDiscount: p1 * supplierDiscount,
      });
      this.runCalculations(i);
    });
  }

  runCalculations(i: number): void {
    let form = this.linesArray.controls[i];
    let price: any = form.get('price')?.value;
    let qty: any = form.get('quantity')?.value;
    let discount: any = form.get('discount')?.value;
    let supplierDiscount: any = form.get('supplierDiscount')?.value;
    let totalDisc = supplierDiscount + discount;
    let vat: any = form.get('vat')?.value;
    let totalPriceAfterVat: any = form.get('totalPriceAfterVat')?.value;
    let totalPrice = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      price * qty
    );
    let totalPriceAfterDiscount = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      totalPrice - totalDisc
    );
    let p3 = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      totalPriceAfterDiscount * vat
    );
    let vatAmount = this.helpers.roundToDecimal(this.roundToTwoNums, p3 / 100);
    totalPriceAfterVat = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      totalPriceAfterDiscount + vatAmount
    );
    form.patchValue({
      totalPrice,
      totalPriceAfterDiscount,
      vatAmount,
      totalDisc,
      totalPriceAfterVat,
    });
    this.getTotalsOfInvoice();
  }

  calculateDiscountInLines(i: any, type?: string) {
    let form = this.linesArray.controls[i];
    let quantity: any = form.get('quantity')?.value;
    let price: any = form.get('price')?.value;
    let discount: any = form.get('discount')?.value;
    let discountPercent: any = form.get('discountPercent')?.value;
    let totalBeforeDiscount = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      price * quantity
    );
    if (type === 'discountValue') {
      discountPercent = (discount / totalBeforeDiscount) * 100;
      form.patchValue({ discountPercent });
    } else {
      discount = (discountPercent / 100) * totalBeforeDiscount;
      form.patchValue({ discount });
    }
    this.runCalculations(i);
    this.getSupplierDiscount();
  }

  getTotalsOfInvoice(): void {
    let totalInvoice = this.helpers.formArrayTotals(
      this.linesArray,
      'totalPrice'
    );
    let totalDisc = this.helpers.formArrayTotals(this.linesArray, 'totalDisc');
    let totalVat = this.helpers.formArrayTotals(this.linesArray, 'vatAmount');
    let totalInvoiceAfterDisc = this.helpers.formArrayTotals(
      this.linesArray,
      'totalPriceAfterDiscount'
    );
    let totalInvoiceAfterVat = this.helpers.formArrayTotals(
      this.linesArray,
      'totalPriceAfterVat'
    );

    this.extractForm.patchValue({
      totalInvoice: this.helpers.roundToDecimal(
        this.roundToTwoNums,
        totalInvoice
      ),
      totalDisc: this.helpers.roundToDecimal(this.roundToTwoNums, totalDisc),
      totalInvoiceAfterDisc: this.helpers.roundToDecimal(
        this.roundToTwoNums,
        totalInvoiceAfterDisc
      ),
      totalInvoiceVatAmount: this.helpers.roundToDecimal(
        this.roundToTwoNums,
        totalVat
      ),
      totalInvoiceAfterVat: this.helpers.roundToDecimal(
        this.roundToTwoNums,
        totalInvoiceAfterVat
      ),
    });
    this.fillPaymentMethodWithTotal();
  }

  fillPaymentMethodWithTotal(): void {
    let paymentType = this.extractForm.get('paymentType')!.value;
    let netTotal = this.extractForm.get('totalInvoiceAfterVat')!.value;
    let visa = this.extractForm.get('visa')!.value;
    const paymentValues: any = {
      1: { cash: netTotal - visa, debt: 0 },
      2: { debt: netTotal - visa, cash: 0 },
    };
    if (paymentValues[paymentType]) {
      this.extractForm.patchValue(paymentValues[paymentType]);
    }
  }

  changeInVisa(ev: any): void {
    if (ev.value >= 0) {
      let paymentType = this.extractForm.get('paymentType')!.value;
      let netTotal = this.extractForm.get('totalInvoiceAfterVat')!.value;
      let cash = this.extractForm.get('cash')!.value;
      let debt = this.extractForm.get('debt')!.value;
      const paymentValues: any = {
        1: { cash: netTotal - debt - ev.value },
        2: { debt: netTotal - cash - ev.value },
      };
      if (paymentValues[paymentType]) {
        this.extractForm.patchValue(paymentValues[paymentType]);
      }
      return;
    }
  }

  changeInCash(ev: any): void {
    if (ev.value >= 0) {
      let val = ev.value;
      let equivalent = this.extractForm.get('totalInvoiceAfterVat')!.value;
      let visa = this.extractForm.get('visa')!.value;
      this.extractForm.patchValue({
        debt: equivalent - visa - val,
      });
    }
  }

  checkHasEmptyLine(): boolean {
    return this.linesArray.controls.some(
      (control) => !control.value['containerId']
    );
  }

  selectedCountry(ev: any): void {
    this.extractForm.patchValue({
      countryName: ev?.Name || null,
    });
  }

  selectedPortShipment(ev: any): void {
    this.extractForm.patchValue({
      porShipmentName: ev ? `${ev?.NameAr} - ${ev?.Code}` : null,
    });
  }
  selectedPortArrival(ev: any): void {
    this.extractForm.patchValue({
      porArrivalName: ev ? `${ev?.NameAr} - ${ev?.Code}` : null,
    });
  }

  submit(): void {
    let formValue = {
      ...this.extractForm.value,
      docDate: this.helpers.formatDate(this.extractForm.value.docDate),
      dueDate: this.helpers.formatDate(this.extractForm.value.dueDate),
      versionDate: this.helpers.formatDate(this.extractForm.value.versionDate),
      shipmentDate: this.helpers.formatDate(
        this.extractForm.value.shipmentDate
      ),
      arrivalDate: this.helpers.formatDate(this.extractForm.value.arrivalDate),
      date46: this.helpers.formatDate(this.extractForm.value.date46),
      dateDetection: this.helpers.formatDate(
        this.extractForm.value.dateDetection
      ),
      dateAdoption: this.helpers.formatDate(
        this.extractForm.value.dateAdoption
      ),
      datePayment: this.helpers.formatDate(this.extractForm.value.datePayment),
      dateDisbursement: this.helpers.formatDate(
        this.extractForm.value.dateDisbursement
      ),
      shipmentDetails: this.linesArray.controls
        .map((control) => control.value)
        .filter((item: any) => item['containerId']),
    };
    if (!formValue.shipmentDetails.length) {
      this.toast.show('addAtLeastOneItem', { classname: Toast.error });
      return;
    }
    this.helpers.cleanNullValues(formValue);
    this.loadingService.start();
    if (this.extract) {
      firstValueFrom(
        this.dataService.put(`${extractsApi}/UpdateShipment`, formValue).pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.toast.show(Toast.updated, { classname: Toast.success });
              this.router.navigateByUrl('/shipments');
            }
          })
        )
      );
      return;
    }
    firstValueFrom(
      this.dataService.post(`${extractsApi}/AddShipment`, formValue).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.loadingService.stop();
            this.toast.show(Toast.added, { classname: Toast.success });
            this.router.navigateByUrl('/shipments');
          }
        })
      )
    );
  }
  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe());
  }
}
