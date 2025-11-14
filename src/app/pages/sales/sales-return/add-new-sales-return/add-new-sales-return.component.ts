import { CommonModule } from '@angular/common';
import {
  AfterViewChecked,
  Component,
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
} from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { apiUrl, generalLookupsApi } from '@constants/api.constant';
import { USER_PROFILE } from '@constants/general.constant';
import { Toast } from '@enums/toast.enum';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { TableService } from '@services/table.service';
import { ToastService } from '@services/toast-service';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { TableModule } from 'primeng/table';
import { Subscription, firstValueFrom, map, tap } from 'rxjs';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { ColumnValuePipe } from '@pipes/column-value.pipe';
import { SalesReturnRestrictionsComponent } from '../sales-return-restrictions/sales-return-restrictions.component';
import { NgbModal, NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { LoadingService } from '@services/loading.service';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { ShiftDataComponent } from 'src/app/pages/basic-data/shifts/shift-data/shift-data.component';
import { NgxSpinnerService } from 'ngx-spinner';

@Component({
  standalone: true,
  imports: [
    CommonModule,
    TableModule,
    MultiSelectModule,
    ReactiveFormsModule,
    FormsModule,
    RouterModule,
    InlineSVGModule,
    TranslateModule,
    ButtonModule,
    FormatValuePipe,
    ColumnValuePipe,
    SubmitButtonComponent,
    EbtikarInputComponent,
    EbtikarSelectComponent,
  ],
  selector: 'app-add-new-sales-return',
  templateUrl: './add-new-sales-return.component.html',
})
export class AddNewSalesReturnComponent
  implements OnInit, AfterViewChecked, OnDestroy
{
  @ViewChildren(EbtikarSelectComponent)
  selects!: QueryList<EbtikarSelectComponent>;
  @ViewChildren(EbtikarInputComponent)
  calendars!: QueryList<EbtikarInputComponent>;
  roundToTwoNums: any;
  invoiceInitObj: any;
  items: any[] = [];
  changedColumns: any;
  salesInvoice: any;
  lineDiscountField: string;
  appliedTotalDiscountField: string;
  salesReturn: any;
  allColumns: any[] = [];
  userProfile = USER_PROFILE;
  salesInvoices: any[] = [];
  subs: Subscription[] = [];
  selectedClient: any[] = [];
  salesInvoiceForm: FormGroup;
  _selectedColumns: any[] = [];
  columnToFocus: number | null = 1;
  units: any[] = [];
  salesInvoiceLoading: boolean;
  invoiceNumber = new FormControl();
  tableStorage = 'salesReturnLines-table';
  defaultStorage = 'salesReturnLines-default-selected';
  clientsApi = `${generalLookupsApi}/CustomerByTerm`;
  itemsByTermApi = `${generalLookupsApi}/GetAllItemsByTrim`;
  itemsByBarcodeApi = `${generalLookupsApi}/GetItemByBarcode`;
  invoiceLineKeys: any[];
  defaultSelected: any[] = [
    { field: 'No', header: 'No' },
    { field: 'ProductBarcode', header: 'Barcode' },
    { field: 'ItemID', header: 'ItemID' },
    { field: 'UniteId', header: 'unit' },
    { field: 'CorrectQty', header: 'CorrectQty' },
    { field: 'ReturnedQty', header: 'ReturnedQty' },
    { field: 'Quantity', header: 'Quantity' },
    { field: 'Price', header: 'Price' },
    { field: 'Vat', header: 'vat' },
    { field: 'Discount', header: 'Discount' },
    { field: 'DiscountPercent', header: 'DiscountPercent' },
    { field: 'TotalPriceAfterVat', header: 'TotalPriceAfterVat' },
    { field: 'TotalPriceAfterVat', header: 'TotalPrice' },
  ];
  paymentTypes = [
    { name: 'cash', value: 1 },
    { name: 'debt', value: 2 },
  ];

  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent) {
    if (event.key === 'ArrowDown') {
      if (!this.checkHasEmptyLine()) {
        this.addNewLine();
      }
    }
  }

  checkHasEmptyLine(): boolean {
    return this.linesArray.controls.some((control) => !control.value['itemID']);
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

  router = inject(Router);
  route = inject(ActivatedRoute);
  fb = inject(FormBuilder);
  toast = inject(ToastService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  tableService = inject(TableService);
  loadingService = inject(LoadingService);
  translate = inject(TranslateService);
  offcanvasService = inject(NgbOffcanvas);
  modal = inject(NgbModal);
  spinner = inject(NgxSpinnerService);

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.saleReturn),
        tap(async (res) => {
          if (res?.IsSuccess) {
            this.salesReturn = { ...res.Obj.invoice, gl: res.Obj.gl };
            const { ClientId, ClientName } = this.salesReturn;
            this.selectedClient = [{ Id: ClientId, NameAr: ClientName }];
          }
        })
      )
    );
    this.salesReturnInit();
    this.initForm();
    await this.InitTable();
  }

  salesReturnInit(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService.get(`${generalLookupsApi}/SalesInvoiceInit?Trx=2`).pipe(
        tap(async (res) => {
          if (res?.IsSuccess) {
            this.spinner.hide();
            this.invoiceInitObj = res.Obj;
            this.roundToTwoNums = this.invoiceInitObj?.roundedToTwoNo;
            this.invoiceLineKeys = this.invoiceInitObj.DetailsColumns;
            await this.InitTable();
            if (!this.salesReturn) {
              const paymentType = this.invoiceInitObj.isSalesPerson ? 2 : 1;
              this.salesInvoiceForm.get('paymentType')?.setValue(paymentType);
            }
          }
        })
      )
    );
  }

  changeWithoutSource(ev: any): void {
    if (ev.target.checked) {
      this.helpers.setFormControlValidator(this.salesInvoiceForm, 'storeId');
      this.helpers.setFormControlValidator(this.salesInvoiceForm, 'treasuryId');
      this.helpers.setFormControlValidator(this.salesInvoiceForm, 'sourceNo');
    } else {
      this.salesInvoiceForm.get('storeId')?.clearValidators();
      this.salesInvoiceForm.get('treasuryId')?.clearValidators();
      this.salesInvoiceForm.get('sourceNo')?.clearValidators();
      this.salesInvoiceForm.get('storeId')!.updateValueAndValidity();
      this.salesInvoiceForm.get('treasuryId')!.updateValueAndValidity();
      this.salesInvoiceForm.get('sourceNo')!.updateValueAndValidity();
    }
  }

  initForm(): void {
    let withoutSource;
    let sourceNo;
    let cash;
    let debt;
    let clientId;
    let notes;
    let saleInvoiceId;
    let docDate = new Date();
    let isPendingPayment = false;
    let saleInvoiceNo;
    let treasuryId;
    let exchangePrice;
    let clientType;
    let docType;
    let paymentType;
    let storeId;
    let totalDisc;
    let totalNet;
    let totalVat;
    let salesManId;
    let salesManName;
    let totalDiscRate;
    if (this.salesReturn) {
      withoutSource = this.salesReturn?.WithoutSource;
      sourceNo = this.salesReturn?.SourceNo;
      salesManId = this.salesReturn?.SalesManId;
      salesManName = this.salesReturn?.SalesManName;
      clientId = this.salesReturn?.ClientId;
      saleInvoiceId = this.salesReturn.SaleInvoiceId;
      docDate = new Date(this.salesReturn.DocDate);
      paymentType = this.salesReturn.PaymentType;
      notes = this.salesReturn.Notes;
      totalDisc = this.salesReturn.TotalDisc;
      cash = this.salesReturn.Cash;
      debt = this.salesReturn.Debt;
      treasuryId = this.salesReturn.TreasuryId;
      exchangePrice = this.salesReturn.ExchangePrice;
      clientType = this.salesReturn.ClientType;
      docType = this.salesReturn.DocType;
      storeId = this.salesReturn.StoreId;
      saleInvoiceNo = this.salesReturn.SaleInvoiceNo;
      totalNet = this.salesReturn.TotalInvoiceAfterVat;
      totalVat = this.salesReturn.TotalInvoiceVatAmount;
      totalDiscRate = this.salesReturn.TotalDiscRate;
      this.invoiceNumber.setValue(this.salesReturn.SaleInvoiceNo);
    }
    this.salesInvoiceForm = this.fb.group({
      totalDiscRate: [totalDiscRate],
      withoutSource: [withoutSource],
      sourceNo: [sourceNo],
      salesManId: [salesManId],
      salesManName: [salesManName],
      clientId: [clientId],
      saleInvoiceId: [saleInvoiceId],
      docDate: [docDate],
      paymentType: [paymentType],
      notes: [notes],
      totalDisc: [totalDisc],
      cash: [cash],
      debt: [debt],
      isPendingPayment: [isPendingPayment],
      treasuryId: [treasuryId],
      exchangePrice: [exchangePrice],
      clientType: [clientType],
      docType: [docType],
      storeId: [storeId],
      saleInvoiceNo: [saleInvoiceNo],
      saleInvoiceReturnDetails: this.fb.array([this.newLine()]),
      totalNet: [totalNet],
      totalVat: [totalVat],
    });
    if (this.salesReturn?.SaleInvoiceReturnDetails?.length) {
      this.linesArray.clear();
      this.salesReturn.SaleInvoiceReturnDetails.forEach(
        (line: any, i: number) => {
          let newLine = {
            ...line,
            quantity: line.Quantity,
            correctQty: line.CorrectQty,
            // returnedQty: [returnedQty],
          };
          this.addNewLine(newLine);
          this.items[i] = [
            { Id: line.ItemID, NameAr: line.NameAr, NameEn: line.NameEn },
          ];
          this.units[i] = [
            {
              unitId: line?.UniteId,
              name: line?.UniteName,
            },
          ];
        }
      );
      this.addNewLine();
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

  get linesArray(): FormArray {
    return this.salesInvoiceForm.get('saleInvoiceReturnDetails') as FormArray;
  }

  searchInvoiceNumber(): void {
    this.loadingService.start();
    let params = { data: +this.invoiceNumber.value };
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/ExtraAndPOS_ReturnSaleInvoice/GetByNo`, { params })
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.salesInvoice = res.Obj.invoice;
              this.getSalesInvoiceData();
            }
          })
        )
    );
  }

  newLine(value?: any): FormGroup {
    let itemID;
    let productId;
    let vat = 0;
    let price = 0;
    let discount = 0;
    let discountPercent = 0;
    let returnedQty = 0;
    let saleInvoiceDetailId;
    let correctQty = 0;
    let productBarcode;
    let totalPriceAfterVat = 0;
    let vatAmount = 0;
    let uniteId;
    let docDate;
    let quantity = 0;
    let isProductFree = false;

    if (value) {
      itemID = value.ItemID;
      productId = value.ProductId;
      vat = value.Vat;
      price = value.Price;
      discount = value.Discount;
      saleInvoiceDetailId = value.SaleInvoiceDetailId;
      returnedQty = value.ReturnedQty;
      correctQty = value.correctQty;
      quantity = value.quantity;
      productBarcode = value.ProductBarcode;
      totalPriceAfterVat = value.TotalPriceAfterVat;
      vatAmount = value.VatAmount;
      uniteId = value.UniteId;
      isProductFree = value.IsProductFree;
      docDate = value?.DocDate;
      discountPercent = value?.DiscountPercent;
    }
    return this.fb.group({
      discountPercent: [discountPercent],
      itemID: [itemID],
      uniteId: [uniteId],
      saleInvoiceDetailId: [saleInvoiceDetailId],
      vat: [vat],
      productId: [productId],
      quantity: [quantity],
      correctQty: [correctQty],
      returnedQty: [returnedQty],
      price: [price],
      discount: [discount],
      totalPriceAfterVat: [totalPriceAfterVat],
      docDate: [docDate],
      productBarcode: [productBarcode],
      vatAmount: [vatAmount],
      isProductFree: [isProductFree],
    });
  }

  addNewLine(value?: any): void {
    if (value) {
      this.linesArray.push(this.newLine(value));
      return;
    }
    this.linesArray.push(this.newLine());
  }

  changePaymentType(ev: any) {
    this.fillPaymentMethodWithTotal();
  }

  remove(i: number) {
    let freeCounts = this.getFreeItemsCount(i);
    if (freeCounts) {
      this.linesArray.controls.splice(i, freeCounts + 1);
      this.items.splice(i, freeCounts + 1);
    } else {
      this.linesArray.removeAt(i);
      this.getTotalsOfInvoice();
    }
  }

  selectedItemByName(ev: any, i: number): void {
    if (!ev) return;
    let form = this.linesArray.controls[i];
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
      price: 0,
      discount: 0,
      totalPriceAfterVat: 0,
      totalPriceAfterDiscount: 0,
      productId: null,
      productBarcode: null,
      productGtin: null,
      uniteId: null,
    });
  }

  selectedItemByBarcode(ev: any, i: number, ci: number): void {
    let form = this.linesArray.controls[i];
    if (!ev) return;
    this.items[i] = ev ? [ev.Item] : [];
    this.units[i] = ev ? [{ unitId: ev?.UnitId, name: ev?.UnitName }] : [];
    form.patchValue({
      productBarcode: ev?.Barcode || null,
      itemID: ev?.ItemId || null,
      productId: ev?.Id || null,
      uniteId: ev?.UnitId || null,
      vat: ev?.Vat || 0,
      quantity: ev ? 1 : 0,
      price: 0,
      totalPriceAfterVat: 0,
      totalPriceAfterDiscount: 0,
      productGtin: ev?.Gtin || null,
      isHasBonus: ev?.Item?.HasBonus || false,
      expirationDate: ev?.expirydate
        ? this.helpers.convertDateStringToDate(ev?.expirydate)
        : null,
      patchCode: ev?.patchcode || null,
    });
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
    let form = this.linesArray.controls[i];
    firstValueFrom(
      this.dataService
        .get(`${generalLookupsApi}/ItemPriceList`, {
          params: { barcode: ev.Barcode },
        })
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              form.patchValue({
                price: res.Obj.price,
              });
              this.newInvoiceCalc(i);
            }
          })
        )
    );
  }

  selectedUnit(ev: any, i: any, ci: number): void {
    if (!ev) return;
    let form = this.linesArray.controls[i];
    form.patchValue({
      productId: ev ? ev?.Id : null,
      price: ev ? ev?.Price : null,
      productBarcode: ev ? ev?.Barcode : null,
      productGtin: ev ? ev?.Gtin : null,
    });
    this.newInvoiceCalc(i);
    this.addRowIfLast(i, ci - 1);
  }

  getSalesInvoiceData(): void {
    this.salesInvoiceForm.patchValue({
      clientId: this.salesInvoice.ClientId,
      paymentType: this.salesInvoice.PaymentType,
      notes: this.salesInvoice.Notes,
      totalNet: this.salesInvoice.TotalInvoiceAfterVat,
      totalVat: this.salesInvoice.TotalInvoiceVatAmount,
      totalDisc: this.salesInvoice.TotalDisc,
      totalDiscRate: this.salesInvoice.TotalDiscRate,
      cash: this.salesInvoice.Cash + this.salesInvoice?.Visa || 0,
      debt: this.salesInvoice.Debt,
      saleInvoiceId: this.salesInvoice.Id,
      isPendingPayment: false,
      treasuryId: this.salesInvoice.TreasuryId,
      exchangePrice: this.salesInvoice.ExchangePrice,
      clientType: this.salesInvoice.ClientType,
      docType: this.salesInvoice.DocType,
      storeId: this.salesInvoice.StoreId,
      saleInvoiceNo: this.salesInvoice.DocNo,
      salesManId: this.salesInvoice.SalesManId,
      salesManName: this.salesInvoice.SalesManName,
    });

    const { ClientId, ClientName } = this.salesInvoice;
    this.selectedClient = [{ Id: ClientId, NameAr: ClientName }];

    if (this.linesArray.value?.length > 0) {
      this.linesArray.clear();
    }
    this.salesInvoice.SaleInvoiceDetails.forEach((line: any, i: number) => {
      console.log(line);

      this.addNewLine({
        ...line,
        // Discount: line?.UnitDiscount > 0 ? 0 : line.Discount,
        Discount: line.Discount,
        quantity: line.Quantity - line.ReturnedQty,
        returnedQty: line.ReturnedQty,
        correctQty: line.Quantity,
        DocDate: this.salesInvoiceForm.get('docDate')!.value,
        SaleInvoiceDetailId: line.Id,
      });
      this.changeInQuantity({ value: line.Quantity - line.ReturnedQty }, i);
      this.items[i] = [
        { Id: line.ItemID, NameAr: line.NameAr, NameEn: line.NameEn },
      ];
      this.units[i] = [{ unitId: line?.UniteId, name: line?.UniteName }];
    });
  }

  changeInQuantity(ev: any, i: any): void {
    let form = this.linesArray.controls;
    let returnedQty = form[i].get('returnedQty')!.value;
    let soldQuantity = form[i].get('correctQty')!.value;
    let quantity = this.salesReturn?.SaleInvoiceReturnDetails[i].Quantity;
    let freeItemsCount = this.getFreeItemsCount(i);
    let remainingQty = this.salesReturn
      ? soldQuantity - returnedQty + quantity
      : soldQuantity - returnedQty;

    if (!ev.value) return;

    if (ev.value > remainingQty) {
      this.toast.show('qtyGreaterTanSold', {
        classname: Toast.error,
      });
      form[i].get('quantity')!.setValue(0);
      this.salesInvoiceForm.setErrors({ invalid: true });
      return;
    }

    this.runCalculations(i);
    if (freeItemsCount) {
      for (let index = i + 1; index <= freeItemsCount; index++) {
        let tokenQuantity = soldQuantity - returnedQty - ev.value;
        let freeItemNumber = form[index].get('correctQty')!.value;
        let returnFreeItem = Math.floor(tokenQuantity / freeItemNumber);
        form[index].patchValue({
          quantity: form[index].get('correctQty')!.value - returnFreeItem,
        });
      }
    }
  }

  getFreeItemsCount(i: any): number {
    const controls = this.linesArray.controls;
    let count = 0;
    for (const control of controls.slice(i + 1)) {
      if (!control.get('isProductFree')?.value) {
        break;
      }
      count++;
    }
    return count;
  }

  applyInvoiceTotalDiscountVal(): void {
    this.lineDiscountField = '';
    this.appliedTotalDiscountField = 'totalDiscField';
    let totalPriceBeforeVat = this.getLinesArrayTotalBeforeDiscount();
    let totalDisc = this.salesInvoiceForm.get('totalDisc')!.value;
    let totalInvoiceBeforeDiscount = this.getLinesArrayTotalBeforeDiscount();
    let totalDiscRate = totalInvoiceBeforeDiscount
      ? this.helpers.roundToDecimal(
          this.roundToTwoNums,
          (totalDisc / totalInvoiceBeforeDiscount) * 100
        )
      : 0;
    this.salesInvoiceForm.patchValue({ totalDiscRate });
    this.applyInvoiceTotalDiscPercent();
  }

  applyInvoiceTotalDiscPercent(): void {
    this.lineDiscountField = '';
    this.appliedTotalDiscountField = 'totalDiscRateField';
    let totalDiscRate = this.salesInvoiceForm.get('totalDiscRate')!.value;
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

  runCalculations(i: number) {
    let form = this.linesArray.controls[i];
    let price: any = form.get('price')?.value;
    let quantity: any = form.get('quantity')?.value;
    let discount: any = form.get('discount')?.value;
    let allQuantity = form.get('correctQty')?.value;
    let totalDiscount: any = form.get('discount')?.value;
    let totalVat: any = form.get('vat')?.value;
    let discountForOneQty = totalDiscount / allQuantity;

    discount = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      discountForOneQty * quantity
    );
    let p1 = this.helpers.roundToDecimal(this.roundToTwoNums, price * quantity);
    let p2 = this.helpers.roundToDecimal(this.roundToTwoNums, p1 - discount);
    let p3 = this.helpers.roundToDecimal(this.roundToTwoNums, p2 * totalVat);
    let vatAmount = this.helpers.roundToDecimal(this.roundToTwoNums, p3 / 100);
    let totalPriceAfterVat = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      p2 + vatAmount
    );
    form.patchValue({
      totalPriceAfterVat,
      vatAmount,
      discount,
    });
    this.getTotalsOfInvoice();
  }

  getLineVatAmount(i: number): number {
    let form = this.linesArray.controls[i];
    let vat: any = form.get('vat')?.value;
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

  changeLineDiscountPercent(i: number, ev?: any): void {
    if (ev) {
      this.appliedTotalDiscountField = '';
      this.lineDiscountField = 'percent';
    }
    this.getDiscountValueFromPercent(i);
    this.newInvoiceCalc(i);
    if (ev) this.getInvoiceDiscTotals();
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

  getLinesArrayTotalBeforeDiscount(): number {
    return this.linesArray.controls
      .map((line: any) => line.value?.['price'] * line.value?.['quantity'] || 0)
      .reduce((acc, curr) => acc + curr, 0);
  }

  getInvoiceDiscTotals(valueOrPercent?: string): void {
    let totalInvoiceBeforeDiscount = this.getLinesArrayTotalBeforeDiscount();
    let totalDisc =
      this.appliedTotalDiscountField === 'totalDiscField'
        ? this.salesInvoiceForm.get('totalDisc')!.value
        : this.helpers.formArrayTotals(this.linesArray, 'discount');

    let discRate = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      (totalDisc / totalInvoiceBeforeDiscount) * 100
    );

    if (valueOrPercent == 'value') {
      this.salesInvoiceForm.patchValue({
        totalDisc: this.helpers.roundToDecimal(this.roundToTwoNums, totalDisc),
      });
      return;
    }
    if (valueOrPercent == 'percent') {
      this.salesInvoiceForm.patchValue({
        totalDiscRate: totalInvoiceBeforeDiscount ? discRate : 0,
      });
      return;
    }
    this.salesInvoiceForm.patchValue({
      totalDisc: this.helpers.roundToDecimal(this.roundToTwoNums, totalDisc),
      totalDiscRate: totalInvoiceBeforeDiscount ? discRate : 0,
    });
  }

  newInvoiceCalc(i: number): void {
    let form = this.linesArray.controls[i];
    let totalPriceAfterDiscount = this.getLineAfterDiscount(i);
    let vatAmount = this.getLineVatAmount(i);
    let totalPriceAfterVat = this.getLineAfterVat(i);
    form.patchValue({
      totalPriceAfterVat,
      vatAmount,
      totalPriceAfterDiscount,
    });
    this.getTotalsOfInvoice();
  }

  getTotalsOfInvoice(): void {
    let totalNet = this.helpers.formArrayTotals(
      this.linesArray,
      'totalPriceAfterVat'
    );
    let totalVat = this.helpers.formArrayTotals(this.linesArray, 'vatAmount');
    let totalDisc = this.helpers.formArrayTotals(this.linesArray, 'discount');

    this.salesInvoiceForm.patchValue({
      totalNet: this.helpers.roundToDecimal(this.roundToTwoNums, totalNet),
      totalVat: this.helpers.roundToDecimal(this.roundToTwoNums, totalVat),
      totalDisc: this.helpers.roundToDecimal(this.roundToTwoNums, totalDisc),
    });
    this.fillPaymentMethodWithTotal();
  }

  fillPaymentMethodWithTotal(): void {
    let paymentType = this.salesInvoiceForm.get('paymentType')!.value;
    let totalNet = this.salesInvoiceForm.get('totalNet')!.value;
    const paymentValues: any = {
      1: { cash: totalNet, debt: 0 },
      2: { debt: totalNet, cash: 0 },
    };
    if (paymentValues[paymentType]) {
      this.salesInvoiceForm.patchValue(paymentValues[paymentType]);
    }
  }

  changeInCash(ev: any): void {
    let val = ev.value;
    let totalNet = this.salesInvoiceForm.get('totalNet')!.value;
    this.salesInvoiceForm.patchValue({
      debt: this.helpers.roundToDecimal(this.roundToTwoNums, totalNet - val),
    });
  }

  openRestrictionsDetails(): void {
    const offCanvasRef = this.offcanvasService.open(
      SalesReturnRestrictionsComponent,
      {
        position: this.translate.currentLang == 'ar' ? 'start' : 'end',
        scroll: true,
        panelClass: 'w-100 w-md-75',
        animation: true,
      }
    );
    offCanvasRef.componentInstance.restrictionsDetails = this.salesReturn.gl;
  }

  submitConfirm(): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'saveInvoice',
      description: `areYouSureToSaveInvoice`,
    };
    modalRef.componentInstance.deleteConfirmation = false;
    modalRef.result.then((res) => {
      if (res) {
        this.submit();
      }
    });
  }

  openShiftDetails(): void {
    const offCanvasRef = this.offcanvasService.open(ShiftDataComponent, {
      position: this.translate.currentLang == 'ar' ? 'start' : 'end',
      scroll: true,
      panelClass: 'w-100 w-md-75 w-lg-50',
    });
  }

  submit(): void {
    let formValue = {
      ...this.salesInvoiceForm.value,
      docDate: this.helpers.formatDate(
        this.salesInvoiceForm.value.docDate,
        this.invoiceInitObj?.IsGold
      ),
      saleInvoiceReturnDetails: this.linesArray.value
        .filter((item: any) => item['itemID'])
        .map((item: any) => ({
          ...item,
          docDate: this.helpers.formatDate(item.docDate),
        })),
    };
    if (!formValue.saleInvoiceReturnDetails.length) {
      this.toast.show('addAtLeastOneItem', { classname: Toast.error });
      return;
    }
    let hasQty = formValue.saleInvoiceReturnDetails.every(
      (line: any) => line.quantity > 0
    );
    if (!hasQty) {
      this.toast.show('quantityMustBeGreatThanZero', {
        classname: Toast.error,
      });
      return;
    }
    this.helpers.cleanNullValues(formValue);
    this.loadingService.start();
    if (this.salesReturn) {
      firstValueFrom(
        this.dataService
          .put(
            `${apiUrl}/XtraAndPOS_SaleInvoiceReturnNew/EditSaleReturnInvoice?id=${this.salesReturn.Id}`,
            formValue
          )
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.toast.show(Toast.updated, { classname: Toast.success });
                this.router.navigateByUrl('/sales-return');
                if (this.invoiceInitObj?.PrintInvAuto) {
                  this.helpers.printPdf(
                    `${apiUrl}/XtraAndPOS_SaleInvoices/PrintReturnInvoice`,
                    res.Obj.Obj.Id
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
          `${apiUrl}/XtraAndPos_StoreInvoiceReturn/CreateInvoiceReturnForMobile`,
          formValue
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.toast.show(Toast.added, { classname: Toast.success });
              this.router.navigateByUrl('/sales-return');
              if (this.invoiceInitObj?.PrintInvAuto) {
                this.helpers.printPdf(
                  `${apiUrl}/XtraAndPOS_SaleInvoices/PrintReturnInvoice`,
                  res.Obj.Obj.Id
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
