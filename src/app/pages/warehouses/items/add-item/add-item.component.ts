import {
  FormArray,
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  NgbModal,
  NgbNavModule,
  NgbOffcanvas,
} from '@ng-bootstrap/ng-bootstrap';
import {
  Component,
  ElementRef,
  inject,
  OnInit,
  QueryList,
  ViewChildren,
} from '@angular/core';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { AddOtherComponent } from '../add-other/add-other.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { firstValueFrom, map, Subscription, tap } from 'rxjs';
import { DataService } from '@services/data.service';
import { apiUrl } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { ToastService } from '@services/toast-service';
import { HelpersService } from '@services/helpers.service';
import { TableService } from '@services/table.service';
import { AddNewUnitComponent } from '../add-new-unit/add-new-unit.component';
import { ColumnValuePipe } from '@pipes/column-value.pipe';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { CommonModule } from '@angular/common';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { AddItemsDataComponent } from '../add-items-data/add-items-data.component';
import { LoadingService } from '@services/loading.service';
import { ImageTransformPipe } from '@pipes/image-transform.pipe';
import { ImageModule } from 'primeng/image';
import { Menu, MenuModule } from 'primeng/menu';
import { ItemOpeningBalanceComponent } from '../item-opening-balance/item-opening-balance.component';
import { NgxSpinnerService } from 'ngx-spinner';

@Component({
  selector: 'app-add-item',
  standalone: true,
  imports: [
    CommonModule,
    TranslateModule,
    RouterModule,
    InlineSVGModule,
    NgbNavModule,
    ReactiveFormsModule,
    AddOtherComponent,
    SubmitButtonComponent,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    ColumnValuePipe,
    FormatValuePipe,
    TableModule,
    ButtonModule,
    MultiSelectModule,
    FormsModule,
    AddItemsDataComponent,
    ImageTransformPipe,
    ImageModule,
    MenuModule,
  ],
  templateUrl: './add-item.component.html',
})
export class AddItemComponent implements OnInit {
  @ViewChildren(EbtikarSelectComponent)
  selects!: QueryList<EbtikarSelectComponent>;
  @ViewChildren(EbtikarInputComponent)
  calendars!: QueryList<EbtikarInputComponent>;
  item: any;
  itemForm: FormGroup;
  itemInit: any;
  _selectedColumns: any[] = [];
  allColumns: any[] = [];
  subs: Subscription[] = [];
  changedColumns: any;
  selectedFile: any;
  tableStorage = 'item-table';
  defaultStorage = 'item-default-selected';
  defaultSelected: any[] = [
    { field: 'UnitId', header: 'unit' },
    { field: 'Factor', header: 'factor' },
    { field: 'Barcode', header: 'Barcode' },
    { field: 'Price', header: 'price' },
    { field: 'ManualCode', header: 'itemCodeWithUnit' },
    { field: 'Weight', header: 'weight' },
    { field: 'DefaultCost', header: 'defaultCost' },
    { field: 'Gtin', header: 'Gtin' },
    { field: 'ItemUnitImage', header: 'unitImage' },
    { field: 'WA', header: 'AverageCost' },
  ];
  itemTypes = [
    { name: 'myStore', value: 1 },
    { name: 'myService', value: 2 },
  ];
  itemPlaces = [
    { name: 'market', value: 1 },
    { name: 'accounting', value: 2 },
    { name: 'both', value: 3 },
  ];
  imageMenu = [
    {
      label: 'uploadImage',
      icon: 'pi pi-upload',
    },
    {
      label: 'deleteImage',
      icon: 'pi pi-times',
    },
  ];

