import {
  inject,
  OnInit,
  OnDestroy,
  Component,
  HostListener,
  AfterViewChecked,
  ViewChildren,
  QueryList,
} from '@angular/core';
import {
  FormGroup,
  FormArray,
  Validators,
  FormBuilder,
  FormControl,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import { Toast } from '@enums/toast.enum';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { CommonModule } from '@angular/common';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { MultiSelectModule } from 'primeng/multiselect';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { LoadingService } from '@services/loading.service';
import { USER_PROFILE } from '@constants/general.constant';
import { HelpersService } from '@services/helpers.service';
import { NgbModal, NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import {
  apiUrl,
  generalLookupsApi,
  insuranceCompaniesApi,
} from '@constants/api.constant';
import { CustomTableService } from '@services/custom-table.service';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ColumnValuePipe } from '@pipes/column-value.pipe';
import { Subscription, firstValueFrom, map, tap } from 'rxjs';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { ShiftDataComponent } from '../../../basic-data/shifts/shift-data/shift-data.component';
import { RestrictionsDetailsComponent } from '../restrictions-details/restrictions-details.component';
import { NotesClassificationsDrawerComponent } from '../notes-classifications-drawer/notes-classifications-drawer.component';
import { AddClientShortcutComponent } from 'src/app/pages/clients/clients/add-client-shortcut/add-client-shortcut.component';
import { NgxSpinnerService } from 'ngx-spinner';
import { SaleInvoiceSummaryComponent } from '../sale-invoice-summary/sale-invoice-summary.component';
import { otherDiscountsPopupComponent } from '../other-discounts-popup/other-discounts-popup.component';

@Component({
  standalone: true,
  imports: [
    FormsModule,
    TableModule,
    RouterModule,
    CommonModule,
    ButtonModule,
    InlineSVGModule,
    TranslateModule,
    FormatValuePipe,
    ColumnValuePipe,
    MultiSelectModule,
    ReactiveFormsModule,
    SubmitButtonComponent,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    ColumnValuePipe,
    FormatValuePipe,
  ],
  selector: 'app-add-new-sales-invoice',
  templateUrl: './add-new-sales-invoice.component.html',
})
export class AddNewSalesInvoiceComponent
  implements OnInit, AfterViewChecked, OnDestroy
{
  router = inject(Router);
  fb = inject(FormBuilder);
  modal = inject(NgbModal);
  toast = inject(ToastService);
  route = inject(ActivatedRoute);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  spinner = inject(NgxSpinnerService);
  translate = inject(TranslateService);
  offcanvasService = inject(NgbOffcanvas);
  loadingService = inject(LoadingService);
  tableService = inject(CustomTableService);

  @ViewChildren(EbtikarSelectComponent)
  selects!: QueryList<EbtikarSelectComponent>;
  @ViewChildren(EbtikarInputComponent)
  calendars!: QueryList<EbtikarInputComponent>;

  units: any = [];
  saleInvoice: any;
  items: any[] = [];
  roundToTwoNums: any;
  changedColumns: any;
  columnToFocus: number | null = 1;
  invoiceLineKeys: any[];
  invoiceInitObj: any;
  allColumns: any[] = [];
  salesPersons: any[] = [];
  subs: Subscription[] = [];
  customClient: any[] = [];
  selectedScreenSettings: any;
  customInsuranceCompany: any[] = [];
  barcodeItems: any[] = [];
  customProject: any[] = [];
  customSaleOrder: any = [];
  ScreenSettings: any[] = [];
  userProfile = USER_PROFILE;
  identityNoNote = new FormControl();
  clientNameNote = new FormControl();
  phoneNumberNote = new FormControl();
  customSaleOffer: any[] = [];
  salesInvoiceForm: FormGroup;
  _selectedColumns: any[] = [];
  offersList: any[] = [];
  IsTaxIncluded = false;
  isCheckBalance = false;
  appliedDiscount = '';
  customOtherAccount: any[] = [];
  tableStorage = 'salesInvoiceLines-table';
  clientsApi = `${generalLookupsApi}/CustomerByTerm`;
  defaultStorage = 'salesInvoiceLines-default-selected';
  itemsByCodeApi = `${generalLookupsApi}/GetItemBycode`;
  itemsByTermApi = `${generalLookupsApi}/GetAllItemsByTrim`;
  projectsApi = `${generalLookupsApi}/GetPagedProjectByTrim`;
  itemsByBarcodeApi = `${generalLookupsApi}/GetItemByBarcode`;
  offerPriceApi = `${generalLookupsApi}/GetPagedSalesOfferByTrim`;
  insuranceCompaniesApi = `${insuranceCompaniesApi}/GetInsuranceCompanyPagedList`;
  otherAccountApi = `${apiUrl}/XtraAndPOS_FinanceSettings/AccountsSearch`;

  paymentTypes = [
    { name: 'cash', value: 1 },
    { name: 'debt', value: 2 },
    { name: 'visa', value: 3 },
    { name: 'OtherPayment', value: 4 },
  ];
  visaTrxTypes = [
    { name: 'Mada', value: 1 },
    { name: 'Transfer', value: 2 },
  ];
  defaultSelected: any[] = [
    { field: 'No', header: 'No' },
    { field: 'ProductBarcode', header: 'Barcode' },
    { field: 'ItemID', header: 'item' },
    { field: 'UniteId', header: 'unit' },
    { field: 'Quantity', header: 'quantity' },
    { field: 'Price', header: 'price' },
    { field: 'PriceIncludeVat', header: 'priceIncludeVat' },
    { field: 'Discount', header: 'discount' },
    { field: 'DiscountPercent', header: 'DiscountPercent' },
    { field: 'TotalPriceAfterDiscount', header: 'totalPriceBeforeVat' },
    { field: 'Balance', header: 'balance' },
    { field: 'Vat', header: 'vat' },
    { field: 'TotalPriceAfterVat', header: 'TotalPrice' },
  ];

  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent) {
    if (event.key === 'ArrowDown') {
      if (!this.checkHasEmptyLine()) {
        this.addNewLine();
      }
    }
  }

  ngAfterViewChecked(): void {
    if (this.columnToFocus !== null) {
      const colIndex: number = this.columnToFocus;
      setTimeout(() => {
        this.helpers.focusCellInTable(colIndex);
        this.columnToFocus = null;
      });
    }
  }

  addRowIfLast(rowIndex: number, columnIndex: number): void {
    if (rowIndex === this.linesArray.length - 1) {
      this.addNewLine();
      this.columnToFocus = columnIndex;
    }
  }

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        tap(async (res) => {
          if (res?.saleInvoice && res?.saleInvoice?.IsSuccess) {
            this.saleInvoice = res?.saleInvoice?.Obj;
            this.selectedScreenSettings = res?.saleInvoice?.Obj.ScreenSeting;
            this.customClient = [
              {
                Id: this.saleInvoice.inv?.ClientId,
                NameAr: this.saleInvoice.inv?.ClientName,
                VatClient: this.saleInvoice?.Client?.VatClient,
                // ||
                // this.saleInvoice?.Clients?.VatClient,
              },
            ];
            this.customInsuranceCompany = [
              {
                Id: this.saleInvoice.inv?.InsuranceCompanyId,
                NameAr: this.saleInvoice.inv?.InsuranceCompanyName,
              },
            ];
            this.customProject = [
              {
                Id: this.saleInvoice.inv?.DocProjectId,
                NameAr: this.saleInvoice.inv?.DocProjectName,
              },
            ];
            this.customSaleOffer = [
              {
                Id: this.saleInvoice.inv?.SaleOfferId,
                NameAr: this.saleInvoice.inv?.SaleOfferName,
              },
            ];
          }
          this.initForm();
          this.salesInvoiceInit();
        })
      )
    );
    this.getSalesPersons();
    await this.InitTable();
    this.IsTaxIncluded =
      this.helpers.getItemFromLocalStorage(USER_PROFILE)?.IsTaxIncluded;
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
    [this.allColumns, this.changedColumns, this._selectedColumns] =
      await this.tableService.initTableColumns(
        this.invoiceLineKeys,
        this.defaultSelected,
        this.defaultStorage,
        this._selectedColumns
      );
  }

  changeInHideShow(ev: any): void {
    this._selectedColumns = this.tableService.hideShowColumns(
      ev,
      this._selectedColumns,
      this.defaultStorage,
      this.tableStorage
    );
  }

  columnsReorder(ev: any): void {
    this._selectedColumns = ev.columns;
    this.helpers.setItemToLocalStorage(this.defaultStorage, ev.columns);
  }

  getSalesPersons(): void {
    firstValueFrom(
      this.dataService.get(`${generalLookupsApi}/GetSalesPersons`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.salesPersons = res.Obj;
          }
        })
      )
    );
  }

  salesInvoiceInit(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService.get(`${generalLookupsApi}/SalesInvoiceInit?Trx=1`).pipe(
        tap(async (res) => {
          if (res?.IsSuccess) {
            this.spinner.hide();
            this.handleInvoiceInitialization(res.Obj);
          }
        })
      )
    );
  }

  async handleInvoiceInitialization(res: any) {
    this.invoiceInitObj = res;
    this.roundToTwoNums = this.invoiceInitObj.roundedToTwoNo;
    this.invoiceLineKeys = [...res.DetailsColumns, 'Balance'];
    this.helpers.checkSettingsOptions(
      this.invoiceInitObj,
      this.defaultStorage,
      this.defaultSelected
    );
    await this.InitTable();
    if (!this.saleInvoice) {
      this.setDefaultValues();
    }
    if (this.invoiceInitObj?.isSalesPerson) {
      this.helpers.setFormControlValidator(this.salesInvoiceForm, 'salesManId');
    }
    if (this.saleInvoice && this.invoiceInitObj?.IsGold) {
      this.clientNameNote.setValue(
        this.saleInvoice.inv.SaleInvNotes[0]?.NoteText
      );
      this.identityNoNote.setValue(
        this.saleInvoice.inv.SaleInvNotes[1]?.NoteText
      );
      this.phoneNumberNote.setValue(
        this.saleInvoice.inv.SaleInvNotes[2]?.NoteText
      );
    }
  }

  setDefaultValues(): void {
    this.customClient = [this.invoiceInitObj.DefaultClient];
    this.salesInvoiceForm.patchValue({
      treasuryId: this.invoiceInitObj.empTreasury,
      clientId: this.invoiceInitObj.DefaultClient?.Id,
      prescriptionGlasses:
        this.invoiceInitObj.DefaultClient?.PrescriptionGlasses,
      rSph: this.invoiceInitObj.DefaultClient?.RSph,
      lSph: this.invoiceInitObj.DefaultClient?.LSph,
      rCyl: this.invoiceInitObj.DefaultClient?.RCyl,
      lCyl: this.invoiceInitObj.DefaultClient?.LCyl,
      paymentType: this.helpers.getItemFromLocalStorage(this.userProfile)
        .PaymentType
        ? this.invoiceInitObj.PaymentType
        : this.invoiceInitObj.isSalesPerson && !this.invoiceInitObj.isCashier
        ? 2
        : 1,
      storeId: this.invoiceInitObj?.empStore || null,
    });
    if (this.invoiceInitObj?.DefaultClient?.DefaultDiscPer) {
      this.appliedDiscount = 'totalDiscRate';
      this.salesInvoiceForm.patchValue({
        totalDiscRate: this.invoiceInitObj.DefaultClient.DefaultDiscPer,
      });
    }
    if (this.invoiceInitObj?.ShowEmpAsSalesMan) {
      this.salesInvoiceForm.patchValue({
        salesManId: this.invoiceInitObj.employee.Id,
      });
    }
  }

  initForm(): void {
    let otherPayment = 0;
    let otherPaymentAccountId;
    let otherPaymentAccountCode;
    let otherPaymentAccountName;
    let id;
    let insuranceCompanyId;
    let rCyl;
    let lCyl;
    let rSph;
    let lSph;
    let prescriptionGlasses;
    let no;
    let serial;
    let screenSetingId;
    let branchId;
    let clientId;
    let paymentType;
    let docDate = new Date();
    let notes;
    let bankId;
    let isPendingPayment = false;
    let treasuryId;
    let exchangePrice = 1;
    let clientType;
    let docType;
    let storeId;
    let isMobile = false;
    let visaTrxType;
    let visaTrxNo;
    let cash = 0;
    let visa = 0;
    let debt = 0;
    let salesManId;
    let salesManName;
    let totalInvoiceVatAmount = 0;
    let totalInvoiceAfterVat = 0;
    let totalDisc = 0;
    let totalDiscRate = 0;
    let totalInvoiceAfterDisc = 0;
    let docProjectId;
    let docProjectName;
    let saleOfferId;
    let saleOrderId;
    let saleOfferName;
    let saleOrderName;
    let tobagoVatAmount = 0;
    let saleNotAffectStorage;
    let wa;
    let insuranceCompanyName;
    let otherDisc = 0;
    let totalInvoiceAfterVatIncluded = 0;
    let totalInvoice = 0;
    let numberType = true;
    let workByPriceWithVat;
    if (this.saleInvoice) {
      workByPriceWithVat = this.saleInvoice.inv?.WorkByPriceWithVat;
      totalInvoice = this.saleInvoice.inv?.TotalInvoice;
      otherDisc = this.saleInvoice.inv?.OtherDisc;
      totalInvoiceAfterVatIncluded =
        this.saleInvoice.inv?.TotalInvoiceAfterVatIncluded;
      no = this.saleInvoice.inv?.No;
      serial = this.saleInvoice.inv?.serial;
      saleNotAffectStorage = this.saleInvoice.inv?.SaleNotAffectStorage;
      screenSetingId = this.saleInvoice?.inv?.ScreenSetingId || null;
      id = this.saleInvoice.inv.Id;
      branchId = this.saleInvoice.inv.BranchId;
      clientId = this.saleInvoice.inv?.ClientId || null;
      docProjectId = this.saleInvoice.inv?.DocProjectId || null;
      docProjectName = this.saleInvoice.inv?.DocProjectName;
      paymentType = this.saleInvoice.inv?.PaymentType;
      docDate = new Date(this.saleInvoice.inv?.DocDate);
      notes = this.saleInvoice.inv?.Notes;
      bankId = this.saleInvoice.inv?.BankId || null;
      isPendingPayment = this.saleInvoice.inv?.IsPendingPayment;
      treasuryId = this.saleInvoice.inv?.TreasuryId;
      exchangePrice = this.saleInvoice.inv?.ExchangePrice;
      clientType = this.saleInvoice.inv?.ClientType;
      docType = this.saleInvoice.inv?.DocType;
      storeId = this.saleInvoice.inv?.StoreId;
      isMobile = this.saleInvoice.inv.IsMobile;
      visaTrxType = this.saleInvoice.inv.VisaTrxType;
      visaTrxNo = this.saleInvoice.inv.VisaTrxNo;
      totalDisc = this.saleInvoice.inv.TotalDisc;
      totalDiscRate = this.saleInvoice.inv.TotalDiscRate;
      totalInvoiceVatAmount = this.saleInvoice.inv.TotalInvoiceVatAmount;
      totalInvoiceAfterVat = this.saleInvoice.inv.TotalInvoiceAfterVat;
      cash = this.saleInvoice.inv.Cash;
      visa = this.saleInvoice.inv.Visa;
      debt = this.saleInvoice.inv.Debt;
      otherPayment = this.saleInvoice.inv.OtherPayment;
      otherPaymentAccountId =
        this.saleInvoice.inv.OtherPaymentAccountId || null;
      otherPaymentAccountCode = this.saleInvoice.inv.OtherPaymentAccountCode;
      otherPaymentAccountName = this.saleInvoice.inv.OtherPaymentAccountName;
      this.customOtherAccount = [
        { Id: otherPaymentAccountId, NameAr: otherPaymentAccountName },
      ];
      salesManId = this.saleInvoice.inv.SalesManId || null;
      totalInvoiceAfterDisc = this.saleInvoice.inv?.TotalInvoiceAfterDisc;
      saleOfferId = this.saleInvoice.inv?.SaleOfferId || null;
      saleOfferName = this.saleInvoice.inv?.SaleOfferName;
      saleOrderId = this.saleInvoice.inv?.SaleOrderId || null;
      saleOrderName = this.saleInvoice.inv?.SaleOrderName || null;
      salesManName = this.saleInvoice.inv.SalesManName;
      tobagoVatAmount = this.saleInvoice.inv.TobagoVatAmount;
      insuranceCompanyId = this.saleInvoice.inv?.InsuranceCompanyId || null;
      insuranceCompanyName = this.saleInvoice.inv?.InsuranceCompanyName;
      prescriptionGlasses = this.saleInvoice?.Client?.length
        ? this.saleInvoice?.Client?.PrescriptionGlasses
        : this.saleInvoice?.Clients?.PrescriptionGlasses;
      rSph = this.saleInvoice?.Client?.length
        ? this.saleInvoice?.Client?.RSph
        : this.saleInvoice?.Clients?.RSph;
      lSph = this.saleInvoice?.Client?.length
        ? this.saleInvoice?.Client?.LSph
        : this.saleInvoice?.Clients?.LSph;
      rCyl = this.saleInvoice?.Client?.length
        ? this.saleInvoice?.Client?.RCyl
        : this.saleInvoice?.Clients?.RCyl;
      lCyl = this.saleInvoice?.Client?.length
        ? this.saleInvoice?.Client?.LCyl
        : this.saleInvoice?.Clients?.LCyl;
      this.customSaleOrder = [{ Id: saleOrderId, NameAr: saleOrderName }];
    }
    this.salesInvoiceForm = this.fb.group({
      otherPaymentAccountId: [otherPaymentAccountId],
      otherPaymentAccountCode: [otherPaymentAccountCode],
      otherPaymentAccountName: [otherPaymentAccountName],
      otherPayment: [otherPayment],
      id: [id],
      workByPriceWithVat: [workByPriceWithVat],
      totalInvoice: [totalInvoice],
      no: [no],
      wa: [wa],
      rCyl: [rCyl],
      lCyl: [lCyl],
      rSph: [rSph],
      lSph: [lSph],
      otherDisc: [otherDisc],
      totalInvoiceAfterVatIncluded: [totalInvoiceAfterVatIncluded],
      prescriptionGlasses: [prescriptionGlasses],
      insuranceCompanyId: [insuranceCompanyId],
      insuranceCompanyName: [insuranceCompanyName],
      serial: [serial],
      screenSetingId: [screenSetingId],
      branchId: [branchId],
      saleNotAffectStorage: [saleNotAffectStorage],
      clientId: [clientId, [Validators.required]],
      paymentType: [paymentType],
      docDate: [docDate],
      notes: [notes],
      totalDisc: [totalDisc],
      cash: [cash],
      visa: [visa],
      bankId: [bankId],
      debt: [debt],
      isPendingPayment: [isPendingPayment],
      treasuryId: [treasuryId],
      exchangePrice: [exchangePrice],
      clientType: [clientType],
      docType: [docType],
      storeId: [storeId, [Validators.required]],
      isMobile: [isMobile],
      visaTrxType: [visaTrxType],
      visaTrxNo: [visaTrxNo],
      totalInvoiceVatAmount: [totalInvoiceVatAmount],
      totalInvoiceAfterVat: [totalInvoiceAfterVat],
      salesManId: [salesManId],
      totalInvoiceAfterDisc: [totalInvoiceAfterDisc],
      docProjectId: [docProjectId],
      docProjectName: [docProjectName],
      saleOfferId: [saleOfferId],
      saleOfferName: [saleOfferName],
      saleOrderId: [saleOrderId],
      saleOrderName: [saleOrderName],

      totalDiscRate: [totalDiscRate],
      salesManName: [salesManName],
      tobagoVatAmount: [tobagoVatAmount],
      numberType: [numberType],
      saleInvoiceDetails: this.fb.array([this.newLine()]),
      saleInvNotesDto: this.fb.array([]),
      saleInvoiceDiscountDtos: this.fb.array([]),
    });
    if (this.saleInvoice?.inv?.SaleInvoiceDetails?.length) {
      this.displaySaleInvoiceLines();
    }
    if (this.saleInvoice?.inv?.SaleInvNotes?.length) {
      this.saleInvoice.inv.SaleInvNotes.forEach((line: any) => {
        this.addNewClassification(line);
      });
    }
    if (this.saleInvoice?.inv?.SaleInvoiceDiscounts?.length) {
      this.getSaleInvoiceDiscounts(this.saleInvoice?.inv?.SaleInvoiceDiscounts);
    }
    if (this.saleInvoice?.inv?.SaleInvoiceReqDiscounts?.length) {
      this.getSaleInvoiceDiscounts(
        this.saleInvoice?.inv?.SaleInvoiceReqDiscounts
      );
    }
  }

  changeInLinePrice(i: number) {
    this.salesInvoiceForm.patchValue({
      workByPriceWithVat: false,
    });
    this.applyOffers(i);
  }

  getSaleInvoiceDiscounts(list: any[]) {
    list.forEach((line: any) => {
      this.otherDiscountsArray.push(
        this.fb.group({
          id: [line?.Id],
          nameAr: [line?.NameAr],
          nameEn: [line?.NameEn],
          branchId: [line?.BranchId],
          accTreeId: [line?.AccTreeId],
          accTreeeName: [line?.AccTreeeName],
          accTreeCode: [line?.AccTreeCode],
          discVal: [line?.DiscVal],
          discRatio: [line?.DiscRatio],
          saleInvoiceId: [line?.SaleInvoiceId],
          notes: [line?.Notes],
        })
      );
    });
  }

  get otherDiscountsArray(): FormArray {
    return this.salesInvoiceForm.get('saleInvoiceDiscountDtos')! as FormArray;
  }

  selectedInsuranceCompany(ev: any): void {
    if (!ev) return;
    this.linesArray.clear();
    this.addNewLine();
    this.getTotalsOfInvoice();
    this.salesInvoiceForm.patchValue({
      insuranceCompanyName: ev?.NameAr || ev?.NameEn || null,
    });
    this.appliedDiscount = ev?.DiscountRatio ? 'totalDiscRate' : '';
    this.salesInvoiceForm.patchValue({
      totalDisc: 0,
      totalDiscRate: ev?.DiscountRatio ? ev.DiscountRatio : 0,
    });
  }

  displaySaleInvoiceLines(): void {
    this.saleInvoice.inv.SaleInvoiceDetails.forEach((line: any, i: number) => {
      this.items[i] = [
        {
          Id: line.ItemID,
          NameAr: line?.NameAr,
          NameEn: line?.NameEn,
        },
      ];
      let unitObj = this.saleInvoice.ItemList[i].ItemUnits.find(
        (el: any) => el.UnitId === line?.UniteId
      );
      this.units[i] = [{ unitId: unitObj?.UnitId, name: unitObj?.UnitName }];
      let newLine = {
        ...line,
        ItemID: line.ItemID,
        ProductBarcode: line.ProductBarcode,
        ProductCode: line?.ProductCode || null,
      };
      this.addNewLine(newLine, i);
      this.getBalance({ Id: this.saleInvoice.ItemUnitList[i].Id }, i);
    });
  }

  newLine(value?: any): FormGroup {
    let priceIncludeVat = 0;
    let productBarcode;
    let itemID;
    let uniteId;
    let productId;
    let vat = 0;
    let vatAmount = 0;
    let quantity = 0;
    let balance = 0;
    let price = 0;
    let discount = 0;
    let discountPercent = 0;
    let totalPriceAfterVat = 0;
    let totalPriceAfterDiscount = 0;
    let isProductFree = false;
    let productGtin;
    let patchCode;
    let expirationDate;
    let count = 0;
    let notes;
    let isProductBonus;
    let isHasBonus;
    let productCode;
    let tobagoVat = 0;
    let tobagoVatAmount = 0;
    let itemType;
    let offerItemchek;
    let wa;
    if (value) {
      priceIncludeVat = value.PriceIncludeVat;
      productCode = value?.ProductCode;
      productBarcode = value.ProductBarcode;
      itemID = value.ItemID;
      uniteId = value.UniteId;
      productId = value.ProductId;
      vat = value.Vat;
      vatAmount = value.VatAmount;
      itemType = value.ItemType_sale;
      quantity = value.Quantity;
      balance = value.Balance;
      price = value.Price;
      discount = value.Discount;
      discountPercent = value.DiscountPercent;
      totalPriceAfterVat = value.TotalPriceAfterVat;
      isProductFree = value.IsProductFree;
      productGtin = value?.ProductGtin;
      patchCode = value.PatchCode;
      expirationDate = value.ExpirationDate
        ? new Date(value.ExpirationDate)
        : null;
      count = value.Count;
      notes = value?.Notes;
      totalPriceAfterDiscount = value?.TotalPriceAfterDiscount;
      isHasBonus = value?.IsHasBonus;
      isProductBonus = value?.IsProductBonus;
      tobagoVat = value?.TobagoVat;
      tobagoVatAmount = value?.TobagoVatAmount;
      offerItemchek = value.OfferItemchek;
    }
    return this.fb.group({
      priceIncludeVat: [priceIncludeVat],
      wa: [wa],
      itemType: [itemType],
      isHasBonus: [isHasBonus],
      isProductBonus: [isProductBonus],
      productBarcode: [productBarcode],
      itemID: [itemID],
      uniteId: [uniteId],
      vat: [vat],
      vatAmount: [vatAmount],
      productId: [productId],
      quantity: [quantity],
      balance: [balance],
      price: [price],
      discount: [discount],
      discountPercent: [discountPercent],
      totalPriceAfterVat: [totalPriceAfterVat],
      isProductFree: [isProductFree],
      productGtin: [productGtin],
      patchCode: [patchCode],
      expirationDate: [expirationDate],
      count: [count],
      notes: [notes],
      totalPriceAfterDiscount: [totalPriceAfterDiscount],
      productCode: [productCode],
      tobagoVat: [tobagoVat],
      tobagoVatAmount: [tobagoVatAmount],
      offerItemchek: [offerItemchek],
    });
  }

  addItemsAsBonus(i: number): void {
    let form = this.linesArray.controls[i];
    if (
      this.invoiceInitObj.AllowToGiveBonus &&
      form.get('isHasBonus')!.value &&
      !this.linesArray.controls[i + 1]?.get('isProductBonus')!.value
    ) {
      let newLine = {
        ProductBarcode: form.get('productBarcode')!.value,
        ItemID: form.get('itemID')!.value,
        UniteId: form.get('uniteId')!.value,
        Vat: 0,
        Price: 0,
        TotalPriceAfterVat: 0,
        TotalPriceAfterDiscount: 0,
        Balance: 0,
        VatAmount: 0,
        Quantity: 1,
        Discount: 0,
        DiscountPercent: 0,
        ProductId: form.get('productId')!.value,
        IsProductBonus: true,
      };
      this.items[i + 1] = this.items[i];
      this.units[i + 1] = this.units[i];
      this.addNewLine(newLine, i + 1);
    }
  }

  addNewLine(value?: any, i?: any): void {
    if (value) {
      this.linesArray.controls.splice(i, 0, this.newLine(value));
      return;
    }
    this.linesArray.push(this.newLine());
  }

  get classificationsArray(): FormArray {
    return this.salesInvoiceForm.get('saleInvNotesDto') as FormArray;
  }

  addNewClassification(value?: any) {
    if (value) {
      this.classificationsArray.push(this.newClassification(value));
      return;
    }
    this.classificationsArray.push(this.newClassification());
  }

  newClassification(value?: any) {
    let saleInvoiceId;
    let id;
    let noteText;
    let noteSubject;
    if (value) {
      id = value.Id;
      saleInvoiceId = value?.SaleInvoiceId;
      noteText = value.NoteText;
      noteSubject = value.NoteSubject;
    }
    return this.fb.group({
      id: [id],
      noteText: [noteText],
      noteSubject: [noteSubject],
      saleInvoiceId: [saleInvoiceId],
    });
  }

  get linesArray(): FormArray {
    return this.salesInvoiceForm.get('saleInvoiceDetails') as FormArray;
  }

  getScreenSetting(ev: any): void {
    this.selectedScreenSettings = ev;
    if (!ev) {
      this.salesInvoiceForm.patchValue({
        saleNotAffectStorage: null,
        no: null,
        serial: null,
      });
      return;
    }
    this.salesInvoiceForm.patchValue({
      workByPriceWithVat:
        ev?.SalePriceIncluded || this.invoiceInitObj.PriceIncludeVat,
    });
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/SaleInvoiceServiceNew/GetSaleInvoiceSerial?id=${ev.Id}`)
        .pipe(
          tap((res) => {
            if (res.IsSuccess) {
              this.spinner.hide();
              this.salesInvoiceForm.patchValue({
                saleNotAffectStorage: ev?.SaleNotAffectStorage,
                no: res.Obj.No,
                serial: res.Obj.Serial,
              });
              this.columnToFocus = 1;
            }
          })
        )
    );
  }

  selectedItemByBarcode(ev: any, i: number, ci: number): void {
    let form = this.linesArray.controls[i];
    if (!ev) return;
    if (
      form.get('productId')!.value &&
      ev?.Id !== form.get('productId')!.value
    ) {
      this.removeFreeItems(i);
    }
    if (ev?.Item?.Type == 1 && !this.salesInvoiceForm.get('storeId')!.value) {
      this.toast.show('selectStoreFirst', {
        classname: Toast.error,
      });
      form.patchValue({ productBarcode: null });
      return;
    }
    this.items[i] = ev ? [ev.Item] : [];
    this.units[i] = ev ? [{ unitId: ev?.UnitId, name: ev?.UnitName }] : [];
    this.linesArray.controls[i].patchValue({
      itemType: ev?.Item?.Type || null,
      productCode: ev?.ItemCode || null,
      productBarcode: ev?.Barcode || null,
      itemID: ev?.ItemId || null,
      productId: ev?.Id || null,
      uniteId: ev?.UnitId || null,
      vat: ev?.Vat || 0,
      quantity: ev ? 1 : 0,
      price: 0,
      balance: 0,
      totalPriceAfterVat: 0,
      totalPriceAfterDiscount: 0,
      productGtin: ev?.Gtin || null,
      isHasBonus: ev?.Item?.HasBonus || false,
      expirationDate: ev?.expirydate
        ? this.helpers.convertDateStringToDate(ev?.expirydate)
        : null,
      patchCode: ev?.patchcode || null,
      tobagoVat: ev ? ev?.TobagoVat : null,
      wa: ev?.WA,
      // tobagoVatAmount: ev ? ev?.TobagoVatAmount : null,
    });
    this.isCheckBalance = true;
    this.getBalance(ev, i);
    this.getPrice(ev, i);
    if (ev?.Item?.HasBonus) {
      this.addItemsAsBonus(i);
    }
    this.addRowIfLast(i, ci);
  }

  selectedItemByName(ev: any, i: number, ci: number): void {
    let form = this.linesArray.controls[i];
    if (ev?.Type == 1 && !this.salesInvoiceForm.get('storeId')!.value) {
      this.toast.show('selectStoreFirst', {
        classname: Toast.error,
      });
      form.patchValue({ itemID: null });
      return;
    }
    ev?.ItemUnits?.forEach((el: any) => {
      el.Type = ev.Type;
      el.name = el.UnitName;
      el.unitId = el.UnitId;
    });
    this.items[i] = ev ? [ev] : [];
    this.units[i] = ev ? ev?.ItemUnits : [];
    form.patchValue({
      vat: ev ? ev?.Vat : 0,
      quantity: ev ? 1 : 0,
      itemID: ev ? ev?.Id : null,
      isHasBonus: ev ? ev?.HasBonus : false,
      price: 0,
      balance: 0,
      discount: 0,
      totalPriceAfterVat: 0,
      totalPriceAfterDiscount: 0,
      productId: null,
      productBarcode: null,
      productGtin: null,
      uniteId: this.invoiceInitObj?.ItemWithSmallUnit
        ? ev?.ItemUnits[0]?.unitId
        : null,
      productCode: null,
    });
    if (this.invoiceInitObj?.ItemWithSmallUnit) {
      this.selectedUnit(ev?.ItemUnits[0], i, ci);
    }
  }

  selectItemByCode(ev: any, i: number, ci: number) {
    let form = this.linesArray.controls[i];
    if (ev?.Item?.Type == 1 && !this.salesInvoiceForm.get('storeId')!.value) {
      this.toast.show('selectStoreFirst', {
        classname: Toast.error,
      });
      form.patchValue({ productCode: null });
      return;
    }
    this.items[i] = ev ? [ev.Item] : [];
    this.units[i] = ev ? [{ unitId: ev?.UnitId, name: ev?.UnitName }] : [];
    this.linesArray.controls[i].patchValue({
      itemType: ev?.Item?.Type || null,
      productBarcode: ev?.Barcode || null,
      itemID: ev?.ItemId || null,
      productId: ev?.Id || null,
      uniteId: ev?.UnitId || null,
      vat: ev?.Vat || 0,
      quantity: ev ? 1 : 0,
      price: 0,
      balance: 0,
      totalPriceAfterVat: 0,
      totalPriceAfterDiscount: 0,
      productGtin: ev?.Gtin || null,
      isHasBonus: ev?.Item?.HasBonus || false,
      expirationDate: ev?.expirydate
        ? this.helpers.convertDateStringToDate(ev?.expirydate)
        : null,
      patchCode: ev?.patchcode || null,
      tobagoVat: ev ? ev?.TobagoVat : null,
      tobagoVatAmount: ev ? ev?.TobagoVatAmount : null,
    });
    if (ev) {
      this.isCheckBalance = true;
      this.getBalance(ev, i);
      this.getPriceByUnitId(ev, i);
      if (ev?.Item?.HasBonus) {
        this.addItemsAsBonus(i);
      }
      this.addRowIfLast(i, ci);
    }
  }

  selectedUnit(ev: any, i: any, ci: number): void {
    if (!ev) return;
    let form = this.linesArray.controls[i];
    form.patchValue({
      productId: ev ? ev?.Id : null,
      price: ev ? ev?.Price : null,
      productBarcode: ev ? ev?.Barcode : null,
      productGtin: ev ? ev?.Gtin : null,
      productCode: ev ? ev?.Code : null,
      tobagoVat: ev ? ev?.TobagoVat : null,
      itemType: ev?.Type || null,
      wa: ev?.WA,
    });

    if (this.invoiceInitObj?.PriceIncludeVat) {
      let aaa = ev?.Price / 1.15;
      console.log(aaa);
      this.linesArray.controls[i].patchValue({
        price: aaa,
      });
    }
    this.isCheckBalance = true;
    this.getBalance(ev, i);
    this.newInvoiceCalc(i);
    this.addRowIfLast(i, ci - 1);
  }

  getBalance(ev: any, i: number): void {
    if (ev?.Type == 2 || ev?.Item?.Type == 2) return;
    let quantity = this.linesArray.controls[i].get('quantity')?.value;
    let params = {
      itemUnitId: ev.Id,
      storeId: this.salesInvoiceForm.get('storeId')!.value,
    };
    firstValueFrom(
      this.dataService
        .get(`${generalLookupsApi}/GetItemBalanceFromStorage`, {
          params,
        })
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.linesArray.controls[i].patchValue({ balance: res.Obj });
              if (
                this.isCheckBalance &&
                res.Obj < quantity &&
                this.invoiceInitObj?.saleByMinus == false
              ) {
                this.toast.show('itemBalanceNotAllowed', {
                  classname: Toast.error,
                });
                this.remove(i);
                this.items[i] = [];
                this.units[i] = [];
                this.addNewLine();
              }
            }
          })
        )
    );
  }

  getPrice(ev: any, i: number): void {
    let form = this.linesArray.controls[i];
    if (form.get('isProductBonus')!.value) {
      return;
    }
    firstValueFrom(
      this.dataService
        .get(`${generalLookupsApi}/ItemPriceList`, {
          params: { barcode: ev.Barcode },
        })
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              console.log(this.invoiceInitObj?.PriceIncludeVat);

              // if (this.salesInvoiceForm.get('workByPriceWithVat')!.value)
              if (this.invoiceInitObj?.PriceIncludeVat) {
                let aaa = res.Obj.price / 1.15;
                console.log(aaa);

                this.linesArray.controls[i].patchValue({
                  price: aaa,
                });
                // this.linesArray.controls[i].patchValue({
                //   priceIncludeVat: res.Obj.price,
                // });
              } else {
                this.linesArray.controls[i].patchValue({
                  price: res.Obj.price,
                });
              }
              this.offersList.push({
                productId: res.Obj.productId,
                ...res.Obj.offers,
              });
              this.applyOffers(i);
            }
          })
        )
    );
  }

  getPriceByUnitId(ev: any, i: number): void {
    let form = this.linesArray.controls[i];
    if (form.get('isProductBonus')!.value) {
      return;
    }
    firstValueFrom(
      this.dataService
        .get(`${generalLookupsApi}/ItemUnitPriceList`, {
          params: {
            id: ev.Id,
            clientId: this.salesInvoiceForm.get('clientId')!.value,
          },
        })
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.linesArray.controls[i].patchValue({ price: res.Obj.price });
              this.offersList.push({
                productId: res.Obj.productId,
                ...res.Obj.offers,
              });
              this.applyOffers(i);
            }
          })
        )
    );
  }

  getItemOffers(i: number) {
    let form = this.linesArray.controls[i];
    return this.offersList.find(
      (el) => el.productId == form.get('productId')!.value
    );
  }

  applyOffers(i: number): void {
    debugger;
    let form = this.linesArray.controls[i];
    let quantity: any = form.get('quantity')?.value;
    let price: any = form.get('price')?.value;
    let itemOffer = this.getItemOffers(i);
    let howManyDiscount = Math.floor(quantity / itemOffer?.ItemQty);

    switch (itemOffer?.typeofer) {
      case 1: {
        let freeDiscount =
          howManyDiscount *
          (itemOffer?.ItemQty * price) *
          (itemOffer.ItemDiscount / 100);
        form.patchValue({
          discount: quantity >= itemOffer?.ItemQty ? freeDiscount : 0,
          discountPercent:
            quantity >= itemOffer?.ItemQty ? itemOffer?.ItemDiscount : 0,
        });
        this.changeLineDiscountPercent(i);
        break;
      }
      case 2: {
        let freeDiscount = howManyDiscount * itemOffer.ItemDiscountVal;
        form.patchValue({
          discount: quantity >= itemOffer?.ItemQty ? freeDiscount : 0,
        });
        this.changeLineDiscount(i);
        break;
      }
      case 3: {
        quantity >= itemOffer?.ItemQty
          ? this.addFreeItems(i)
          : this.removeFreeItems(i);
        this.newInvoiceCalc(i);
        if (this.appliedDiscount == 'totalDiscRate') {
          this.applyInvoiceTotalDiscPercent();
        }
        if (this.appliedDiscount == 'totalDisc') {
          this.applyInvoiceTotalDiscountVal();
        }
        break;
      }
      default: {
        if (this.salesInvoiceForm.get('workByPriceWithVat')!.value) {
          this.priceIncludeVatNew(i);
        }
        if (!this.salesInvoiceForm.get('workByPriceWithVat')!.value) {
          this.newInvoiceCalc(i);
        }
        if (this.appliedDiscount == 'totalDiscRate') {
          this.applyInvoiceTotalDiscPercent();
        }
        if (this.appliedDiscount == 'totalDisc') {
          this.applyInvoiceTotalDiscountVal();
        }
      }
    }
  }

  addFreeItems(i: number): void {
    let form = this.linesArray.controls[i];
    let quantity: any = form.get('quantity')?.value;
    let itemOffer = this.getItemOffers(i);
    let parentId = form.get('productId')!.value;
    let howManyDiscount = Math.floor(quantity / itemOffer?.ItemQty);
    let freeItemsLines: any[] = this.linesArray.controls.filter(
      (control: any) => parentId === control.value?.offerItemchek
    );
    if (freeItemsLines?.length) {
      freeItemsLines.forEach((el) => {
        let index = itemOffer?.freeitems.findIndex(
          (obj: any) => el.value.productId === obj.ProductId
        );
        el.patchValue({
          quantity: howManyDiscount
            ? howManyDiscount * itemOffer?.freeitems[index]?.FreeItemQuantity
            : itemOffer?.freeitems[index]?.FreeItemQuantity,
        });
      });
      return;
    }
    if (itemOffer?.freeitems?.length) {
      itemOffer.freeitems.forEach((obj: any, index: number) => {
        this.items[i + index + 1] = [
          {
            Id: obj.ItemId,
            NameAr: obj.ItemUniteName,
          },
        ];
        this.units[i + index + 1] = [
          {
            unitId: obj.UniteId,
            name: obj.UnitName,
          },
        ];
        let newLine = {
          ProductBarcode: obj.Barcode,
          ItemID: obj.ItemId,
          UniteId: obj.UniteId,
          Vat: 0,
          Price: 0,
          TotalPriceAfterVat: 0,
          Balance: 0,
          VatAmount: 0,
          Quantity: howManyDiscount
            ? howManyDiscount * obj.FreeItemQuantity
            : obj.FreeItemQuantity,
          Discount: 0,
          DiscountPercent: 0,
          TotalPriceAfterDiscount: 0,
          ProductId: obj.ProductId,
          IsProductFree: true,
          OfferItemchek: obj?.FreeItemId,
        };
        this.addNewLine(newLine, i + index + 1);
      });
    }
  }

  removeFreeItems(i: number): void {
    let form = this.linesArray.controls[i];
    let parentId = form.get('productId')!.value;
    let freeItems: any[] = this.linesArray.value.filter(
      (obj: any) => parentId === obj?.offerItemchek
    );
    if (freeItems?.length) {
      freeItems.forEach((el) => {
        let i = this.linesArray.value.findIndex(
          (ele: any) => el.offerItemchek === ele?.offerItemchek
        );
        this.linesArray.removeAt(i);
      });
    }
  }

  remove(i: number): void {
    let form = this.linesArray.controls[i];
    if (form.get('isHasBonus')!.value) {
      this.linesArray.removeAt(i + 1);
      this.linesArray.removeAt(i);
      this.getTotalsOfInvoice();
      return;
    }
    this.removeFreeItems(i);
    let offerIndex = this.offersList?.findIndex(
      (el) => el.productId == form.get('productId')!.value
    );
    if (offerIndex >= 0) {
      this.offersList.splice(offerIndex, 1);
    }
    this.linesArray.removeAt(i);
    this.getTotalsOfInvoice();
  }

  changeStore(ev: any): void {
    this.linesArray.clear();
    this.addNewLine();
    if (ev) this.columnToFocus = 1;
  }

  openShiftDetails(): void {
    const offCanvasRef = this.offcanvasService.open(ShiftDataComponent, {
      position: this.translate.currentLang == 'ar' ? 'start' : 'end',
      scroll: true,
      panelClass: 'w-100 w-md-75 w-lg-50',
    });
  }

  openClientShortCut(): void {
    const modalRef = this.modal.open(AddClientShortcutComponent, {
      scrollable: true,
    });
    modalRef.result.then((res) => {
      if (res) {
        this.salesInvoiceInit();
      }
    });
  }

  openRestrictionsDetails(): void {
    const offCanvasRef = this.offcanvasService.open(
      RestrictionsDetailsComponent,
      {
        position: this.translate.currentLang == 'ar' ? 'start' : 'end',
        scroll: true,
        panelClass: 'w-100 w-md-75',
        animation: true,
      }
    );
    offCanvasRef.componentInstance.restrictionsDetails = this.saleInvoice.gl;
    offCanvasRef.componentInstance.saleInvoiceId = this.saleInvoice.inv.Id;
    offCanvasRef.componentInstance.saleInvoice = this.checkInvoice();
  }

  checkHasEmptyLine(): boolean {
    return this.linesArray.controls.some((control) => !control.value['itemID']);
  }

  addCustomNotesClassifications(): any[] {
    if (!this.saleInvoice) {
      for (let i = 0; i < 3; i++) {
        this.addNewClassification();
      }
    }
    this.classificationsArray.controls[0].patchValue({
      noteSubject: 'اسم العميل',
      noteText: this.clientNameNote.value,
    });
    this.classificationsArray.controls[1].patchValue({
      noteSubject: 'رقم الهويه',
      noteText: this.identityNoNote.value,
    });
    this.classificationsArray.controls[2].patchValue({
      noteSubject: 'رقم الجوال',
      noteText: this.phoneNumberNote.value,
    });
    return this.classificationsArray.value;
  }

  openNotesClassificationsDrawer(): void {
    const offCanvasRef = this.offcanvasService.open(
      NotesClassificationsDrawerComponent,
      {
        position: this.translate.currentLang == 'ar' ? 'start' : 'end',
        scroll: true,
        panelClass: 'w-100 w-md-75',
        animation: true,
      }
    );
    offCanvasRef.componentInstance.notesClassifications =
      this.saleInvoice?.inv?.SaleInvNotes;
    offCanvasRef.result.then((result) => {
      if (result) {
        result.forEach((obj: any) => {
          this.addNewClassification({
            NoteText: obj?.noteText,
            NoteSubject: obj?.noteSubject,
            Id: obj?.id,
            SaleInvoiceId: obj?.invoiceId,
          });
        });
      }
    });
  }

  selectedProject(ev: any): void {
    if (!ev) return;
    this.salesInvoiceForm.patchValue({ docProjectName: ev?.NameAr });
  }

  selectedSalesPerson(ev: any): void {
    if (!ev) return;
    this.salesInvoiceForm.patchValue({ salesManName: ev?.NameAr });
  }

  invoiceSummary(): void {
    if (!this.saleInvoice) {
      const modalRef = this.modal.open(SaleInvoiceSummaryComponent);
      modalRef.componentInstance.invoiceSummary = {
        TotalInvoice: this.getLinesArrayTotalBeforeDiscount(),
        TotalDiscount: this.salesInvoiceForm.value.totalDisc,
        TotalNet: this.salesInvoiceForm.value.totalInvoiceAfterDisc,
        totalCost: this.linesArray.value
          .filter((line: any) => line.productId != null)
          .map((line: any) => line.quantity * (line?.wa || 0))
          .reduce((acc: number, curr: number) => acc + curr, 0),
      };
      return;
    }
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .get(
          `${apiUrl}/SaleInvoiceServiceNew/GetSaleInvoiceSummary?id=${this.saleInvoice.inv.Id}`
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.spinner.hide();
              const modalRef = this.modal.open(SaleInvoiceSummaryComponent);
              modalRef.componentInstance.invoiceSummary = res.Obj;
            }
          })
        )
    );
  }

  getOfferPriceData(offerPrice: any): void {
    if (!offerPrice) return;
    this.customClient = [
      {
        Id: offerPrice?.ClientId,
        NameAr: offerPrice?.ClientName,
      },
    ];
    this.salesInvoiceForm.patchValue({
      cash: offerPrice.Cash,
      debt: offerPrice.Debt,
      visa: offerPrice.Visa,
      clientId: offerPrice?.ClientId,
      totalDisc: offerPrice.TotalDisc,
      totalInvoiceVatAmount: offerPrice.TotalInvoiceVatAmount,
      totalInvoiceAfterVat: offerPrice.TotalInvoiceAfterVat,
      totalInvoiceAfterDisc: offerPrice.TotalInvoiceAfterDisc,
      saleOfferName: offerPrice.NameAr,
      paymentType: offerPrice?.PaymentType,
    });
    this.linesArray.clear();
    offerPrice.SaleOfferPriceDetails?.forEach((line: any, i: number) => {
      this.items[i] = [
        {
          Id: line.ItemID,
          NameAr: line?.NameAr,
          NameEn: line?.NameEn,
        },
      ];
      this.units[i] = [{ unitId: line?.UniteId, name: line?.UniteName }];
      let newLine = {
        ...line,
        ItemID: line.ItemID || null,
        ProductBarcode: line.ProductBarcode || null,
      };
      this.linesArray.push(this.newLine(newLine));
      this.getBalance({ Id: line.ProductId }, i);
    });
  }

  getLinesArrayTotalBeforeDiscount(): number {
    return this.linesArray.controls
      .map((line: any) => line.value?.['price'] * line.value?.['quantity'] || 0)
      .reduce((acc, curr) => acc + curr, 0);
  }

  changeClient(ev: any): void {
    if (!ev) return;
    this.linesArray.clear();
    this.addNewLine();
    this.columnToFocus = 1;
    this.getTotalsOfInvoice();
    this.salesInvoiceForm.patchValue({
      totalDisc: 0,
      totalDiscRate: 0,
    });
    this.customClient = [ev];
    let totalDiscRate = ev?.DefaultDiscPer || 0;
    this.appliedDiscount = ev?.DefaultDiscPer ? 'totalDiscRate' : '';
    this.salesInvoiceForm.patchValue({
      totalDiscRate,
      prescriptionGlasses: ev?.PrescriptionGlasses,
      rSph: ev?.RSph,
      lSph: ev?.LSph,
      rCyl: ev?.RCyl,
      lCyl: ev?.LCyl,
    });
    if (ev?.PaymentType != null) {
      this.salesInvoiceForm.patchValue({
        paymentType: ev.PaymentType,
      });
    }
  }

  notAllowedPriceInLines(arr: any[]): boolean {
    arr.forEach((obj) => {
      if (obj.isProductBonus == null) {
        obj.isProductBonus = Boolean(obj.isProductBonus);
      }
      if (obj.isProductFree == null) {
        obj.isProductFree = Boolean(obj.isProductFree);
      }
    });
    return arr.some(
      (line) =>
        line['price'] <= 0 &&
        !line['isProductFree'] &&
        !line['isProductBonus'] &&
        line['itemType'] !== 2
    );
  }

  openOtherDiscountsPopup(): void {
    const modelRef = this.modal.open(otherDiscountsPopupComponent, {
      size: 'xl',
      backdrop: 'static',
    });
    modelRef.componentInstance.form = this.salesInvoiceForm;
    modelRef.result.then((res) => {
      if (res) {
        this.fillPaymentMethodWithTotal();
      }
    });
  }

  checkInvoice() {
    let saleInvoiceDetails = this.linesArray.controls.map(
      (group) => group.value
    );
    let formValue = {
      ...this.salesInvoiceForm.value,
      docDate: this.helpers.formatDate(
        this.salesInvoiceForm.value.docDate,
        this.invoiceInitObj?.IsGold
      ),
      saleInvoiceDetails: saleInvoiceDetails.filter(
        (item: any) => item['itemID']
      ),
      saleInvNotesDto: this.invoiceInitObj?.IsGold
        ? this.addCustomNotesClassifications()
        : this.classificationsArray.value,
    };

    if (!formValue.saleInvoiceDetails.length) {
      this.toast.show('addAtLeastOneItem', { classname: Toast.error });
      return;
    }
    if (
      formValue.saleInvoiceDetails.filter((item: any) => !item['uniteId'])
        ?.length
    ) {
      this.toast.show('pleaseSelectUnit', { classname: Toast.error });
      return;
    }
    if (this.notAllowedPriceInLines(formValue.saleInvoiceDetails)) {
      this.toast.show('checkPriceInItems', { classname: Toast.error });
      return;
    }
    this.helpers.cleanNullValues(formValue);
    return formValue;
  }

  ////////////////////////////////////////////////////////// start  calc ////////////////////////
  getLineTotalPrice(i: number): number {
    let form = this.linesArray.controls[i];
    let price: any = form.get('price')?.value;
    let quantity: any = form.get('quantity')?.value;
    if (price) {
      price = this.helpers.roundToDecimal(this.roundToTwoNums, price);
      form.patchValue({ price });
    }
    return price
      ? this.helpers.roundToDecimal(this.roundToTwoNums, price * quantity)
      : 0;
  }

  getLineAfterDiscount(i: number): number {
    let form = this.linesArray.controls[i];
    if (this.appliedDiscount == 'lineDiscountPercent') {
      let discountPercent: any = form.get('discountPercent')?.value;
      form.patchValue({
        discount: (this.getLineTotalPrice(i) * discountPercent) / 100,
      });
    }
    let discount: any = form.get('discount')?.value;
    return this.helpers.roundToDecimal(
      this.roundToTwoNums,
      this.getLineTotalPrice(i) - discount
    );
  }

  getLineTobagoVatAmount(i: number): number {
    let form = this.linesArray.controls[i];
    let tobagoVat: any = form.get('tobagoVat')?.value;
    let tobagoVatAmount = 0;
    if (tobagoVat) {
      let val = (this.getLineAfterDiscount(i) * tobagoVat) / 100;
      tobagoVatAmount = this.helpers.roundToDecimal(this.roundToTwoNums, val);
    }
    return tobagoVatAmount;
  }

  getLineAfterTobagoBeforeVat(i: number) {
    let afterDiscount = this.getLineAfterDiscount(i);
    let tobagoVatAmount = this.getLineTobagoVatAmount(i);
    return this.helpers.roundToDecimal(
      this.roundToTwoNums,
      afterDiscount + tobagoVatAmount
    );
  }

  getLineVatAmount(i: number): number {
    let form = this.linesArray.controls[i];
    let vat: any = this.customClient[0]?.VatClient ? form.get('vat')?.value : 0;
    let amount = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      this.getLineAfterTobagoBeforeVat(i) * vat
    );
    return this.helpers.roundToDecimal(this.roundToTwoNums, amount / 100);
  }

  getLineAfterVat(i: number): number {
    return this.helpers.roundToDecimal(
      this.roundToTwoNums,
      this.getLineAfterTobagoBeforeVat(i) + this.getLineVatAmount(i)
    );
  }

  newInvoiceCalc(i: number): void {
    let form = this.linesArray.controls[i];
    let tobagoVatAmount = this.getLineTobagoVatAmount(i);
    let totalPriceAfterDiscount = this.getLineAfterTobagoBeforeVat(i);
    let vatAmount = this.getLineVatAmount(i);
    let totalPriceAfterVat = this.getLineAfterVat(i);
    form.patchValue({
      totalPriceAfterVat,
      priceIncludeVat: totalPriceAfterVat,
      vatAmount,
      totalPriceAfterDiscount,
      tobagoVatAmount,
    });
    this.getTotalsOfInvoice();
  }

  getTotalsOfInvoice(): void {
    debugger;
    let totalInvoiceBeforeDiscount = this.getLinesArrayTotalBeforeDiscount();
    let totalInvoiceAfterVat = this.helpers.formArrayTotals(
      this.linesArray,
      'totalPriceAfterVat'
    );
    let totalInvoiceVatAmount = this.helpers.formArrayTotals(
      this.linesArray,
      'vatAmount'
    );
    let totalInvoiceAfterDisc = this.helpers.formArrayTotals(
      this.linesArray,
      'totalPriceAfterDiscount'
    );
    let tobagoVatAmount = this.helpers.formArrayTotals(
      this.linesArray,
      'tobagoVatAmount'
    );
    let totalDisc = this.helpers.formArrayTotals(this.linesArray, 'discount');
    let totalDiscRate = 0;
    if (this.salesInvoiceForm.get('workByPriceWithVat')!.value) {
      totalDiscRate = totalInvoiceAfterVat
        ? this.helpers.roundToDecimal(
            this.roundToTwoNums,
            (totalDisc / totalInvoiceAfterVat) * 100
          )
        : 0;
    } else {
      totalDiscRate = totalInvoiceBeforeDiscount
        ? this.helpers.roundToDecimal(
            this.roundToTwoNums,
            (totalDisc / totalInvoiceBeforeDiscount) * 100
          )
        : 0;
    }

    this.salesInvoiceForm.patchValue({
      totalInvoice: this.helpers.roundToDecimal(
        this.roundToTwoNums,
        this.getLinesArrayTotalBeforeDiscount()
      ),
      totalInvoiceAfterVat: this.helpers.roundToDecimal(
        this.roundToTwoNums,
        totalInvoiceAfterVat
      ),
      totalInvoiceAfterVatIncluded: this.helpers.roundToDecimal(
        this.roundToTwoNums,
        totalInvoiceAfterVat - this.salesInvoiceForm.get('otherDisc')!.value
      ),
      totalInvoiceVatAmount: this.helpers.roundToDecimal(
        this.roundToTwoNums,
        totalInvoiceVatAmount
      ),
      totalInvoiceAfterDisc: this.helpers.roundToDecimal(
        this.roundToTwoNums,
        totalInvoiceAfterDisc
      ),
      tobagoVatAmount: this.helpers.roundToDecimal(
        this.roundToTwoNums,
        tobagoVatAmount
      ),
    });
    switch (this.appliedDiscount) {
      case 'totalDisc': {
        this.salesInvoiceForm.patchValue({ totalDiscRate });
        break;
      }
      case 'totalDiscRate': {
        this.salesInvoiceForm.patchValue({ totalDisc });
        break;
      }
      default: {
        this.salesInvoiceForm.patchValue({ totalDisc, totalDiscRate });
      }
    }
    this.fillPaymentMethodWithTotal();
  }

  changeLineDiscountPercent(i: number): void {
    let form = this.linesArray.controls[i];
    let discountPercent: any = form.get('discountPercent')?.value;
    form.patchValue({
      discount: (this.getLineTotalPrice(i) * discountPercent) / 100,
    });
    this.newInvoiceCalc(i);
  }

  changeLineDiscount(i: number): void {
    let form = this.linesArray.controls[i];
    let discount: any = form.get('discount')?.value;
    let discountPercent = this.getLineTotalPrice(i)
      ? (discount / this.getLineTotalPrice(i)) * 100
      : 0;
    form.patchValue({ discountPercent });
    this.newInvoiceCalc(i);
  }

  changeInLineQuantity(ev: any, i: number): void {
    let form = this.linesArray.controls[i];
    this.isCheckBalance = true;
    let balance = form.get('balance')?.value;
    let itemType = form.get('itemType')?.value;
    if (
      itemType == 1 &&
      balance < ev.value &&
      !this.invoiceInitObj.saleByMinus
    ) {
      this.toast.show('itemBalanceNotAllowed', {
        classname: Toast.error,
      });
      form.patchValue({ quantity: balance });
      return;
    }
    this.applyOffers(i);
  }

  fillPaymentMethodWithTotal(): void {
    let paymentType = this.salesInvoiceForm.get('paymentType')!.value;
    let totalInvoiceAfterVat = this.salesInvoiceForm.get(
      'totalInvoiceAfterVat'
    )!.value;
    let visa = this.salesInvoiceForm.get('visa')!.value;
    let otherDisc = this.salesInvoiceForm.get('otherDisc')!.value;
    if (paymentType == 4) {
      this.salesInvoiceForm
        .get('otherPaymentAccountId')
        ?.setValidators([Validators.required]);
    } else {
      this.salesInvoiceForm.get('otherPaymentAccountId')?.clearValidators();
    }
    this.salesInvoiceForm
      .get('otherPaymentAccountId')
      ?.updateValueAndValidity();

    const paymentValues: any = {
      1: {
        cash: totalInvoiceAfterVat - visa - otherDisc,
        debt: 0,
        otherPayment: 0,
      },
      2: {
        debt: totalInvoiceAfterVat - visa - otherDisc,
        cash: 0,
        otherPayment: 0,
      },
      4: {
        otherPayment: totalInvoiceAfterVat - visa - otherDisc,
        cash: 0,
        debt: 0,
      },
    };
    if (paymentValues[paymentType]) {
      this.salesInvoiceForm.patchValue(paymentValues[paymentType]);
    }
  }

  changeInVisa(ev: any): void {
    if (ev.value >= 0) {
      let paymentType = this.salesInvoiceForm.get('paymentType')!.value;
      let totalInvoiceAfterVat = this.salesInvoiceForm.get(
        'totalInvoiceAfterVat'
      )!.value;
      let cash = this.salesInvoiceForm.get('cash')!.value;
      let debt = this.salesInvoiceForm.get('debt')!.value;
      const paymentValues: any = {
        1: { cash: totalInvoiceAfterVat - debt - ev.value },
        2: { debt: totalInvoiceAfterVat - cash - ev.value },
      };
      if (paymentValues[paymentType]) {
        this.salesInvoiceForm.patchValue(paymentValues[paymentType]);
      }
    }
  }

  changeInCash(ev: any): void {
    if (ev.value >= 0) {
      let val = ev.value;
      let totalInvoiceAfterVat = this.salesInvoiceForm.get(
        'totalInvoiceAfterVat'
      )!.value;
      let visa = this.salesInvoiceForm.get('visa')!.value;
      let cash = this.salesInvoiceForm.get('cash')!.value;
      let debt = this.salesInvoiceForm.get('debt')!.value;
      let otherPayment = this.salesInvoiceForm.get('otherPayment')!.value;
      let paymentType = this.salesInvoiceForm.get('paymentType')!.value;
      this.salesInvoiceForm.patchValue({
        debt: totalInvoiceAfterVat - visa - val,
      });
    }
  }

  changeInOtherPayment(): void {
    // let paymentType = this.salesInvoiceForm.get('paymentType')!.value;
    // let cash = this.salesInvoiceForm.get('cash')!.value;
    // let visa = this.salesInvoiceForm.get('visa')!.value;
    // let debt = this.salesInvoiceForm.get('debt')!.value;
    let otherPayment = this.salesInvoiceForm.get('otherPayment')!.value;
    // let totalInvoiceAfterVat = this.salesInvoiceForm.get(
    //   'totalInvoiceAfterVat'
    // )!.value;
    // if (paymentType === 1) {
    //   if (cash >= visa) {
    //     this.salesInvoiceForm.patchValue({
    //       cash: totalInvoiceAfterVat - visa - otherPayment,
    //     });
    //   } else {
    //     this.salesInvoiceForm.patchValue({
    //       visa: totalInvoiceAfterVat - cash - otherPayment,
    //     });
    //   }
    // }
    // if (paymentType === 2) {
    //   if (cash >= debt) {
    //     this.salesInvoiceForm.patchValue({
    //       cash: totalInvoiceAfterVat - debt - visa - otherPayment,
    //     });
    //   } else {
    //     this.salesInvoiceForm.patchValue({
    //       debt: totalInvoiceAfterVat - cash - visa - otherPayment,
    //     });
    //   }
    // }

    if (otherPayment) {
      this.salesInvoiceForm
        .get('otherPaymentAccountId')
        ?.setValidators([Validators.required]);
    } else {
      this.salesInvoiceForm.get('otherPaymentAccountId')?.clearValidators();
    }
    this.salesInvoiceForm
      .get('otherPaymentAccountId')
      ?.updateValueAndValidity();
  }
  //

  updatePayments(changedField: string): void {
    const total =
      Number(this.salesInvoiceForm.get('totalInvoiceAfterVat')!.value) || 0;

    // Get all field values
    const cash = Number(this.salesInvoiceForm.get('cash')!.value) || 0;
    const debt = Number(this.salesInvoiceForm.get('debt')!.value) || 0;
    const visa = Number(this.salesInvoiceForm.get('visa')!.value) || 0;
    const otherPayment =
      Number(this.salesInvoiceForm.get('otherPayment')!.value) || 0;

    debugger;

    const payments: Record<string, number> = { cash, debt, visa, otherPayment };
    const sum = cash + debt + visa + otherPayment;
    const diff = total - sum;

    // only adjust if needed
    if (diff === 0) return;

    // find the largest field *excluding the one changed*
    const otherKeys = Object.keys(payments).filter((k) => k !== changedField);
    let largestKey = otherKeys[0];

    for (const key of otherKeys) {
      if (payments[key] > payments[largestKey]) largestKey = key;
    }

    // adjust that field by the missing amount
    payments[largestKey] += diff;

    // update form
    this.salesInvoiceForm.patchValue(
      {
        cash: payments.cash,
        debt: payments.debt,
        visa: payments.visa,
        otherPayment: payments.otherPayment,
      },
      { emitEvent: false }
    );
  }
  //

  priceIncludeVatNew(i: number) {
    this.salesInvoiceForm.patchValue({
      workByPriceWithVat: true,
    });
    let form = this.linesArray.controls[i];
    let priceIncludeVat = form.get('priceIncludeVat')?.value || 0;
    let _priceWithoutVat = form.get('price')?.value || 0;
    let quantity = form.get('quantity')?.value || 1;
    let vat = form.get('vat')?.value || 0;
    let vatRate = 1 + vat / 100;
    let discount = form.get('discount')?.value || 0;
    let discountPercent = form.get('discountPercent')?.value || 0;

    if (this.appliedDiscount == 'totalDisc') {
      this.salesInvoiceForm.patchValue({ totalDiscRate: discountPercent });
    }
    discount = (priceIncludeVat * discountPercent) / 100;
    let totalPriceAfterDiscount = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      priceIncludeVat
      // - discount
    );
    let priceWithoutVat = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      totalPriceAfterDiscount / vatRate
    );
    let vatAmount = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      (totalPriceAfterDiscount - priceWithoutVat) * quantity
    );
    let price = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      priceWithoutVat
    );
    form.patchValue({
      price,
      vatAmount,
      discountPercent,
      discount,
      priceIncludeVat: priceIncludeVat,
      totalPriceAfterDiscount: priceWithoutVat * quantity,
      totalPriceAfterVat: priceIncludeVat * quantity,
    });
    this.getTotalsOfInvoice();
  }

  ////////////////////////////////////////////////////////// end  calc ////////////////////////

  changeLineTotalPriceAfterVat(i: number): void {
    let form = this.linesArray.controls[i];
    let totalPriceAfterVat = form.get('totalPriceAfterVat')?.value || 0;
    let quantity = form.get('quantity')?.value || 1;
    let vat = form.get('vat')?.value || 0;
    let vatRate = 1 + vat / 100;
    let totalPriceAfterDiscount = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      totalPriceAfterVat / vatRate
    );
    let price = totalPriceAfterDiscount / quantity;
    let vatAmount = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      totalPriceAfterVat - totalPriceAfterDiscount
    );
    form.patchValue({
      price,
      discount: 0,
      discountPercent: 0,
      vatAmount,
      totalPriceAfterDiscount,
    });

    // if (this.appliedDiscount == 'totalDiscRate') {
    //   this.applyInvoiceTotalDiscPercent();
    // }
    this.getTotalsOfInvoice();
  }

  applyTotalAfterVatScreenSetting(i: number) {
    this.salesInvoiceForm.patchValue({
      workByPriceWithVat: true,
    });
    let form = this.linesArray.controls[i];
    let totalPriceAfterVat = form.get('totalPriceAfterVat')?.value || 0;
    let quantity = form.get('quantity')?.value || 1;
    let vat = form.get('vat')?.value || 0;
    let vatRate = 1 + vat / 100;
    let discount = form.get('discount')?.value || 0;
    let totalDisc = this.salesInvoiceForm.get('totalDisc')?.value || 0;
    let discountPercent = form.get('discountPercent')?.value || 0;

    if (this.appliedDiscount == 'totalDisc') {
      // discountPercent = (totalDisc / totalPriceAfterVat) * 100;
      // discountPercent = this.helpers.roundToDecimal(
      //   this.roundToTwoNums,
      //   (totalDisc / totalPriceAfterVat) * 100
      // );
      this.salesInvoiceForm.patchValue({ totalDiscRate: discountPercent });
    }
    discount = (totalPriceAfterVat * discountPercent) / 100;
    // if (this.appliedDiscount == 'totalDiscRate') {
    //   discount = (totalPriceAfterVat * discountPercent) / 100;
    // }
    let totalPriceAfterDiscount = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      totalPriceAfterVat - discount
    );
    let priceWithoutVat = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      totalPriceAfterDiscount / vatRate
    );
    let vatAmount = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      totalPriceAfterDiscount - priceWithoutVat
    );
    let price = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      priceWithoutVat / quantity
    );
    let priceIncludeVat = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      totalPriceAfterDiscount / quantity
    );
    form.patchValue({
      price,
      priceIncludeVat,
      vatAmount,
      discountPercent,
      discount,
      totalPriceAfterDiscount: priceWithoutVat,
    });
    // if (this.appliedDiscount == 'totalDiscRate') {
    //   this.applyInvoiceTotalDiscPercent();
    // }
    this.getTotalsOfInvoice();
  }

  changeInInvoiceTotalDiscPercent(): void {
    let totalDiscRate = this.salesInvoiceForm.get('totalDiscRate')!.value;
    this.linesArray.controls.forEach((control, i: number) => {
      control.patchValue({
        discountPercent: totalDiscRate,
      });
      if (this.salesInvoiceForm.get('workByPriceWithVat')!.value) {
        this.applyTotalAfterVatScreenSetting(i);
      } else {
        this.changeLineDiscountPercent(i);
      }
    });
  }

  applyInvoiceTotalDiscPercent(): void {
    let totalDiscRate = this.salesInvoiceForm.get('totalDiscRate')!.value;
    this.appliedDiscount = 'lineDiscountPercent';
    this.linesArray.controls.forEach((control, i: number) => {
      control.patchValue({
        discountPercent: totalDiscRate,
      });
      this.newInvoiceCalc(i);
      // if (!this.workByPriceWithVat) {
      //   let totalBeforeDiscount = this.getLineTotalPrice(i);
      //   let discount = this.helpers.roundToDecimal(
      //     this.roundToTwoNums,
      //     totalBeforeDiscount * (totalDiscRate / 100)
      //   );
      //   control.patchValue({
      //     discount,
      //     discountPercent: totalDiscRate,
      //   });
      //   this.newInvoiceCalc(i);
      //   return;
      // }
      // console.log(totalDiscRate);
      // control.patchValue({
      //   discountPercent: totalDiscRate,
      // });
      // this.applyTotalAfterVatScreenSetting(i);
    });
  }

  selectedOtherAccount(ev: any): void {
    if (!ev) {
      this.customOtherAccount = [];
      return;
    }
    this.salesInvoiceForm.patchValue({
      otherPaymentAccountName: ev?.NameAr || ev?.NameEn,
      otherPaymentAccountCode: ev?.AccCode,
    });
  }

  getLinesPriceAfterVat() {
    return this.linesArray.controls
      .map((line: any) => line.value?.['totalPriceAfterVat'] || 0)
      .reduce((acc, curr) => acc + curr, 0);
  }

  applyInvoiceTotalDiscountVal(): void {
    let totalDisc = this.salesInvoiceForm.get('totalDisc')!.value;
    let totalInvoiceAfterVat = this.getLinesPriceAfterVat();
    let totalInvoiceBeforeDiscount = this.getLinesArrayTotalBeforeDiscount();
    let totalDiscRate = 0;
    if (this.salesInvoiceForm.get('workByPriceWithVat')!.value) {
      let value = this.helpers.roundToDecimal(
        this.roundToTwoNums,
        totalInvoiceAfterVat
      );
      totalDiscRate = (totalDisc / value) * 100;
      // totalDiscRate = this.helpers.roundToDecimal(
      //   this.roundToTwoNums,
      //   (totalDisc / value) * 100
      // );
      this.linesArray.controls.forEach((control, i: number) => {
        control.patchValue({ discountPercent: totalDiscRate });
        this.applyTotalAfterVatScreenSetting(i);
      });
    } else {
      totalDiscRate = this.helpers.roundToDecimal(
        this.roundToTwoNums,
        (totalDisc / totalInvoiceBeforeDiscount) * 100
      );
      this.linesArray.controls.forEach((control, i: number) => {
        control.patchValue({
          discountPercent: totalDiscRate,
        });
        this.changeLineDiscountPercent(i);
      });
    }
    this.salesInvoiceForm.patchValue({ totalDiscRate });
  }

  submit(): any {
    let formValue = this.checkInvoice();
    this.loadingService.start();
    if (this.saleInvoice && this.saleInvoice?.inv?.Status >= 1) {
      firstValueFrom(
        this.dataService
          .put(
            `${apiUrl}/XtraAndPOS_SaleInvoiceReqNew/EditSaleInvReq?id=${this.saleInvoice?.inv?.Id}`,
            formValue
          )
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.toast.show(Toast.updated, { classname: Toast.success });
                this.router.navigateByUrl('/sales-invoice');
              }
            })
          )
      );
      return;
    }
    if (this.saleInvoice && !this.saleInvoice?.inv?.Status) {
      firstValueFrom(
        this.dataService
          .put(
            `${apiUrl}/SaleInvoiceServiceNew/UpdateSaleInvoice?id=${this.saleInvoice?.inv?.Id}`,
            formValue
          )
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.toast.show(Toast.updated, { classname: Toast.success });
                this.router.navigateByUrl('/sales-invoice');
              }
            })
          )
      );
      return;
    }
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPos_StoreInvoices/CreateInvoiceForMobile`,
          formValue
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.toast.show(Toast.added, { classname: Toast.success });
              this.router.navigateByUrl('/sales-invoice');
              if (
                this.invoiceInitObj?.PrintInvAuto &&
                !this.helpers.getItemFromLocalStorage(USER_PROFILE)
                  ?.BranchSettings?.ApproveInvoice
              ) {
                this.helpers.printPdf(
                  `${apiUrl}/XtraAndPOS_SaleInvoices/PrintInvoice`,
                  res.Obj.Id,
                  {
                    PrintType: 1,
                  }
                );
              }
            }
          })
        )
    );
  }

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe());
  }
}
