import { CommonModule } from '@angular/common';
import {
  AfterViewChecked,
  Component,
  HostListener,
  inject,
  OnDestroy,
  OnInit,
  QueryList,
  ViewChildren,
} from '@angular/core';
import {
  FormArray,
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import {
  apiUrl,
  generalLookupsApi,
  purchaseOrderApi,
} from '@constants/api.constant';
import { USER_PROFILE } from '@constants/general.constant';
import { Toast } from '@enums/toast.enum';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { ColumnValuePipe } from '@pipes/column-value.pipe';
import { CustomTableService } from '@services/custom-table.service';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { ToastService } from '@services/toast-service';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { TableModule } from 'primeng/table';
import { firstValueFrom, map, Subscription, tap } from 'rxjs';
import { NgxSpinnerService } from 'ngx-spinner';

@Component({
  standalone: true,
  imports: [
    FormsModule,
    TableModule,
    CommonModule,
    ButtonModule,
    RouterModule,
    InlineSVGModule,
    TranslateModule,
    FormatValuePipe,
    MultiSelectModule,
    ReactiveFormsModule,
    SubmitButtonComponent,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    ColumnValuePipe,
  ],
  selector: 'app-add-purchase-order',
  templateUrl: './add-purchase-order.component.html',
})
export class AddPurchaseOrderComponent
  implements OnInit, AfterViewChecked, OnDestroy
{
  @ViewChildren(EbtikarSelectComponent)
  selects!: QueryList<EbtikarSelectComponent>;
  @ViewChildren(EbtikarInputComponent)
  calendars!: QueryList<EbtikarInputComponent>;
  offerPrice: any;
  units: any[] = [];
  items: any[] = [];
  changedColumns: any;
  columnToFocus: number | null = 1;
  offerPriceInit: any;
  roundToTwoNums = false;
  allColumns: any[] = [];
  invoiceLineKeys: any[];
  barcodeItems: any[] = [];
  customClient: any[] = [];
  offerPriceForm: FormGroup;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  tableStorage = 'add-offer-price-table';
  suppliersApi = `${apiUrl}/XtraAndPOS_Global/SupplierByTerm`;
  defaultStorage = 'add-offer-price-default-selected';
  itemsByTermApi = `${generalLookupsApi}/GetAllItemsByTrim`;
  itemsByBarcodeApi = `${generalLookupsApi}/GetItemByBarcode`;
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
    { field: 'totalPriceAfterDiscount', header: 'totalPriceBeforeVat' },
    { field: 'Balance', header: 'balance' },
    { field: 'Vat', header: 'vat' },
    { field: 'totalPriceAfterVat', header: 'TotalPrice' },
  ];

  router = inject(Router);
  fb = inject(FormBuilder);
  toast = inject(ToastService);
  route = inject(ActivatedRoute);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  translate = inject(TranslateService);
  loadingService = inject(LoadingService);
  tableService = inject(CustomTableService);
  spinner = inject(NgxSpinnerService);

  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent) {
    if (event.key === 'ArrowDown') {
      if (!this.checkHasEmptyLine()) {
        this.addNewLine();
      }
    }
  }

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.purchaseOrder),
        tap((res) => {
          if (res?.IsSuccess == false) {
            this.offerPrice = res.Obj;
            this.customClient = [
              {
                Id: this.offerPrice.SupplierId,
                NameAr: this.offerPrice.SupplierName,
              },
            ];
          }
        })
      )
    );
    this.initForm();
    this.getOfferPriceInit();
    await this.InitTable();
  }

  getOfferPriceInit(): void {
        this.spinner.show();

    firstValueFrom(
      this.dataService.get(`${purchaseOrderApi}/BuyOfferPriceInit`).pipe(
        tap(async (res) => {
          if (res?.IsSuccess) {
                this.spinner.hide();

            this.offerPriceInit = res.Obj;
            this.roundToTwoNums =
              this.helpers.getItemFromLocalStorage(
                USER_PROFILE
              )?.BranchSettings?.RoundToTwoNumbers;
            this.invoiceLineKeys = [...res.Obj.DetailsColumns, 'Balance'];
            this.checkSettingsOptions();
            await this.InitTable();
            if (!this.offerPrice) {
              this.setDefaultValues();
            }
          }
        })
      )
    );
  }

  setDefaultValues(): void {
    this.customClient = [this.offerPriceInit.DefaultClient];
    let defaultCurrency = this.offerPriceInit.currencies.find(
      (el: any) => el.IsDefault == true
    );
    let currencyExChangeRate = this.offerPriceInit.exchangeRate.find(
      (el: any) => defaultCurrency.Id == el.CurrencyId
    );
    this.offerPriceForm.patchValue({
      docNo: this.offerPriceInit.docNo,
      nameAr: this.offerPriceInit.Serial,
      supplierId: this.offerPriceInit.DefaultClient?.Id,
      supplierName: this.offerPriceInit.DefaultClient?.NameAr,
      storeId: this.offerPriceInit?.empStore || null,
      treasuryId: this.offerPriceInit?.empTreasury || null,
      currencyId: defaultCurrency?.Id || null,
      exchangePrice: currencyExChangeRate?.ExchangeRate || 1,
    });
  }

  checkSettingsOptions(): void {
    if (this.offerPriceInit?.BuyForceExpirationDate) {
      this.defaultSelected.push({
        field: 'ExpirationDate',
        header: 'ExpirationDate',
      });
    }
    if (this.offerPriceInit?.PatchCode) {
      this.defaultSelected.push({
        field: 'PatchCode',
        header: 'PatchCode',
      });
    }
    if (this.offerPriceInit?.IntegrateWithRsd) {
      this.defaultSelected.push({
        field: 'ProductGtin',
        header: 'ProductGtin',
      });
    }
    if (this.helpers.checkItemFromLocalStorage(this.defaultStorage)) {
      let storedColumns: any[] = this.helpers.getItemFromLocalStorage(
        this.defaultStorage
      );
      if (!this.offerPriceInit?.BuyForceExpirationDate) {
        storedColumns = storedColumns.filter(
          (el) => el.field !== 'ExpirationDate'
        );
      }
      if (!this.offerPriceInit?.PatchCode) {
        storedColumns = storedColumns.filter((el) => el.field !== 'PatchCode');
      }
      if (!this.offerPriceInit?.IntegrateWithRsd) {
        storedColumns = storedColumns.filter(
          (el) => el.field !== 'ProductGtin'
        );
      }
      this.helpers.setItemToLocalStorage(this.defaultStorage, storedColumns);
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

  initForm(): void {
    let id;
    let docDate = new Date();
    let docNo;
    let docType = 10;
    let supplierName;
    let supplierId;
    let storeId;
    let totalInvoice = 0;
    let totalDisc = 0;
    let totalInvoiceAfterDisc = 0;
    let totalInvoiceVatAmount = 0;
    let totalInvoiceAfterVat = 0;
    let cash = 0;
    let visa = 0;
    let debt = 0;
    let paymentType = 1;
    let bankId;
    let treasuryId;
    let costCenterId;
    let totalInvoiceDu = 0;
    let exchangePrice = 1;
    let equalvment = 0;
    let isStoreRow = false;
    let nameAr;
    let currencyId;
    let currencyName;

    if (this.offerPrice) {
      nameAr = this.offerPrice.NameAr;
      id = this.offerPrice.Id;
      docNo = this.offerPrice.DocNo;
      storeId = this.offerPrice.StoreId || null;
      bankId = this.offerPrice.BankId || null;
      treasuryId = this.offerPrice.TreasuryId || null;
      costCenterId = this.offerPrice.CostCenterId || null;
      docDate = new Date(this.offerPrice.DocDate);
      paymentType = this.offerPrice.PaymentType;
      docType = this.offerPrice.DocType;
      supplierId = this.offerPrice.SupplierId || null;
      supplierName = this.offerPrice.SupplierName;
      exchangePrice = this.offerPrice.ExchangePrice;
      cash = this.offerPrice.Cash;
      visa = this.offerPrice.Visa;
      debt = this.offerPrice.Debt;
      totalInvoice = this.offerPrice.TotalInvoice;
      totalInvoiceAfterDisc = this.offerPrice.TotalInvoiceAfterDisc;
      totalDisc = this.offerPrice.TotalDisc;
      totalInvoiceVatAmount = this.offerPrice.TotalInvoiceVatAmount;
      totalInvoiceAfterVat = this.offerPrice.TotalInvoiceAfterVat;
      totalInvoiceDu = this.offerPrice.TotalInvoiceDu;
      equalvment = this.offerPrice.equalvment;
      isStoreRow = this.offerPrice.IsStoreRow;
      currencyId = this.offerPrice.CurrencyId;
      currencyName = this.offerPrice.CurrencyName;
    }
    this.offerPriceForm = this.fb.group({
      nameAr: [nameAr],
      id: [id],
      docDate: [docDate],
      docNo: [docNo],
      docType: [docType],
      supplierName: [supplierName],
      supplierId: [supplierId],
      storeId: [storeId],
      totalInvoice: [totalInvoice],
      totalDisc: [totalDisc],
      totalInvoiceAfterDisc: [totalInvoiceAfterDisc],
      totalInvoiceVatAmount: [totalInvoiceVatAmount],
      totalInvoiceAfterVat: [totalInvoiceAfterVat],
      cash: [cash],
      visa: [visa],
      debt: [debt],
      paymentType: [paymentType],
      totalInvoiceDu: [totalInvoiceDu],
      exchangePrice: [exchangePrice],
      equalvment: [equalvment],
      isStoreRow: [isStoreRow],
      bankId: [bankId],
      treasuryId: [treasuryId],
      costCenterId: [costCenterId],
      currencyId: [currencyId, [Validators.required]],
      currencyName: [currencyName],
      buyOfferPriceDetails: this.fb.array([this.newLine()]),
    });
    if (this.offerPrice?.BuyOfferPriceDetails?.length) {
      this.displayOfferPriceLines();
    }
  }

  displayOfferPriceLines(): void {
    this.linesArray.clear();
    this.offerPrice.BuyOfferPriceDetails?.forEach((line: any, i: number) => {
      this.items[i] = [
        {
          Id: line.ItemID,
          NameAr: line?.NameAr,
        },
      ];
      this.units[i] = [{ unitId: line?.UniteId, name: line?.UniteName }];
      this.addNewLine(line);
      this.getBalance({ Id: line.ProductId }, i);
    });
  }

  get linesArray(): FormArray {
    return this.offerPriceForm.get('buyOfferPriceDetails') as FormArray;
  }

  addNewLine(value?: any): void {
    if (value) {
      this.linesArray.push(this.newLine(value));
      return;
    }
    this.linesArray.push(this.newLine());
  }

  newLine(value?: any) {
    let id;
    let vat = 0;
    let vatAmount = 0;
    let price = 0;
    let quantity = 1;
    let productBarcode;
    let itemID;
    let productId;
    let itemCode;
    let uniteId;
    let discount = 0;
    let productGtin;
    let patchCode;
    let expirationDate;
    let totalPrice = 0;
    let totalPriceAfterVat = 0;
    let totalPriceAfterDiscount = 0;
    let productCode;
    let balance = 0;
    let totalDisc = 0;
    let supplierDiscount = 0;
    let discountPercent = 0;
    if (value) {
      id = value.Id;
      vat = value.Vat;
      vatAmount = value.VatAmount;
      price = value.Price;
      quantity = value.Quantity;
      productBarcode = value.ProductBarcode || null;
      itemID = value.ItemID || null;
      itemCode = value.ItemCode;
      productId = value.ProductId;
      uniteId = value.UniteId;
      discount = value.Discount;
      productGtin = value.ProductGtin;
      patchCode = value.PatchCode;
      expirationDate = this.helpers.isValidDate(value?.ExpirationDate)
        ? new Date(value.ExpirationDate)
        : null;
      totalPriceAfterVat = value.TotalPriceAfterVat;
      totalPriceAfterDiscount = value.TotalPriceAfterDiscount;
      totalPrice = value.TotalPrice;
      productCode = value.ProductCode;
      totalDisc = value?.TotalDisc;
      supplierDiscount = value?.SupplierDiscount;
      discountPercent = value?.DiscountPercent;
    }
    return this.fb.group({
      id: [id],
      vat: [vat],
      price: [price],
      itemID: [itemID],
      balance: [balance],
      uniteId: [uniteId],
      quantity: [quantity],
      itemCode: [itemCode],
      discount: [discount],
      vatAmount: [vatAmount],
      productId: [productId],
      patchCode: [patchCode],
      totalPrice: [totalPrice],
      productCode: [productCode],
      productGtin: [productGtin],
      expirationDate: [expirationDate],
      productBarcode: [productBarcode],
      totalPriceAfterVat: [totalPriceAfterVat],
      totalPriceAfterDiscount: [totalPriceAfterDiscount],
      totalDisc: [totalDisc],
      supplierDiscount: [supplierDiscount],
      discountPercent: [discountPercent],
    });
  }

  remove(i: number) {
    this.linesArray.removeAt(i);
  }

  checkHasEmptyLine(): boolean {
    return this.linesArray.controls.some((control) => !control.value['itemID']);
  }

  runCalculations(i: number): void {
    let form = this.linesArray.controls[i];
    let price: any = form.get('price')?.value;
    let qty: any = form.get('quantity')?.value;
    let discount: any = form.get('discount')?.value;
    let vat: any = form.get('vat')?.value;
    let totalPriceAfterVat: any = form.get('totalPriceAfterVat')?.value;
    let totalPrice = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      price * qty
    );
    let totalPriceAfterDiscount = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      totalPrice - discount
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
      totalPriceAfterVat,
    });
    this.getTotalsOfInvoice();
  }

  getTotalsOfInvoice(): void {
    let exchangePrice = this.offerPriceForm.get('exchangePrice')!.value;
    let totalInvoice = this.helpers.formArrayTotals(
      this.linesArray,
      'totalPrice'
    );
    let totalInvoiceAfterDisc = this.helpers.formArrayTotals(
      this.linesArray,
      'totalPriceAfterDiscount'
    );
    let totalInvoiceVatAmount = this.helpers.formArrayTotals(
      this.linesArray,
      'vatAmount'
    );
    let totalInvoiceAfterVat = this.helpers.formArrayTotals(
      this.linesArray,
      'totalPriceAfterVat'
    );
    let totalInvoiceDu = this.helpers.formArrayTotals(
      this.linesArray,
      'totalPriceAfterVat'
    );
    let totalDisc = this.helpers.formArrayTotals(this.linesArray, 'discount');

    this.offerPriceForm.patchValue({
      totalInvoiceAfterVat: this.helpers.roundToDecimal(
        this.roundToTwoNums,
        totalInvoiceAfterVat
      ),
      totalInvoiceDu: this.helpers.roundToDecimal(
        this.roundToTwoNums,
        totalInvoiceDu
      ),
      totalInvoice: this.helpers.roundToDecimal(
        this.roundToTwoNums,
        totalInvoice
      ),
      totalInvoiceAfterDisc: this.helpers.roundToDecimal(
        this.roundToTwoNums,
        totalInvoiceAfterDisc
      ),
      totalInvoiceVatAmount: this.helpers.roundToDecimal(
        this.roundToTwoNums,
        totalInvoiceVatAmount
      ),
      totalDisc: this.helpers.roundToDecimal(this.roundToTwoNums, totalDisc),
      equalvment: this.helpers.roundToDecimal(
        this.roundToTwoNums,
        totalInvoiceAfterVat / exchangePrice
      ),
      cash: this.helpers.roundToDecimal(
        this.roundToTwoNums,
        totalInvoiceAfterVat
      ),
    });
  }

  selectedItemByBarcode(ev: any, i: number, ci: number): void {
    let form = this.linesArray.controls[i];
    if (!this.offerPriceForm.get('storeId')!.value) {
      this.toast.show('selectStoreFirst', {
        classname: Toast.error,
      });
      form.patchValue({ productBarcode: null });
      return;
    }
    if (!ev) {
      this.items[i] = [];
      this.units[i] = [];
      form.reset();
      form.patchValue({
        vat: 0,
        price: 0,
        quantity: 0,
        totalPriceAfterVat: 0,
        balance: 0,
        discount: 0,
      });
      return;
    }
    this.items[i] = [ev.Item];
    this.units[i] = [{ unitId: ev?.UnitId, name: ev?.UnitName }];
    this.linesArray.controls[i].patchValue({
      productBarcode: ev?.Barcode,
      itemID: ev.ItemId,
      itemCode: ev?.ItemCode,
      productId: ev.Id,
      uniteId: ev.UnitId,
      vat: ev.Vat,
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
    if (!this.offerPriceForm.get('storeId')!.value) {
      this.toast.show('selectStoreFirst', {
        classname: Toast.error,
      });
      form.patchValue({ itemID: null });
      return;
    }
    if (!ev) {
      this.units[i] = [];
      this.items[i] = [];
      form.reset();
      form.patchValue({
        vat: 0,
        price: 0,
        quantity: 0,
        totalPriceAfterVat: 0,
        balance: 0,
        discount: 0,
      });
      return;
    }
    ev?.ItemUnits?.forEach((el: any) => {
      el.name = el.UnitName;
      el.unitId = el.UnitId;
    });
    this.units[i] = ev?.ItemUnits;
    form.patchValue({
      uniteId: this.units[i][0]?.unitId,
      productCode: ev.Code,
    });
    this.selectedUnit(this.units[i][0], i, ci);
  }

  selectedUnit(ev: any, i: any, ci: number): void {
    let form = this.linesArray.controls[i];
    if (ev) {
      form.patchValue({
        vat: ev?.Vat,
        productId: ev?.Id,
        quantity: 1,
        productBarcode: ev?.Barcode,
        itemID: ev.ItemId,
        itemCode: ev.Code,
        productGtin: ev?.Gtin,
      });
      this.getBalance(ev, i);
      this.getPrice(ev, i);
      this.addRowIfLast(i, ci - 1);
    }
  }

  getBalance(ev: any, i: number): void {
    let quantity = this.linesArray.controls[i].get('quantity')?.value;
    let params = {
      itemUnitId: ev.Id,
      storeId: this.offerPriceForm.get('storeId')!.value,
    };
    firstValueFrom(
      this.dataService
        .get(`${generalLookupsApi}/GetItemBalanceFromStorage`, {
          params,
        })
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              if (
                res.Obj < quantity &&
                this.offerPriceInit?.saleByMinus == false
              ) {
                this.toast.show('itemBalanceNotAllowed', {
                  classname: Toast.error,
                });
                this.remove(i);
                this.items[i] = [];
                this.units[i] = [];
                this.addNewLine();
                return;
              }
              this.linesArray.controls[i].patchValue({ balance: res.Obj });
            }
          })
        )
    );
  }

  getPrice(ev: any, i: number): void {
    firstValueFrom(
      this.dataService
        .get(`${generalLookupsApi}/ItemPriceList`, {
          params: { barcode: ev.Barcode },
        })
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.linesArray.controls[i].patchValue({ price: res.Obj.price });
              this.runCalculations(i);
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

  selectedClient(ev: any): void {
    if (!ev) return;
    this.offerPriceForm.get('supplierName')?.patchValue(ev.NameAr);
  }

  changeCurrency(ev: any): void {
    if (!ev) return;
    let currencyExChangeRate = this.offerPriceInit.exchangeRate.find(
      (el: any) => ev.Id == el?.CurrencyId
    );
    this.offerPriceForm.patchValue({
      currencyName: ev.NameAr,
      exchangePrice: currencyExChangeRate?.ExchangeRate || 1,
    });
    this.getTotalsOfInvoice();
  }

  submit(): void {
    let formValue = {
      ...this.offerPriceForm.value,
      docDate: this.helpers.formatDate(this.offerPriceForm.value.docDate),
      buyOfferPriceDetails: this.linesArray.value.filter(
        (item: any) => item['itemID']
      ),
    };
    if (!formValue?.buyOfferPriceDetails?.length) {
      this.toast.show('addAtLeastOneItem', { classname: Toast.error });
      return;
    }
    this.helpers.cleanNullValues(formValue);
    this.loadingService.start();
    if (this.offerPrice) {
      firstValueFrom(
        this.dataService
          .post(`${purchaseOrderApi}/UpdateBuyOfferPrice`, formValue)
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.toast.show(Toast.updated, { classname: Toast.success });
                this.router.navigateByUrl('/purchase-order');
              }
            })
          )
      );
      return;
    }
    firstValueFrom(
      this.dataService
        .post(`${purchaseOrderApi}/CreateBuyOfferPrice`, formValue)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.toast.show(Toast.added, { classname: Toast.success });
              this.router.navigateByUrl('/purchase-order');
            }
          })
        )
    );
  }

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe());
  }
}
