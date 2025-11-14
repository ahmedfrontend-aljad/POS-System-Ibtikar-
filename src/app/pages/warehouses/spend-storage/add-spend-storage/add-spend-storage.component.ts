import { CommonModule } from '@angular/common';
import {
  AfterViewChecked,
  Component,
  ElementRef,
  HostListener,
  inject,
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
  carsApi,
  generalLookupsApi,
  spendStorageApi,
} from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { ColumnValuePipe } from '@pipes/column-value.pipe';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { TableService } from '@services/table.service';
import { ToastService } from '@services/toast-service';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { TableModule } from 'primeng/table';
import { firstValueFrom, map, Subscription, tap } from 'rxjs';
import { SpendOrderGlComponent } from '../spend-order-gl/spend-order-gl.component';
import { NgxSpinnerService } from 'ngx-spinner';
import { USER_PROFILE } from '@constants/general.constant';

@Component({
  standalone: true,
  imports: [
    TableModule,
    FormsModule,
    CommonModule,
    MultiSelectModule,
    ReactiveFormsModule,
    RouterModule,
    InlineSVGModule,
    TranslateModule,
    EbtikarSelectComponent,
    EbtikarInputComponent,
    ButtonModule,
    ColumnValuePipe,
    FormatValuePipe,
    SubmitButtonComponent,
  ],
  selector: 'app-add-spend-storage',
  templateUrl: './add-spend-storage.component.html',
})
export class AddSpendStorageComponent implements OnInit, AfterViewChecked {
  @ViewChildren(EbtikarSelectComponent)
  selects!: QueryList<EbtikarSelectComponent>;
  @ViewChildren(EbtikarInputComponent)
  calendars!: QueryList<EbtikarInputComponent>;
  spendOrder: any;
  spendOrderForm: FormGroup;
  _selectedColumns: any[] = [];
  allColumns: any[] = [];
  subs: Subscription[] = [];
  invoiceLineKeys: any[];
  changedColumns: any;
  columnToFocus: number | null = 0;
  spendOrderInit: any;
  items: any[] = [];
  units: any = [];
  barcodeItems: any[] = [];
  storedValuesFromExcel: any[] = [];
  averageCostInSpendStorage: any;
  tableStorage = 'spendOrderLines-table';
  defaultStorage = 'spendOrderLines-default-selected';
  itemsByTermApi = `${generalLookupsApi}/GetAllItemsByTrim`;
  itemsByBarcodeApi = `${generalLookupsApi}/GetItemByBarcode`;
  clientsApi = `${generalLookupsApi}/CustomerByTerm`;
  carsUrl = `${carsApi}/CarInit`;
  driversUrl = `${apiUrl}/XtraAndPOS_Driver/GetDriverService`;
  workWithCoupons: boolean = false;
  defaultSelected: any[] = [
    { field: 'ProductBarcode', header: 'Barcode' },
    { field: 'ItemID', header: 'item' },
    { field: 'UniteId', header: 'unit' },
    { field: 'Quantity', header: 'quantity' },
    { field: 'Price', header: 'price' },
    { field: 'TotalPrice', header: 'TotalPrice' },
    { field: 'OriginalQuantity', header: 'OriginalQuantity' },
    { field: 'SpentQuantity', header: 'SpentQuantity' },
    { field: 'RemainingQuantity', header: 'RemainingQuantity' },
  ];

