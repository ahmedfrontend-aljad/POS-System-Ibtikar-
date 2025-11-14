import {
  FormArray,
  FormGroup,
  FormsModule,
  FormBuilder,
  ReactiveFormsModule,
} from '@angular/forms';
import {
  OnInit,
  inject,
  Component,
  QueryList,
  OnDestroy,
  HostListener,
  ViewChildren,
  AfterViewChecked,
} from '@angular/core';
import { Toast } from '@enums/toast.enum';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { CommonModule } from '@angular/common';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { MultiSelectModule } from 'primeng/multiselect';
import { LoadingService } from '@services/loading.service';
import { ColumnValuePipe } from '@pipes/column-value.pipe';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { HelpersService } from '@services/helpers.service';
import { firstValueFrom, map, Subscription, tap } from 'rxjs';
import { CustomTableService } from '@services/custom-table.service';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { generalLookupsApi, saleOrderApi } from '@constants/api.constant';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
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
    ColumnValuePipe,
    FormatValuePipe,
    MultiSelectModule,
    ReactiveFormsModule,
    SubmitButtonComponent,
    EbtikarInputComponent,
    EbtikarSelectComponent,
  ],
  selector: 'app-add-sale-order',
  templateUrl: './add-sale-order.component.html',
})
export class AddSaleOrderComponent
  implements OnInit, AfterViewChecked, OnDestroy
{
  @ViewChildren(EbtikarSelectComponent)
  selects!: QueryList<EbtikarSelectComponent>;
  @ViewChildren(EbtikarInputComponent)
  calendars!: QueryList<EbtikarInputComponent>;
  saleOrder: any;
  units: any[] = [];
  items: any[] = [];
  changedColumns: any;
  lineDiscountField: string;
  columnToFocus: number | null = 1;
  saleOrderInit: any;
  roundToTwoNums = false;
  appliedTotalDiscountField: string;
  allColumns: any[] = [];
  invoiceLineKeys: any[];
  barcodeItems: any[] = [];
  customClient: any[] = [];
  saleOrderForm: FormGroup;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  customSaleOffer: any = [];
  tableStorage = 'add-sale-order-table';
  clientsApi = `${generalLookupsApi}/CustomerByTerm`;
  defaultStorage = 'add-sale-order-default-selected';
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
    { field: 'DiscountPercent', header: 'DiscountPercent' },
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
  spinner = inject(NgxSpinnerService);
  translate = inject(TranslateService);
  loadingService = inject(LoadingService);
  tableService = inject(CustomTableService);

  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent) {
    if (event.ctrlKey && (event.key === 'l' || event.key === 'L')) {
      if (!this.checkHasEmptyLine()) {
        event.preventDefault();
        this.addNewLine();
      }
    }
  }

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.saleOrder),
        tap((res) => {
          console.log(res);

          if (res?.IsSuccess == false) {
            this.saleOrder = res.Obj;
            this.customClient = [
              {
                Id: this.saleOrder.ClientId,
                NameAr: this.saleOrder.ClientName,
              },
            ];

            this.customSaleOffer = [
              {
                Id: this.saleOrder?.SaleOfferPriceId,
                NameAr: this.saleOrder?.SaleOfferPriceName,
              },
            ];
          }
        })
      )
    );
    this.initForm();
    this.getSaleOrderInit();
    await this.InitTable();
  }

  getSaleOrderInit(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService.get(`${saleOrderApi}/SaleOrderPriceInit`).pipe(
        tap(async (res) => {
          if (res?.IsSuccess) {
            this.spinner.hide();
            this.saleOrderInit = res.Obj;
            this.roundToTwoNums = this.saleOrderInit.roundedToTwoNo;
            this.invoiceLineKeys = [...res.Obj.DetailsColumns, 'Balance'];
            this.checkSettingsOptions();
            await this.InitTable();
            if (!this.saleOrder) {
              this.setDefaultValues();
            }
            if (this.saleOrder) {
              this.customClient[0].VatClient = this.saleOrderInit?.Clients.find(
                (obj: any) => obj.Id == this.saleOrder.ClientId
              )?.VatClient;
            }
          }
        })
      )
    );
  }

  setDefaultValues(): void {
    this.customClient = [this.saleOrderInit.DefaultClient];
    this.saleOrderForm.patchValue({
      docNo: this.saleOrderInit.docNo,
      nameAr: this.saleOrderInit.Serial,
      clientId: this.saleOrderInit.DefaultClient?.Id,
      clientName: this.saleOrderInit.DefaultClient?.NameAr,
      storeId: this.saleOrderInit?.empStore || null,
    });
  }

  checkSettingsOptions(): void {
    if (this.saleOrderInit?.BuyForceExpirationDate) {
      this.defaultSelected.push({
        field: 'ExpirationDate',
        header: 'ExpirationDate',
      });
    }
    if (this.saleOrderInit?.PatchCode) {
      this.defaultSelected.push({
        field: 'PatchCode',
        header: 'PatchCode',
      });
    }
    if (this.saleOrderInit?.IntegrateWithRsd) {
      this.defaultSelected.push({
        field: 'ProductGtin',
        header: 'ProductGtin',
      });
    }
    if (this.helpers.checkItemFromLocalStorage(this.defaultStorage)) {
      let storedColumns: any[] = this.helpers.getItemFromLocalStorage(
        this.defaultStorage
      );
      if (!this.saleOrderInit?.BuyForceExpirationDate) {
        storedColumns = storedColumns.filter(
          (el) => el.field !== 'ExpirationDate'
        );
      }
      if (!this.saleOrderInit?.PatchCode) {
        storedColumns = storedColumns.filter((el) => el.field !== 'PatchCode');
      }
      if (!this.saleOrderInit?.IntegrateWithRsd) {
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
    let docNo;
    let saleOfferPriceId;
    let saleOfferPriceName;
    let storeId;
    let nameAr;
    let docDate = new Date();
    let paymentType = 1;
    let docType = 10;
    let clientId;
    let clientName;
    let clientType = 1;
    let exchangePrice = 1;
    let cash = 0;
    let visa = 0;
    let debt = 0;
    let totalInvoice = 0;
    let totalInvoiceAfterDisc = 0;
    let totalDisc = 0;
    let totalDiscRate = 0;
    let totalInvoiceVatAmount = 0;
    let totalInvoiceAfterVat = 0;
    let totalInvoiceDu = 0;
    let equalvment = 0;
    let isStoreRow = false;
    let notes;
    if (this.saleOrder) {
      id = this.saleOrder.Id;
      docNo = this.saleOrder.DocNo;
      storeId = this.saleOrder.StoreId || null;
      nameAr = this.saleOrder.NameAr;
      saleOfferPriceId = this.saleOrder?.SaleOfferPriceId || null;
      saleOfferPriceName = this.saleOrder?.SaleOfferPriceName || null;

      docDate = new Date(this.saleOrder.DocDate);
      paymentType = this.saleOrder.PaymentType;
      docType = this.saleOrder.DocType;
      clientId = this.saleOrder.ClientId || null;
      clientName = this.saleOrder.ClientName;
      clientType = this.saleOrder.ClientType;
      exchangePrice = this.saleOrder.ExchangePrice;
      totalDiscRate = this.saleOrder.TotalDiscRate;
      cash = this.saleOrder.Cash;
      visa = this.saleOrder.Visa;
      debt = this.saleOrder.Debt;
      totalInvoice = this.saleOrder.TotalInvoice;
      totalInvoiceAfterDisc = this.saleOrder.TotalInvoiceAfterDisc;
      totalDisc = this.saleOrder.TotalDisc;
      totalInvoiceVatAmount = this.saleOrder.TotalInvoiceVatAmount;
      totalInvoiceAfterVat = this.saleOrder.TotalInvoiceAfterVat;
      totalInvoiceDu = this.saleOrder.TotalInvoiceDu;
      equalvment = this.saleOrder.equalvment;
      isStoreRow = this.saleOrder.IsStoreRow;
      notes = this.saleOrder.Notes;
    }
    this.saleOrderForm = this.fb.group({
      id: [id],
      docDate: [docDate],
      saleOfferPriceId: [saleOfferPriceId],
      saleOfferPriceName: [saleOfferPriceName],
      nameAr: [nameAr],
      docNo: [docNo],
      totalDiscRate: [totalDiscRate],
      docType: [docType],
      clientType: [clientType],
      clientName: [clientName],
      clientId: [clientId],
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
      notes: [notes],
      saleOrderDetailsDto: this.fb.array([this.newLine()]),
    });
    if (this.saleOrder?.SaleOrderDetails?.length) {
      this.displaySaleOrderLines();
    }
  }

  get linesArray(): FormArray {
    return this.saleOrderForm.get('saleOrderDetailsDto') as FormArray;
  }

  remove(i: number): void {
    this.linesArray.removeAt(i);
    this.getTotalsOfInvoice();
  }

  displaySaleOrderLines(): void {
    this.linesArray.clear();
    this.saleOrder.SaleOrderDetails?.forEach((line: any, i: number) => {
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

  addNewLine(value?: any): void {
    if (value) {
      this.linesArray.push(this.newLine(value));
      return;
    }
    this.linesArray.push(this.newLine());
  }

  checkHasEmptyLine(): boolean {
    return this.linesArray.controls.some((control) => !control.value['itemID']);
  }

  newLine(value?: any) {
    let id;
    let vat = 0;
    let vatAmount = 0;
    let price = 0;
    let quantity = 0;
    let productBarcode;
    let itemID;
    let itemCode;
    let productId;
    let uniteId;
    let discount = 0;
    let discountPercent = 0;
    let productGtin;
    let patchCode;
    let expirationDate;
    let totalPriceAfterVat = 0;
    let totalPriceAfterDiscount = 0;
    let totalPrice = 0;
    let productCode;
    let balance = 0;
    let notes;
    if (value) {
      id = value.Id;
      vat = value.Vat;
      vatAmount = value.VatAmount;
      price = value.Price;
      quantity = value.Quantity;
      discountPercent = value.DiscountPercent;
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
      notes = value?.Notes;
    }
    return this.fb.group({
      id: [id],
      notes: [notes],
      vat: [vat],
      discountPercent: [discountPercent],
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
    });
  }

  selectedItemByBarcode(ev: any, i: number, ci: number): void {
    let form = this.linesArray.controls[i];
    if (!this.saleOrderForm.get('storeId')!.value) {
      this.toast.show('selectStoreFirst', {
        classname: Toast.error,
      });
      form.patchValue({ productBarcode: null });
      return;
    }
    this.items[i] = ev ? [ev.Item] : [];
    this.units[i] = ev ? [{ unitId: ev?.UnitId, name: ev?.UnitName }] : [];
    form.patchValue({
      price: 0,
      totalPriceAfterVat: 0,
      balance: 0,
      discount: 0,
      productBarcode: ev?.Barcode || null,
      itemID: ev?.ItemId || null,
      itemCode: ev?.ItemCode || null,
      productId: ev?.Id || null,
      uniteId: ev?.UnitId || null,
      vat: ev?.Vat || 0,
      quantity: ev ? 1 : 0,
      productGtin: ev?.Gtin || null,
      expirationDate: ev?.expirydate
        ? this.helpers.convertDateStringToDate(ev?.expirydate)
        : null,
      patchCode: ev?.patchcode || null,
    });
    this.getBalance(ev, i);
    this.getPrice(ev, i);
    this.addRowIfLast(i, ci);
  }

  addRowIfLast(rowIndex: number, columnIndex: number): void {
    if (rowIndex === this.linesArray.length - 1) {
      this.addNewLine();
      this.columnToFocus = columnIndex;
    }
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
              this.newInvoiceCalc(i);
            }
          })
        )
    );
  }

  getInvoiceDiscTotals(valueOrPercent?: string): void {
    let totalInvoiceBeforeDiscount = this.getLinesArrayTotalBeforeDiscount();
    let totalDisc =
      this.appliedTotalDiscountField === 'totalDiscField'
        ? this.saleOrderForm.get('totalDisc')!.value
        : this.helpers.formArrayTotals(this.linesArray, 'discount');

    let discRate = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      (totalDisc / totalInvoiceBeforeDiscount) * 100
    );

    console.log(valueOrPercent);

    if (valueOrPercent == 'value') {
      this.saleOrderForm.patchValue({
        totalDisc: this.helpers.roundToDecimal(this.roundToTwoNums, totalDisc),
      });
      return;
    }
    if (valueOrPercent == 'percent') {
      console.log('here');

      this.saleOrderForm.patchValue({
        totalDiscRate: totalInvoiceBeforeDiscount ? discRate : 0,
      });
      return;
    }
    this.saleOrderForm.patchValue({
      totalDisc: this.helpers.roundToDecimal(this.roundToTwoNums, totalDisc),
      totalDiscRate: totalInvoiceBeforeDiscount ? discRate : 0,
    });
  }

  selectedClient(ev: any): void {
    this.customClient = [ev];
    this.saleOrderForm.get('clientName')?.patchValue(ev?.NameAr || null);
  }

  submit(): void {
    let formValue = {
      ...this.saleOrderForm.value,
      docDate: this.helpers.formatDate(this.saleOrderForm.value.docDate),
      saleOrderDetailsDto: this.linesArray.value.filter(
        (item: any) => item['itemID']
      ),
    };
    if (!formValue.saleOrderDetailsDto.length) {
      this.toast.show('addAtLeastOneItem', { classname: Toast.error });
      return;
    }
    this.helpers.cleanNullValues(formValue);
    this.loadingService.start();
    if (this.saleOrder) {
      firstValueFrom(
        this.dataService
          .post(`${saleOrderApi}/UpdateSaleOrderPrice`, formValue)
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.toast.show(Toast.updated, { classname: Toast.success });
                this.router.navigateByUrl('/saleOrder');
              }
            })
          )
      );
      return;
    }
    firstValueFrom(
      this.dataService
        .post(`${saleOrderApi}/CreateSaleOrderPrice`, formValue)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.toast.show(Toast.added, { classname: Toast.success });
              this.router.navigateByUrl('/saleOrder');
            }
          })
        )
    );
  }

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe());
  }

  getLineVatAmount(i: number): number {
    let form = this.linesArray.controls[i];
    let vat: any = this.customClient[0]?.VatClient ? form.get('vat')?.value : 0;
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
  getDiscountValueFromPercent(i: number): void {
    let form = this.linesArray.controls[i];
    let discountPercent: any = form.get('discountPercent')?.value;
    form.patchValue({
      discount: (this.getLineTotalPrice(i) * discountPercent) / 100,
    });
  }

  getDiscountPercentFromValue(i: number): void {
    let form = this.linesArray.controls[i];
    let discount: any = form.get('discount')?.value;
    let discountPercent = this.getLineTotalPrice(i)
      ? (discount / this.getLineTotalPrice(i)) * 100
      : 0;
    form.patchValue({ discountPercent });
  }

  getLineAfterDiscount(i: number): number {
    let form = this.linesArray.controls[i];
    if (this.lineDiscountField && this.lineDiscountField == 'percent') {
      this.getDiscountValueFromPercent(i);
    }
    if (this.lineDiscountField && this.lineDiscountField !== 'percent') {
      this.getDiscountPercentFromValue(i);
    }
    let discount: any = form.get('discount')?.value;
    return this.helpers.roundToDecimal(
      this.roundToTwoNums,
      this.getLineTotalPrice(i) - discount
    );
  }

  applyInvoiceTotalDiscPercent(): void {
    this.lineDiscountField = '';
    this.appliedTotalDiscountField = 'totalDiscRateField';
    let totalDiscRate = this.saleOrderForm.get('totalDiscRate')!.value;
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

  applyInvoiceTotalDiscountVal(): void {
    this.lineDiscountField = '';
    this.appliedTotalDiscountField = 'totalDiscField';
    let totalDisc = this.saleOrderForm.get('totalDisc')!.value;
    let totalInvoiceBeforeDiscount = this.getLinesArrayTotalBeforeDiscount();
    let totalDiscRate = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      (totalDisc / totalInvoiceBeforeDiscount) * 100
    );
    this.saleOrderForm.patchValue({ totalDiscRate });
    this.applyInvoiceTotalDiscPercent();
  }

  getLinesArrayTotalBeforeDiscount(): number {
    return this.linesArray.controls
      .map((line: any) => line.value?.['price'] * line.value?.['quantity'] || 0)
      .reduce((acc, curr) => acc + curr, 0);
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

  newInvoiceCalc(i: number): void {
    let form = this.linesArray.controls[i];
    let totalPriceAfterDiscount = this.getLineAfterDiscount(i);
    let vatAmount = this.getLineVatAmount(i);
    let totalPriceAfterVat = this.getLineAfterVat(i);
    let totalPrice = this.getLineTotalPrice(i);
    form.patchValue({
      totalPrice,
      totalPriceAfterVat,
      vatAmount,
      totalPriceAfterDiscount,
    });
    this.getTotalsOfInvoice();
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
    let exchangePrice = this.saleOrderForm.get('exchangePrice')!.value;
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
    this.saleOrderForm.patchValue({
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
      equivalent: this.helpers.roundToDecimal(
        this.roundToTwoNums,
        totalInvoiceAfterVat / exchangePrice
      ),
      cash: this.helpers.roundToDecimal(
        this.roundToTwoNums,
        totalInvoiceAfterVat
      ),
    });
    this.fillPaymentMethodWithTotal();
  }

  selectedItemByName(ev: any, i: number, ci: number): void {
    let form = this.linesArray.controls[i];
    if (!this.saleOrderForm.get('storeId')!.value) {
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

  selectedUnit(ev: any, i: number, ci: number): void {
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

  fillPaymentMethodWithTotal(): void {
    let paymentType = this.saleOrderForm.get('paymentType')!.value;
    let totalInvoiceAfterVat = this.saleOrderForm.get(
      'totalInvoiceAfterVat'
    )!.value;
    let visa = this.saleOrderForm.get('visa')!.value;
    const paymentValues: any = {
      1: { cash: totalInvoiceAfterVat - visa, debt: 0 },
      2: { debt: totalInvoiceAfterVat - visa, cash: 0 },
    };
    if (paymentValues[paymentType]) {
      this.saleOrderForm.patchValue(paymentValues[paymentType]);
    }
  }

  getBalance(ev: any, i: number): void {
    let quantity = this.linesArray.controls[i].get('quantity')?.value;
    let params = {
      itemUnitId: ev.Id,
      storeId: this.saleOrderForm.get('storeId')!.value,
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
                this.saleOrderInit?.saleByMinus == false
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
  changeLineDiscountPercent(i: number, ev?: any): void {
    if (ev) {
      this.appliedTotalDiscountField = '';
      this.lineDiscountField = 'percent';
    }
    this.getDiscountValueFromPercent(i);
    this.newInvoiceCalc(i);
    this.getInvoiceDiscTotals();
  }

  changeLineDiscount(i: number, ev?: any): void {
    if (ev) {
      this.appliedTotalDiscountField = '';
      this.lineDiscountField = 'value';
    }
    this.getDiscountPercentFromValue(i);
    this.newInvoiceCalc(i);
    if (ev) this.getInvoiceDiscTotals();
  }

  changeInVisa(ev: any): void {
    if (ev.value >= 0) {
      let paymentType = this.saleOrderForm.get('paymentType')!.value;
      let totalInvoiceAfterVat = this.saleOrderForm.get(
        'totalInvoiceAfterVat'
      )!.value;
      let cash = this.saleOrderForm.get('cash')!.value;
      let debt = this.saleOrderForm.get('debt')!.value;
      const paymentValues: any = {
        1: { cash: totalInvoiceAfterVat - debt - ev.value },
        2: { debt: totalInvoiceAfterVat - cash - ev.value },
      };
      if (paymentValues[paymentType]) {
        this.saleOrderForm.patchValue(paymentValues[paymentType]);
      }
    }
  }

  changeInCash(ev: any): void {
    if (ev.value >= 0) {
      let val = ev.value;
      let totalInvoiceAfterVat = this.saleOrderForm.get(
        'totalInvoiceAfterVat'
      )!.value;
      let visa = this.saleOrderForm.get('visa')!.value;
      this.saleOrderForm.patchValue({
        debt: totalInvoiceAfterVat - visa - val,
      });
    }
  }
}
