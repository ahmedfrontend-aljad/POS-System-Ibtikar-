import { CommonModule } from '@angular/common';
import {
  AfterViewChecked,
  Component,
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
  generalLookupsApi,
  stockAdjustmentApi,
  storageReportsNewApi,
} from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ColumnValuePipe } from '@pipes/column-value.pipe';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { CustomTableService } from '@services/custom-table.service';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { ToastService } from '@services/toast-service';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { NgxSpinnerService } from 'ngx-spinner';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { TableModule } from 'primeng/table';
import { firstValueFrom, map, Subscription, tap } from 'rxjs';

@Component({
  selector: 'app-add-stock-adjustment',
  templateUrl: './add-stock-adjustment.component.html',
  standalone: true,
  imports: [
    InlineSVGModule,
    RouterModule,
    TranslateModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    TableModule,
    EbtikarSelectComponent,
    ButtonModule,
    MultiSelectModule,
    CommonModule,
    FormsModule,
    ColumnValuePipe,
    FormatValuePipe,
    SubmitButtonComponent,
  ],
})
export class AddStockAdjustmentComponent implements OnInit, AfterViewChecked {
  @ViewChildren(EbtikarSelectComponent)
  selects!: QueryList<EbtikarSelectComponent>;
  @ViewChildren(EbtikarInputComponent)
  calendars!: QueryList<EbtikarInputComponent>;
  stockAdjustment: any;
  stockAdjustmentForm: FormGroup;
  columnToFocus: number | null = 1;
  items: any[] = [];
  units: any = [];
  _selectedColumns: any[] = [];
  tableStorage = 'stockAdjustmentLines-table';
  subs: Subscription[] = [];
  allColumns: any[] = [];
  changedColumns: any;
  pageLineKeys: any[];
  pageInitObj: any;
  defaultStorage = 'stockAdjustmentLines-default-selected';
  itemsByBarcodeApi = `${generalLookupsApi}/GetItemByBarcode`;
  itemsByTermApi = `${generalLookupsApi}/GetAllItemsByTrim`;
  defaultSelected: any[] = [
    { field: 'No', header: 'No' },
    { field: 'ProductBarcode', header: 'Barcode' },
    { field: 'ItemID', header: 'item' },
    { field: 'UniteId', header: 'unit' },
    { field: 'ReportStockQty', header: 'inventoryBalance' },
    { field: 'CurrentStockQty', header: 'currentInventoryBalance' },
    { field: 'SubtractionQty', header: 'adjustmentQuantity' },
  ];