  requiredExcelCols = [
    'الباركود *',
    'الكمية',
    'السعر',
    'تاريخ إنتهاء الصلاحية',
    'التشغيلة',
  ];

  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent) {
    if (event.key === 'ArrowDown') {
      if (!this.checkHasEmptyLine()) {
        this.addNewLine();
      }
    }
  }
  customClient: any[] = [];

  fb = inject(FormBuilder);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  tableService = inject(TableService);
  translate = inject(TranslateService);
  toast = inject(ToastService);
  elementRef = inject(ElementRef);
  loadingService = inject(LoadingService);
  router = inject(Router);
  route = inject(ActivatedRoute);
  offcanvasService = inject(NgbOffcanvas);
  spinner = inject(NgxSpinnerService);
  userProfile = USER_PROFILE;

  async ngOnInit() {
    this.workWithCoupons =
        this.helpers.getItemFromLocalStorage(
            USER_PROFILE
        )?.BranchSettings?.WorkWithCoupons;

    // ضبط الأعمدة الافتراضية بناءً على workWithCoupons
    this.defaultSelected = this.workWithCoupons
        ? [
              { field: 'ProductBarcode', header: 'Barcode' },
              { field: 'ItemID', header: 'item' },
              { field: 'UniteId', header: 'unit' },
              { field: 'Quantity', header: 'quantity' },
              { field: 'Price', header: 'price' },
              { field: 'TotalPrice', header: 'TotalPrice' },
              { field: 'OriginalQuantity', header: 'OriginalQuantity' },
              { field: 'SpentQuantity', header: 'SpentQuantity' },
              { field: 'RemainingQuantity', header: 'RemainingQuantity' },
          ]
        : [
              { field: 'ProductBarcode', header: 'Barcode' },
              { field: 'ItemID', header: 'item' },
              { field: 'UniteId', header: 'unit' },
              { field: 'Quantity', header: 'quantity' },
              { field: 'Price', header: 'price' },
              { field: 'TotalPrice', header: 'TotalPrice' },
          ];

    // تحميل بيانات أمر الصرف إذا موجود
    const spendOrderId = this.route.snapshot.paramMap.get('docNo');
    if (spendOrderId) {
        this.spinner.show();
        await firstValueFrom(
            this.route.data.pipe(
                map((res) => res.spendStorage),
                tap((res) => {
                    if (res?.IsSuccess) {
                        this.spendOrder = {
                            ...res.Obj.SpendStorageTrans,
                            gl: res.Obj.gl,
                        };
                        this.spendOrderId = this.spendOrder.DocNo;
                        this.initForm(); // تهيئة الفورم مع بيانات الأمر
                        // إذا كان يعمل مع الكوبونات، جلب الكوبونات
                        if (this.workWithCoupons && this.spendOrder.ClientId) {
                            this.loadCouponInvoices(this.spendOrder.ClientId, this.spendOrderId);
                        } else {
                            // تحميل الخطوط بدون كوبونات
                            this.loadLinesWithoutCoupons();
                        }
                    } else {
                        this.toast.show('errorLoadingSpendOrder', {
                            classname: Toast.error,
                        });
                    }
                    this.spinner.hide();
                })
            )
        ).catch(() => {
            this.spinner.hide();
            this.toast.show('errorLoadingSpendOrder', { classname: Toast.error });
        });
    } else {
        this.initForm();
        this.addNewLine();
    }

    // تحميل بيانات الصفحة
    this.getPageInit();
    await this.InitTable();
}

