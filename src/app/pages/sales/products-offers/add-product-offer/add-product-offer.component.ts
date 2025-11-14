import {
  inject,
  OnInit,
  QueryList,
  Component,
  ViewChildren,
  HostListener,
  AfterViewChecked,
} from '@angular/core';
import {
  FormArray,
  FormGroup,
  Validators,
  FormBuilder,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import * as XLSX from 'xlsx';
import { Toast } from '@enums/toast.enum';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { CommonModule } from '@angular/common';
import { NgxSpinnerService } from 'ngx-spinner';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { MultiSelectModule } from 'primeng/multiselect';
import { LoadingService } from '@services/loading.service';
import { ColumnValuePipe } from '@pipes/column-value.pipe';
import { HelpersService } from '@services/helpers.service';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { firstValueFrom, map, Subscription, tap } from 'rxjs';
import { CustomTableService } from '@services/custom-table.service';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import {
  apiUrl,
  generalLookupsApi,
  productsOffersApi,
} from '@constants/api.constant';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { FileUploadComponent } from '@components/file-upload/file-upload.component';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { FreeItemsPopupComponent } from '../free-items-popup/free-items-popup.component';

@Component({
  standalone: true,
  imports: [
    TableModule,
    FormsModule,
    RouterModule,
    CommonModule,
    ButtonModule,
    TranslateModule,
    InlineSVGModule,
    ColumnValuePipe,
    FormatValuePipe,
    MultiSelectModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
    EbtikarSelectComponent,
    FileUploadComponent,
  ],
  selector: 'app-add-product-offer',
  templateUrl: './add-product-offer.component.html',
})
export class AddProductOfferComponent implements OnInit, AfterViewChecked {
  @ViewChildren(EbtikarSelectComponent)
  selects!: QueryList<EbtikarSelectComponent>;
  @ViewChildren(EbtikarInputComponent)
  calendars!: QueryList<EbtikarInputComponent>;
  first = 0;
  pageInit: any;
  units: any = [];
  productOffer: any;
  itemGroups: any[];
  items: any[] = [];
  changedColumns: any;
  columnToFocus: number | null = 1;
  invoiceLineKeys: any[];
  groupItems: any[] = [];
  allColumns: any[] = [];
  subs: Subscription[] = [];
  selectedGroups: any[] = [];
  storedValuesFromExcel: any[] = [];
  productOfferForm: FormGroup;
  _selectedColumns: any[] = [];
  tableStorage = 'productOfferLines-table';
  defaultStorage = 'product-offer-default-selected';
  itemsByTermApi = `${generalLookupsApi}/GetAllItemsByTrim`;
  itemsByBarcodeApi = `${generalLookupsApi}/GetItemByBarcode`;
  freeItemsApi = `${generalLookupsApi}/GetItemByTrim`;
  defaultSelected: any[] = [
    { field: 'No', header: 'No' },
    { field: 'Barcode', header: 'Barcode' },
    { field: 'ItemId', header: 'item' },
    { field: 'UniteId', header: 'unit' },
    { field: 'Quantity', header: 'quantity' },
    { field: 'offerPercentage', header: 'offerPercentage' },
    { field: 'offerVal', header: 'offerValue' },
    { field: 'Notes', header: 'Notes' },
  ];
  offersTypes = [
    {
      name: 'groups',
      value: 1,
    },
    {
      name: 'items',
      value: 2,
    },
    {
      name: 'allItems',
      value: 3,
    },
  ];
  typeOfOfferList = [
    {
      name: 'percent',
      value: 1,
    },
    {
      name: 'value',
      value: 2,
    },
    {
      name: 'item',
      value: 3,
    },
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
  modal = inject(NgbModal);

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

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((obj) => obj.productOffer),
        tap(async (res) => {
          if (res?.IsSuccess) {
            this.productOffer = res.Obj;
          }
        })
      )
    );
    this.initForm();
    this.getPageInit();
    await this.InitTable();
  }

  getPageInit() {
    firstValueFrom(
      this.dataService.post(`${productsOffersApi}/ItemOfferInit`, null).pipe(
        tap(async (res) => {
          if (res?.IsSuccess) {
            this.pageInit = res.Obj;
            this.invoiceLineKeys = [...this.pageInit.DetailsColumns];
            this.pageInit.ItemGroups.forEach((el: any) => {
              el['selectAllGroup'] = 'selectAllGroup';
              el['selected'] = false;
            });
            await this.InitTable();
            if (!this.productOffer) {
              this.productOfferForm.patchValue({
                docNo: `${this.pageInit.docNo}`,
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
    let notes;
    let nameAr;
    let branchId;
    let itemOfferGroups;
    let itemOfferType = 2;
    let typeOfOffer = 1;
    let endDate = new Date();
    let startDate = new Date();
    let percentageForAllItems = 0;
    let offerValuForAllItems = 0;
    if (this.productOffer) {
      id = this.productOffer.Id;
      notes = this.productOffer.Notes;
      docNo = this.productOffer.DocNo;
      nameAr = this.productOffer.NameAr;
      branchId = this.productOffer.BranchId;
      endDate = new Date(this.productOffer.EndDate);
      itemOfferType = this.productOffer.ItemOfferType;
      typeOfOffer = this.productOffer.TypeOfOffer;
      startDate = new Date(this.productOffer.StartDate);
      percentageForAllItems = this.productOffer.PercentageForAllItems;
      offerValuForAllItems = this.productOffer.OfferValuForAllItems;
      itemOfferGroups = this.productOffer?.ItemOfferGroups?.map(
        (group: any) => group.ItemGroupsId
      );
      this.selectedGroups = this.productOffer?.ItemOfferGroups?.map(
        (obj: any) => {
          return {
            id: obj.Id,
            itemGroupsId: obj.ItemGroupsId,
          };
        }
      );
    }
    this.productOfferForm = this.fb.group({
      id: [id],
      docNo: [docNo],
      notes: [notes],
      branchId: [branchId],
      itemOfferType: [itemOfferType],
      typeOfOffer: [typeOfOffer],
      itemOfferGroups: [itemOfferGroups],
      nameAr: [nameAr, [Validators.required]],
      endDate: [endDate, [Validators.required]],
      startDate: [startDate, [Validators.required]],
      percentageForAllItems: [percentageForAllItems],
      offerValuForAllItems: [offerValuForAllItems],
      itemOfferDetails: this.fb.array([this.newLine()]),
    });
    if (this.productOffer?.ItemOfferDetails?.length) {
      this.linesArray.clear();
      this.productOffer.ItemOfferDetails.forEach((line: any, i: number) => {
        this.items[i] = [
          {
            Id: line.ItemId,
            NameAr: line?.ItemUniteName,
          },
        ];
        this.units[i] = [
          {
            UnitId: line?.UniteId,
            UnitName: line?.NameAr,
          },
        ];
        this.addNewLine(line);
      });
      this.addNewLine();
    }
  }

  get linesArray(): FormArray {
    return this.productOfferForm.get('itemOfferDetails') as FormArray;
  }

  remove(i: number): void {
    this.linesArray.removeAt(i);
    this.first = 0;
  }

  newLine(value?: any): FormGroup {
    let id;
    let notes;
    let itemId;
    let nameAr;
    let uniteId;
    let barcode;
    let patchCode;
    let itemUniteId;
    let itemOfferId;
    let itemUniteName;
    let expirationDate;
    let typeOfOffer = 1;
    let offerPercentage = 0;
    let offerVal = 0;
    let quantity;
    let freeItems;
    if (value) {
      id = value.Id;
      notes = value.Notes;
      itemId = value.ItemId;
      nameAr = value.NameAr;
      uniteId = value.UniteId;
      quantity = value.Quantity;
      barcode = value.Barcode;
      patchCode = value.PatchCode;
      itemUniteId = value.ItemUniteId;
      typeOfOffer = value.TypeOfOffer;
      itemOfferId = value.ItemOfferId;
      itemUniteName = value.ItemUniteName;
      expirationDate = value.ExpirationDate;
      offerPercentage = value?.OfferPercentage || 0;
      offerVal = value?.OfferVal || 0;
      freeItems = value?.FreeItems;
    }
    return this.fb.group({
      id: [id],
      offerVal: [offerVal],
      notes: [notes],
      nameAr: [nameAr],
      itemId: [itemId],
      uniteId: [uniteId],
      barcode: [barcode],
      quantity: [quantity],
      patchCode: [patchCode],
      itemUniteId: [itemUniteId],
      typeOfOffer: [typeOfOffer],
      itemOfferId: [itemOfferId],
      itemUniteName: [itemUniteName],
      expirationDate: [expirationDate],
      offerPercentage: [offerPercentage],
      freeItems: [freeItems],
    });
  }

  selectItemByName(ev: any, i: number): void {
    this.items[i] = ev ? [ev] : [];
    this.units[i] = ev ? ev?.ItemUnits : [];
  }

  selectItemByBarcode(ev: any, i: number, ci: number): void {
    let form = this.linesArray.controls[i];
    this.items[i] = ev ? [ev.Item] : [];
    this.units[i] = ev ? [ev] : [];
    form.patchValue({
      itemId: ev?.ItemId || null,
      uniteId: ev?.UnitId || null,
      patchCode: ev?.patchcode || null,
      expirationDate: ev?.expirydate
        ? this.helpers.convertDateStringToDate(ev?.expirydate)
        : null,
      itemUniteId: ev.Id,
      itemUniteName: ev?.Item?.NameAr,
    });
    this.addRowIfLast(i, ci);
  }

  selectedUnit(ev: any, i: number, ci: number) {
    let form = this.linesArray.controls[i];
    form.patchValue({
      barcode: ev ? ev?.Barcode : null,
      itemUniteId: ev.Id,
      itemUniteName: ev?.NameAr,
      nameAr: ev?.UnitName || null,
    });
    this.addRowIfLast(i, ci - 1);
  }

  addRowIfLast(rowIndex: number, columnIndex: number): void {
    if (rowIndex === this.linesArray.length - 1) {
      this.addNewLine();
      this.columnToFocus = columnIndex;
    }
  }

  addNewLine(value?: any): void {
    if (value) {
      this.linesArray.push(this.newLine(value));
      // this.linesArray.controls.splice(i, 0, this.newLine(value));
      return;
    }
    this.linesArray.push(this.newLine());
  }

  checkHasEmptyLine(): boolean {
    return this.linesArray.controls.some((control) => !control.value['itemId']);
  }

  getItems(groups: any): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .post(`${productsOffersApi}/GetItemsOfGroups`, groups)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.groupItems = res.Obj;
              this.linesArray.clear();
              res.Obj.forEach((obj: any, i: number) => {
                this.items[i] = [
                  {
                    Id: obj.ItemId,
                    NameAr: obj.NameAr,
                  },
                ];
                this.units[i] = [obj];
                let line = {
                  Barcode: obj?.Barcode || null,
                  ItemUniteName: obj.NameAr,
                  NameAr: obj?.UnitName || null,
                  ItemId: obj.ItemId,
                  UniteId: obj.UnitId,
                  ItemUniteId: obj.Id,
                  offerPercentage: this.productOfferForm.get(
                    'percentageForAllItems'
                  )!.value,
                };
                this.addNewLine(line);
                this.spinner.hide();
              });
            }
          })
        )
    );
  }

  addPercentageToItems(ev: any): void {
    this.linesArray.controls.forEach((control) => {
      control.patchValue({
        offerPercentage: ev?.value || 0,
        offerVal: 0,
      });
    });
  }

  addValueToItems(ev: any): void {
    this.linesArray.controls.forEach((control) => {
      control.patchValue({
        offerVal: ev?.value || 0,
        offerPercentage: 0,
      });
    });
  }

  changedOfferType(ev: any): void {
    if (!ev) return;
    if (ev.value == 1) {
      this.productOfferForm.patchValue({ offerValuForAllItems: 0 });
      this.addValueToItems({ value: 0 });
      return;
    }
    if (ev.value == 2) {
      this.productOfferForm.patchValue({ percentageForAllItems: 0 });
      this.addPercentageToItems({ value: 0 });
      return;
    }
    this.productOfferForm.patchValue({
      offerValuForAllItems: 0,
      percentageForAllItems: 0,
    });
    this.linesArray.controls.forEach((control) => {
      control.patchValue({
        typeOfOffer: ev?.value,
      });
    });
    this.addPercentageToItems({ value: 0 });
    this.addValueToItems({ value: 0 });
  }

  addItemGroup(ev: any): void {
    this.selectedGroups.push({
      itemGroupsId: ev?.Id,
    });
  }

  removedGroups(ev: any): void {
    let index = this.selectedGroups.findIndex(
      (el) => el.itemGroupsId === ev?.Id
    );
    this.selectedGroups.splice(index, 1);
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
      let exactColumns = ['الباركود *', 'نسبة العرض'];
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
          offerPercentage: row['نسبة العرض'] ? `${row['نسبة العرض']}` : null,
        };
      });

      this.uploadItems(fileData.map((row) => row.barcode));
      this.storedValuesFromExcel = [...this.storedValuesFromExcel, ...fileData];
    };
    reader.readAsArrayBuffer(file);
  }

  uploadItems(barcodeList: any): void {
    firstValueFrom(
      this.dataService
        .post(`${apiUrl}/XtraAndPos_ItemsNew/GetItemsByBarcode`, barcodeList)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.linesArray.clear();
              res?.Obj.forEach(async (line: any, i: number) => {
                this.items[i] = [line.Item];
                this.units[i] = [line];
                let index = this.storedValuesFromExcel.findIndex(
                  (el) => el.barcode == line.Barcode
                );
                let newLine = {
                  Barcode: line?.Barcode,
                  ItemId: line?.ItemId || null,
                  UniteId: line?.UnitId || null,
                  PatchCode: line?.patchcode || null,
                  ExpirationDate: line?.expirydate
                    ? this.helpers.convertDateStringToDate(line?.expirydate)
                    : null,
                  ItemUniteId: line.Id,
                  ItemUniteName: line?.Item?.NameAr,
                  offerPercentage:
                    this.storedValuesFromExcel[index].offerPercentage,
                };
                this.addNewLine(newLine);
              });
              this.addNewLine();
            }
          })
        )
    );
  }

  openFreeItemsPopup(index: number): void {
    let form = this.linesArray.controls[index];
    const modelRef = this.modal.open(FreeItemsPopupComponent, {
      size: 'lg',
    });
    modelRef.componentInstance.parentId = form.get('itemUniteId')!.value;
    modelRef.componentInstance.freeItemsFromApi = form.value.freeItems;
    modelRef.result.then((res) => {
      if (res) {
        this.linesArray.controls[index].patchValue({ freeItems: [...res] });
      }
    });
  }

  submit(): void {
    let formValue = {
      ...this.productOfferForm.value,
      startDate: this.helpers.formatDate(this.productOfferForm.value.startDate),
      endDate: this.helpers.formatDate(this.productOfferForm.value.endDate),
      itemOfferGroups: this.selectedGroups,
      itemOfferDetails: this.linesArray.controls
        .map((control) => control.value)
        .filter((item: any) => item['itemId']),
    };
    if (!formValue.itemOfferDetails.length && formValue.itemOfferType == 2) {
      this.toast.show('addAtLeastOneItem', { classname: Toast.error });
      return;
    }
    if (
      formValue?.itemOfferDetails?.filter((item: any) => !item['uniteId'])
        ?.length &&
      formValue.itemOfferType == 2
    ) {
      this.toast.show('pleaseSelectUnit', { classname: Toast.error });
      return;
    }
    this.helpers.cleanNullValues(formValue);
    this.loadingService.start();
    if (this.productOffer) {
      firstValueFrom(
        this.dataService
          .put(`${productsOffersApi}/UpdateItemOffer`, formValue)
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.toast.show(Toast.updated, { classname: Toast.success });
                this.router.navigateByUrl('/products-offers');
              }
            })
          )
      );
      return;
    }
    firstValueFrom(
      this.dataService
        .post(`${productsOffersApi}/CreateItemOffer`, formValue)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.toast.show(Toast.added, { classname: Toast.success });
              this.router.navigateByUrl('/products-offers');
            }
          })
        )
    );
  }
}
