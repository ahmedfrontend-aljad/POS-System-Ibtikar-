import { CommonModule, DatePipe } from '@angular/common';
import {
  AfterViewChecked,
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  OnInit,
  QueryList,
  ViewChildren,
  inject,
} from '@angular/core';
import {
  FormArray,
  FormBuilder,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import * as XLSX from 'xlsx';
import { Toast } from '@enums/toast.enum';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { NgxSpinnerService } from 'ngx-spinner';
import { ClipboardService } from 'ngx-clipboard';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { DataService } from '@services/data.service';
import { TableService } from '@services/table.service';
import { ToastService } from '@services/toast-service';
import { MultiSelectModule } from 'primeng/multiselect';
import { NgbModal, NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { HelpersService } from '@services/helpers.service';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { LoadingService } from '@services/loading.service';
import { ColumnValuePipe } from '@pipes/column-value.pipe';
import { Subscription, firstValueFrom, map, tap } from 'rxjs';
import { apiUrl, generalLookupsApi } from '@constants/api.constant';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { FileUploadComponent } from '@components/file-upload/file-upload.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { PurchaseInvoiceRestrictionsComponent } from '../purchase-invoice-restrictions/purchase-invoice-restrictions.component';
import { PurchasesCostsComponent } from '../../purchases-costs/purchases-costs.component';

@Component({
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
    FileUploadComponent,
    EbtikarInputComponent,
    SubmitButtonComponent,
    EbtikarSelectComponent,
  ],
  selector: 'app-add-purchases-invoice',
  templateUrl: './add-purchases-invoice.component.html',
})
export class AddPurchasesInvoiceComponent
  implements OnInit, AfterViewChecked, OnDestroy
{
  @ViewChildren(EbtikarSelectComponent)
  selects!: QueryList<EbtikarSelectComponent>;
  @ViewChildren(EbtikarInputComponent)
  calendars!: QueryList<EbtikarInputComponent>;
  units: any = [];
  items: any[] = [];
  changedColumns: any;
  roundToTwoNums: any;
  toggleHeader = true;
  purchasesInvoice: any;
  defaultCurrency: any;
  invoiceLineKeys: any[];
  allColumns: any[] = [];
  barcodeItems: any[] = [];
  purchasesInvoiceInit: any;
  docNo = new FormControl();
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  selectedSupplier: any;
  columnToFocus: number | null = 1;
  purchasesInvoiceForm: FormGroup;
  customPurchaseOrder: any[] = [];
  storedValuesFromExcel: any[] = [];
  purchaseControl = new FormControl();
  formTotalDiscField = '';
  purchaseApi = `${generalLookupsApi}/GetPagedBuyInvoicesTrim`;
  tableStorage = 'purchasesInvoiceLines-table';
  defaultStorage = 'purchasesInvoiceLines-default-selected';
  itemsByTermApi = `${generalLookupsApi}/GetAllItemsByTrim`;
  itemsByBarcodeApi = `${generalLookupsApi}/GetItemByBarcode`;
  suppliersApi = `${apiUrl}/XtraAndPOS_Global/SupplierByTerm`;
  purchaseOrderApi = `${generalLookupsApi}/GetPagedBuyOfferByTrim`;
  paymentTypes = [
    { name: 'cash', value: 1 },
    { name: 'debt', value: 2 },
  ];
  defaultSelected: any[] = [
    { field: 'No', header: 'No' },
    { field: 'ProductBarcode', header: 'Barcode' },
    { field: 'ItemID', header: 'item' },
    { field: 'UniteId', header: 'unit' },
    { field: 'Quantity', header: 'quantity' },
    { field: 'Price', header: 'price' },
    { field: 'Discount', header: 'discount' },
    { field: 'DiscountPercent', header: 'DiscountPercent' },
    { field: 'Balance', header: 'balance' },
    { field: 'Vat', header: 'vat' },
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
  tableService = inject(TableService);
  translate = inject(TranslateService);
  loadingService = inject(LoadingService);
  spinner = inject(NgxSpinnerService);
  offcanvasService = inject(NgbOffcanvas);
  modal = inject(NgbModal);

  constructor(private clipboardService: ClipboardService) {
    this.clipboardService.configure({
      cleanUpAfterCopy: true,
    });
  }

  async ngOnInit() {
    this.invoiceInit();
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.purchasesInvoice),
        tap((res) => {
          if (res?.IsSuccess) {
            this.purchasesInvoice = { ...res.Obj.inv, gl: res.Obj.gl };
          }
        })
      )
    );
    this.initForm();
    await this.InitTable();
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

  invoiceInit(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPos_BuyInvoiceNewService/BuyInvoiceInit?Trx=1`)
        .pipe(
          tap(async (res) => {
            if (res?.IsSuccess) {
              this.spinner.hide();
              this.purchasesInvoiceInit = res.Obj;
              this.roundToTwoNums = this.purchasesInvoiceInit.roundedToTwoNo;
              this.invoiceLineKeys = [...res.Obj.DetailsColumns, 'Balance'];
              this.checkSettingsOptions(this.purchasesInvoiceInit);
              await this.InitTable();
              if (!this.purchasesInvoice) {
                this.fieldsWithDefaultValues();
              } else {
                let selected = res.Obj.Suppliers.find(
                  (obj: any) => obj.Id === this.purchasesInvoice.SupplierId
                );
                this.selectedSupplier = { VatClient: selected.VatClient };
                this.defaultCurrency =
                  this.purchasesInvoiceInit?.Currencies.find(
                    (el: any) => el.Id == this.purchasesInvoice.currencyId
                  );
              }
            }
          })
        )
    );
  }

  fieldsWithDefaultValues(): void {
    this.defaultCurrency = this.purchasesInvoiceInit?.Currencies.find(
      (el: any) => el.IsDefault == true
    );
    let currencyExChangeRate = this.purchasesInvoiceInit.CurrancyExchange.find(
      (el: any) => this.defaultCurrency.Id == el.CurrencyId
    );
    this.purchasesInvoiceForm.patchValue({
      currencyId: this.defaultCurrency?.Id || null,
      treasuryId: this.purchasesInvoiceInit?.empTreasury || null,
      storeId: this.purchasesInvoiceInit?.empStore || null,
      paymentType: 1,
      exchangePrice: currencyExChangeRate?.ExchangeRate || 1,
    });
    this.docNo.setValue(this.purchasesInvoiceInit.docNo);
  }

  checkSettingsOptions(res: any): void {
    if (res?.BuyForceExpirationDate) {
      this.defaultSelected.splice(-3, 0, {
        field: 'ExpirationDate',
        header: 'ExpirationDate',
      });
    }
    if (res?.PatchCode) {
      this.defaultSelected.splice(-3, 0, {
        field: 'PatchCode',
        header: 'PatchCode',
      });
    }
    if (res?.IntegrateWithRsd) {
      this.defaultSelected.push({
        field: 'ProductGtin',
        header: 'ProductGtin',
      });
    }
    if (this.helpers.checkItemFromLocalStorage(this.defaultStorage)) {
      let storedColumns: any[] = this.helpers.getItemFromLocalStorage(
        this.defaultStorage
      );
      if (!res?.BuyForceExpirationDate) {
        storedColumns = storedColumns.filter(
          (el) => el.field !== 'ExpirationDate'
        );
      }
      if (!res?.PatchCode) {
        storedColumns = storedColumns.filter((el) => el.field !== 'PatchCode');
      }
      if (!res?.IntegrateWithRsd) {
        storedColumns = storedColumns.filter(
          (el) => el.field !== 'ProductGtin'
        );
      }
      this.helpers.setItemToLocalStorage(this.defaultStorage, storedColumns);
    }
  }

  get linesArray(): FormArray {
    return this.purchasesInvoiceForm.get('buyInvoiceDetails') as FormArray;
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

  changeStore(): void {
    this.linesArray.clear();
    this.addNewLine();
    this.columnToFocus = 1;
  }

  remove(i: number) {
    this.linesArray.removeAt(i);
  }

  initForm(): void {
    let totalCost = 0;
    let isPriceScale = false;
    let id = 0;
    let no;
    let serial;
    let docDate = new Date();
    let supplierId;
    let isStoreRow = false;
    let isMobile = false;
    let currencyId;
    let currencyName;
    let exchangePrice = 1;
    let storeId;
    let treasuryId;
    let paymentType;
    let notes;
    let totalDisc = 0;
    let debt = 0;
    let cash = 0;
    let visa = 0;
    let netTotal = 0;
    let discount = 0;
    let totalDiscRate = 0;
    let taxValue = 0;
    let equivalent = 0;
    let costCenterId;
    let purchaseOrderId;
    let buyNotAffectStorage;
    let screenSetingId;
    let supplierInvoiceNo;
    let buyInvoiceCostsDto;
    if (this.purchasesInvoice) {
      totalDiscRate = this.purchasesInvoice?.TotalDiscRate;
      totalCost = this.purchasesInvoice?.TotalBuyCost;
      isPriceScale = this.purchasesInvoice?.BuyInvoiceCosts[0]?.IsPriceScale;
      no = this.purchasesInvoice?.No;
      serial = this.purchasesInvoice?.serial;
      buyNotAffectStorage = this.purchasesInvoice?.BuyNotAffectStorage;
      id = this.purchasesInvoice.Id;
      docDate = new Date(this.purchasesInvoice.DocDate);
      supplierId = this.purchasesInvoice.SupplierId || null;
      isStoreRow = this.purchasesInvoice.IsStoreRow;
      isMobile = this.purchasesInvoice.IsMobile;
      currencyId = this.purchasesInvoice.CurrencyId;
      exchangePrice = this.purchasesInvoice.ExchangePrice;
      storeId = this.purchasesInvoice.StoreId;
      treasuryId = this.purchasesInvoice.TreasuryId;
      paymentType = this.purchasesInvoice.PaymentType;
      notes = this.purchasesInvoice.Notes;
      totalDisc = this.purchasesInvoice.TotalDisc;
      netTotal = this.purchasesInvoice.TotalInvoiceAfterVat;
      discount = this.purchasesInvoice.TotalDisc;
      debt = this.purchasesInvoice.Debt;
      cash = this.purchasesInvoice.Cash;
      visa = this.purchasesInvoice.Visa;
      costCenterId = this.purchasesInvoice.CostCenterId || null;
      taxValue = this.purchasesInvoice.TotalInvoiceVatAmount;
      equivalent = this.purchasesInvoice.equalvment;
      currencyName = this.purchasesInvoice.CurrencyName;
      screenSetingId = this.purchasesInvoice?.ScreenSetingId || null;
      supplierInvoiceNo = this.purchasesInvoice?.SupplierInvoiceNo;
      this.docNo.setValue(this.purchasesInvoice.DocNo);
    }
    this.purchasesInvoiceForm = this.fb.group({
      totalDiscRate: [totalDiscRate],
      totalCost: [totalCost],
      supplierInvoiceNo: [supplierInvoiceNo],
      isPriceScale: [isPriceScale],
      id: [id],
      no: [no],
      serial: [serial],
      screenSetingId: [screenSetingId],
      buyNotAffectStorage: [buyNotAffectStorage],
      supplierId: [supplierId, [Validators.required]],
      notes: [notes],
      isMobile: [isMobile],
      exchangePrice: [exchangePrice],
      currencyId: [currencyId],
      docDate: [docDate],
      storeId: [storeId, [Validators.required]],
      treasuryId: [treasuryId],
      isStoreRow: [isStoreRow],
      discount: [discount],
      taxValue: [taxValue],
      netTotal: [netTotal],
      paymentType: [paymentType],
      debt: [debt],
      cash: [cash],
      visa: [visa],
      totalDisc: [totalDisc],
      equivalent: [equivalent],
      costCenterId: [costCenterId],
      purchaseOrderId: [purchaseOrderId],
      currencyName: [currencyName],
      buyInvoiceDetails: this.fb.array([this.newLine()]),
      buyInvoiceCostsDto: this.fb.array([]),
    });
    if (this.purchasesInvoice?.BuyInvoiceDetails?.length) {
      this.linesArray.clear();
      this.purchasesInvoice?.BuyInvoiceDetails.forEach(
        (line: any, i: number) => {
          this.items[i] = [
            {
              Id: line.ItemID,
              NameAr: line?.NameAr,
              NameEn: line?.NameEn,
            },
          ];
          this.units[i] = [{ unitId: line?.UniteId, name: line?.UniteName }];
          this.addNewLine(line, i);
          this.getBalance({ Id: line.ProductId }, i);
        }
      );
    }
    if (this.purchasesInvoice?.BuyInvoiceCosts?.length) {
      this.purchasesInvoice?.BuyInvoiceCosts.forEach((obj: any, i: number) => {
        this.purchasesCostsArray.push(
          this.fb.group({
            buyInvoiceId: [obj?.BuyInvoiceId],
            buyInvoiceName: [obj?.BuyInvoiceName],
            accTreeId: [obj?.AccTreeId],
            curancyId: [obj?.CurancyId],
            effecentPrice: [obj?.EffecentPrice],
            accTreeName: [obj?.AccTreeName],
            reverseAccTreeId: [obj?.ReverseAccTreeId],
            reverseAccTreeName: [obj?.ReverseAccTreeName],
            price: [obj?.Price],
            isPriceScale: [obj?.IsPriceScale],
            isVatScale: [obj?.IsVatScale],
            costsVatPercent: [obj?.CostsVatPercent],
          })
        );
      });
    }
  }

  newLine(value?: any): FormGroup {
    let itemID;
    let cost;
    let productBarcode;
    let productId;
    let uniteId;
    let unitName;
    let quantity = 0;
    let price = 0;
    let discount = 0;
    let discountPercent = 0;
    let vat = 0;
    let balance = 0;
    let vatAmount = 0;
    let totalPriceAfterDiscount = 0;
    let totalPriceAfterVat = 0;
    let patchCode;
    let expirationDate;
    let itemName;
    let productGtin;
    if (value) {
      discountPercent = value.DiscountPercent;
      cost = value.Cost;
      itemID = value.ItemID || null;
      productBarcode = value.ProductBarcode || null;
      productId = value.ProductId;
      uniteId = value.UniteId || null;
      unitName = value.UniteName;
      itemName = value?.NameEn
        ? value?.NameAr + '-' + value?.NameEn
        : value?.NameAr;
      quantity = value.Quantity;
      price = value.Price;
      discount = value.Discount;
      discountPercent = value.DiscountPercent;
      vat = value.Vat;
      vatAmount = value.VatAmount;
      totalPriceAfterDiscount = value.TotalPriceAfterDiscount;
      totalPriceAfterVat = value.TotalPriceAfterVat;
      patchCode = value.PatchCode;
      expirationDate = value.ExpirationDate
        ? new Date(value.ExpirationDate)
        : null;
      productGtin = value?.ProductGtin;
    }

    return this.fb.group({
      discountPercent: [discountPercent],
      price: [price],
      cost: [cost],
      discount: [discount],
      totalPriceAfterDiscount: [totalPriceAfterDiscount],
      vat: [vat],
      vatAmount: [vatAmount],
      itemID: [itemID],
      quantity: [quantity],
      uniteId: [uniteId],
      unitName: [unitName],
      productId: [productId],
      productBarcode: [productBarcode],
      totalPriceAfterVat: [totalPriceAfterVat],
      balance: [balance],
      patchCode: [patchCode],
      expirationDate: [expirationDate],
      itemName: [itemName],
      productGtin: [productGtin],
    });
  }

  addNewLine(value?: any, i?: any): void {
    if (value) {
      // this.linesArray.controls.splice(i, 0, this.newLine(value));
      this.linesArray.push(this.newLine(value));

      return;
    }
    this.linesArray.push(this.newLine());
  }

  selectedItemByBarcode(ev: any, i: number, ci: number): void {
    let form = this.linesArray.controls[i];
    if (!ev) {
      this.items[i] = [];
      this.units[i] = [];
      form.patchValue({
        uniteId: null,
        unitName: null,
        itemID: null,
        itemName: null,
        vat: null,
        productId: null,
      });
      return;
    }
    if (!this.purchasesInvoiceForm.get('storeId')!.value) {
      this.toast.show('selectStoreFirst', {
        classname: Toast.error,
      });
      form.patchValue({ productBarcode: null });
      return;
    }
    this.items[i] = [ev.Item];
    this.units[i] = [{ unitId: ev?.UnitId, name: ev?.UnitName }];
    form.patchValue({
      productBarcode: ev?.Barcode,
      uniteId: ev.UnitId,
      unitName: ev.UnitName,
      itemID: ev.ItemId,
      itemName: ev?.Item?.NameEn
        ? ev?.Item?.NameAr + '-' + ev?.Item?.NameEn
        : ev?.Item?.NameAr,
      vat: ev.Vat,
      productId: ev.Id,
      quantity: 1,
      productGtin: ev?.Gtin,
      expirationDate: ev?.expirydate
        ? this.helpers.convertDateStringToDate(ev?.expirydate)
        : null,
      patchCode: ev?.patchcode,
    });
    this.getBalance(ev, i);
    this.getPrice(ev, i);
    this.addRowIfLast(i, ci);
  }

  selectedItemByName(ev: any, i: number, ci: number): void {
    let form = this.linesArray.controls[i];
    if (!ev) {
      this.units[i] = [];
      this.barcodeItems[i] = [];
      form.patchValue({
        uniteId: null,
        productBarcode: null,
      });
      form.reset();
      return;
    }
    ev?.ItemUnits?.forEach((el: any) => {
      el.name = el.UnitName;
      el.unitId = el.UnitId;
    });
    this.units[i] = ev?.ItemUnits;
    form.patchValue({
      uniteId: this.units[i][0]?.unitId,
      uniteName: this.units[i][0]?.NameAr || this.units[i][0]?.NameEn,
      itemID: ev?.Id,
      itemName: ev?.NameEn ? ev?.NameAr + '-' + ev?.NameEn : ev?.NameAr,
      productGtin: this.units[i][0]?.Gtin,
    });
    this.selectedUnit(this.units[i][0], i, ci);
  }

  selectedUnit(ev: any, i: number, ci: number): void {
    let form = this.linesArray.controls[i];
    if (!this.purchasesInvoiceForm.get('storeId')!.value) {
      this.toast.show('selectStoreFirst', {
        classname: Toast.error,
      });
      form.patchValue({ itemID: null, uniteId: null });
      return;
    }
    if (ev) {
      this.barcodeItems[i] = [ev];
      form.patchValue({
        vat: ev?.Vat,
        productId: ev?.Id,
        quantity: 1,
        productBarcode: ev?.Barcode,
        unitName: ev?.UnitName,
        productGtin: ev?.Gtin,
      });
      this.getBalance(ev, i);
      this.getPrice(ev, i);
      this.addRowIfLast(i, ci - 1);
    }
  }

  getBalance(ev: any, i: number): void {
    let params = {
      itemUnitId: ev.Id,
      storeId: this.purchasesInvoiceForm.get('storeId')!.value,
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
            }
          })
        )
    );
  }

  getPrice(ev: any, i: number): void {
    let form = this.linesArray.controls[i];
    firstValueFrom(
      this.dataService
        .get(`${generalLookupsApi}/ItemPriceList`, {
          params: { barcode: ev.Barcode },
        })
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              form.patchValue({ price: res.Obj.price });
              this.assignCostValueToLines();
              this.applyDiscount();
            }
          })
        )
    );
  }

  addRowIfLast(rowIndex: number, columnIndex: number): void {
    if (rowIndex === this.linesArray.length - 1) {
      this.addNewLine();
      this.columnToFocus = columnIndex;
    }
  }

  changeCurrency(ev: any): void {
    if (ev) {
      this.defaultCurrency = ev;
      let exchangePrice =
        this.purchasesInvoiceInit.CurrancyExchange.find(
          (el: any) => el.CurrencyId == this.defaultCurrency.Id
        )?.ExchangeRate || 1;
      this.purchasesInvoiceForm.patchValue({
        exchangePrice,
        currencyName: ev.NameAr,
      });
      this.getTotalsOfInvoice();
    }
  }

  changeInFields(ev: any, i: any): void {
    if (ev?.value) {
      // this.newInvoiceCalc(i);
      this.assignCostValueToLines();
      this.applyDiscount();
    }
  }

  applyDiscountPercent() {
    this.formTotalDiscField = this.formTotalDiscField
      ? this.formTotalDiscField
      : 'discountPercent';
    let totalDiscRate = this.purchasesInvoiceForm.get('totalDiscRate')!.value;
    this.linesArray.controls.forEach((control, i: number) => {
      let totalBeforeDiscount = this.getLineTotalPrice(i);
      let discount = this.helpers.roundToDecimal(
        this.roundToTwoNums,
        totalBeforeDiscount * (totalDiscRate / 100)
      );
      control.patchValue({
        discount,
        discountPercent: totalDiscRate,
      });
      this.newInvoiceCalc(i);
    });
  }

  applyDiscountValue() {
    this.formTotalDiscField = 'discount';
    let totalDisc = this.purchasesInvoiceForm.get('totalDisc')!.value;
    let totalInvoiceBeforeDiscount = this.getLinesArrayTotalBeforeDiscount();
    let totalDiscRate = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      (totalDisc / totalInvoiceBeforeDiscount) * 100
    );
    this.purchasesInvoiceForm.patchValue({ totalDiscRate });
    this.applyDiscountPercent();
  }

  applyDiscount(): void {
    if (this.formTotalDiscField == 'discount') {
      this.applyDiscountValue();
    }
    if (this.formTotalDiscField == 'discountPercent') {
      this.applyDiscountPercent();
    }
  }

  getLinesArrayTotalBeforeDiscount() {
    return this.linesArray.controls
      .map((line: any) => line.value?.['price'] * line.value?.['quantity'] || 0)
      .reduce((acc, curr) => acc + curr, 0);
  }

  getScreenSetting(ev: any): void {
    if (!ev) {
      this.purchasesInvoiceForm.patchValue({
        buyNotAffectStorage: null,
        no: null,
        serial: null,
      });
      return;
    }
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .get(
          `${apiUrl}/XtraAndPos_BuyInvoiceNewService/GetBuyInvoiceSerial?id=${ev.Id}`
        )
        .pipe(
          tap((res) => {
            if (res.IsSuccess) {
              this.spinner.hide();
              this.purchasesInvoiceForm.patchValue({
                buyNotAffectStorage: ev?.BuyNotAffectStorage,
                no: res.Obj.No,
                serial: res.Obj.Serial,
              });
              this.columnToFocus = 1;
            }
          })
        )
    );
  }

  getSupplier(ev: any): void {
    this.selectedSupplier = ev ? ev : null;
    this.linesArray.clear();
    this.addNewLine();
    this.columnToFocus = 1;
  }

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
    let discount: any = form.get('discount')?.value;
    let cost: any = form.get('cost')?.value;
    return this.helpers.roundToDecimal(
      this.roundToTwoNums,
      this.getLineTotalPrice(i) - discount + cost
    );
  }

  getLineVatAmount(i: number): number {
    let form = this.linesArray.controls[i];
    let vat: any = this.selectedSupplier?.VatClient
      ? form.get('vat')?.value
      : 0;
    if (!vat) {
      form.patchValue({ vat: 0 });
    }
    let amount = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      this.getLineAfterDiscount(i) * vat
    );
    return this.helpers.roundToDecimal(this.roundToTwoNums, amount / 100);
  }

  getLineAfterVat(i: number): number {
    return this.helpers.roundToDecimal(
      this.roundToTwoNums,
      this.getLineAfterDiscount(i) + this.getLineVatAmount(i)
    );
  }

  newInvoiceCalc(i: number): void {
    let form = this.linesArray.controls[i];
    let totalPriceAfterDiscount = this.getLineAfterDiscount(i);
    let vatAmount = this.getLineVatAmount(i);
    let totalPriceAfterVat = this.getLineAfterVat(i);
    form.patchValue({
      vatAmount,
      totalPriceAfterVat,
      totalPriceAfterDiscount,
    });
    this.getTotalsOfInvoice();
  }

  runCalculations(i: number): void {
    let form = this.linesArray.controls[i];
    let price: any = form.get('price')?.value;
    let qty: any = form.get('quantity')?.value;
    let discount: any = form.get('discount')?.value;
    let cost: any = form.get('cost')?.value;
    // let vat: any = this.selectedSupplier?.VatClient
    //   ? form.get('vat')?.value
    //   : 0;
    let vat: any = form.get('vat')?.value;
    let totalPriceAfterVat: any = form.get('totalPriceAfterVat')?.value;
    let p1 = this.helpers.roundToDecimal(this.roundToTwoNums, price * qty);
    let p2 = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      p1 - discount + cost
    );
    let p3 = this.helpers.roundToDecimal(this.roundToTwoNums, p2 * vat);
    let vatAmount = this.helpers.roundToDecimal(this.roundToTwoNums, p3 / 100);
    totalPriceAfterVat = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      p2 + vatAmount
    );
    form.patchValue({
      totalPriceAfterVat,
      vat,
      vatAmount,
    });
    this.getTotalsOfInvoice();
  }

  getTotalsOfInvoice(): void {
    let exchangePrice = this.purchasesInvoiceForm.get('exchangePrice')!.value;
    let netTotal = this.helpers.formArrayTotals(
      this.linesArray,
      'totalPriceAfterVat'
    );
    let totalVat = this.helpers.formArrayTotals(this.linesArray, 'vatAmount');
    let totalDisc = this.helpers.formArrayTotals(this.linesArray, 'discount');
    let totalInvoiceBeforeDiscount = this.getLinesArrayTotalBeforeDiscount();
    let totalDiscRate = totalInvoiceBeforeDiscount
      ? this.helpers.roundToDecimal(
          this.roundToTwoNums,
          (totalDisc / totalInvoiceBeforeDiscount) * 100
        )
      : 0;
    this.purchasesInvoiceForm.patchValue({
      netTotal: this.helpers.roundToDecimal(this.roundToTwoNums, netTotal),
      taxValue: this.helpers.roundToDecimal(this.roundToTwoNums, totalVat),
      equivalent: this.helpers.roundToDecimal(
        this.roundToTwoNums,
        netTotal / exchangePrice
      ),
    });
    if (!this.formTotalDiscField) {
      this.purchasesInvoiceForm.patchValue({
        totalDisc: this.helpers.roundToDecimal(this.roundToTwoNums, totalDisc),
        discount: this.helpers.roundToDecimal(this.roundToTwoNums, totalDisc),
        totalDiscRate,
      });
    }
    if (this.formTotalDiscField == 'discount') {
      this.purchasesInvoiceForm.patchValue({
        discount: this.helpers.roundToDecimal(this.roundToTwoNums, totalDisc),
        totalDiscRate,
      });
    }
    if (this.formTotalDiscField == 'discountPercent') {
      this.purchasesInvoiceForm.patchValue({
        totalDisc: this.helpers.roundToDecimal(this.roundToTwoNums, totalDisc),
        discount: this.helpers.roundToDecimal(this.roundToTwoNums, totalDisc),
      });
    }
    this.fillPaymentMethodWithTotal();
  }

  fillPaymentMethodWithTotal(): void {
    let paymentType = this.purchasesInvoiceForm.get('paymentType')!.value;
    let netTotal = this.purchasesInvoiceForm.get('netTotal')!.value;
    let visa = this.purchasesInvoiceForm.get('visa')!.value;
    const paymentValues: any = {
      1: { cash: netTotal - visa, debt: 0 },
      2: { debt: netTotal - visa, cash: 0 },
    };
    if (paymentValues[paymentType]) {
      this.purchasesInvoiceForm.patchValue(paymentValues[paymentType]);
    }
  }

  changeLineDiscountPercent(i: number): void {
    let form = this.linesArray.controls[i];
    let discountPercent: any = form.get('discountPercent')?.value;
    form.patchValue({
      discount: (this.getLineTotalPrice(i) * discountPercent) / 100,
    });
    this.newInvoiceCalc(i);
    this.formTotalDiscField = '';
  }

  changeLineDiscount(i: number): void {
    let form = this.linesArray.controls[i];
    let discount: any = form.get('discount')?.value;
    let discountPercent = this.getLineTotalPrice(i)
      ? (discount / this.getLineTotalPrice(i)) * 100
      : 0;
    form.patchValue({ discountPercent });
    this.newInvoiceCalc(i);
    this.formTotalDiscField = '';
  }

  changeInVisa(ev: any): void {
    if (ev.value >= 0) {
      let paymentType = this.purchasesInvoiceForm.get('paymentType')!.value;
      let netTotal = this.purchasesInvoiceForm.get('netTotal')!.value;
      let cash = this.purchasesInvoiceForm.get('cash')!.value;
      let debt = this.purchasesInvoiceForm.get('debt')!.value;
      const paymentValues: any = {
        1: { cash: netTotal - debt - ev.value },
        2: { debt: netTotal - cash - ev.value },
      };
      if (paymentValues[paymentType]) {
        this.purchasesInvoiceForm.patchValue(paymentValues[paymentType]);
      }
      return;
    }
    this.purchasesInvoiceForm.patchValue({
      bankId: null,
      visaTrxType: null,
      visaTrxNo: null,
    });
  }

  changeInCash(ev: any): void {
    if (ev.value >= 0) {
      let val = ev.value;
      let equivalent = this.purchasesInvoiceForm.get('equivalent')!.value;
      let visa = this.purchasesInvoiceForm.get('visa')!.value;
      this.purchasesInvoiceForm.patchValue({
        debt: equivalent - visa - val,
      });
    }
  }

  openRestrictionsDetails(): void {
    const offCanvasRef = this.offcanvasService.open(
      PurchaseInvoiceRestrictionsComponent,
      {
        position: this.translate.currentLang == 'ar' ? 'start' : 'end',
        scroll: true,
        panelClass: 'w-100 w-md-75',
        animation: true,
      }
    );
    offCanvasRef.componentInstance.restrictionsDetails =
      this.purchasesInvoice?.gl;
  }

  copyToClipboard() {
    let columns: any[] = this.changedColumns
      .filter((col: any) => col.field != 'No' && col.field != 'Balance')
      .map((col: any) => ({
        ...col,
        field: col.field === 'ItemID' ? 'NameAr' : col.field,
      }));
    const header = columns.map((col: any) => col.translatedName).join('\t');
    const data = this.purchasesInvoice?.BuyInvoiceDetails.map((line: any) =>
      columns.map((col: any) => line[col.field]).join('\t')
    ).join('\n');

    const textToCopy = `${header}\n${data}`;
    this.clipboardService.copy(textToCopy);
    this.toast.show(Toast.copied, { classname: Toast.success });
  }

  export(): void {
    let data = this.purchasesInvoice?.BuyInvoiceDetails.map((obj: any) => {
      let newObj: any = {
        Barcode: obj.ProductBarcode,
        quantity: obj.Quantity,
        price: obj.Price,
        productName: obj.NameAr,
        unit: obj.UniteName,
      };
      if (this.purchasesInvoiceInit.IntegrateWithRsd) {
        newObj.ProductGtin = obj.ProductGtin;
      }
      if (this.purchasesInvoiceInit.PatchCode) {
        newObj.PatchCode = obj.PatchCode;
      }
      if (this.purchasesInvoiceInit.BuyForceExpirationDate) {
        newObj.ExpirationDate = new DatePipe('en-us').transform(
          obj.ExpirationDate,
          'dd/MM/yyyy'
        );
      }
      return this.helpers.translateObjectKeys(newObj);
    });
    this.helpers.exportToExcel(data, 'تفاصيل فاتورة مشتريات');
  }

  selectedFile(file: any): void {
    if (!this.purchasesInvoiceForm.get('storeId')!.value) {
      this.toast.show('selectStoreFirst', {
        classname: Toast.error,
      });
      return;
    }
    let fileData;
    const reader = new FileReader();
    reader.onload = (e: any) => {
      const binaryString = e.target.result;
      const workbook = XLSX.read(binaryString, { type: 'binary' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      let headers: any = XLSX.utils.sheet_to_json(worksheet, { header: 1 })[0];
      fileData = XLSX.utils.sheet_to_json(worksheet, {
        raw: true,
      });
      let exactColumns = [
        'الباركود *',
        'الكمية',
        'السعر',
        'تاريخ إنتهاء الصلاحية',
        'التشغيلة',
      ];
      let isValidExcel = headers.every((el: any) => exactColumns.includes(el));
      if (!isValidExcel) {
        this.toast.show('invalidFile', {
          classname: Toast.error,
        });
        return;
      }
      fileData = fileData.map((row: any) => {
        return {
          barcode: row['الباركود *'] ? `${row['الباركود *']}` : null,
          price: row['السعر'] || 0,
          quantity: row['الكمية'] || 1,
          expirationDate: row['تاريخ إنتهاء الصلاحية']
            ? this.helpers.formatDate(
                this.helpers.convertDateStringToDate(
                  row['تاريخ إنتهاء الصلاحية']
                )
              )
            : null,
          patchCode: row['التشغيلة'] ? `${row['التشغيلة']}` : null,
        };
      });
      this.uploadItems(fileData.map((row) => row.barcode));
      this.storedValuesFromExcel = [...this.storedValuesFromExcel, ...fileData];
    };
    reader.readAsArrayBuffer(file);
  }

  uploadItems(barcodeList: any): void {
    firstValueFrom(
      this.dataService
        .post(`${apiUrl}/XtraAndPos_ItemsNew/GetItemsByBarcode`, barcodeList)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.linesArray.clear();
              res?.Obj.forEach(async (line: any, i: number) => {
                this.items[i] = [line.Item];
                this.units[i] = [
                  { unitId: line?.UnitId, name: line?.UnitName },
                ];
                let index = this.storedValuesFromExcel.findIndex(
                  (el) => el.barcode == line.Barcode
                );
                let newLine = {
                  ItemID: line.ItemId,
                  ProductBarcode: line.Barcode,
                  ProductId: line.Id,
                  UniteId: line.UnitId,
                  UniteName: line.UnitName,
                  NameAr: line?.Item?.NameAr,
                  NameEn: line?.Item?.NameEn,
                  Discount: 0,
                  Vat: line?.Vat,
                  VatAmount: 0,
                  TotalPriceAfterDiscount: 0,
                  TotalPriceAfterVat: 0,
                  Price: this.storedValuesFromExcel[index].price || line.Price,
                  Quantity: this.storedValuesFromExcel[index].quantity || 1,
                  ExpirationDate:
                    this.storedValuesFromExcel[index]?.expirationDate,
                  PatchCode: this.storedValuesFromExcel[index]?.patchCode,
                  ProductGtin: line?.Gtin,
                };
                this.addNewLine(newLine, i);
                this.getBalance({ ...line, isItemFromExcel: true }, i);
                this.runCalculations(i);
              });
              this.addNewLine();
            }
          })
        )
    );
  }

  checkHasEmptyLine(): boolean {
    return this.linesArray.controls.some((control) => !control.value['itemID']);
  }

  getPurchaseData(ev: any): void {
    if (!ev) return;
    let selected = this.purchasesInvoiceInit.Suppliers.find(
      (obj: any) => obj.Id === ev.SupplierId
    );
    this.selectedSupplier = { VatClient: selected.VatClient };
    this.purchasesInvoiceForm.patchValue({
      supplierId: ev?.SupplierId,
      currencyId: ev?.currencyId,
      exchangePrice: ev?.ExchangePrice,
      storeId: ev?.StoreId,
      treasuryId: ev?.TreasuryId,
      paymentType: ev?.PaymentType,
      notes: ev?.Notes,
      totalDisc: ev?.TotalDisc,
      netTotal: ev?.TotalInvoiceAfterVat,
      discount: ev?.TotalDisc,
      debt: ev?.Debt,
      cash: ev?.Cash,
      visa: ev?.Visa,
      costCenterId: ev?.CostCenterId || null,
      taxValue: ev?.TotalInvoiceVatAmount,
      equivalent: ev?.equalvment,
    });
    if (ev?.BuyInvoiceDetails?.length) {
      this.linesArray.clear();
      ev?.BuyInvoiceDetails.forEach((line: any, i: number) => {
        this.items[i] = [
          {
            Id: line.ItemID,
            NameAr: line?.NameAr,
            NameEn: line?.NameEn,
          },
        ];
        this.units[i] = [{ unitId: line?.UniteId, name: line?.UniteName }];
        this.addNewLine(line, i);
        this.getBalance({ Id: line.ProductId }, i);
      });
    }
  }

  getPurchaseOrder(offerPrice: any): void {
    if (!offerPrice) return;
    this.purchasesInvoiceForm.patchValue({
      cash:
        this.purchasesInvoiceForm.value.paymentType === 1 ? offerPrice.Cash : 0,
      debt:
        this.purchasesInvoiceForm.value.paymentType === 2 ? offerPrice.Cash : 0,
      visa: offerPrice.Visa,
      supplierId: offerPrice?.SupplierId,
      totalDisc: offerPrice.TotalDisc,
      discount: offerPrice.TotalDisc,
      taxValue: offerPrice.TotalInvoiceVatAmount,
      netTotal: offerPrice.TotalInvoiceAfterVat,
      totalPriceBeforeVat: offerPrice.TotalInvoiceAfterDisc,
      saleOfferName: offerPrice.NameAr,
      costCenterId: offerPrice?.CostCenterId || null,
      storeId: offerPrice?.StoreId || null,
      treasuryId: offerPrice?.TreasuryId || null,
      paymentType: offerPrice?.PaymentType || null,
      notes: offerPrice?.Notes,
      equivalent: offerPrice?.equalvment,
      currencyId: offerPrice?.CurrencyId,
      currencyName: offerPrice?.CurrencyName,
      exchangePrice: offerPrice?.ExchangePrice,
    });
    this.linesArray.clear();
    offerPrice.BuyOfferPriceDetails?.forEach((line: any, i: number) => {
      this.items[i] = [
        {
          Id: line.ItemID,
          NameAr: line?.NameAr,
          NameEn: line?.NameEn,
        },
      ];
      this.units[i] = [{ unitId: line?.UniteId, name: line?.UniteName }];
      this.addNewLine(line);
      this.getBalance({ Id: line.ProductId }, i);
    });
  }

  get purchasesCostsArray(): FormArray {
    return this.purchasesInvoiceForm.get('buyInvoiceCostsDto')! as FormArray;
  }

  openPurchasesCosts(): void {
    const modalRef = this.modal.open(PurchasesCostsComponent, {
      size: 'xl',
      backdrop: 'static',
    });
    modalRef.componentInstance.purchasesInvoiceForm = this.purchasesInvoiceForm;
    modalRef.result.then((res) => {
      if (res) {
        let isPriceScale = this.purchasesInvoiceForm.get('isPriceScale')!.value;
        let totalCost = isPriceScale
          ? this.purchasesCostsArray.controls
              .map((line: any) => +line.value?.price || 0)
              .reduce((acc, curr) => acc + curr, 0)
          : 0;
        this.purchasesInvoiceForm.patchValue({
          totalCost,
        });
        this.assignCostValueToLines();
      }
    });
  }

  assignCostValueToLines(): void {
    let totalCost = this.purchasesInvoiceForm.get('totalCost')?.value;
    this.linesArray.controls.forEach((control, i: number) => {
      let price = control.get('price')?.value;
      let quantity = control.get('quantity')?.value;
      let totalBeforeDiscount = price * quantity;
      let p1 = this.getLinesArrayTotalBeforeDiscount()
        ? totalBeforeDiscount / this.getLinesArrayTotalBeforeDiscount()
        : 0;
      control.patchValue({
        cost: p1 * totalCost,
      });
      this.newInvoiceCalc(i);
    });
  }

  submit(): void {
    let formValue = {
      ...this.purchasesInvoiceForm.value,
      docDate: this.helpers.formatDate(this.purchasesInvoiceForm.value.docDate),
      buyInvoiceDetails: this.linesArray.controls
        .map((control) => control.value)
        .filter((item: any) => item['itemID'])
        ?.map((item) => ({
          ...item,
          expirationDate: this.helpers.formatDate(item.expirationDate),
        })),
      buyInvoiceCostsDto: this.purchasesInvoiceForm
        .get('buyInvoiceCostsDto')!
        .value.filter((item: any) => item['accTreeId']),
    };
    if (!formValue.buyInvoiceDetails.length) {
      this.toast.show('addAtLeastOneItem', { classname: Toast.error });
      return;
    }
    this.helpers.cleanNullValues(formValue);

    this.loadingService.start();

    if (this.purchasesInvoice) {
      firstValueFrom(
        this.dataService
          .put(
            `${apiUrl}/XtraAndPos_BuyInvoiceNewService/EditBuyInvoice`,
            formValue
          )
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.toast.show(Toast.updated, { classname: Toast.success });
                this.router.navigateByUrl('/purchase-invoice');
                if (this.purchasesInvoiceInit?.PrintInvAuto) {
                  this.helpers.printPdf(
                    `${apiUrl}/XtraAndPos_BuyInvoiceNewService/PrintInvoice`,
                    res.Obj.Id
                  );
                }
              }
            })
          )
      );
      return;
    }
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPos_BuyInvoiceNewService/CreateBuyInvoice`,
          formValue
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.toast.show(Toast.added, { classname: Toast.success });
              this.router.navigateByUrl('/purchase-invoice');
              if (this.purchasesInvoiceInit?.PrintInvAuto) {
                this.helpers.printPdf(
                  `${apiUrl}/XtraAndPos_BuyInvoiceNewService/PrintInvoice`,
                  res.Obj.Id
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