// ميثود مساعد لتحميل الكوبونات
private loadCouponInvoices(clientId: number, spendOrderId: number): void {
    this.spinner.show();
    firstValueFrom(
        this.dataService
            .get(
                `${apiUrl}/XtraAndPos_ItemsNew/GetCouponInvoicesByClientId?clientId=${clientId}&spendOrderId=${spendOrderId}`
            )
            .pipe(
                tap((res) => {
                    this.spinner.hide();
                    if (res?.IsSuccess && res?.Obj?.length) {
                        this.couponSpend = true;
                        this.linesArray.clear();
                        res.Obj.forEach((line: any, i: number) => {
                            this.items[i] = [
                                {
                                    Id: line.ItemID,
                                    NameAr: line.NameAr,
                                },
                            ];
                            this.units[i] = [
                                {
                                    unitId: line.UnitId,
                                    name: line.UnitName,
                                },
                            ];
                            this.barcodeItems[i] = [
                                {
                                    Barcode: line.ProductBarcode,
                                    Id: line.ProductId,
                                    UnitId: line.UnitId,
                                    UnitName: line.UnitName,
                                    ItemCode: line.ItemCode,
                                },
                            ];

                            line.OriginalQuantity = line.OriginalQuantity || 0;
                            line.SpentQuantity = line.SpentQuantity || 0;
                            line.RemainingQuantity = line.OriginalQuantity - line.SpentQuantity;

                            // دمج مع الخطوط القديمة إذا موجودة
                            const oldLine = this.spendOrder.spendAndReceiveDetailsDto?.find(
                                (old: any) =>
                                    old.couponItemId === line.CouponItemId &&
                                    old.invoiceId === line.InvoiceId
                            );
                            if (oldLine) {
                                line.Quantity = oldLine.Quantity; // الكمية السابقة
                                line.RemainingQuantity += oldLine.Quantity; // أضف الكمية السابقة للحد الأقصى
                            } else {
                                line.Quantity = line.RemainingQuantity;
                            }

                            line.InvoiceId = line.InvoiceId;
                            line.CouponItemId = line.CouponItemId;

                            this.addNewLine(line, i);
                            this.runCalculations(i);
                        });

                        if (!this.checkHasEmptyLine()) {
                            this.addNewLine();
                        }
                    } else {
                        this.toast.show(res.Message || 'noCouponInvoicesFound', {
                            classname: Toast.error,
                        });
                        this.couponSpend = false;
                        this.loadLinesWithoutCoupons(); // تحميل الخطوط القديمة إذا مفيش كوبونات
                    }
                })
            )
    ).catch((error) => {
        this.spinner.hide();
        this.toast.show(error.message || 'errorFetchingCouponInvoices', {
            classname: Toast.error,
        });
    });
}