  fb = inject(FormBuilder);
  dataService = inject(DataService);
  helpers = inject(HelpersService);
  translate = inject(TranslateService);
  tableService = inject(CustomTableService);
  loadingService = inject(LoadingService);
  toast = inject(ToastService);
  router = inject(Router);
  route = inject(ActivatedRoute);
  spinner = inject(NgxSpinnerService);

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res?.stockAdjustment),
        tap((res) => {
          if (res?.IsSuccess) {
            this.stockAdjustment = res.Obj;
          }
        })
      )
    );
    this.initForm();
    this.getPageInit();
    await this.InitTable();
  }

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
        this.pageLineKeys,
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

  getPageInit(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService.get(`${stockAdjustmentApi}/StorageAdjustmentInit`).pipe(
        tap((res) => {
          if (res.IsSuccess) {
            this.spinner.hide();
            this.pageInitObj = res.Obj;
          }
        })
      )
    );
  }

  initForm(): void {
    let id;
    let nameAr;
    let nameEn;
    let branchId;
    let code;
    let notes;
    let docDate = new Date();
    let storeAdjustmentType = 1;
    let storeId;
    let storeName;
    let itemTypeID;
    let itemType;
    let reportStockQty = 0;
    let currentStockQty = 0;
    let subtractionQty = 0;
    let quantity = 0;
    if (this.stockAdjustment) {
      id = this.stockAdjustment.Id;
      nameAr = this.stockAdjustment.NameAr;
      nameEn = this.stockAdjustment.NameEn;
      branchId = this.stockAdjustment.BranchId;
      code = this.stockAdjustment.Code;
      notes = this.stockAdjustment.Notes;
      docDate = new Date(this.stockAdjustment.DocDate);
      storeAdjustmentType = this.stockAdjustment.StoreAdjustmentType;
      storeId = this.stockAdjustment?.StoreId || null;
      storeName = this.stockAdjustment.StoreName;
      itemTypeID = this.stockAdjustment.ItemTypeId;
      itemType = this.stockAdjustment.ItemType;
      reportStockQty = this.stockAdjustment.ReportStockQty;
      currentStockQty = this.stockAdjustment.CurrentStockQty;
      subtractionQty = this.stockAdjustment.SubtractionQty;
      quantity = this.stockAdjustment.Quantity;
    }
    this.stockAdjustmentForm = this.fb.group({
      id: [id],
      nameAr: [nameAr, [Validators.required]],
      nameEn: [nameEn],
      branchId: [branchId],
      code: [code],
      notes: [notes],
      docDate: [docDate],
      storeAdjustmentType: [storeAdjustmentType],
      storeId: [storeId, [Validators.required]],
      storeName: [storeName],
      itemTypeID: [itemTypeID],
      itemType: [itemType],
      reportStockQty: [reportStockQty],
      currentStockQty: [currentStockQty],
      subtractionQty: [subtractionQty],
      quantity: [quantity],
      storeAdjustmentDetalilsDto: this.fb.array([this.newLine()]),
    });
    if (this.stockAdjustment?.StoreAdjustmentDetalils?.length) {
      this.stockAdjustment.StoreAdjustmentDetalils.forEach(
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
        }
      );
    }
  }

  get linesArray(): FormArray {
    return this.stockAdjustmentForm.get(
      'storeAdjustmentDetalilsDto'
    ) as FormArray;
  }

  newLine(value?: any): FormGroup {
    let productId;
    let productCode;
    let itemCode;
    let productBarcode;
    let itemID;
    let uniteId;
    let uniteName;
    let reportStockQty = 0;
    let currentStockQty = 0;
    let subtractionQty = 0;
    let quantity = 0;
    let storeAdjustmentId;
    let nameAr;
    if (value) {
      productId = value.ProductId;
      productCode = value?.ProductCode;
      itemCode = value.ItemCode;
      productBarcode = value.ProductBarcode;
      itemID = value.ItemID;
      uniteId = value.UniteId;
      uniteName = value.UniteName;
      reportStockQty = value.ReportStockQty;
      currentStockQty = value.CurrentStockQty;
      subtractionQty = value.SubtractionQty;
      quantity = value.Quantity;
      nameAr = value.NameAr;
      storeAdjustmentId = value.StoreAdjustmentId;
    }
    return this.fb.group({
      productBarcode: [productBarcode],
      itemID: [itemID],
      uniteId: [uniteId],
      uniteName: [uniteName],
      productId: [productId],
      quantity: [quantity],
      reportStockQty: [reportStockQty],
      currentStockQty: [currentStockQty],
      subtractionQty: [subtractionQty],
      storeAdjustmentId: [storeAdjustmentId],
      itemCode: [itemCode],
      productCode: [productCode],
      nameAr: [nameAr],
    });
  }

  addNewLine(value?: any, i?: any): void {
    if (value) {
      this.linesArray.controls.splice(i, 0, this.newLine(value));
      return;
    }
    this.linesArray.push(this.newLine());
  }

  getProductBalance(data: any): Promise<any> {
    return firstValueFrom(
      this.dataService.post(
        `${storageReportsNewApi}/GetInventoryStoreReport`,
        data
      )
    );
  }

  async selectedItemByBarcode(ev: any, i: number, ci: number) {
    let form = this.linesArray.controls[i];
    if (!ev) return;
    if (!this.stockAdjustmentForm.get('storeId')!.value) {
      this.toast.show('selectStoreFirst', {
        classname: Toast.error,
      });
      form.patchValue({ productBarcode: null });
      return;
    }

    this.items[i] = ev ? [ev.Item] : [];
    this.units[i] = ev ? [{ unitId: ev?.UnitId, name: ev?.UnitName }] : [];
    form.patchValue({
      productId: ev?.Id || null,
      productCode: ev?.ItemCode || null,
      itemCode: ev?.ItemCode || null,
      productBarcode: ev?.Barcode || null,
      itemID: ev?.ItemId || null,
      uniteId: ev?.UnitId || null,
      uniteName: ev?.UnitName || null,
      nameAr: ev?.NameAr || null,
    });

    try {
      const data = {
        itemId: ev?.ItemId || null,
        itemUnitId: ev?.Id || null,
        uniteId: ev?.UnitId || null,
        barcode: ev?.Barcode || null,
        storeId: this.stockAdjustmentForm.get('storeId')!.value,
      };
      const res = await this.getProductBalance(data);

      if (res?.IsSuccess && res?.Obj?.result) {
        form.patchValue({
          reportStockQty: res.Obj.result.Totals.TotalBalance || null,
        });
      }
    } catch (error) {
      console.error('Error getting balance', error);
    }

    this.addRowIfLast(i, ci);
  }

  selectedItemByName(ev: any, i: number, ci: number): void {
    let form = this.linesArray.controls[i];
    if (!this.stockAdjustmentForm.get('storeId')!.value) {
      this.toast.show('selectStoreFirst', {
        classname: Toast.error,
      });
      form.patchValue({ itemID: null });
      return;
    }
    ev?.ItemUnits?.forEach((el: any) => {
      el.name = el.UnitName;
      el.unitId = el.UnitId;
    });
    this.items[i] = ev ? [ev] : [];
    this.units[i] = ev ? ev?.ItemUnits : [];
    form.patchValue({
      itemID: ev ? ev?.Id : null,
      nameAr: ev?.NameAr || null,
      itemCode: ev?.Code || null,
      productId: null,
      productBarcode: null,
      uniteId: null,
      productCode: null,
      uniteName: null,
    });
  }

  selectedUnit(ev: any, i: any, ci: number): void {
    if (!ev) return;
    let form = this.linesArray.controls[i];
    form.patchValue({
      productId: ev ? ev?.Id : null,
      productCode: ev ? ev?.Code : null,
      productBarcode: ev ? ev?.Barcode : null,
      uniteName: ev?.UnitName || null,
    });
    this.addRowIfLast(i, ci - 1);
  }

  addRowIfLast(rowIndex: number, columnIndex: number): void {
    if (rowIndex === this.linesArray.length - 1) {
      this.addNewLine();
      this.columnToFocus = columnIndex;
    }
  }

  checkHasEmptyLine(): boolean {
    return this.linesArray.controls.some((control) => !control.value['itemID']);
  }

  remove(i: number): void {
    this.linesArray.removeAt(i);
  }

  changeStore(ev: any): void {
    this.stockAdjustmentForm.patchValue({
      storeName: ev?.NameAr || null,
    });
    this.linesArray.clear();
    this.addNewLine();
    if (ev) this.columnToFocus = 1;
  }

  changeStockQty(i: number) {
    let form = this.linesArray.controls[i];
    let reportStockQty = form.get('reportStockQty')!.value;
    let currentStockQty = form.get('currentStockQty')!.value;
    let qty = currentStockQty - reportStockQty;

    form.patchValue({
      subtractionQty: qty,
      quantity: qty,
    });
    this.calculateTotals();
  }

  calculateTotals(): void {
    let reportStockQty = this.helpers.formArrayTotals(
      this.linesArray,
      'reportStockQty'
    );
    let currentStockQty = this.helpers.formArrayTotals(
      this.linesArray,
      'currentStockQty'
    );
    let subtractionQty = this.helpers.formArrayTotals(
      this.linesArray,
      'subtractionQty'
    );
    this.stockAdjustmentForm.patchValue({
      reportStockQty,
      currentStockQty,
      subtractionQty,
      quantity: subtractionQty,
    });
  }

  submit(): void {
    let formValue = {
      ...this.stockAdjustmentForm.value,
      docDate: this.helpers.formatDate(this.stockAdjustmentForm.value.docDate),
      storeAdjustmentDetalilsDto: this.linesArray.controls
        .map((control) => control.value)
        .filter((item: any) => item['itemID']),
    };
    this.helpers.cleanNullValues(formValue);
    this.loadingService.start();
    if (this.stockAdjustment) {
      firstValueFrom(
        this.dataService
          .put(
            `${stockAdjustmentApi}/UpdateStorageAdjustment?id=${this.stockAdjustment.Id}`,
            formValue
          )
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.toast.show(Toast.updated, { classname: Toast.success });
                this.router.navigateByUrl('/stock-adjustment');
              }
            })
          )
      );
      return;
    }
    firstValueFrom(
      this.dataService
        .post(`${stockAdjustmentApi}/CreateStorageAdjustment`, formValue)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.toast.show(Toast.added, { classname: Toast.success });
              this.router.navigateByUrl('/stock-adjustment');
            }
          })
        )
    );
  }
}