  fb = inject(FormBuilder);
  route = inject(ActivatedRoute);
  dataService = inject(DataService);
  toast = inject(ToastService);
  loadingService = inject(LoadingService);
  router = inject(Router);
  helpers = inject(HelpersService);
  tableService = inject(TableService);
  translate = inject(TranslateService);
  modal = inject(NgbModal);
  elementRef = inject(ElementRef);
  offcanvasService = inject(NgbOffcanvas);
  spinner = inject(NgxSpinnerService);

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.item),
        tap((res) => {
          if (res?.IsSuccess) {
            this.item = res.Obj;
          }
        })
      )
    );
    this.initForm();
    this.getItemInit();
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
      this.itemInit?.DetailsColumns,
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

  getItemInit(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService.get(`${apiUrl}/XtraAndPos_ItemsNew/ItemsInit`).pipe(
        tap(async (res) => {
          if (res?.IsSuccess) {
            this.itemInit = res.Obj;
            this.spinner.hide();
            await this.InitTable();
            this.checkSettings();
            if (!this.item) {
              this.itemForm.patchValue({
                no: this.itemInit?.No,
                code: `${this.itemInit?.ItemCode}`,
              });
              if (this.linesArray?.controls?.length) {
                this.linesArray.controls.forEach((group) => {
                  group.patchValue({
                    code: `${this.itemInit?.ItemCode}`,
                    manualCode: `${this.itemInit?.ItemCode}`,
                    itemCode: `${this.itemInit?.ItemCode}`,
                  });
                });
              }
            }
          }
        })
      )
    );
  }

  async checkSettings() {
    if (this.itemInit?.Isgold) {
      this.defaultSelected[0] = { field: 'UnitId', header: 'caliber' };
      await this.InitTable();
    }

    if (this.itemInit?.WbLaundary) {
      this.defaultSelected[0] = { field: 'UnitId', header: 'service' };
      await this.InitTable();
    }
  }

  initForm(): void {
    let id = 0;
    let no = 0;
    let code;
    let itemGroupCode;
    let itemGroupId;
    let type = 1;
    let itemType = 1; // Default to Regular Item
    let nameAr;
    let nameEn;
    let notTaxable = false;
    let notDiscountable = false;
    let maxLimit = 0;
    let minLimit = 0;
    let vat = 0;
    let choseUnite;
    let lessQuantity = 0;
    let orderLimit = 0;
    let greatestQuantity = 0;
    let discountTax = 0;
    let serialNo = 0;
    let typeOfProfit;
    let profitRate = 0;
    let valueOfProfit = 0;
    let productCompany;
    let productDescription;
    let descriptionNotes;
    let modelType;
    let model;
    let supplierId;
    let supplierName;
    let homeCountry;
    let customsCode;
    let cartonSize;
    let colorId;
    let color;
    let dealingExpiryDate = false;
    let itemPlace = 1;
    let description;
    let howToUse;
    let specifications;
    let opinions;
    let isModelTypeRepeated = false;
    let hasBonus;
    let isTobago = false;
    let tobagoVat = 0;
    let qty;

    if (this.item) {
      id = this.item.itemData.Id;
      no = this.item.itemData.No;
      code = this.item.itemData.Code;
      nameAr = this.item.itemData.NameAr;
      nameEn = this.item.itemData.NameEn;
      itemGroupCode = this.item.itemData.ItemGroupCode;
      itemGroupId = this.item.itemData?.ItemGroupId;
      type = this.item.itemData.Type;
      itemType = this.item.itemData.ItemType || 1;
      itemPlace = this.item.itemData.ItemPlace;
      dealingExpiryDate = this.item.itemData.DealingExpiryDate;
      lessQuantity = this.item.itemData.LessQuantity;
      greatestQuantity = this.item.itemData.greatestQuantity;
      orderLimit = this.item.itemData.OrderLimit;
      colorId = this.item.itemData.ColorId;
      description = this.item.itemData.Description;
      model = this.item.itemData.Model;
      homeCountry = this.item.itemData.HomeCountry;
      howToUse = this.item.itemData.HowToUse;
      specifications = this.item.itemData.Specifications;
      opinions = this.item.itemData.Opinions;
      vat = this.item.itemData.Vat;
      productDescription = this.item.itemData.ProductDescription;
      descriptionNotes = this.item.itemData.DescriptionNotes;
      discountTax = this.item.itemData.DiscountTax;
      typeOfProfit = this.item.itemData.TypeOfProfit;
      profitRate = this.item.itemData.ProfitRate;
      valueOfProfit = this.item.itemData.valueOfProfit;
      supplierId = this.item.itemData.SupplierId;
      supplierName = this.item.itemData.SupplierName;
      customsCode = this.item.itemData.CustomsCode;
      cartonSize = this.item.itemData.CartonSize;
      choseUnite = this.item.itemData.ChoseUnite;
      notTaxable = this.item.itemData.NotTaxable;
      notDiscountable = this.item.itemData.NotDiscountable;
      maxLimit = this.item.itemData.MaxLimit;
      minLimit = this.item.itemData.MinLimit;
      color = this.item.itemData.Color;
      serialNo = this.item.itemData.SerialNo;
      isModelTypeRepeated = this.item.itemData.IsModelTypeRepeated;
      modelType = this.item.itemData.ModelType;
      supplierId = this.item.itemData?.SupplierId;
      productCompany = this.item.itemData.ProductCompany;
      hasBonus = this.item.itemData.HasBonus;
      isTobago = this.item.itemData.IsTobago;
      tobagoVat = this.item.itemData.TobagoVat;
      qty = this.item.itemData.Qty;
    }

    this.itemForm = this.fb.group({
      id: [id],
      no: [no],
      nameAr: [nameAr, [Validators.required]],
      nameEn: [nameEn],
      notTaxable: [notTaxable],
      notDiscountable: [notDiscountable],
      maxLimit: [maxLimit],
      minLimit: [minLimit],
      type: [type],
      itemType: [itemType],
      itemPlace: [itemPlace],
      itemGroupId: [itemGroupId, [Validators.required]],
      itemGroupCode: [itemGroupCode],
      code: [code, [Validators.required]],
      dealingExpiryDate: [dealingExpiryDate],
      lessQuantity: [lessQuantity],
      greatestQuantity: [greatestQuantity],
      orderLimit: [orderLimit],
      supplierId: [supplierId],
      supplierName: [supplierName],
      colorId: [colorId],
      productCompany: [productCompany],
      modelType: [modelType],
      model: [model],
      homeCountry: [homeCountry],
      description: [description],
      howToUse: [howToUse],
      specifications: [specifications],
      opinions: [opinions],
      vat: [vat],
      productDescription: [productDescription],
      descriptionNotes: [descriptionNotes],
      discountTax: [discountTax],
      typeOfProfit: [typeOfProfit],
      profitRate: [profitRate],
      valueOfProfit: [valueOfProfit],
      customsCode: [customsCode],
      cartonSize: [cartonSize],
      choseUnite: [choseUnite],
      color: [color],
      serialNo: [serialNo],
      hasBonus: [hasBonus],
      isModelTypeRepeated: [isModelTypeRepeated],
      isTobago: [isTobago],
      tobagoVat: [tobagoVat],
      qty: [qty],
      itemUnits: this.fb.array([this.newLine()]),
      recipeItems: this.fb.array([]),
      couponItems: this.fb.array([]),
    });

    if (this.item?.itemData?.ItemUnits?.length) {
      this.linesArray.clear();
      this.item.itemData?.ItemUnits.forEach((line: any, i: number) => {
        this.addNewLine(line);
        if (line?.ItemImages?.length) {
          line?.ItemImages.forEach((imgObj: any) => {
            this.addMewImage(imgObj, i);
          });
        }
      });
      this.addNewLine();
    }
  }

  changeTextArea(ev: any, field: string) {
    if (ev.target.value) {
      if (this.linesArray?.controls?.length) {
        this.linesArray.controls.forEach((group: any) => {
          group.patchValue({
            [field]: ev.target.value,
          });
        });
      }
    }
  }

  changedItemPlace(ev: any) {
    if (ev) {
      if (this.itemForm.value.itemUnits?.length) {
        this.itemForm.value.itemUnits.forEach((line: any) => {
          line.itemPlace = ev.value;
        });
      }
    }
  }

  get linesArray(): FormArray {
    return this.itemForm.get('itemUnits') as FormArray;
  }

  imagesArray(unitIndex: any): FormArray {
    return this.linesArray.at(unitIndex).get('itemImageDto') as FormArray;
  }

  addMewImage(value: any, i: number) {
    this.imagesArray(i)?.push(this.newImage(value));
  }

  newImage(value?: any) {
    let id;
    let no;
    let nameAr;
    let nameEn;
    let itemUnitId;
    let imagePath;
    let image;
    if (value) {
      id = value?.Id;
      no = value?.No;
      nameAr = value?.NameAr;
      nameEn = value?.NameEn;
      itemUnitId = value?.ItemUnitId;
      imagePath = value?.ImagePath;
      image = value?.Image;
    }
    return this.fb.group({
      id: [id],
      no: [no],
      nameAr: [nameAr],
      nameEn: [nameEn],
      itemUnitId: [itemUnitId],
      imagePath: [imagePath],
      image: [image],
    });
  }

  removeImage(unitIndex: number) {
    while (this.imagesArray(unitIndex)?.length) {
      this.imagesArray(unitIndex).removeAt(0);
    }
    this.linesArray.controls[unitIndex].patchValue({ itemUnitImage: null });
  }

  remove(i: number): void {
    this.linesArray.removeAt(i);
  }

  addNewLine(value?: any): void {
    if (value) {
      this.linesArray.push(this.newLine(value));
      return;
    }
    this.linesArray.push(this.newLine());
  }

  newLine(val?: any): FormGroup {
    let id = 0;
    let code;
    let unitId;
    let unitName;
    let nameAr;
    let unitCode;
    let manualCode;
    let barcode;
    let weight = 0;
    let value = 0;
    let factor = 1;
    let taxRatio = 0;
    let maxLimit = 0;
    let minLimit = 0;
    let price = 0;
    let defaultCost = 0;
    let Gtin;
    let vat = this.itemForm?.get('vat')!.value;
    let isTobago = this.itemForm?.get('isTobago')!.value;
    let tobagoVat = this.itemForm?.get('tobagoVat')!.value;
    let tobagoVatAmount = 0;
    let priceTax = 0;
    let standerCost = 0;
    let standerCostTax = 0;
    let supplierId = this.itemForm?.get('supplierId')!.value;
    let colorId = this.itemForm?.get('colorId')!.value;
    let color = this.itemForm?.get('color')!.value;
    let itemId = 0;
    let itemCode;
    let itemGroupId = this.itemForm?.get('itemGroupId')!.value;
    let qty = 0;
    let itemPlace = this.itemForm?.get('itemPlace')!.value;
    let description = this.itemForm?.get('description')!.value;
    let howToUse = this.itemForm?.get('howToUse')!.value;
    let specifications = this.itemForm?.get('specifications')!.value;
    let opinions = this.itemForm?.get('opinions')!.value;
    let modelType = this.itemForm?.get('modelType')!.value;
    let model = this.itemForm?.get('model')!.value;
    let dealingExpiryDate = this.itemForm?.get('dealingExpiryDate')!.value;
    let itemUnitImage;
    let storeOpenBalanceDto;

    if (val) {
      id = val?.Id;
      code = val?.Code;
      unitId = val?.UnitId;
      unitName = val?.UnitName;
      nameAr = val?.NameAr;
      unitCode = val?.UnitCode;
      manualCode = val?.ManualCode;
      barcode = val?.Barcode;
      weight = val?.Weight;
      value = val?.Value;
      factor = val?.Factor;
      taxRatio = val?.TaxRatio;
      maxLimit = val?.MaxLimit;
      minLimit = val?.MinLimit;
      price = val?.Price;
      defaultCost = val?.DefaultCost;
      vat = val?.Vat;
      priceTax = val?.PriceTax;
      standerCost = val?.StanderCost;
      standerCostTax = val?.StanderCostTax;
      supplierId = val?.SupplierId;
      colorId = val?.ColorId;
      color = val?.Color;
      itemId = val?.ItemId;
      itemCode = val?.ItemCode;
      itemGroupId = val?.ItemGroupId;
      qty = val?.Qty;
      itemPlace = val?.ItemPlace;
      description = val?.Description;
      howToUse = val?.HowToUse;
      specifications = val?.Specifications;
      opinions = val?.Opinions;
      modelType = val?.ModelType;
      model = val?.Model;
      dealingExpiryDate = val?.DealingExpiryDate;
      Gtin = val?.Gtin;
      isTobago = val?.IsTobago;
      tobagoVat = val?.TobagoVat;
      tobagoVatAmount = val?.TobagoVatAmount;
      itemUnitImage = val.ItemImages[0]?.Image;
    }
    return this.fb.group({
      id: [id],
      code: [code],
      unitId: [unitId],
      unitName: [unitName],
      nameAr: [nameAr],
      unitCode: [unitCode],
      barcode: [barcode],
      manualCode: [manualCode],
      weight: [weight],
      value: [value],
      factor: [factor],
      taxRatio: [taxRatio],
      maxLimit: [maxLimit],
      minLimit: [minLimit],
      price: [price],
      defaultCost: [defaultCost],
      vat: [vat],
      isTobago: [isTobago],
      tobagoVat: [tobagoVat],
      tobagoVatAmount: [tobagoVatAmount],
      priceTax: [priceTax],
      standerCost: [standerCost],
      standerCostTax: [standerCostTax],
      supplierId: [supplierId],
      colorId: [colorId],
      itemId: [itemId],
      color: [color],
      itemGroupId: [itemGroupId],
      itemCode: [itemCode],
      qty: [qty],
      itemPlace: [itemPlace],
      description: [description],
      howToUse: [howToUse],
      specifications: [specifications],
      opinions: [opinions],
      modelType: [modelType],
      model: [model],
      dealingExpiryDate: [dealingExpiryDate],
      Gtin: [Gtin],
      itemUnitImage: [itemUnitImage],
      storeOpenBalanceDto: [storeOpenBalanceDto],
      itemImageDto: this.fb.array([]),
    });
  }

  addNewUnit(): void {
    const modalRef = this.modal.open(AddNewUnitComponent, {
      scrollable: true,
      animation: true,
      size: 'lg',
    });
    modalRef.componentInstance.title = this.itemInit.Isgold
      ? 'addCaliber'
      : 'addUnit';
    modalRef.result.then((result) => {
      if (result) {
        this.getItemInit();
      }
    });
  }

  selectedUnit(ev: any, i: number): void {
    let myForm = this.linesArray.controls[i];
    if (ev) {
      myForm.patchValue({
        unitName: ev?.NameAr || ev?.NameEn,
        nameAr: `${this.itemForm.get('nameAr')!.value}-${
          ev?.NameAr || ev?.NameEn
        }`,
        unitCode: ev?.Code,
        itemCode: this.getCodeFromItem(ev?.Id),
        code: this.getCodeFromItem(ev?.Id),
        manualCode: this.getCodeFromItem(ev?.Id),
      });
      if (!this.linesArray.value.some((item: any) => !item['unitId'])) {
        this.addNewLine();
      }
      setTimeout(() => {
        this.helpers.focusOnNextRow(i + 1, 'unitId', this.elementRef);
      });
    }
  }

  uploadImage(ev: any, i: number) {
    const fileInput = ev.target;
    const file: File = fileInput.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image file');
      return;
    }
    this.selectedFile = file;
    this.convertToBase64(file, i);
    fileInput.value = '';
  }

  convertToBase64(file: File, i: number): void {
    this.selectedFile = file;
    let form = this.linesArray.controls[i];
    const reader = new FileReader();
    reader.onload = (e: any) => {
      let imageBase64 = (e.target.result as string).split(',')[1];
      form.patchValue({
        itemUnitImage: imageBase64,
      });
      this.imagesArray(i).removeAt(0);
      this.addMewImage({ Image: imageBase64 }, i);
    };
    reader.readAsDataURL(file);
  }

  openImageGallery(unitIndex: number): void {
    console.log(this.imagesArray(unitIndex).value);
  }

  changeCode(ev: any, i: number) {
    if (ev?.target?.value) {
      this.linesArray.controls[i].patchValue({
        itemCode: ev.target.value,
        code: ev.target.value,
      });
    }
  }

  getCodeFromItem(unitId: number): string {
    return `${this.itemForm.get('code')!.value}-${unitId}`;
  }

  changeTobagoVatPercent(ev: any, i: number): void {
    let form = this.linesArray.controls[i];
    let price = form.get('price')!.value;
    if (ev?.value) {
      form.patchValue({
        tobagoVatAmount: (price * ev.value) / 100,
      });
    }
  }

  changeUnitPrice(ev: any, i: number) {
    let form = this.linesArray.controls[i];
    let tobagoVatPercent = form.get('tobagoVat')!.value;
    if (ev?.value) {
      form.patchValue({
        tobagoVatAmount: (ev?.value * tobagoVatPercent) / 100,
      });
    }
  }

  addItemOpeningBalance(i: number) {
    let line = this.linesArray.controls[i];
    const modalRef = this.modal.open(ItemOpeningBalanceComponent, {
      scrollable: true,
      animation: true,
      size: 'lg',
    });
    modalRef.componentInstance.itemInit = this.itemInit;
    modalRef.result.then((res) => {
      if (res) {
        line.patchValue({
          qty: res.qty,
          storeOpenBalanceDto: res.storeOpenBalanceDto,
        });
        console.log(line);
      }
    });
  }

  submit(): void {
    let formValue = { ...this.itemForm.value };
    if (formValue.itemUnits?.length) {
      formValue.itemUnits.forEach((line: any, i: number) => {
        if (!line.unitId) {
          formValue.itemUnits.splice(i, 1);
          return;
        }
        Object.keys(line).forEach((key: any) => {
          if (line[key] == null) {
            delete line[key];
          }
        });
      });
    }
    if (formValue.itemType === 1) {
      formValue.recipeItems = [];
      formValue.couponItems = [];
    } else if (formValue.itemType === 2) {
      formValue.couponItems = [];
      formValue.recipeItems = formValue.recipeItems.filter(
        (item: any) =>
          item.ingredientItemId &&
          item.quantity &&
          item.ingredientItemName &&
          item.ingredientItemUnitName
      );
    } else if (formValue.itemType === 3) {
      formValue.recipeItems = [];
      formValue.couponItems = formValue.couponItems.filter(
        (item: any) =>
          item.couponItemId &&
          item.quantity &&
          item.couponItemName &&
          item.couponUnitName
      );
    }
    this.helpers.cleanNullValues(formValue);
    if (!formValue.itemUnits.length) {
      this.toast.show('addAtLeastOneItem', { classname: Toast.error });
      return;
    }
    if (formValue.itemType === 2 && !formValue.recipeItems.length) {
      this.toast.show('addAtLeastOneRecipeItem', { classname: Toast.error });
      return;
    }
    if (formValue.itemType === 3 && !formValue.couponItems.length) {
      this.toast.show('addAtLeastOneCouponItem', { classname: Toast.error });
      return;
    }
    this.loadingService.start();
    if (this.item) {
      firstValueFrom(
        this.dataService
          .put(`${apiUrl}/XtraAndPos_ItemsNew/UpdateItem`, formValue)
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.router.navigateByUrl('/items');
                this.toast.show(Toast.updated, {
                  classname: Toast.success,
                });
              }
            })
          )
      );
      return;
    }
    firstValueFrom(
      this.dataService
        .post(`${apiUrl}/XtraAndPos_ItemsNew/CreateItem`, formValue)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.router.navigateByUrl('/items');
              this.toast.show(Toast.added, {
                classname: Toast.success,
              });
            }
          })
        )
    );
  }
}
