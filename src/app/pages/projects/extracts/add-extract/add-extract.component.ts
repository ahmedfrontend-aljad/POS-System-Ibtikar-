import { CommonModule } from '@angular/common';
import { Component, ElementRef, OnInit, inject } from '@angular/core';
import {
  FormArray,
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { apiUrl, generalLookupsApi } from '@constants/api.constant';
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
import { AppArrowFocusDirective } from '@directives/app-arrow-focus.directive';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { ColumnValuePipe } from '@pipes/column-value.pipe';
import { LoadingService } from '@services/loading.service';

@Component({
  standalone: true,
  imports: [
    RouterModule,
    InlineSVGModule,
    TranslateModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    TableModule,
    ButtonModule,
    MultiSelectModule,
    FormsModule,
    CommonModule,
    FormatValuePipe,
    ColumnValuePipe,
    SubmitButtonComponent,
    AppArrowFocusDirective,
  ],
  selector: 'app-add-extract',
  templateUrl: './add-extract.component.html',
})
export class AddExtractComponent implements OnInit {
  extract: any;
  extractInit: any;
  extractForm: FormGroup;
  invoiceLineKeys: any[];
  _selectedColumns: any[] = [];
  allColumns: any[] = [];
  barcodeItems: any[] = [];
  subs: Subscription[] = [];
  changedColumns: any;
  items: any[] = [];
  units: any = [];
  clientsData: any = [];
  projectLocations: any = [];
  isRoundToTwoNumbers: boolean;
  clientsApi = `${generalLookupsApi}/CustomerByTerm`;
  tableStorage = 'extractLines-table';
  defaultStorage = 'extractLines-default-selected';
  itemsByBarcodeApi = `${generalLookupsApi}/GetItemByBarcode`;
  itemsByTermApi = `${generalLookupsApi}/GetAllItemsByTrim`;
  accountsApi = `${generalLookupsApi}/GetAccountsByTrim`;
  defaultSelected: any[] = [
    { field: 'No', header: 'No' },
    { field: 'ProductBarcode', header: 'Barcode' },
    { field: 'ItemID', header: 'item' },
    { field: 'unitId', header: 'unit' },
    { field: 'Qty', header: 'quantity' },
    { field: 'completedRatio', header: 'completedRatio' },
    { field: 'QtyCompleted', header: 'qtyCompleted' },
    { field: 'price', header: 'price' },
    { field: 'Totalprice', header: 'TotalPrice' },
    { field: 'material', header: 'notes' },
  ];

  dataService = inject(DataService);
  fb = inject(FormBuilder);
  translate = inject(TranslateService);
  tableService = inject(TableService);
  helpers = inject(HelpersService);
  elementRef = inject(ElementRef);
  loadingService = inject(LoadingService);
  router = inject(Router);
  route = inject(ActivatedRoute);
  toast = inject(ToastService);

  async ngOnInit() {
    this.getExtractInit();
    this.isRoundToTwoNumbers = this.helpers.salesSettings()?.RoundToTwoNumbers;
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res?.extract),
        tap((res) => {
          if (res?.IsSuccess) {
            this.extract = res.Obj;
            this.clientsData = [
              {
                Id: this.extract.clientId,
                NameAr: this.extract.clientName,
                NameEn: this.extract.clientName,
              },
            ];
          }
        })
      )
    );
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

  getExtractInit(): void {
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPos_ExtractService/ExtractInit`)
        .pipe(
          tap(async (res) => {
            if (res?.IsSuccess) {
              this.extractInit = res.Obj;
              this.invoiceLineKeys = [...res.Obj.DetailsColumns];
              await this.InitTable();
              if (!this.extract) {
                this.extractForm.patchValue({ docNo: res.Obj.docNo });
              }
            }
          })
        )
    );
  }

  initForm(): void {
    let id;
    let nameAr;
    let notes;
    let docNo = 0;
    let cartNo = 0;
    let docDate = new Date();
    let clientId;
    let clientName;
    let contractNo;
    let projectId;
    let accCode;
    let accName;
    let total = 0;
    let totalPrevious = 0;
    let prePaymentPerc = 0;
    let prePaymentValue = 0;
    let afterDiscountpay = 0;
    let reservPaymentPerc = 0;
    let reservPaymentValue = 0;
    let afterDiscountResrv = 0;
    let vatRatio = 0;
    let vatValue = 0;
    let totalNet = 0;

    if (this.extract) {
      id = this.extract?.Id;
      nameAr = this.extract?.NameAr;
      notes = this.extract?.Notes;
      docNo = this.extract?.docNo;
      cartNo = this.extract?.cartNo;
      docDate = new Date(this.extract?.docDate);
      contractNo = this.extract?.contractNo;
      projectId = this.extract?.projectId;
      accCode = this.extract?.accCode || null;
      accName = this.extract?.accName;
      clientId = this.extract?.clientId || null;
      clientName = this.extract?.clientName;
      total = this.extract?.total;
      totalPrevious = this.extract?.totalPrevious;
      prePaymentPerc = this.extract?.prePaymentPerc;
      prePaymentValue = this.extract?.prePaymentValue;
      afterDiscountpay = this.extract?.afterDiscountpay;
      reservPaymentPerc = this.extract?.reservPaymentPerc;
      reservPaymentValue = this.extract?.reservPaymentValue;
      afterDiscountResrv = this.extract?.afterDiscountResrv;
      vatRatio = this.extract?.vatRatio;
      vatValue = this.extract?.vatValue;
      totalNet = this.extract?.totalNet;
    }

    this.extractForm = this.fb.group({
      id: [id],
      nameAr: [nameAr, [Validators.required]],
      notes: [notes],
      docNo: [docNo],
      cartNo: [cartNo],
      docDate: [docDate],
      clientId: [clientId, [Validators.required]],
      clientName: [clientName],
      contractNo: [contractNo],
      projectId: [projectId, [Validators.required]],
      accCode: [accCode],
      accName: [accName],
      total: [total],
      totalPrevious: [totalPrevious],
      prePaymentPerc: [prePaymentPerc],
      prePaymentValue: [prePaymentValue],
      afterDiscountpay: [afterDiscountpay],
      reservPaymentPerc: [reservPaymentPerc],
      reservPaymentValue: [reservPaymentValue],
      afterDiscountResrv: [afterDiscountResrv],
      vatRatio: [vatRatio],
      vatValue: [vatValue],
      totalNet: [totalNet],
      details: this.fb.array([this.newLine()]),
    });
    if (this.extract?.Details?.length) {
      this.linesArray.clear();
      this.extract?.Details.forEach((line: any, i: number) => {
        this.barcodeItems[i] = [{ Barcode: line?.ProductBarcode }];
        this.items[i] = [
          {
            Id: line.ItemID,
            NameAr: line?.ItemName,
            NameEn: line?.ItemName,
          },
        ];
        this.units[i] = [{ unitId: line?.unitId, name: line?.unitName }];
        this.addNewLine(line);
      });
      this.addNewLine();
    }
  }

  get linesArray(): FormArray {
    return this.extractForm.get('details') as FormArray;
  }

  remove(i: number): void {
    this.linesArray.removeAt(i);
  }

  addNewLine(value?: any, i?: any): void {
    if (value) {
      this.linesArray.controls.push(this.newLine(value));
      return;
    }
    this.linesArray.push(this.newLine());
  }

  newLine(value?: any): FormGroup {
    let id;
    let productId;
    let productBarcode;
    let itemID;
    let itemName;
    let unitId;
    let unitName;
    let qty = 0;
    let qtyCompleted = 0;
    let completedRatio = 0;
    let price = 0;
    let totalprice = 0;
    let material;

    if (value) {
      id = value?.Id;
      productId = value?.ProductId;
      productBarcode = value?.ProductBarcode;
      itemID = value?.ItemID || null;
      itemName = value?.ItemName;
      unitId = value?.unitId;
      unitName = value?.unitName;
      qty = value?.Qty;
      qtyCompleted = value?.QtyCompleted;
      completedRatio = value?.completedRatio;
      price = value?.price;
      totalprice = value?.Totalprice;
      material = value?.material;
    }

    return this.fb.group({
      id: [id],
      productId: [productId],
      productBarcode: [productBarcode],
      itemID: [itemID],
      itemName: [itemName],
      unitId: [unitId],
      unitName: [unitName],
      qty: [qty],
      qtyCompleted: [qtyCompleted],
      completedRatio: [completedRatio],
      price: [price],
      totalprice: [totalprice],
      material: [material],
    });
  }

  selectClient(ev: any): void {
    if (ev) {
      this.extractForm.patchValue({
        clientId: ev?.Id,
        clientName: ev?.NameAr || ev?.NameEn,
      });
    }
  }

  selectOffsetAccount(ev: any): void {
    if (ev) {
      this.extractForm.patchValue({ accName: ev?.NameAr || ev?.NameEn });
    }
  }

  selectProject(ev: any): void {
    if (ev) {
      this.extractForm.patchValue({
        prePaymentPerc: ev?.paymentPercentage,
        reservPaymentPerc: ev?.reservationsRate,
        prePaymentValue: ev?.paymentPercentage
          ? ev?.contractValue * (ev?.paymentPercentage / 100)
          : 0,
      });
      firstValueFrom(
        this.dataService
          .get(`${apiUrl}/XtraAndPos_ExtractService/GetLastExtract?id=${ev.Id}`)
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.extractForm.patchValue({
                  totalPrevious: res.Obj?.totalNet || 0,
                });
              }
            })
          )
      );
    }
  }

  selectedItemByBarcode(ev: any, i: number): void {
    let form = this.linesArray.controls[i];
    if (!ev) {
      this.items[i] = [];
      this.units[i] = [];
      form.patchValue({
        unitId: null,
        unitName: null,
        itemID: null,
        itemName: null,
        productId: null,
      });
      return;
    }
    this.items[i] = [ev.Item];
    this.units[i] = [{ unitId: ev?.UnitId, name: ev?.UnitName }];
    this.linesArray.controls[i].patchValue({
      productBarcode: ev?.Barcode,
      itemID: ev.ItemId,
      itemName: ev.Item?.NameAr || ev.Item?.NameEn,
      unitId: ev.UnitId,
      unitName: ev.UnitName,
      productId: ev.Id,
      qty: 1,
    });
    if (!this.linesArray.value.some((item: any) => !item['itemID'])) {
      this.addNewLine();
    }
    setTimeout(() => {
      this.helpers.focusOnNextRow(i + 1, 'productBarcode', this.elementRef);
    });
  }

  selectedItemByName(ev: any, i: number): void {
    let form = this.linesArray.controls[i];
    if (!ev) {
      this.units[i] = [];
      this.barcodeItems[i] = [];
      form.patchValue({
        unitId: null,
        unitName: null,
        itemName: null,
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
      unitName: this.units[i][0]?.UnitName,
      itemID: ev?.Id,
      itemName: ev?.NameAr || ev?.NameEn,
    });
    this.selectedUnit(this.units[i][0], i);
    if (!this.linesArray.value.some((item: any) => !item['itemID'])) {
      this.addNewLine();
    }
    setTimeout(() => {
      this.helpers.focusOnNextRow(i + 1, 'productBarcode', this.elementRef);
    });
  }

  selectedUnit(ev: any, i: number) {
    let form = this.linesArray.controls[i];
    if (ev && !form.get('productBarcode')!.value) {
      this.barcodeItems[i] = [ev];
      form.patchValue({
        unitName: ev.name,
        productId: ev?.Id,
        qty: 1,
        productBarcode: ev?.Barcode,
      });
    }
  }

  runCalculations(i: number): void {
    let form = this.linesArray.controls[i];
    let price = this.linesArray.controls[i].get('price')!.value;
    let qty = this.linesArray.controls[i].get('qty')!.value;
    let qtyCompleted = this.linesArray.controls[i].get('qtyCompleted')!.value;
    let completedRatio =
      this.linesArray.controls[i].get('completedRatio')!.value;
    let totalprice;
    form.patchValue({
      qtyCompleted: (qty * completedRatio) / 100,
    });
    if (!this.isRoundToTwoNumbers) {
      totalprice = Math.round(price * qtyCompleted);
    } else {
      totalprice = Math.round(price * qtyCompleted * 100) / 100;
    }
    form.patchValue({
      totalprice,
    });
    this.calculateTotalsExtract();
  }

  calculateTotalsExtract(): void {
    let total = this.linesArray.controls
      .map((line: any) => +line.value?.totalprice)
      .reduce((acc, curr) => acc + curr, 0);
    this.extractForm.patchValue({
      total,
    });
    this.calculateVatValue();
  }

  calculateVatValue(): void {
    let total = this.extractForm.get('total')!.value;
    let vatRatio = this.extractForm.get('vatRatio')!.value;
    let afterDiscountpay = this.extractForm.get('afterDiscountpay')!.value;
    let afterDiscountResrv = this.extractForm.get('afterDiscountResrv')!.value;

    let vatValue = (total * vatRatio) / 100;
    this.extractForm.patchValue({
      vatValue,
      totalNet: afterDiscountpay + afterDiscountResrv + vatValue,
    });
  }

  submit() {
    let formValue = {
      ...this.extractForm.value,
      details: this.linesArray.value.filter((item: any) => item['itemID']),
      docDate: this.helpers.formatDate(this.extractForm.value.docDate),
      contractNo: +this.extractForm.value.contractNo,
    };
    if (!formValue.details.length) {
      this.toast.show('addAtLeastOneItem', { classname: Toast.error });
      return;
    }
    this.helpers.cleanNullValues(formValue);
    this.loadingService.start();
    if (this.extract) {
      firstValueFrom(
        this.dataService
          .put(`${apiUrl}/XtraAndPos_ExtractService/UpdateExtract`, formValue)
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.toast.show(Toast.updated, { classname: Toast.success });
                this.router.navigateByUrl('/extracts');
              }
            })
          )
      );
      return;
    }
    firstValueFrom(
      this.dataService
        .post(`${apiUrl}/XtraAndPos_ExtractService/CreateExtract`, formValue)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.toast.show(Toast.added, { classname: Toast.success });
              this.router.navigateByUrl('/extracts');
            }
          })
        )
    );
  }
}
