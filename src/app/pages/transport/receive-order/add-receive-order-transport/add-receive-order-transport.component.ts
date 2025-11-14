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
  GlobalApi,
  receiveOrderTransportApi,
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
import { NgxSpinnerService } from 'ngx-spinner';
import { USER_PROFILE } from '@constants/general.constant';
import { ReceiveOrderTransportGlComponent } from '../receive-order-gl/receive-order-gl.component';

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
  selector: 'app-add-receive-order-transport',
  templateUrl: './add-receive-order-transport.component.html',
})
export class AddReceiveOrderTransportComponent
  implements OnInit, AfterViewChecked
{
  @ViewChildren(EbtikarSelectComponent)
  selects!: QueryList<EbtikarSelectComponent>;
  @ViewChildren(EbtikarInputComponent)
  calendars!: QueryList<EbtikarInputComponent>;

  roundToTwoNums = false;
  receiveOrder: any;
  receiveOrderForm: FormGroup;
  _selectedColumns: any[] = [];
  allColumns: any[] = [];
  subs: Subscription[] = [];
  invoiceLineKeys: any[];
  changedColumns: any;
  columnToFocus: number | null = 0;
  receiveOrderInit: any;
  items: any[] = [];
  units: any = [];
  barcodeItems: any[] = [];
  storedValuesFromExcel: any[] = [];
  customClient: any[] = [];

  tableStorage = 'receiveOrderLines-transport-table';
  defaultStorage = 'receiveOrderLines-transport-default-selected';
  itemsByTermApi = `${generalLookupsApi}/GetAllItemsByTrim`;
  itemsByBarcodeApi = `${generalLookupsApi}/GetItemByBarcode`;
  carsUrl = `${generalLookupsApi}/GetCarsForTransport`;
  driversUrl = `${apiUrl}/XtraAndPOS_Driver/GetDriverService`;
  citiesApi = `${generalLookupsApi}/GetCities`;
  SuppliersApi = `${GlobalApi}/GetSuppliers`;

  userProfile = USER_PROFILE;
  defaultSelected: any[] = [
    { field: 'ProductBarcode', header: 'Barcode' },
    { field: 'ItemID', header: 'item' },
    { field: 'UniteId', header: 'unit' },
    { field: 'Quantity', header: 'quantity' },
    { field: 'Price', header: 'price' },
    { field: 'TotalPrice', header: 'TotalPrice' },
    { field: 'Vat', header: 'vat' },
    { field: 'VatAmount', header: 'VatAmount' },
    { field: 'TotalPriceAfterVat', header: 'TotalPriceAfterVat' },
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

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.receiveOrder),
        tap((res) => {
          if (res?.IsSuccess) {
            this.carsUrl = `${carsApi}/CarInit`;
            this.receiveOrder = {
              ...res.Obj.ReceiveStorageTrans,
              gl: res.Obj.gl,
            };
          }
        })
      )
    );
    this.initForm();
    this.getPageInit();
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

  getPageInit(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .get(`${receiveOrderTransportApi}/ReceiveStorageTransportInit`)
        .pipe(
          tap(async (res) => {
            if (res?.IsSuccess) {
              this.spinner.hide();
              this.receiveOrderInit = res.Obj;
              this.invoiceLineKeys = [...res.Obj.DetailsColumns, 'Balance'];
              this.checkSettingsOptions(this.receiveOrderInit);
              await this.InitTable();
              if (!this.receiveOrder) {
                this.receiveOrderForm.patchValue({
                  docNo: this.receiveOrderInit.docNo,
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
    return this.receiveOrderForm.get(
      'spendAndReceiveTransporDetailsDtos'
    ) as FormArray;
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
    let nameAr = 'أمر تحميل';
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
    let fromAddressId;
    let toAddressId;
    let carId;
    let driverId;
    let supplierId;
    let supplierName;

    if (this.receiveOrder) {
      id = this.receiveOrder.Id;
      nameAr = this.receiveOrder.NameAr;
      nameEn = this.receiveOrder.NameEn;
      branchId = this.receiveOrder.BranchId;
      branchName = this.receiveOrder.BranchName;
      date = new Date(this.receiveOrder.Date);
      docDate = new Date(this.receiveOrder.DocDate);
      billDatereturn = this.receiveOrder.BillDateReturn;
      docNo = this.receiveOrder.DocNo;
      docType = this.receiveOrder.DocType;
      clientName = this.receiveOrder.ClientName;
      clientId = this.receiveOrder.ClientId;
      storeId = this.receiveOrder.StoreId;
      storeName = this.receiveOrder.StoreName;
      totalDisc = this.receiveOrder.TotalDisc;
      totalInvoice = this.receiveOrder.TotalInvoice;
      totalInvoiceAfterVat = this.receiveOrder.TotalInvoiceAfterVat;
      totalInvoiceAfterDisc = this.receiveOrder.TotalInvoiceAfterDisc;
      totalInvoiceVatAmount = this.receiveOrder.TotalInvoiceVatAmount;
      fromAddressId = this.receiveOrder.FromAddressId;
      toAddressId = this.receiveOrder.ToAddressId;
      carId = this.receiveOrder.CarId || null;
      driverId = this.receiveOrder.DriverId || null;
      supplierId = this.receiveOrder.SupplierId;
      supplierName = this.receiveOrder.SupplierName;
      this.customClient = [
        {
          Id: supplierId,
          NameAr: supplierName,
        },
      ];
    }
    this.receiveOrderForm = this.fb.group({
      carId: [carId, [Validators.required]],
      driverId: [driverId, [Validators.required]],
      supplierId: [supplierId, [Validators.required]],
      supplierName: [supplierName],
      fromAddressId: [fromAddressId, [Validators.required]],
      toAddressId: [toAddressId, [Validators.required]],
      id: [id],
      nameAr: [nameAr],
      nameEn: [nameEn],
      branchId: [branchId],
      branchName: [branchName],
      date: [date],
      docDate: [docDate],
      billDatereturn: [billDatereturn],
      docNo: [docNo],
      docType: [docType],
      clientName: [clientName],
      clientId: [clientId],
      storeId: [storeId, [Validators.required]],
      storeName: [storeName],
      totalInvoice: [totalInvoice],
      totalDisc: [totalDisc],
      totalInvoiceAfterDisc: [totalInvoiceAfterDisc],
      totalInvoiceVatAmount: [totalInvoiceVatAmount],
      totalInvoiceAfterVat: [totalInvoiceAfterVat],
      spendAndReceiveTransporDetailsDtos: this.fb.array([this.newLine()]),
    });
    console.log(this.receiveOrder);
    if (this.receiveOrder?.ReceiveStorageTransportDetails?.length) {
      this.linesArray.clear();
      this.receiveOrder?.ReceiveStorageTransportDetails.forEach(
        (line: any, i: number) => {
          this.items[i] = [
            {
              Id: line.ItemID,
              NameAr: line?.NameAr,
              NameEn: line?.NameEn,
            },
          ];
          this.units[i] = [{ unitId: line?.UnitId, name: line?.UnitName }];
          this.addNewLine(line, i);
        }
      );
    }
  }

  changeSupplier(ev: any): void {
    this.receiveOrder.patchValue({
      supplierId: ev?.Id || null,
      supplierName: ev?.NameAr || null,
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
    if (value) {
      id = value.Id;
      nameAr = value?.NameAr || value?.Item?.NameAr;
      nameEn = value?.NameEn || value?.Item?.NameEn;
      branchId = value.BranchId;
      branchName = value.BranchName;
      unitId = value?.UnitId || value?.unitId || null;
      unitName = value?.UnitName || value?.unitName || null;
      excelflag = value.ExcelFlag;
      patchCodeIsGenerate = value.PatchCodeIsGenerate;
      productId = value.ProductId;
      productCode = value.ProductCode;
      itemID = value.ItemID || value?.ItemId;
      itemCode = value.ItemCode;
      productBarcode = value?.ProductBarcode || value?.Barcode;
      productGtin = value.ProductGtin || value?.Gtin;
      price = this.storedValuesFromExcel[i]?.price || value?.Price;
      quantity =
        value?.Quantity || this.storedValuesFromExcel[i]?.quantity || 1;
      totalPrice = value.TotalPrice;
      totalPriceAfterVat = value?.TotalPriceAfterVat || 0;
      totalPriceAfterDiscount = value?.TotalPriceAfterDiscount || 0;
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
    if (!this.receiveOrderForm.get('storeId')!.value) {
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
      vat: ev?.Vat || 0,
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
      vat: ev ? ev?.Vat : 0,
      productGtin: this.units[i][0]?.Gtin,
    });
    this.selectedUnit(this.units[i][0], i, ci);
  }

  selectedUnit(ev: any, i: number, ci: number): void {
    let form = this.linesArray.controls[i];
    if (!this.receiveOrderForm.get('storeId')!.value) {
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
      this.runCalculations(i);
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
              form.patchValue({ price: res.Obj.price });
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
    let vat: any = form.get('vat')?.value;
    let totalPrice = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      price * qty
    );
    let vatPercent = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      totalPrice * vat
    );
    let vatAmount = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      vatPercent / 100
    );
    let totalPriceAfterVat = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      totalPrice + vatAmount
    );
    form.patchValue({
      totalPrice,
      vatAmount,
      totalPriceAfterVat,
      totalPriceAfterDiscount: totalPrice,
    });
    this.receiveOrderForm.patchValue({
      totalInvoice: this.helpers.formArrayTotals(this.linesArray, 'totalPrice'),
      totalInvoiceAfterVat: this.helpers.formArrayTotals(
        this.linesArray,
        'totalPriceAfterVat'
      ),
      totalInvoiceAfterDisc: this.helpers.formArrayTotals(
        this.linesArray,
        'totalPrice'
      ),
      totalInvoiceVatAmount: this.helpers.formArrayTotals(
        this.linesArray,
        'vatAmount'
      ),
    });
  }

  checkHasEmptyLine(): boolean {
    return this.linesArray.controls.some((control) => !control.value['itemID']);
  }

  changeStore(ev: any): void {
    if (!ev) return;
    this.receiveOrderForm.patchValue({
      storeName: ev?.NameAr,
    });
    this.linesArray.clear();
    this.addNewLine();
    this.columnToFocus = 0;
  }

  openRestrictionsDetails(): void {
    const offCanvasRef = this.offcanvasService.open(
      ReceiveOrderTransportGlComponent,
      {
        position: this.translate.currentLang == 'ar' ? 'start' : 'end',
        scroll: true,
        panelClass: 'w-100 w-md-75',
        animation: true,
      }
    );
    offCanvasRef.componentInstance.gl = this.receiveOrder.gl;
  }

  async importFile(ev: any): Promise<void> {
    const fileInput = ev.target;
    const file: File = fileInput.files[0];
    if (!this.receiveOrderForm.get('storeId')!.value) {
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

  submit() {
    let formValue = {
      ...this.receiveOrderForm.value,
      date: this.helpers.formatDate(this.receiveOrderForm.value.docDate),
      docDate: this.helpers.formatDate(this.receiveOrderForm.value.docDate),
      spendAndReceiveTransporDetailsDtos: this.linesArray.controls
        .map((control) => control.value)
        .filter((item: any) => item['itemID'])
        ?.map((item) => ({
          ...item,
          expirationDate: this.helpers.formatDate(item.expirationDate),
        })),
    };
    if (!formValue.spendAndReceiveTransporDetailsDtos.length) {
      this.toast.show('addAtLeastOneItem', { classname: Toast.error });
      return;
    }
    this.helpers.cleanNullValues(formValue);
    this.loadingService.start();
    if (this.receiveOrder) {
      firstValueFrom(
        this.dataService
          .post(
            `${receiveOrderTransportApi}/UpdateReceiveStorageTransport?id=${this.receiveOrder.Id}`,
            formValue
          )
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.toast.show(Toast.updated, { classname: Toast.success });
                this.router.navigateByUrl(
                  this.helpers.getItemFromLocalStorage(this.userProfile)
                    ?.BranchSettings?.WbTransport
                    ? '/receiveOrderTransport'
                    : '/receive-order'
                );
              }
            })
          )
      );
      return;
    }
    firstValueFrom(
      this.dataService
        .post(
          `${receiveOrderTransportApi}/CreateReceiveStorageTransport`,
          formValue
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.toast.show(Toast.added, { classname: Toast.success });
              this.router.navigateByUrl(
                this.helpers.getItemFromLocalStorage(this.userProfile)
                  ?.BranchSettings?.WbTransport
                  ? '/receiveOrderTransport'
                  : '/receive-order'
              );
            }
          })
        )
    );
  }
}
