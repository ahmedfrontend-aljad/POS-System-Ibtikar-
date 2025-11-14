import {
  AfterViewChecked,
  Component,
  HostListener,
  OnInit,
  QueryList,
  ViewChildren,
  inject,
} from '@angular/core';
import {
  FormArray,
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  apiUrl,
  generalLookupsApi,
  treasuryManagementApi,
} from '@constants/api.constant';
import * as XLSX from 'xlsx';
import { Toast } from '@enums/toast.enum';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { CommonModule } from '@angular/common';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { MultiSelectModule } from 'primeng/multiselect';
import { HelpersService } from '@services/helpers.service';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { ColumnValuePipe } from '@pipes/column-value.pipe';
import { LoadingService } from '@services/loading.service';
import { Subscription, firstValueFrom, map, tap } from 'rxjs';
import { CustomTableService } from '@services/custom-table.service';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { FileUploadComponent } from '@components/file-upload/file-upload.component';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { USER_PROFILE } from '@constants/general.constant';

@Component({
  standalone: true,
  imports: [
    FormsModule,
    TableModule,
    ButtonModule,
    CommonModule,
    RouterModule,
    InlineSVGModule,
    FormatValuePipe,
    TranslateModule,
    ColumnValuePipe,
    MultiSelectModule,
    ReactiveFormsModule,
    FileUploadComponent,
    EbtikarInputComponent,
    SubmitButtonComponent,
    EbtikarSelectComponent,
  ],
  selector: 'app-add-new-inventory-transfer',
  templateUrl: './add-new-inventory-transfer.component.html',
})
export class AddNewInventoryTransferComponent
  implements OnInit, AfterViewChecked
{
  @ViewChildren(EbtikarSelectComponent)
  selects!: QueryList<EbtikarSelectComponent>;
  @ViewChildren(EbtikarInputComponent)
  calendars!: QueryList<EbtikarInputComponent>;

  units: any[] = [];
  items: any[] = [];
  showBranch = false;
  changedColumns: any;
  toStores: any[] = [];
  transferInitObj: any;
  inventoryTransfer: any;
  invoiceLineKeys: any[];
  allColumns: any[] = [];
  fromStores: any[] = [];
  barcodeItems: any[] = [];
  columnToFocus: number | null = 0;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  inventoryTransferForm: FormGroup;
  tableStorage = 'inventory-transfer-form-table';
  itemsByTermApi = `${generalLookupsApi}/GetAllItemsByTrim`;
  defaultStorage = 'inventory-transfer-form-default-selected';
  itemsByBarcodeApi = `${generalLookupsApi}/GetItemByBarcode`;
  defaultSelected: any[] = [
    { field: 'ProductId', header: 'Barcode' },
    { field: 'ItemID', header: 'item' },
    { field: 'UniteId', header: 'unit' },
    { field: 'Quantity', header: 'quantity' },
    { field: 'Price', header: 'price' },
    { field: 'ItemBalance', header: 'balance' },
    { field: 'TotalPrice', header: 'TotalPrice' },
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

  addRowIfLast(rowIndex: number, columnIndex: number): void {
    if (rowIndex === this.linesArray.length - 1) {
      this.addNewLine();
      this.columnToFocus = columnIndex;
    }
  }

  checkHasEmptyLine(): boolean {
    return this.linesArray.controls.some((control) => !control.value['itemID']);
  }

  async ngOnInit() {
    this.getInventoryTransferInit();
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res?.transferUnderProcedure),
        tap((res) => {
          if (res?.IsSuccess) {
            this.inventoryTransfer = res.Obj;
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
    let notes;
    let fromBranchId;
    let toBranchId;
    let fromStoreId;
    let toStoreId;
    let docDate = new Date();
    let postedTransferDocNo;
    let unPostedTransferDocNo;
    // let costCenterId;
    // let docDate = new Date();
    // let docNo;
    // let docNoManual;
    // let employeeId;
    // let groupId;
    let totalInvoice;
    if (this.inventoryTransfer) {
      notes = this.inventoryTransfer.inv.Notes;
      fromBranchId = this.inventoryTransfer.inv.FromBranchId;
      toBranchId = this.inventoryTransfer.inv.ToBranchId;
      fromStoreId = this.inventoryTransfer.inv.FromStoreId;
      toStoreId = this.inventoryTransfer.inv.ToStoreId;
      totalInvoice = this.inventoryTransfer.inv.TotalInvoice;
      docDate = new Date(this.inventoryTransfer.inv.DocDate);
    }
    this.inventoryTransferForm = this.fb.group({
      postedTransferDocNo: [postedTransferDocNo],
      unPostedTransferDocNo: [unPostedTransferDocNo],
      notes: [notes],
      fromBranchId: [fromBranchId],
      toBranchId: [toBranchId],
      fromStoreId: [fromStoreId, [Validators.required]],
      toStoreId: [toStoreId, [Validators.required]],
      docDate: [docDate],
      // costCenterId: [costCenterId],
      // docDate: [docDate],
      // docNo: [docNo],
      // docNoManual: [docNoManual],
      // employeeId: [employeeId],
      // groupId: [groupId],
      totalInvoice: [totalInvoice],
      transferDetails: this.fb.array([this.newLine()]),
    });

    if (this.inventoryTransfer?.inv?.TransferDetails?.length) {
      this.fillLinesFromApi();
    }
  }

  fillLinesFromApi(): void {
    this.linesArray.clear();
    this.inventoryTransfer.inv?.TransferDetails.forEach((line: any, i: any) => {
      this.items[i] = [
        {
          Id: line.ItemID,
          NameAr: line?.NameAr,
          NameEn: line?.NameEn,
        },
      ];
      this.units[i] = [{ UnitId: line?.UniteId, UnitName: line?.UniteName }];
      this.addNewLine(line);
      this.getBalance({ Id: this.inventoryTransfer.ItemUnitList[i].Id }, i);
    });
  }

  getInventoryTransferInit(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService.get(`${treasuryManagementApi}/TransferInit`).pipe(
        tap(async (res) => {
          if (res?.Success) {
            this.loadingService.stop();
            this.transferInitObj = res.Data.Obj;
            this.invoiceLineKeys = [...res.Data.Obj.DetailsColumns];
            if (!this.inventoryTransfer) {
              this.inventoryTransferForm.patchValue({
                postedTransferDocNo: this.transferInitObj.docNoTransfer,
                unPostedTransferDocNo:
                  this.transferInitObj.docNoTransferPending,
              });
            }
            await this.InitTable();
          }
        })
      )
    );
  }

  get linesArray(): FormArray {
    return this.inventoryTransferForm.get('transferDetails') as FormArray;
  }

  addNewLine(value?: any) {
    if (value) {
      this.linesArray.push(this.newLine(value));
      return;
    }
    this.linesArray.push(this.newLine());
  }

  newLine(value?: any) {
    let productBarcode;
    let productId;
    let itemID;
    let uniteId;
    let uniteName;
    let nameAr;
    let quantity = 0;
    let itemBalance = 0;
    let price = 0;
    let totalPrice = 0;
    if (value) {
      productBarcode = value?.ProductBarcode || null;
      itemID = value?.ItemID || null;
      uniteId = value.UniteId;
      productId = value.ProductId;
      nameAr = value.NameAr;
      uniteName = value?.UniteName;
      quantity = value.Quantity;
      price = value.Price;
      totalPrice = value.TotalPrice;
      itemBalance = value?.ItemBalance || 0;
    }
    return this.fb.group({
      productBarcode: [productBarcode],
      productId: [productId],
      itemID: [itemID],
      uniteId: [uniteId],
      nameAr: [nameAr],
      quantity: [quantity],
      itemBalance: [itemBalance],
      price: [price],
      totalPrice: [totalPrice],
      uniteName: [uniteName],
    });
  }

  remove(i: number): void {
    this.linesArray.removeAt(i);
  }

  resetLine(i: number): void {
    this.items[i] = [];
    this.units[i] = [];
    this.linesArray.controls[i].patchValue({
      productBarcode: null,
      productId: null,
      itemID: null,
      uniteId: null,
      uniteName: null,
      nameAr: null,
      quantity: 0,
      itemBalance: 0,
      price: 0,
      totalPrice: 0,
    });
  }

  selectedItemByBarcode(ev: any, i: any, ci: number) {
    let form = this.linesArray.controls[i];
    if (!this.inventoryTransferForm.get('fromStoreId')!.value) {
      this.toast.show('selectStoreFirst', {
        classname: Toast.error,
      });
      this.resetLine(i);
      return;
    }
    this.items[i] = ev ? [ev.Item] : [];
    this.units[i] = ev ? [ev] : [];
    form.patchValue({
      productBarcode: ev?.Barcode || null,
      itemID: ev.ItemId || null,
      uniteId: ev.UnitId || null,
      uniteName: ev?.UnitName || null,
      nameAr: ev?.Item?.NameAr || ev?.Item?.NameEn || null,
      productId: ev.Id || null,
      quantity: ev ? 1 : 0,
    });
    this.getBalance(ev, i, true);
    this.getPrice(ev, i);
    this.addRowIfLast(i, ci);
  }

  getBalance(ev: any, i: number, checkItemBalance = false): void {
    let params = {
      itemUnitId: ev.Id,
      storeId: this.inventoryTransferForm.get('fromStoreId')!.value,
    };
    firstValueFrom(
      this.dataService
        .get(`${generalLookupsApi}/GetItemBalanceFromStorage`, {
          params,
        })
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.linesArray.controls[i].patchValue({ itemBalance: res.Obj });
              if (checkItemBalance) {
                this.checkItemBalance(i);
              }
            }
          })
        )
    );
  }

  checkItemBalance(i: number): void {
    let form = this.linesArray.controls[i];
    let quantity = form.get('quantity')?.value;
    let itemBalance = form.get('itemBalance')?.value;
    if (
      quantity > itemBalance &&
      !this.transferInitObj?.saleByMinus &&
      !this.transferInitObj?.PossibilityOfTransferByMinus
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
  }

  selectedItemByName(ev: any, i: any): void {
    if (!this.inventoryTransferForm.get('fromStoreId')!.value) {
      this.toast.show('selectStoreFirst', {
        classname: Toast.error,
      });
      this.resetLine(i);
      return;
    }
    this.units[i] = ev ? ev?.ItemUnits : [];
  }

  selectedUnit(ev: any, i: any, ci: number): void {
    let form = this.linesArray.controls[i];
    form.patchValue({
      vat: ev?.Vat,
      productId: ev?.Id,
      quantity: 1,
      price: ev?.Price || null,
      productBarcode: ev?.Barcode,
      nameAr: ev?.NameAr,
      uniteName: ev?.name,
    });
    this.getBalance(ev, i, true);
    this.getTotalInLine(i);
    this.addRowIfLast(i, ci - 1);
  }

  getPrice(ev: any, i: any) {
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
              this.getTotalInLine(i);
            }
          })
        )
    );
  }

  getTotalInLine(i: any): void {
    let form = this.linesArray.controls[i];
    let quantity = form.get('quantity')?.value;
    let price = form.get('price')?.value;
    form.patchValue({ totalPrice: price * quantity });
    let totalInvoice = this.linesArray.controls
      .map((line: any) => +line.value?.totalPrice)
      .reduce((acc, curr) => acc + curr, 0);
    this.inventoryTransferForm.patchValue({ totalInvoice });
  }

  selectedFile(file: any): void {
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
      let exactColumns: any = [
        'الباركود *',
        'من فرع رقم *',
        'من مخزن رقم *',
        'الكمية *',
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
          branchid: row['من فرع رقم *'] ? row['من فرع رقم *'] : 0,
          storeId: row['من مخزن رقم *'] ? row['من مخزن رقم *'] : 0,
          quantity: row['الكمية *'] ? row['الكمية *'] : 0,
        };
      });
      this.inventoryTransferForm.patchValue({
        fromBranchId: fileData[0].branchid,
        fromStoreId: fileData[0].storeId,
      });
      this.uploadItems(fileData);
    };
    reader.readAsArrayBuffer(file);
  }

  uploadItems(fileData: any): void {
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPos_TreasuryManagement/GetItemsByBarcodeAndStore`,
          fileData.map((row: any) => row.barcode),
          {
            params: {
              branchid: fileData[0].branchid,
              storeId: fileData[0].storeId,
            },
          }
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.linesArray.clear();
              res.Obj.forEach((line: any, i: number) => {
                let newLine = {
                  ProductBarcode: line?.Barcode,
                  ItemID: line?.ItemId,
                  NameAr: line?.Item.NameAr,
                  Quantity:
                    fileData.find((el: any) => el.barcode === line?.Barcode)
                      ?.quantity || 1,
                  Price: line?.Price,
                  UniteId: line?.UnitId,
                  ProductId: line?.Id,
                  ItemBalance: line?.Balance,
                };
                this.items[i] = [
                  {
                    Id: line?.ItemId,
                    NameAr: line?.Item?.NameAr,
                    NameEn: line?.Item?.NameEn,
                  },
                ];
                this.units[i] = [
                  { UnitId: line?.UnitId, UnitName: line?.UnitName },
                ];
                this.addNewLine(newLine);
                this.getTotalInLine(i);
              });
            }
          })
        )
    );
  }

  submit(): void {
    let formValue = {
      ...this.inventoryTransferForm.value,
      docDate: this.helpers.formatDate(
        this.inventoryTransferForm.value.docDate
      ),
      transferDetails: this.linesArray.value.filter(
        (item: any) => item['itemID']
      ),
    };
    if (!formValue.transferDetails.length) {
      this.toast.show('addAtLeastOneItem', { classname: Toast.error });
      return;
    }
    this.loadingService.start();
    if (
      this.inventoryTransfer &&
      this.inventoryTransfer?.inv?.Status &&
      this.inventoryTransfer?.inv?.Status !== 2
    ) {
      firstValueFrom(
        this.dataService
          .put(
            `${treasuryManagementApi}/UpdateTransfer?id=${this.inventoryTransfer.inv.Id}`,
            formValue
          )
          .pipe(
            tap((res) => {
              if (res?.Success) {
                this.loadingService.stop();
                this.toast.show(Toast.updated, { classname: Toast.success });
                this.router.navigateByUrl('/transfers-under-procedure');
                // this.helpers.printPdf(
                //   `${apiUrl}/XtraAndPOS_SaleInvoices/PrintInvoice`,
                //   res.Obj.Id
                // );
              }
            })
          )
      );
      return;
    }
    if (this.inventoryTransfer && !this.inventoryTransfer?.inv?.Status) {
      firstValueFrom(
        this.dataService
          .put(
            `${treasuryManagementApi}/UpdatePostedTransfer?id=${this.inventoryTransfer.inv.Id}`,
            formValue
          )
          .pipe(
            tap((res) => {
              if (res?.Success) {
                this.loadingService.stop();
                this.toast.show(Toast.updated, { classname: Toast.success });
                this.router.navigateByUrl('/transfers-under-procedure');
                // this.helpers.printPdf(
                //   `${apiUrl}/XtraAndPOS_SaleInvoices/PrintInvoice`,
                //   res.Obj.Id
                // );
              }
            })
          )
      );
      return;
    }
    firstValueFrom(
      this.dataService
        .post(`${treasuryManagementApi}/CreateTransfer`, formValue)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.toast.show(Toast.added, { classname: Toast.success });
              this.router.navigateByUrl('/transfers-under-procedure');
              if (
                res?.Obj?.IsPending == false &&
                this.helpers.getItemFromLocalStorage(USER_PROFILE)
                  ?.BranchSettings?.PrintInvAuto
              ) {
                this.helpers.printPdf(
                  `${apiUrl}/XtraAndPosMobileReport/StorageTransfer`,
                  res.Obj.model.Id
                );
              }
            }
          })
        )
    );
  }
}