// ميثود مساعد لتحميل الخطوط بدون كوبونات
private loadLinesWithoutCoupons(): void {
    this.linesArray.clear();
    if (this.spendOrder?.SpendStorageDetails?.length) {
        this.spendOrder.SpendStorageDetails.forEach((line: any, i: number) => {
            this.items[i] = [
                {
                    Id: line.ItemID,
                    NameAr: line?.NameAr,
                    NameEn: line?.NameEn,
                },
            ];
            this.units[i] = [{ unitId: line?.UnitId, name: line?.UnitName }];
            this.barcodeItems[i] = [
                {
                    Barcode: line.ProductBarcode,
                    Id: line.ProductId,
                    UnitId: line.UnitId,
                    UnitName: line.UnitName,
                    ItemCode: line.ItemCode,
                },
            ];
            this.addNewLine(line, i);
            this.runCalculations(i);
        });
    }
    if (!this.checkHasEmptyLine()) {
        this.addNewLine();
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

  getPageInit(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService.get(`${spendStorageApi}/SpendStorageInit`).pipe(
        tap(async (res) => {
          if (res?.IsSuccess) {
            this.spinner.hide();
            this.spendOrderInit = res.Obj;
            console.log(this.spendOrderInit);
            this.invoiceLineKeys = [...res.Obj.DetailsColumns, 'Balance'];
            this.checkSettingsOptions(this.spendOrderInit);
            await this.InitTable();
            if (!this.spendOrder) {
              this.spendOrderForm.patchValue({
                docNo: this.spendOrderInit.docNo,
                averageCostInSpendStorage:
                  this.spendOrderInit.AverageCostInSpendStorage,
              });
            }
          }
        })
      )
    );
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
    return this.spendOrderForm.get('spendAndReceiveDetailsDto') as FormArray;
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

  initForm(): void {
    let id;
    let nameAr = 'صرف مخزنى';
    let nameEn;
    let branchId;
    let branchName;
    let date = new Date();
    let docDate = new Date();
    let billDatereturn;
    let docNo;
    let docType;
    let clientName;
    let clientId;
    let storeId;
    let storeName;
    let totalInvoice = 0;
    let totalDisc = 0;
    let totalInvoiceAfterDisc = 0;
    let totalInvoiceVatAmount = 0;
    let totalInvoiceAfterVat = 0;
    let fromAddress;
    let toAddress;
    let carId;
    let driverId;
    let couponSpend = false;

    if (this.spendOrder) {
        id = this.spendOrder.Id;
        nameAr = this.spendOrder.NameAr;
        nameEn = this.spendOrder.NameEn;
        branchId = this.spendOrder.BranchId;
        branchName = this.spendOrder.BranchName;
        date = new Date(this.spendOrder.Date);
        docDate = new Date(this.spendOrder.DocDate);
        billDatereturn = this.spendOrder.BillDateReturn;
        docNo = this.spendOrder.DocNo;
        docType = this.spendOrder.DocType;
        clientName = this.spendOrder.ClientName;
        clientId = this.spendOrder.ClientId;
        storeId = this.spendOrder.StoreId;
        storeName = this.spendOrder.StoreName;
        totalDisc = this.spendOrder.TotalDisc;
        totalInvoice = this.spendOrder.TotalInvoice;
        totalInvoiceAfterVat = this.spendOrder.TotalInvoiceAfterVat;
        totalInvoiceAfterDisc = this.spendOrder.TotalInvoiceAfterDisc;
        totalInvoiceVatAmount = this.spendOrder.TotalInvoiceVatAmount;
        couponSpend = this.spendOrder.CouponSpend || false;
        fromAddress = this.spendOrder.FromAddress;
        toAddress = this.spendOrder.ToAddress;
        carId = this.spendOrder.CarId || null;
        driverId = this.spendOrder.DriverId || null;
        // ضبط customClient لعرض العميل في الـ select
        if (clientId && clientName) {
            this.customClient = [
                {
                    Id: clientId,
                    NameAr: clientName,
                },
            ];
        }
    }

    this.spendOrderForm = this.fb.group({
        carId: [carId],
        driverId: [driverId],
        fromAddress: [fromAddress],
        toAddress: [toAddress],
        id: [id],
        nameAr: [nameAr],
        nameEn: [nameEn],
        branchId: [branchId],
        branchName: [branchName],
        date: [date],
        docDate: [docDate, [Validators.required]],
        billDatereturn: [billDatereturn],
        docNo: [docNo],
        docType: [docType],
        clientName: [clientName],
        clientId: [clientId],
        storeId: [storeId, [Validators.required]],
        storeName: [storeName],
        totalInvoice: [totalInvoice],
        totalDisc: [totalDisc],
        couponSpend: [couponSpend],
        totalInvoiceAfterDisc: [totalInvoiceAfterDisc],
        totalInvoiceVatAmount: [totalInvoiceVatAmount],
        totalInvoiceAfterVat: [totalInvoiceAfterVat],
        spendAndReceiveDetailsDto: this.fb.array([]), // البدء بفورم فارغة
    });
}

  addNewLine(value?: any, i?: any): void {
    if (value) {
      this.linesArray.controls.splice(i, 0, this.newLine(value, i));
      return;
    }
    this.linesArray.push(this.newLine());
  }

  remove(i: number): void {
    this.linesArray.removeAt(i);
  }

  newLine(value?: any, i?: any): FormGroup {
    let id;
    let nameAr;
    let nameEn;
    let branchId;
    let branchName;
    let unitName;
    let unitId;
    let excelflag = 0;
    let patchCodeIsGenerate = false;
    let productId;
    let productCode;
    let itemID;
    let itemCode;
    let productBarcode;
    let productGtin;
    let price;
    let quantity;
    let totalPrice = 0;
    let totalPriceAfterVat = 0;
    let totalPriceAfterDiscount = 0;
    let discount = 0;
    let vat = 0;
    let vatAmount = 0;
    let totalDisc = 0;
    let correctWA = 0;
    let correctQty = 0;
    let patchCode;
    let expirationDate;
    let count = 0;
    let originalQuantity = 0;
    let spentQuantity = 0;
    let remainingQuantity = 0;
    let invoiceId = 0;
    let couponItemId;
    if (value) {
      id = value.Id;
      nameAr = value.NameAr || 'Unknown Item';
      nameEn = value.NameEn;
      branchId = value.BranchId;
      branchName = value.BranchName;
      unitId = value.UnitId || value?.unitId || null;
      unitName = value.UnitName || 'Unknown Unit';
      excelflag = value.ExcelFlag;
      patchCodeIsGenerate = value.PatchCodeIsGenerate;
      productId = value?.ProductId;
      productCode = value?.ProductCode;
      itemID = value.ItemID || value?.ItemId || null;
      itemCode = value.ItemCode;
      productBarcode = value.ProductBarcode || value?.Barcode || null;
      productGtin = value.ProductGtin || value?.Gtin;
      price = this.storedValuesFromExcel[i]?.price || value?.Price;
      quantity =
        value?.Quantity || this.storedValuesFromExcel[i]?.quantity || 0;
      totalPrice =
        value.TotalPrice || (price && quantity ? price * quantity : 0);
      totalPriceAfterVat = value?.TotalPriceAfterVat || 0;
      totalPriceAfterDiscount = value.TotalPriceAfterDiscount || 0;
      discount = value?.Discount || 0;
      vat = value.Vat;
      vatAmount = value?.VatAmount || 0;
      totalDisc = value.TotalDisc;
      correctWA = value.CorrectWA;
      correctQty = value.CorrectQty;
      expirationDate = value.ExpirationDate
        ? new Date(value.ExpirationDate)
        : null;
      patchCode = value?.PatchCode || this.storedValuesFromExcel[i]?.patchCode;
      count = value.Count;
      originalQuantity = value.OriginalQuantity || quantity;
      spentQuantity = value.SpentQuantity || 0;
      remainingQuantity = value.RemainingQuantity || quantity;
      invoiceId = value.InvoiceId || 0;
      couponItemId = value.CouponItemId;
    }
    return this.fb.group({
      id: [id],
      nameAr: [nameAr],
      nameEn: [nameEn],
      branchId: [branchId],
      branchName: [branchName],
      unitName: [unitName],
      unitId: [unitId],
      excelflag: [excelflag],
      patchCodeIsGenerate: [patchCodeIsGenerate],
      productId: [productId],
      productCode: [productCode],
      itemCode: [itemCode],
      productBarcode: [productBarcode],
      productGtin: [productGtin],
      price: [price],
      quantity: [quantity],
      totalPrice: [totalPrice],
      totalPriceAfterVat: [totalPriceAfterVat],
      totalPriceAfterDiscount: [totalPriceAfterDiscount],
      discount: [discount],
      vat: [vat],
      vatAmount: [vatAmount],
      totalDisc: [totalDisc],
      correctWA: [correctWA],
      correctQty: [correctQty],
      itemID: [itemID],
      patchCode: [patchCode],
      expirationDate: [expirationDate],
      count: [count],
      originalQuantity: [originalQuantity],
      spentQuantity: [spentQuantity],
      remainingQuantity: [remainingQuantity],
      invoiceId: [invoiceId],
      couponItemId: [couponItemId],
    });
  }

  selectedItemByBarcode(ev: any, i: number, ci: number): void {
    let form = this.linesArray.controls[i];
    if (!ev) {
      this.items[i] = [];
      this.units[i] = [];
      form.patchValue({
        unitId: null,
        unitName: null,
        itemID: null,
        itemName: null,
        vat: null,
        productId: null,
      });
      return;
    }
    if (!this.spendOrderForm.get('storeId')!.value) {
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
      unitId: ev.UnitId,
      unitName: ev.UnitName,
      itemID: ev.ItemId,
      itemCode: ev.ItemCode,
      productCode: ev.ItemCode,
      nameAr: ev?.Item?.NameAr,
      vat: ev.Vat,
      productId: ev.Id,
      quantity: 1,
      productGtin: ev?.Gtin,
      expirationDate: ev?.expirydate
        ? this.helpers.convertDateStringToDate(ev?.expirydate)
        : null,
      patchCode: ev?.patchcode,
    });
    this.getPrice(ev, i);
    this.addRowIfLast(i, ci);
  }

  selectedItemByName(ev: any, i: number, ci: number): void {
    let form = this.linesArray.controls[i];
    if (!ev) {
      this.units[i] = [];
      this.barcodeItems[i] = [];
      form.patchValue({
        unitId: null,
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
      unitId: this.units[i][0]?.unitId,
      unitName: this.units[i][0]?.NameAr || this.units[i][0]?.NameEn,
      itemID: ev?.Id,
      nameAr: ev?.NameAr,
      productGtin: this.units[i][0]?.Gtin,
    });
    this.selectedUnit(this.units[i][0], i, ci);
  }

  selectedUnit(ev: any, i: number, ci: number): void {
    let form = this.linesArray.controls[i];
    if (!this.spendOrderForm.get('storeId')!.value) {
      this.toast.show('selectStoreFirst', {
        classname: Toast.error,
      });
      form.patchValue({ itemID: null, uniteId: null });
      return;
    }
    if (ev) {
      this.barcodeItems[i] = [ev];
      form.patchValue({
        productId: ev?.Id,
        quantity: 1,
        productBarcode: ev?.Barcode,
        unitName: ev?.UnitName,
        productGtin: ev?.Gtin,
        productCode: ev.Code,
        price: ev?.Price,
        itemCode: ev.Code,
      });
      this.getPrice(ev, i);
      this.addRowIfLast(i, ci - 1);
    }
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
              if (this.spendOrderInit.AverageCostInSpendStorage) {
                form.patchValue({ price: res.Obj.wa });
              } else {
                form.patchValue({ price: res.Obj.price });
              }
              this.runCalculations(i);
            }
          })
        )
    );
  }

  runCalculations(i: number): void {
    let form = this.linesArray.controls[i];
    let price: any = form.get('price')?.value;
    let qty: any = form.get('quantity')?.value;
    form.patchValue({
      totalPrice: price * qty,
      totalPriceAfterVat: price * qty,
      totalPriceAfterDiscount: price * qty,
    });
    this.spendOrderForm.patchValue({
      totalInvoice: this.helpers.formArrayTotals(this.linesArray, 'totalPrice'),
      totalInvoiceAfterVat: this.helpers.formArrayTotals(
        this.linesArray,
        'totalPrice'
      ),
      totalInvoiceAfterDisc: this.helpers.formArrayTotals(
        this.linesArray,
        'totalPrice'
      ),
    });
  }

  async importFile(ev: any): Promise<void> {
    const fileInput = ev.target;
    const file: File = fileInput.files[0];
    if (!this.spendOrderForm.get('storeId')!.value) {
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
                  { unitId: line?.UnitId, name: line?.UnitName },
                ];
                let index = this.storedValuesFromExcel.findIndex(
                  (el) => el.barcode == line.Barcode
                );
                let newLine = {
                  ...line,
                  ProductId: line?.Id,
                  ExpirationDate:
                    this.storedValuesFromExcel[index]?.expirationDate,
                };
                delete newLine['Id'];
                this.addNewLine(newLine, i);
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

  changeStore(ev: any): void {
    if (!ev) return;
    this.spendOrderForm.patchValue({
      storeName: ev?.NameAr,
    });
    this.linesArray.clear();
    this.addNewLine();
    this.columnToFocus = 0;
  }
  couponSpend = false;
 changeClient(ev: any): void {
    this.spendOrderForm.patchValue({
        clientId: ev?.Id || null,
        clientName: ev?.NameAr || null,
    });

    if (
        !this.helpers.getItemFromLocalStorage(this.userProfile)?.BranchSettings
            ?.WbTransport
    ) {
        if (this.workWithCoupons && ev?.Id) {
            // إذا كان نفس العميل في وضع التحرير، لا تعيد تحميل الكوبونات
            if (this.spendOrder && this.spendOrder.ClientId === ev.Id) {
                this.loadLinesWithoutCoupons(); // إعادة تحميل الخطوط القديمة
                return;
            }

            this.spinner.show();
            const spendOrderId = this.spendOrder ? this.spendOrder.DocNo : null;
            firstValueFrom(
                this.dataService
                    .get(
                        `${apiUrl}/XtraAndPos_ItemsNew/GetCouponInvoicesByClientId?clientId=${ev.Id}${spendOrderId ? `&spendOrderId=${spendOrderId}` : ''}`
                    )
                    .pipe(
                        tap((res) => {
                            this.spinner.hide();
                            if (res?.IsSuccess && res?.Obj?.length) {
                                this.couponSpend = true;
                                this.linesArray.clear();
                                res.Obj.forEach((line: any, i: number) => {
                                    this.items[i] = [
                                        {
                                            Id: line.ItemID,
                                            NameAr: line.NameAr,
                                        },
                                    ];
                                    this.units[i] = [
                                        {
                                            unitId: line.UnitId,
                                            name: line.UnitName,
                                        },
                                    ];
                                    this.barcodeItems[i] = [
                                        {
                                            Barcode: line.ProductBarcode,
                                            Id: line.ProductId,
                                            UnitId: line.UnitId,
                                            UnitName: line.UnitName,
                                            ItemCode: line.ItemCode,
                                        },
                                    ];

                                    line.OriginalQuantity = line.OriginalQuantity || 0;
                                    line.SpentQuantity = line.SpentQuantity || 0;
                                    line.RemainingQuantity =
                                        line.OriginalQuantity - line.SpentQuantity;

                                    // إذا تحرير، دمج الكمية السابقة مع المتبقي
                                    if (this.spendOrder && this.spendOrder.ClientId === ev.Id) {
                                        const oldLine = this.spendOrder.spendAndReceiveDetailsDto?.find(
                                            (old: any) =>
                                                old.couponItemId === line.CouponItemId &&
                                                old.invoiceId === line.InvoiceId
                                        );
                                        if (oldLine) {
                                            line.Quantity = oldLine.Quantity; // الكمية السابقة
                                            line.RemainingQuantity += oldLine.Quantity; // أضف الكمية السابقة للحد الأقصى
                                        } else {
                                            line.Quantity = line.RemainingQuantity;
                                        }
                                    } else {
                                        line.Quantity = line.RemainingQuantity;
                                    }

                                    line.InvoiceId = line.InvoiceId;
                                    line.CouponItemId = line.CouponItemId;

                                    this.addNewLine(line, i);
                                    this.runCalculations(i);
                                });

                                if (!this.checkHasEmptyLine()) {
                                    this.addNewLine();
                                }
                            } else {
                                this.toast.show(res.Message || 'noCouponInvoicesFound', {
                                    classname: Toast.error,
                                });
                                this.couponSpend = false;
                                this.linesArray.clear();
                                this.addNewLine();
                            }
                        })
                    )
            ).catch((error) => {
                this.spinner.hide();
                this.toast.show(error.message || 'errorFetchingCouponInvoices', {
                    classname: Toast.error,
                });
            });
        } else {
            this.couponSpend = false;
            this.linesArray.clear();
            this.addNewLine();
        }
    }
}

  openRestrictionsDetails(): void {
    const offCanvasRef = this.offcanvasService.open(SpendOrderGlComponent, {
      position: this.translate.currentLang == 'ar' ? 'start' : 'end',
      scroll: true,
      panelClass: 'w-100 w-md-75',
      animation: true,
    });
    offCanvasRef.componentInstance.gl = this.spendOrder.gl;
  }
  spendOrderId = 0;
  submit() {
    let formValue = {
        ...this.spendOrderForm.value,
        couponSpend: this.couponSpend,
        date: this.helpers.formatDate(this.spendOrderForm.value.docDate),
        docDate: this.helpers.formatDate(this.spendOrderForm.value.docDate),
        spendAndReceiveDetailsDto: this.linesArray.controls
            .map((control) => control.value)
            .filter((item: any) => item['itemID'])
            .map((item) => ({
                ...item,
                expirationDate: this.helpers.formatDate(item.expirationDate),
            })),
    };

    if (!formValue.spendAndReceiveDetailsDto.length) {
        this.toast.show('addAtLeastOneItem', { classname: Toast.error });
        return;
    }

    this.loadingService.start();
    this.helpers.cleanNullValues(formValue);

    const saveSpentCouponItems = () => {
        const spentDto: any = {
            ClientId: this.spendOrderForm.get('clientId')?.value || null,
            SpentItems: this.linesArray.controls
                .map((control) => control.value)
                .filter((item: any) => item['itemID'] && item.quantity > 0)
                .map((item) => ({
                    CouponItemId: item.couponItemId,
                    SpentQuantity: item.quantity,
                    InvoiceId: item.invoiceId,
                })),
            SpendOrderId: this.spendOrderId,
        };

        if (!spentDto.ClientId) {
            this.loadingService.stop();
            this.toast.show('selectClientFirst', { classname: Toast.error });
            return;
        }

        if (
            !this.helpers.getItemFromLocalStorage(this.userProfile)?.BranchSettings
                ?.WbTransport
        ) {
            if (spentDto.SpentItems.length) {
                firstValueFrom(
                    this.dataService
                        .post(
                            `${apiUrl}/XtraAndPos_ItemsNew/SaveSpentCouponItems`,
                            spentDto
                        )
                        .pipe(
                            tap((res) => {
                                if (res?.IsSuccess) {
                                    this.toast.show('spentItemsSaved', {
                                        classname: Toast.success,
                                    });
                                    this.loadingService.stop();
                                    this.router.navigateByUrl('/spend-order');
                                } else {
                                    this.loadingService.stop();
                                    this.toast.show('errorSavingSpentItems', {
                                        classname: Toast.error,
                                    });
                                }
                            })
                        )
                ).catch(() => {
                    this.loadingService.stop();
                    this.toast.show('errorSavingSpentItems', {
                        classname: Toast.error,
                    });
                });
            } else {
                this.loadingService.stop();
                this.router.navigateByUrl('/spend-order');
            }
        }
    };

    const apiUrls = this.spendOrder
        ? `${spendStorageApi}/UpdateSpendStorage?id=${this.spendOrder.Id}`
        : `${spendStorageApi}/CreateSpendStorage`;
    const toastMessage = this.spendOrder ? Toast.updated : Toast.added;
                        if (this.workWithCoupons&&this.couponSpend) {
                           const invalidItems = formValue.spendAndReceiveDetailsDto.filter(
                                (item: any) => item.quantity > item.remainingQuantity
                            );
                            if (invalidItems.length) {
                                this.loadingService.stop();
                                this.toast.show('exceedRemainingQuantity', {
                                    classname: Toast.error,
                                });
                                return;
                            }
                        }

    firstValueFrom(
        this.dataService.post(apiUrls, formValue).pipe(
            tap((res) => {
                if (res?.IsSuccess) {
                    this.toast.show(toastMessage, { classname: Toast.success });
                    if (
                        !this.helpers.getItemFromLocalStorage(this.userProfile)
                            ?.BranchSettings?.WbTransport
                    ) {
                        if (this.workWithCoupons&&this.couponSpend) {

                            this.spendOrderId = res.Obj.DocNo;
                            saveSpentCouponItems();
                        } else {
                            this.loadingService.stop();
                            this.router.navigateByUrl('/spend-order');
                        }
                    } else {
                        this.loadingService.stop();
                        this.router.navigateByUrl('/spend-order');
                    }
                }
            })
        )
    ).catch(() => {
        this.loadingService.stop();
        this.toast.show('errorSavingSpendStorage', { classname: Toast.error });
    });
}
}
