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
  FormControl,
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
  receiveOrderTransportApi,
  spendOrderTransportApi,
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
import { spendOrderGlTransportComponent } from '../spend-order-gl/spend-order-gl.component';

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
  selector: 'app-add-spend-order-transport',
  templateUrl: './add-spend-order-transport.component.html',
})
export class AddSpendOrderTransportComponent
  implements OnInit, AfterViewChecked
{
  @ViewChildren(EbtikarSelectComponent)
  selects!: QueryList<EbtikarSelectComponent>;
  @ViewChildren(EbtikarInputComponent)
  calendars!: QueryList<EbtikarInputComponent>;

  spendStorageTrans: any;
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
  customClient: any[] = [];
  receiveNumber = new FormControl();
  receiveOrderTransport: any;
  tableStorage = 'spendOrderLines-transport-table';
  defaultStorage = 'spendOrderLines-transport-default-selected';
  itemsByTermApi = `${generalLookupsApi}/GetAllItemsByTrim`;
  itemsByBarcodeApi = `${generalLookupsApi}/GetItemByBarcode`;
  carsUrl = `${carsApi}/CarInit`;
  driversUrl = `${apiUrl}/XtraAndPOS_Driver/GetDriverService`;
  clientsApi = `${generalLookupsApi}/CustomerByTerm`;
  citiesApi = `${generalLookupsApi}/GetCities`;

  roundToTwoNums = false;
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
        map((res) => res.spendStorageTrans),
        tap((res) => {
          if (res?.IsSuccess) {
            this.spendStorageTrans = {
              ...res.Obj.SpendStorageTrans,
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
      this.dataService.get(`${spendOrderTransportApi}/SpendStorageInit`).pipe(
        tap(async (res) => {
          if (res?.IsSuccess) {
            this.spinner.hide();
            this.spendOrderInit = res.Obj;
            this.invoiceLineKeys = [...res.Obj.DetailsColumns, 'Balance'];
            await this.InitTable();
            if (!this.spendStorageTrans) {
              this.spendOrderForm.patchValue({
                docNo: this.spendOrderInit.docNo,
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

  get linesArray(): FormArray {
    return this.spendOrderForm.get(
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
    let nameAr = 'أمر تفريغ';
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
    let receiveStorageTransportId;
    let receiveStorageTransportDocNo;
    if (this.spendStorageTrans) {
      console.log(this.spendStorageTrans.ReceiveStorageTransportDocNo);
      id = this.spendStorageTrans.Id;
      receiveStorageTransportDocNo =
        this.spendStorageTrans.ReceiveStorageTransportDocNo;
      nameAr = this.spendStorageTrans.NameAr;
      nameEn = this.spendStorageTrans.NameEn;
      branchId = this.spendStorageTrans.BranchId;
      branchName = this.spendStorageTrans.BranchName;
      date = new Date(this.spendStorageTrans.Date);
      docDate = new Date(this.spendStorageTrans.DocDate);
      billDatereturn = this.spendStorageTrans.BillDateReturn;
      docNo = this.spendStorageTrans.DocNo;
      docType = this.spendStorageTrans.DocType;
      clientName = this.spendStorageTrans.ClientName;
      clientId = this.spendStorageTrans.ClientId || null;
      storeId = this.spendStorageTrans.StoreId;
      storeName = this.spendStorageTrans.StoreName;
      totalDisc = this.spendStorageTrans.TotalDisc;
      totalInvoice = this.spendStorageTrans.TotalInvoice;
      totalInvoiceAfterVat = this.spendStorageTrans.TotalInvoiceAfterVat;
      totalInvoiceAfterDisc = this.spendStorageTrans.TotalInvoiceAfterDisc;
      totalInvoiceVatAmount = this.spendStorageTrans.TotalInvoiceVatAmount;
      fromAddressId = this.spendStorageTrans.FromAddressId;
      toAddressId = this.spendStorageTrans.ToAddressId;
      carId = this.spendStorageTrans.CarId || null;
      driverId = this.spendStorageTrans.DriverId || null;
      receiveStorageTransportId =
        this.spendStorageTrans.ReceiveStorageTransportId;
      receiveStorageTransportDocNo =
        this.spendStorageTrans.ReceiveStorageTransportDocNo;
      this.customClient = [
        {
          Id: clientId,
          NameAr: clientName,
        },
      ];
    }
    this.spendOrderForm = this.fb.group({
      receiveStorageTransportId: [receiveStorageTransportId],
      receiveStorageTransportDocNo: [receiveStorageTransportDocNo],
      carId: [carId, [Validators.required]],
      driverId: [driverId, [Validators.required]],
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
      clientId: [clientId, [Validators.required]],
      storeId: [storeId, [Validators.required]],
      storeName: [storeName],
      totalInvoice: [totalInvoice],
      totalDisc: [totalDisc],
      totalInvoiceAfterDisc: [totalInvoiceAfterDisc],
      totalInvoiceVatAmount: [totalInvoiceVatAmount],
      totalInvoiceAfterVat: [totalInvoiceAfterVat],
      spendAndReceiveTransporDetailsDtos: this.fb.array([this.newLine()]),
    });

    if (this.spendStorageTrans?.SpendStorageTransportDetails?.length) {
      this.linesArray.clear();
      this.spendStorageTrans?.SpendStorageTransportDetails.forEach(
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
      nameAr = value?.NameAr;
      nameEn = value?.NameEn;
      branchId = value.BranchId;
      branchName = value.BranchName;
      unitId = value?.UnitId;
      unitName = value?.UnitName;
      excelflag = value.ExcelFlag;
      patchCodeIsGenerate = value.PatchCodeIsGenerate;
      productId = value.ProductId;
      productCode = value.ProductCode;
      itemID = value.ItemID;
      itemCode = value.ItemCode;
      productBarcode = value?.ProductBarcode;
      productGtin = value.ProductGtin || value?.Gtin;
      price = value?.Price;
      quantity = value?.Quantity;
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

  changeClient(ev: any): void {
    this.spendOrderForm.patchValue({
      clientId: ev?.Id || null,
      clientName: ev?.NameAr || null,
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
    this.spendOrderForm.patchValue({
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
    this.spendOrderForm.patchValue({
      storeName: ev?.NameAr,
    });
    this.linesArray.clear();
    this.addNewLine();
    this.columnToFocus = 0;
  }

  openRestrictionsDetails(): void {
    const offCanvasRef = this.offcanvasService.open(
      spendOrderGlTransportComponent,
      {
        position: this.translate.currentLang == 'ar' ? 'start' : 'end',
        scroll: true,
        panelClass: 'w-100 w-md-75',
        animation: true,
      }
    );
    offCanvasRef.componentInstance.gl = this.spendStorageTrans.gl;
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

  searchReceiveOrder() {
    this.loadingService.start();
    let params = {
      docno: +this.spendOrderForm.get('receiveStorageTransportDocNo')?.value,
      Branchid: +this.helpers.getItemFromLocalStorage(USER_PROFILE)?.BranchId,
    };
    firstValueFrom(
      this.dataService
        .get(`${receiveOrderTransportApi}/GetReceiveStorageTransport`, {
          params,
        })
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.receiveOrderTransport = res.Obj.ReceiveStorageTrans;
              this.getReceiverOrder();
            }
          })
        )
    );
  }

  getReceiverOrder() {
    console.log(this.receiveOrderTransport);

    this.spendOrderForm.patchValue({
      receiveStorageTransportId: this.receiveOrderTransport.Id,
      receiveStorageTransportDocNo: this.receiveOrderTransport.DocNo,
      nameAr: this.receiveOrderTransport.NameAr,
      nameEn: this.receiveOrderTransport.NameEn,
      branchId: this.receiveOrderTransport.BranchId,
      branchName: this.receiveOrderTransport.BranchName,
      billDatereturn: this.receiveOrderTransport.BillDatereturn,
      // docNo: this.receiveOrderTransport.DocNo,
      docType: this.receiveOrderTransport.DocType,
      storeId: this.receiveOrderTransport.StoreId,
      storeName: this.receiveOrderTransport.StoreName,
      totalInvoice: this.receiveOrderTransport.TotalInvoice,
      totalDisc: this.receiveOrderTransport.TotalDisc,
      totalInvoiceAfterDisc: this.receiveOrderTransport.TotalInvoiceAfterDisc,
      totalInvoiceVatAmount: this.receiveOrderTransport.TotalInvoiceVatAmount,
      totalInvoiceAfterVat: this.receiveOrderTransport.TotalInvoiceAfterVat,
      fromAddressId: this.receiveOrderTransport.FromAddressId,
      toAddressId: this.receiveOrderTransport.ToAddressId,
      // fromAddress: this.receiveOrderTransport.FromAddress,
      // toAddress: this.receiveOrderTransport.ToAddress,
      carId: this.receiveOrderTransport.CarId,
      driverId: this.receiveOrderTransport.DriverId,
    });
    if (this.receiveOrderTransport?.ReceiveStorageTransportDetails?.length) {
      this.receiveOrderTransport?.ReceiveStorageTransportDetails.forEach(
        (line: any, i: number) => {
          this.items[i] = [
            {
              Id: line.ItemID,
              NameAr: line?.NameAr,
              NameEn: line?.NameEn,
            },
          ];
          this.units[i] = [{ unitId: line?.UnitId, name: line?.UnitName }];
          let newLine = {
            NameAr: line.NameAr,
            NameEn: line.NameEn,
            BranchId: line?.BranchId,
            BranchName: line.BranchName,
            UnitName: line.UnitName,
            UnitId: line.UnitId,
            ProductId: line.ProductId,
            ProductCode: line.ProductCode,
            ItemID: line.ItemID,
            ItemCode: line.ItemCode,
            ProductBarcode: line.ProductBarcode,
            Price: line.Price,
            Quantity: line.Quantity,
            TotalPrice: line.TotalPrice,
            TotalPriceAfterVat: line.TotalPriceAfterVat,
            TotalPriceAfterDiscount: line.TotalPriceAfterDiscount,
            Discount: line.Discount,
            Vat: line.Vat,
            VatAmount: line.vatAmount,
            TotalDisc: line.TotalDisc,
          };
          this.addNewLine(newLine);
        }
      );
    }
  }

  submit() {
    let formValue = {
      ...this.spendOrderForm.value,
      date: this.helpers.formatDate(this.spendOrderForm.value.docDate),
      docDate: this.helpers.formatDate(this.spendOrderForm.value.docDate),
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
    if (this.spendStorageTrans) {
      firstValueFrom(
        this.dataService
          .post(
            `${spendOrderTransportApi}/UpdateSpendStorageTransport?id=${this.spendStorageTrans.Id}`,
            formValue
          )
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.toast.show(Toast.updated, { classname: Toast.success });
                this.router.navigateByUrl('/spendOrderTransport');
              }
            })
          )
      );
      return;
    }
    firstValueFrom(
      this.dataService
        .post(
          `${spendOrderTransportApi}/CreateSpendStorageTransport`,
          formValue
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.toast.show(Toast.added, { classname: Toast.success });
              this.router.navigateByUrl('/spendOrderTransport');
            }
          })
        )
    );
  }
}
