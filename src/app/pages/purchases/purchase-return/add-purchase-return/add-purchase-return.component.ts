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
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Toast } from '@enums/toast.enum';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { TableService } from '@services/table.service';
import { MultiSelectModule } from 'primeng/multiselect';
import { NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { HelpersService } from '@services/helpers.service';
import { firstValueFrom, map, Subscription, tap } from 'rxjs';
import { apiUrl, generalLookupsApi } from '@constants/api.constant';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ColumnValuePipe } from '@pipes/column-value.pipe';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { PurchaseReturnRestrictionsComponent } from '../purchase-return-restrictions/purchase-return-restrictions.component';
import { LoadingService } from '@services/loading.service';
import { NgxSpinnerService } from 'ngx-spinner';

@Component({
  selector: 'app-add-purchase-return',
  standalone: true,
  imports: [
    TableModule,
    FormsModule,
    RouterModule,
    CommonModule,
    ButtonModule,
    TranslateModule,
    InlineSVGModule,
    FormatValuePipe,
    MultiSelectModule,
    ReactiveFormsModule,
    SubmitButtonComponent,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    ColumnValuePipe,
  ],
  templateUrl: './add-purchase-return.component.html',
})
export class AddPurchaseReturnComponent
  implements OnInit, OnDestroy, AfterViewChecked
{
  @ViewChildren(EbtikarSelectComponent)
  selects!: QueryList<EbtikarSelectComponent>;
  @ViewChildren(EbtikarInputComponent)
  calendars!: QueryList<EbtikarInputComponent>;
  roundToTwoNums: any;
  purchaseInitObj: any;
  defaultCurrency: any;
  items: any[] = [];
  columnToFocus: number | null = 1;
  changedColumns: any;
  purchasesInvoice: any;
  purchasesReturn: any;
  allColumns: any[] = [];
  subs: Subscription[] = [];
  selectedClient: any[] = [];
  purchaseReturnForm: FormGroup;
  _selectedColumns: any[] = [];
  salesInvoiceLoading: boolean;
  invoiceNumber = new FormControl();
  purchaseInvoice: any;
  units: any = [];
  invoiceLineKeys: any[];
  isPriceChanged = false;
  storedValuesFromExcel: any[] = [];
  tableStorage = 'purchasesReturnLines-table';
  defaultStorage = 'purchasesReturnLines-default-selected';
  itemsByTermApi = `${generalLookupsApi}/GetAllItemsByTrim`;
  itemsByBarcodeApi = `${generalLookupsApi}/GetItemByBarcode`;
  suppliersApi = `${apiUrl}/XtraAndPOS_Global/SupplierByTerm`;
  defaultSelected: any[] = [
    { field: 'No', header: 'No' },
    { field: 'ProductBarcode', header: 'Barcode' },
    { field: 'ItemID', header: 'item' },
    { field: 'UniteId', header: 'unit' },
    { field: 'CorrectQty', header: 'CorrectQty' },
    { field: 'ReturnedQty', header: 'ReturnedQty' },
    { field: 'Quantity', header: 'quantity' },
    { field: 'Price', header: 'price' },
    { field: 'Vat', header: 'vat' },
    { field: 'Discount', header: 'discount' },
    { field: 'Balance', header: 'balance' },
    { field: 'TotalInvoiceAfterVat', header: 'TotalPriceAfterVat' },
  ];
  requiredExcelCols = [
    'الباركود *',
    'الكمية',
    'السعر',
    'تاريخ إنتهاء الصلاحية',
    'التشغيلة',
  ];
  paymentTypes = [
    { name: 'cash', value: 1 },
    { name: 'debt', value: 2 },
  ];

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
  spinner = inject(NgxSpinnerService);

  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent) {
    if (event.key === 'ArrowDown') {
      if (
        !this.checkHasEmptyLine() &&
        !this.purchaseReturnForm.get('buyInvoiceId')!.value
      ) {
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

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.purchasesReturn),
        tap(async (res) => {
          if (res?.IsSuccess) {
            this.purchasesReturn = { ...res.Obj.inv, gl: res.Obj.gl };
          }
        })
      )
    );
    this.purchaseReturnInit();
    this.initForm();
    await this.InitTable();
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

  purchaseReturnInit(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPos_BuyInvoiceNewService/BuyInvoiceInit?Trx=2`)
        .pipe(
          tap(async (res) => {
            if (res?.IsSuccess) {
              this.spinner.hide();
              this.purchaseInitObj = res.Obj;
              this.roundToTwoNums = this.purchaseInitObj?.roundedToTwoNo;
              this.invoiceLineKeys = [...res.Obj.DetailsColumns, 'Balance'];
              this.checkSettingsOptions(this.purchaseInitObj);
              await this.InitTable();
              if (!this.purchasesReturn) {
                this.fieldsWithDefaultValues();
              }
            }
          })
        )
    );
  }

  fieldsWithDefaultValues(): void {
    this.defaultCurrency = this.purchaseInitObj?.Currencies.find(
      (el: any) => el.IsDefault == true
    );
    this.purchaseReturnForm.patchValue({
      curancyId: this.defaultCurrency.Id,
      treasuryId: this.purchaseInitObj.empTreasury || null,
      storeId: this.purchaseInitObj?.empStore || null,
      paymentType: 1,
    });
    this.purchaseReturnForm.patchValue({ docNo: this.purchaseInitObj.docNo });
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

  initForm(): void {
    let id;
    let branchId;
    let buyInvoiceId;
    let buyInvoiceNo;
    let docDate = new Date();
    let docNo;
    let docType;
    let clientType = 1;
    let clientName;
    let clientId;
    let pricePolicyId;
    let storeId;
    let storeName;
    let totalInvoice = 0;
    let totalDisc = 0;
    let totalInvoiceAfterDisc = 0;
    let totalInvoiceVatAmount = 0;
    let totalInvoiceAfterVat = 0;
    let cash = 0;
    let visa = 0;
    let debt = 0;
    let paymentType;
    let bankId;
    let treasuryId;
    let treasuryName;
    let costCenterId;
    let costCenterName;
    let exchangePrice = 1;
    let equalvment = 0;
    let isStoreRow = false;
    let notes;

    if (this.purchasesReturn) {
      id = this.purchasesReturn.Id;
      branchId = this.purchasesReturn.BranchId;
      buyInvoiceId = this.purchasesReturn.BuyInvoiceId;
      buyInvoiceNo = this.purchasesReturn.BuyInvoiceNo;
      docDate = new Date(this.purchasesReturn.DocDate);
      docNo = this.purchasesReturn.DocNo;
      docType = this.purchasesReturn.DocType;
      clientType = this.purchasesReturn.ClientType;
      clientName = this.purchasesReturn.ClientName;
      clientId = this.purchasesReturn.ClientId || null;
      pricePolicyId = this.purchasesReturn.PricePolicyId;
      storeId = this.purchasesReturn.StoreId;
      storeName = this.purchasesReturn.StoreName;
      totalInvoice = this.purchasesReturn.TotalInvoice;
      totalDisc = this.purchasesReturn.TotalDisc;
      totalInvoiceAfterDisc = this.purchasesReturn.TotalInvoiceAfterDisc;
      totalInvoiceVatAmount = this.purchasesReturn.TotalInvoiceVatAmount;
      totalInvoiceAfterVat = this.purchasesReturn.TotalInvoiceAfterVat;
      cash = this.purchasesReturn.Cash;
      visa = this.purchasesReturn.Visa;
      debt = this.purchasesReturn.Debt;
      paymentType = this.purchasesReturn.PaymentType;
      bankId = this.purchasesReturn.BankId;
      treasuryId = this.purchasesReturn.TreasuryId || null;
      treasuryName = this.purchasesReturn.TreasuryName;
      costCenterId = this.purchasesReturn.CostCenterId || null;
      costCenterName = this.purchasesReturn.CostCenterName;
      exchangePrice = this.purchasesReturn.ExchangePrice;
      equalvment = this.purchasesReturn.equalvment;
      isStoreRow = this.purchasesReturn.IsStoreRow;
      notes = this.purchasesReturn.Notes;
    }

    this.purchaseReturnForm = this.fb.group({
      id: [id],
      branchId: [branchId],
      buyInvoiceId: [buyInvoiceId],
      buyInvoiceNo: [buyInvoiceNo],
      docDate: [docDate],
      docNo: [docNo],
      docType: [docType],
      clientType: [clientType],
      clientName: [clientName],
      clientId: [clientId, [Validators.required]],
      pricePolicyId: [pricePolicyId],
      storeId: [storeId],
      storeName: [storeName],
      totalInvoice: [totalInvoice],
      totalDisc: [totalDisc],
      totalInvoiceAfterDisc: [totalInvoiceAfterDisc],
      totalInvoiceVatAmount: [totalInvoiceVatAmount],
      totalInvoiceAfterVat: [totalInvoiceAfterVat],
      cash: [cash],
      visa: [visa],
      debt: [debt],
      paymentType: [paymentType],
      bankId: [bankId],
      treasuryId: [treasuryId],
      treasuryName: [treasuryName],
      costCenterId: [costCenterId],
      costCenterName: [costCenterName],
      exchangePrice: [exchangePrice],
      equalvment: [equalvment],
      isStoreRow: [isStoreRow],
      notes: [notes],
      buyInvoiceReturnDetailsDto: this.fb.array([this.newLine()]),
    });
    if (this.purchasesReturn?.BuyInvoiceReturnDetails?.length) {
      this.linesArray.clear();
      this.purchasesReturn.BuyInvoiceReturnDetails.forEach(
        (line: any, i: number) => {
          let newLine = {
            ...line,
            Quantity: line.Quantity,
            CorrectQty: line.CorrectQty,
            ProductBarcode: line.ProductBarcode || null,
            ItemID: line.ItemID || null,
          };
          this.addNewLine(newLine);
          this.items[i] = [
            { Id: line.ItemID, NameAr: line.NameAr, NameEn: line.NameEn },
          ];
          this.units[i] = [{ UnitId: line.UniteId, UnitName: line.UniteName }];
          this.getBalance({ Id: line.ProductId }, i);
        }
      );
      if (!this.purchasesReturn.BuyInvoiceId) {
        this.addNewLine();
      }
    }
  }

  get linesArray(): FormArray {
    return this.purchaseReturnForm.get(
      'buyInvoiceReturnDetailsDto'
    ) as FormArray;
  }

  addNewLine(value?: any, i?: any): void {
    if (value) {
      this.linesArray.controls.push(this.newLine(value));
      return;
    }
    this.linesArray.push(this.newLine());
  }

  newLine(value?: any): FormGroup {
    let buyInvoiceDetailId;
    let productId;
    let productCode;
    let itemCode;
    let productBarcode;
    let productGtin;
    let bonus;
    let offerDiscount;
    let price = 0;
    let quantity = 1;
    let totalPrice = 0;
    let totalInvoiceAfterVat = 0;
    let totalPriceAfterVat = 0;
    let totalPriceAfterDiscount = 0;
    let discount = 0;
    let vat = 0;
    let vatAmount = 0;
    let supplierDiscount;
    let returnedQty = 0;
    let correctWA;
    let correctQty = 0;
    let itemID;
    let NameAr;
    let uniteId;
    let uniteName;
    let storeRowId;
    let storeRowName;
    let patchCode;
    let expirationDate;
    let balance;

    if (value) {
      buyInvoiceDetailId = value.BuyInvoiceDetailId;
      productId = value.ProductId;
      productCode = value.ProductCode;
      itemCode = value.ItemCode;
      productBarcode = value?.ProductBarcode || value?.Barcode || null;
      productGtin = value?.ProductGtin || value?.Gtin || null;
      bonus = value.Bonus;
      offerDiscount = value.offerDiscount;
      price = value.Price;
      quantity = value.Quantity;
      totalPrice = value?.TotalPrice;
      totalPriceAfterVat = value?.TotalPriceAfterVat || 0;
      totalInvoiceAfterVat = value?.TotalPriceAfterVat || 0;
      totalPriceAfterDiscount = value?.TotalPriceAfterDiscount || 0;
      discount = value?.Discount || 0;
      supplierDiscount = value?.SupplierDiscount;
      vat = value?.Vat;
      vatAmount = value?.VatAmount || 0;
      returnedQty = value?.ReturnedQty;
      correctWA = value.CorrectWA;
      correctQty = value.CorrectQty;
      itemID = value?.ItemID || value?.ItemId || null;
      NameAr = value?.NameAr || value?.Item?.NameAr || null;
      uniteId = value?.UniteId || value?.UnitId || null;
      uniteName = value?.UniteName || value?.UnitName || null;
      storeRowId = value?.StoreRowId;
      storeRowName = value?.StoreRowName;
      patchCode = value?.PatchCode;
      expirationDate =
        value?.ExpirationDate && value?.ExpirationDate == '1-01-01T00:00:00Z'
          ? new Date(value?.ExpirationDate)
          : null;
    }

    return this.fb.group({
      buyInvoiceDetailId: [buyInvoiceDetailId],
      productId: [productId],
      productCode: [productCode],
      itemCode: [itemCode],
      productBarcode: [productBarcode],
      productGtin: [productGtin],
      bonus: [bonus],
      offerDiscount: [offerDiscount],
      price: [price],
      quantity: [quantity],
      totalPrice: [totalPrice],
      totalInvoiceAfterVat: [totalInvoiceAfterVat],
      totalPriceAfterDiscount: [totalPriceAfterDiscount],
      discount: [discount],
      supplierDiscount: [supplierDiscount],
      vat: [vat],
      vatAmount: [vatAmount],
      returnedQty: [returnedQty],
      correctWA: [correctWA],
      correctQty: [correctQty],
      itemID: [itemID],
      uniteId: [uniteId],
      uniteName: [uniteName],
      storeRowId: [storeRowId],
      storeRowName: [storeRowName],
      patchCode: [patchCode],
      expirationDate: [expirationDate],
      balance: [balance],
      totalPriceAfterVat: [totalPriceAfterVat],
      NameAr: [NameAr],
    });
  }

  remove(i: number): void {
    this.linesArray.removeAt(i);
  }

  searchInvoiceNumber(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .get(
          `${apiUrl}/XtraAndPos_BuyInvoiceReturnNew/GetBuyInvoiceToReturn?DocNo=${+this
            .invoiceNumber.value}`
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.purchaseInvoice = res.Obj.invoice;
              this.getPurchaseInvoice();
            }
          })
        )
    );
  }

  getPurchaseInvoice(): void {
    this.purchaseReturnForm.patchValue({
      buyInvoiceId: this.purchaseInvoice.Id,
      buyInvoiceNo: this.purchaseInvoice.DocNo,
      clientType: this.purchaseInvoice.ClientType,
      docType: this.purchaseInvoice.DocType,
      clientId: this.purchaseInvoice.ClientId,
      clientName: this.purchaseInvoice.ClientName,
      paymentType: this.purchaseInvoice.PaymentType,
      notes: this.purchaseInvoice.Notes,
      pricePolicyId: this.purchaseInvoice.PricePolicyId,
      storeId: this.purchaseInvoice.StoreId,
      storeName: this.purchaseInvoice.StoreName,
      totalInvoice: this.purchaseInvoice.TotalInvoice,
      totalDisc: this.purchaseInvoice.TotalDisc,
      extraDisc: this.purchaseInvoice.ExtraDisc,
      totalInvoiceAfterDisc: this.purchaseInvoice.TotalInvoiceAfterDisc,
      totalInvoiceVatAmount: this.purchaseInvoice.TotalInvoiceVatAmount,
      totalInvoiceAfterVat: this.purchaseInvoice.TotalInvoiceAfterVat,
      cash: this.purchaseInvoice.Cash + this.purchaseInvoice?.Visa || 0,
      debt: this.purchaseInvoice.Debt,
      bankId: this.purchaseInvoice.BankId,
      treasuryId: this.purchaseInvoice.TreasuryId,
      treasuryName: this.purchaseInvoice.TreasuryName,
      costCenterId: this.purchaseInvoice.CostCenterId || null,
      costCenterName: this.purchaseInvoice.CostCenterName,
      exchangePrice: this.purchaseInvoice.ExchangePrice,
      equalvment: this.purchaseInvoice.equalvment,
      isStoreRow: this.purchaseInvoice.IsStoreRow,
    });
    this.linesArray.clear();
    this.purchaseInvoice.BuyInvoiceDetails.forEach((line: any, i: number) => {
      this.addNewLine({
        ...line,
        BuyInvoiceDetailId: line.Id,
        Quantity: 0,
        ReturnedQty: line.ReturnedQty,
        CorrectQty: line.Quantity,
        DocDate: this.purchaseReturnForm.get('docDate')!.value,
        ProductBarcode: line.ProductBarcode || null,
        ItemID: line.ItemID || null,
      });
      this.items[i] = [
        { Id: line.ItemID, NameAr: line.NameAr, NameEn: line.NameEn },
      ];
      this.units[i] = [{ UnitId: line.UniteId, UnitName: line.UniteName }];

      this.getBalance({ Id: line.ProductId }, i);
    });
  }

  selectSupplier(ev: any): void {
    if (ev) {
      this.purchaseReturnForm.patchValue({
        clientName: ev?.NameEn ? ev?.NameAr + '-' + ev?.NameEn : ev?.NameAr,
      });
    }
  }

  selectStore(ev: any): void {
    if (ev) {
      this.purchaseReturnForm.patchValue({
        storeName: ev?.NameEn ? ev?.NameAr + '-' + ev?.NameEn : ev?.NameAr,
      });
    }
  }

  selectTreasury(ev: any): void {
    if (ev) {
      this.purchaseReturnForm.patchValue({
        treasuryName: ev?.NameEn ? ev?.NameAr + '-' + ev?.NameEn : ev?.NameAr,
      });
    }
  }

  selectCostCenter(ev: any): void {
    if (ev) {
      this.purchaseReturnForm.patchValue({
        costCenterName: ev?.NameEn ? ev?.NameAr + '-' + ev?.NameEn : ev?.NameAr,
      });
    }
  }

  applyDiscount(): void {
    let totalPriceBeforeVat = this.getLinesArrayTotalBeforeDiscount();
    let totalDisc = this.purchaseReturnForm.get('totalDisc')!.value;
    this.linesArray.controls.forEach((control, i: number) => {
      let price = control.get('price')?.value;
      let quantity = control.get('quantity')?.value;
      let totalBeforeDiscount = price * quantity;
      let p1 = totalBeforeDiscount / totalPriceBeforeVat;
      let lineDisc = p1 * totalDisc;
      control.patchValue({ discount: lineDisc });
      this.isPriceChanged = true;
      this.runCalculations(i);
    });
  }

  getLinesArrayTotalBeforeDiscount() {
    return this.linesArray.controls
      .map((line: any) => line.value?.['price'] * line.value?.['quantity'] || 0)
      .reduce((acc, curr) => acc + curr, 0);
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
        NameAr: null,
        vat: null,
        productId: null,
      });
      return;
    }
    if (!this.purchaseReturnForm.get('storeId')!.value) {
      this.toast.show('selectStoreFirst', {
        classname: Toast.error,
      });
      form.patchValue({ productBarcode: null });
      return;
    }
    this.items[i] = [ev.Item];
    this.units[i] = [ev];
    form.patchValue({
      productBarcode: ev?.Barcode,
      uniteId: ev.UnitId,
      uniteName: ev.UnitName,
      itemID: ev.ItemId,
      productCode: ev?.ItemCode,
      itemCode: ev?.ItemCode,
      NameAr: ev?.Item?.NameEn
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
      form.patchValue({
        uniteId: null,
        productBarcode: null,
      });
      form.reset();
      return;
    }
    this.units[i] = ev?.ItemUnits;
    form.patchValue({
      uniteId: ev?.ItemUnits[0]?.UnitId,
      NameAr: ev?.NameEn ? ev?.NameAr + '-' + ev?.NameEn : ev?.NameAr,
    });
    this.selectedUnit(ev?.ItemUnits[0], i, ci);
  }

  selectedUnit(ev: any, i: number, ci: number): void {
    let form = this.linesArray.controls[i];
    if (!ev) {
      this.units[i] = [];
      return;
    }
    if (!this.purchaseReturnForm.get('storeId')!.value) {
      this.toast.show('selectStoreFirst', {
        classname: Toast.error,
      });
      form.patchValue({ itemID: null, uniteId: null });
      return;
    }
    form.patchValue({
      vat: ev?.Vat,
      productId: ev?.Id,
      quantity: 1,
      productBarcode: ev?.Barcode,
      uniteName: ev?.UnitName,
      productGtin: ev?.Gtin,
      productCode: ev?.Code,
      itemCode: ev?.Code,
    });
    this.getBalance(ev, i);
    this.getPrice(ev, i);
    this.addRowIfLast(i, ci - 1);
  }

  checkHasEmptyLine(): boolean {
    return this.linesArray.controls.some((control) => !control.value['itemID']);
  }

  addRowIfLast(rowIndex: number, columnIndex: number): void {
    if (rowIndex === this.linesArray.length - 1) {
      this.addNewLine();
      this.columnToFocus = columnIndex;
    }
  }

  getBalance(ev: any, i: number): void {
    let params = {
      itemUnitId: ev.Id,
      storeId: this.purchaseReturnForm.get('storeId')!.value,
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
        .get(`${generalLookupsApi}/ItemPriceListLastBuyinv`, {
          params: { barcode: ev.Barcode },
        })
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              form.patchValue({ price: res.Obj.price });
              this.runCalculations(i);
              if (this.purchaseReturnForm.get('totalDisc')!.value) {
                this.applyDiscount();
              }
            }
          })
        )
    );
  }

  changeQuantity(ev: any, i: any): void {
    let form = this.linesArray.controls[i];
    let returnedQty = form.get('returnedQty')!.value;
    let soldQuantity = form.get('correctQty')!.value;
    let balance = form.get('balance')?.value;
    let buyInvoiceId = this.purchaseReturnForm.get('buyInvoiceId')!.value;

    if (!ev?.value) return;
    if (buyInvoiceId && ev.value > soldQuantity - returnedQty) {
      this.toast.show('qtyGreaterTanSold', {
        classname: Toast.error,
      });
      form.patchValue({ quantity: 0 });
      this.purchaseReturnForm.setErrors({ invalid: true });
      return;
    }
    if (!buyInvoiceId && ev.value > balance) {
      this.toast.show('itemBalanceNotAllowed', {
        classname: Toast.error,
      });
      form.patchValue({ quantity: balance });
    }
    this.runCalculations(i);
  }

  runCalculations(i: number): void {
    let form = this.linesArray.controls[i];
    let price: any = form.get('price')?.value;
    let qty: any = form.get('quantity')?.value;
    let discount: any = form.get('discount')?.value;
    let vat: any = form.get('vat')?.value;
    let allQuantity = form.get('correctQty')?.value;
    let totalVat: any;
    if (this.purchaseInvoice && !this.isPriceChanged) {
      let totalDiscount: any =
        this.purchaseInvoice.BuyInvoiceDetails[i]?.Discount;
      totalVat = this.purchaseInvoice.BuyInvoiceDetails[i]?.Vat;
      let discountForOneQty = totalDiscount / allQuantity;
      discount = this.helpers.roundToDecimal(
        this.roundToTwoNums,
        discountForOneQty * qty
      );
    }
    if (this.purchasesReturn?.BuyInvoiceId && !this.isPriceChanged) {
      let totalDiscount: any =
        this.purchasesReturn.BuyInvoiceReturnDetails[i]?.Discount;
      totalVat = this.purchasesReturn.BuyInvoiceReturnDetails[i]?.Vat;
      let discountForOneQty = totalDiscount / allQuantity;
      discount = this.helpers.roundToDecimal(
        this.roundToTwoNums,
        discountForOneQty * qty
      );
    }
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
      totalPriceAfterDiscount *
        (this.purchaseInvoice && !this.isPriceChanged ? totalVat : vat)
    );
    let vatAmount = this.helpers.roundToDecimal(this.roundToTwoNums, p3 / 100);
    let totalInvoiceAfterVat = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      totalPriceAfterDiscount + vatAmount
    );
    form.patchValue({
      totalPrice,
      discount,
      totalPriceAfterDiscount,
      totalInvoiceAfterVat,
      totalPriceAfterVat: totalInvoiceAfterVat,
      vatAmount,
    });
    this.getTotalsOfInvoice();
  }

  getTotalsOfInvoice(): void {
    let exchangePrice = this.purchaseReturnForm.get('exchangePrice')!.value;
    let totalInvoice = this.helpers.formArrayTotals(
      this.linesArray,
      'totalPrice'
    );
    let totalInvoiceAfterDisc = this.helpers.formArrayTotals(
      this.linesArray,
      'totalPriceAfterDiscount'
    );
    let totalInvoiceAfterVat = this.helpers.formArrayTotals(
      this.linesArray,
      'totalInvoiceAfterVat'
    );
    let totalInvoiceVatAmount = this.helpers.formArrayTotals(
      this.linesArray,
      'vatAmount'
    );
    let totalDisc = this.helpers.formArrayTotals(this.linesArray, 'discount');
    this.purchaseReturnForm.patchValue({
      totalInvoice: this.helpers.roundToDecimal(
        this.roundToTwoNums,
        totalInvoice
      ),
      totalInvoiceAfterDisc: this.helpers.roundToDecimal(
        this.roundToTwoNums,
        totalInvoiceAfterDisc
      ),
      totalInvoiceAfterVat: this.helpers.roundToDecimal(
        this.roundToTwoNums,
        totalInvoiceAfterVat
      ),
      totalInvoiceVatAmount: this.helpers.roundToDecimal(
        this.roundToTwoNums,
        totalInvoiceVatAmount
      ),
      totalDisc: this.helpers.roundToDecimal(this.roundToTwoNums, totalDisc),
      discount: this.helpers.roundToDecimal(this.roundToTwoNums, totalDisc),
      equalvment: this.helpers.roundToDecimal(
        this.roundToTwoNums,
        totalInvoiceAfterVat / exchangePrice
      ),
    });
    this.fillPaymentMethodWithTotal();
  }

  fillPaymentMethodWithTotal(): void {
    let paymentType = this.purchaseReturnForm.get('paymentType')!.value;
    let netTotal = this.purchaseReturnForm.get('totalInvoiceAfterVat')!.value;
    let visa = this.purchaseReturnForm.get('visa')!.value;
    const paymentValues: any = {
      1: { cash: netTotal - visa, debt: 0 },
      2: { debt: netTotal - visa, cash: 0 },
    };
    if (paymentValues[paymentType]) {
      this.purchaseReturnForm.patchValue(paymentValues[paymentType]);
    }
  }

  changeInCash(ev: any): void {
    if (ev.value >= 0) {
      let val = ev.value;
      let totalInvoiceAfterVat = this.purchaseReturnForm.get(
        'totalInvoiceAfterVat'
      )!.value;
      this.purchaseReturnForm.patchValue({
        debt: totalInvoiceAfterVat - val,
      });
    }
  }

  openRestrictionsDetails(): void {
    const offCanvasRef = this.offcanvasService.open(
      PurchaseReturnRestrictionsComponent,
      {
        position: this.translate.currentLang == 'ar' ? 'start' : 'end',
        scroll: true,
        panelClass: 'w-100 w-md-75',
        animation: true,
      }
    );
    offCanvasRef.componentInstance.restrictionsDetails =
      this.purchasesReturn?.gl;
  }

  async importFile(ev: any): Promise<void> {
    const fileInput = ev.target;
    const file: File = fileInput.files[0];
    if (!this.purchaseReturnForm.get('storeId')!.value) {
      this.toast.show('selectStoreFirst', {
        classname: Toast.error,
      });
      fileInput.value = '';
      return;
    }
    if (!file) return;
    if (file) {
      this.storedValuesFromExcel = [];
      let { headers, rows } = await this.helpers.importFromExcel(file);
      if (this.helpers.validateExcelColumns(headers, this.requiredExcelCols)) {
        rows = rows.map((row: any) => this.transformRowData(row));
        this.uploadItems(rows.map((row) => row.barcode));
        this.storedValuesFromExcel = [...this.storedValuesFromExcel, ...rows];
        console.log(this.storedValuesFromExcel);
      }
      fileInput.value = '';
    }
  }

  transformRowData(row: any): any {
    return {
      barcode: row['الباركود *'] ? `${row['الباركود *']}` : null,
      price: row['السعر'] || 0,
      quantity: row['الكمية'] || 1,
      expirationDate: row['تاريخ إنتهاء الصلاحية']
        ? this.helpers.formatDate(
            this.helpers.convertDateStringToDate(row['تاريخ إنتهاء الصلاحية'])
          )
        : null,
      patchCode: row['التشغيلة'] ? `${row['التشغيلة']}` : null,
    };
  }

  uploadItems(barcodeList: any): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .post(`${apiUrl}/XtraAndPos_ItemsNew/GetItemsByBarcode`, barcodeList)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.spinner.hide();
              this.linesArray.clear();
              res?.Obj.forEach((line: any, i: number) => {
                this.items[i] = [line.Item];
                this.units[i] = [
                  { UnitId: line?.UnitId, UnitName: line?.UnitName },
                ];
                let index = this.storedValuesFromExcel.findIndex(
                  (el) => el.barcode == line.Barcode
                );
                let newLine = {
                  ...line,
                  ProductId: line?.Id,
                  Price: this.storedValuesFromExcel[i]?.price || line.Price,
                  PatchCode: this.storedValuesFromExcel[i]?.patchCode,
                  Quantity: this.storedValuesFromExcel[i]?.quantity || 1,
                  ExpirationDate:
                    this.storedValuesFromExcel[index]?.expirationDate,
                };
                delete newLine['Id'];
                this.addNewLine(newLine, i);
                this.getBalance({ ...line }, i);
                this.runCalculations(i);
              });
              this.addNewLine();
            }
          })
        )
    );
  }

  submit(): void {
    let formValue = {
      ...this.purchaseReturnForm.value,
      docDate: this.helpers.formatDate(this.purchaseReturnForm.value.docDate),
      buyInvoiceReturnDetailsDto: this.linesArray.controls
        .map((control) => control.value)
        .filter((item: any) => item['itemID'])
        ?.map((item) => ({
          ...item,
          expirationDate: this.helpers.formatDate(item.expirationDate),
        })),
    };
    if (!formValue.buyInvoiceReturnDetailsDto.length) {
      this.toast.show('addAtLeastOneItem', { classname: Toast.error });
      return;
    }
    this.helpers.cleanNullValues(formValue);
    this.loadingService.start();
    if (this.purchasesReturn) {
      firstValueFrom(
        this.dataService
          .put(
            `${apiUrl}/XtraAndPos_BuyInvoiceReturnNew/UpdateBuyInvoiceReturn`,
            formValue
          )
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.toast.show(Toast.updated, { classname: Toast.success });
                this.router.navigateByUrl('/purchase-return');
                if (this.purchaseInitObj?.PrintInvAuto) {
                  this.helpers.printPdf(
                    `${apiUrl}/XtraAndPos_BuyInvoiceReturnNew/PrintBuyInoviceReturn`,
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
          `${apiUrl}/XtraAndPos_BuyInvoiceReturnNew/CreateBuyInvoiceReturn`,
          formValue
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.toast.show(Toast.added, { classname: Toast.success });
              this.router.navigateByUrl('/purchase-return');
              if (this.purchaseInitObj?.PrintInvAuto) {
                this.helpers.printPdf(
                  `${apiUrl}/XtraAndPos_BuyInvoiceReturnNew/PrintBuyInoviceReturn`,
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
