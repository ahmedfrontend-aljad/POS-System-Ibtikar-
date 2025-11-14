import {
  inject,
  OnInit,
  Component,
  QueryList,
  HostListener,
  ViewChildren,
  AfterViewChecked,
  SimpleChanges,
} from '@angular/core';
import {
  FormArray,
  FormGroup,
  FormBuilder,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  apiUrl,
  generalLookupsApi,
  manufactoringApi,
} from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { CommonModule } from '@angular/common';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { DataService } from '@services/data.service';
import { TableService } from '@services/table.service';
import { ToastService } from '@services/toast-service';
import { MultiSelectModule } from 'primeng/multiselect';
import { HelpersService } from '@services/helpers.service';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { firstValueFrom, map, Subscription, tap } from 'rxjs';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ColumnValuePipe } from '@pipes/column-value.pipe';
import { AppArrowFocusDirective } from '@directives/app-arrow-focus.directive';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { LoadingService } from '@services/loading.service';
import { consumerPollProducersForChange } from '@angular/core/primitives/signals';
@Component({
  selector: 'app-product-manufactoring',
  standalone: true,
  imports: [
    TableModule,
    FormsModule,
    CommonModule,
    RouterModule,
    ButtonModule,
    TranslateModule,
    InlineSVGModule,
    FormatValuePipe,
    MultiSelectModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
    EbtikarSelectComponent,
    AppArrowFocusDirective,
    ColumnValuePipe,
  ],
  templateUrl: './product-manufactoring.component.html',
})
export class ProductManufactoringComponent implements OnInit {
  constructor() {

  }
  selects: QueryList<EbtikarSelectComponent>;
  changedColumns: any;
  changedColumns2: any;
  modelManufactor: any;
  shouldFocus = false;
  shouldFocus2 = false;
  modelsData: any[] = [];
  defaultCurrency: any;
  allColumns: any[] = [];
  allColumns2: any[] = [];
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  manufacturingForm: FormGroup;
  productModel :any;
  tableStorage = 'manufactoring-outgoing-form-table';
  defaultStorage = 'manufactoring-outgoing--form-default-selected';
  treasuryTypesApi = `${generalLookupsApi}/GetSearchTreasuryTypesServiceTrim`;
  defaultSelected = [
    { field: 'itemsOutgoingId', header: 'itemsOutgoingId' },
    { field: 'unitOutgoingId', header: 'unitOutgoingId' },
    { field: 'qtyOutgoing', header: 'qtyOutgoing' },
    { field: 'sellingGrowlerOutgoing', header: 'sellingGrowlerOutgoing' },
    { field: 'costOutgoing', header: 'costOutgoing' },
    { field: 'totalCostOutgoing', header: 'totalCostOutgoing' },
  ];
  defaultSelected2 = [
    { field: 'itemsIncomingId', header: 'itemsIncomingId' },
    { field: 'unitIncomingId', header: 'unitIncomingId' },
    { field: 'qtyIncoming', header: 'qtyIncoming' },
    { field: 'costIncoming', header: 'costIncoming' },
    { field: 'totalCostIncoming', header: 'totalCostIncoming' },
  ];
  itemsOutgoing: any[] = [];
  itemsIncoming: any[] = [];
  unitsIncoming: any[] = [];
  unitsOutgoing: any[] = [];
  _selectedColumns2: any[] = [];
  tableStorage2 = 'ingoing-form-table';
  defaultStorage2 = 'ingoing-form-default-selected';
  itemsIngoing: any[] = [];
  unitsIngoing: any[] = [];
  itemsByTermApi = `${generalLookupsApi}/GetAllItemsByTrim`;
  stores :any []= [];
  router = inject(Router);
  fb = inject(FormBuilder);
  toast = inject(ToastService);
  route = inject(ActivatedRoute);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  tableService = inject(TableService);
  loadingService = inject(LoadingService);
  translate = inject(TranslateService);
  offcanvasService = inject(NgbOffcanvas);

  // @HostListener('window:keydown', ['$event'])
  async ngOnInit() {
    await this.InitTable();
    this.loadingService.start();
    firstValueFrom(
      this.dataService.get(`${apiUrl}/XtraAndPos_ProductManufacturing/GetModelManufactoringListService`).pipe(
        tap(async (res) => {
          if (res.IsSuccess) {
            this.modelsData = res.Obj;
            await this.InitTable();
            this.loadingService.stop();
          }
        })
      )
    );
    firstValueFrom(
      this.dataService.get(`${apiUrl}/Model/Manufacturing/ManufacturingPageInfo`).pipe(
        tap(async (res) => {
          if (res.IsSuccess) {
            this.stores = res.Obj.stores;
            this.loadingService.stop();
          }
        })
      )
    );
    firstValueFrom(
      this.route.data.pipe(
        tap(async (res) => {
        if(res.manufactoringList?.Obj){
          this.productModel=res.manufactoringList.Obj;
        }
        })
      )
    );
    this.initForm();
  }
applyingData:any;
readOnlyTable=false;
 applyFitler(){
  if(this.manufacturingForm.get('modelId')?.value ==0){
    this.toast.show(Toast.error, {
      classname: Toast.error
    });
    return
  }
  this.loadingService.start();
  this.readOnlyTable=true;
  firstValueFrom(
    this.dataService.get(`${apiUrl}/XtraAndPos_ProductManufacturing/GetModelManufactoringByIdService?id=${this.manufacturingForm.get('modelId')?.value }`).pipe(
      tap((res) => {
        if (res.IsSuccess) {
          this.applyingData = res.Obj;
          if (Array.isArray(this.applyingData) && this.applyingData.length > 0) {
            const firstItem = this.applyingData[0];
            this.manufacturingForm.patchValue({
              fromStoreId: firstItem.FromStoreId,
              fromStoreName: firstItem.FromStoreName,
              toStoreId: firstItem.ToStoreId,
              toStoreName: firstItem.ToStoreName,
              modelName: firstItem.ModelName
            });

            if (firstItem.ModelManufacturingInComings && Array.isArray(firstItem.ModelManufacturingInComings)) {
              firstItem.ModelManufacturingInComings.forEach((element: any, index: number) => {
                while (this.productManufacturingInComings.length <= index) {
                  this.productManufacturingInComings.push(this.newIncomingLine());
                }
                this.patchProductManufacturingInComings(index, element);

              });
            } else {
              console.log('ModelManufacturingInComings is not available or not an array');
            }
            if (firstItem.ModelManufacturingOutgoings && Array.isArray(firstItem.ModelManufacturingOutgoings)) {
              firstItem.ModelManufacturingOutgoings.forEach((element: any, index: number) => {
                while (this.productManufacturingOutgoings.length <= index) {
                  this.productManufacturingOutgoings.push(this.newOutgoingLine());
                }
                this.patchProductManufacturingIOutGoing(index, element);
              });
            } else {
              console.log('ModelManufacturingOutgoings is not available or not an array');
            }
          }
          this.loadingService.stop();
        }
      })
    )
  );
 }

  async InitTable() {
    await this.initTableColumns();
    await this.initTableColumns2();

    this.subs.push(
      this.translate.onLangChange.subscribe(async () => {
        await this.initTableColumns();
        await this.initTableColumns2();
      })
    );
  }
  changeOutgoingQty(ev: any, i: number): void {
    let form = this.productManufacturingOutgoings.controls[i];
    form.patchValue({
      totalCostOutgoing: form.get('costOutgoing')?.value * ev.value
    });
      }
  selectedItemByName(ev: any, i: number): void {
    let form = this.productManufacturingOutgoings.controls[i];

    if (!ev) {
      this.unitsOutgoing[i] = [];
      this.itemsOutgoing[i] = [];
      form.reset();
      return;
    }
    ev?.ItemUnits?.forEach((el: any) => {
      el.name = el.UnitName;
      el.unitId = el.UnitId;
    });
    this.unitsOutgoing[i] = ev ? ev?.ItemUnits : [];
    this.itemsOutgoing[i] = [{Id:ev?.Id,NameAr:ev?.NameAr}];

    form.patchValue({
      unitOutgoingId: this.unitsOutgoing[i][0].UnitId,
      itemsOutgoingId: this.itemsOutgoing[i][0]?.Id,
      itemsOutgoingName: this.itemsOutgoing[i][0]?.NameAr,
      unitOutgoingName: this.unitsOutgoing[i][0].UnitName,
    });
    firstValueFrom(
      this.dataService.get(`${apiUrl}/XtraAndPos_GeneralLookups/ItemPriceListLastBuyinv?barcode=${ev?.ItemUnits[0]?.Barcode}`).pipe(
        tap(async (res) => {
          if (res.IsSuccess) {
            var price = res.Obj.price
            form.patchValue({
              costOutgoing: price,
              qtyOutgoing: 1,
              totalCostOutgoing:price
            });
            // this.updateSecondTable();
            this.loadingService.stop();
          }
        })
      )
    );

  }
  changeIncomingQty(ev: any, i: number): void {
    let form = this.productManufacturingInComings.controls[i];

  }
  selectedItem2ByName(ev: any, i: number): void {
    let form = this.productManufacturingInComings.controls[i];

    if (!ev) {
      this.unitsIncoming[i] = [];
      this.itemsIncoming[i] = [];
      form.reset();
      return;
    }
    ev?.ItemUnits?.forEach((el: any) => {
      el.name = el.UnitName;
      el.unitId = el.UnitId;
    });
    this.unitsIncoming[i] =ev ? ev?.ItemUnits : [];
    this.itemsIncoming[i] = [{Id:ev?.Id,NameAr:ev?.NameAr}];

    form.patchValue({
      unitIncomingId: this.unitsIncoming[i][0].UnitId,
      itemsIncomingId: this.itemsIncoming[i][0]?.Id,
      itemsIncomingName: this.itemsIncoming[i][0]?.NameAr,
      unitIncomingName: this.unitsIncoming[i][0].UnitName,
    });

  }
  selectedUnit(ev: any, i: any): void {
    let form = this.productManufacturingOutgoings.controls[i];
    if (ev) {
      form.patchValue({
        vat: ev?.Vat,
        productId: ev?.Id,
        qtyOutgoing :1 ,
        productBarcode: ev?.Barcode,
        ItemsOutgoingId: ev.ItemId,
        unitOutgoingName:ev.UnitName
      });
    }
  }
  selected2Unit(ev: any, i: any): void {
    let form = this.productManufacturingInComings.controls[i];
    if (ev) {
      form.patchValue({
        vat: ev?.Vat,
        productId: ev?.Id,
        quantity: 1,
        productBarcode: ev?.Barcode,
        itemsIncomingId: ev.ItemId,
        unitIncomingName:ev.UnitName

      });
    }
  }

  async initTableColumns() {
    this.allColumns = this.tableService.tableColumns(this.defaultSelected);
    [this.changedColumns, this._selectedColumns] =
      await this.tableService.storageFn(
        this.defaultSelected,
        this.defaultStorage,
        this._selectedColumns
      );
  }

  async initTableColumns2() {
    this.allColumns2 = this.tableService.tableColumns(this.defaultSelected2);
    [this.changedColumns2, this._selectedColumns2] =
      await this.tableService.storageFn(
        this.defaultSelected2,
        this.defaultStorage2,
        this._selectedColumns2
      );
  }
  columnsReorder(ev: any): void {
    this._selectedColumns = ev.columns;
    this.helpers.setItemToLocalStorage(this.defaultStorage, ev.columns);
  }
  columnsReorder2(ev: any): void {
    this._selectedColumns2 = ev.columns;
    this.helpers.setItemToLocalStorage(this.defaultStorage2, ev.columns);
  }

  newIncomingLine(value?: any) {
    let itemsIncomingId, itemsIncomingName, unitIncomingId, unitIncomingName;
    let qtyIncoming=1, sellingGrowlerIncoming, costIncoming=0, totalCostIncoming=0;

    if (value) {
      itemsIncomingId = value?.itemsIncomingId || null;
      itemsIncomingName = value?.itemsIncomingName || '';
      unitIncomingId = value?.unitIncomingId || null;
      unitIncomingName = value?.unitIncomingName || '';
      qtyIncoming = value?.qtyIncoming || 0;
      sellingGrowlerIncoming = value?.SellingGrowlerIncoming || 0;
      costIncoming = value?.costIncoming || 0;
      totalCostIncoming = value?.totalCostIncoming || 0;
    }

    return this.fb.group({
      itemsIncomingId: [itemsIncomingId],
      itemsIncomingName: [itemsIncomingName],
      unitIncomingId: [unitIncomingId],
      unitIncomingName: [unitIncomingName],
      qtyIncoming: [qtyIncoming, [Validators.required, Validators.min(0)]],
      sellingGrowlerIncoming: [sellingGrowlerIncoming, Validators.min(0)],
      costIncoming: [costIncoming, Validators.min(0)],
      totalCostIncoming: [totalCostIncoming, Validators.min(0)],
    });
  }

  initForm(): void {
    var serialNoModel = 0 ;
    var modelId = 0 ;
    var modelName = null ;
    var numberOfModels = 1 ;
    var fromStoreId = 1;
    var fromStoreName = null ;
    var toStoreId = 1 ;
    var toStoreName = null ;
    var possibilityOfSale = false ;
    var date = new Date() ;
    if(this.productModel){
      serialNoModel = this.productModel[0].SerialNoModel ;
      modelId = this.productModel[0].ModelId ;
      modelName = this.productModel[0].ModelName ;
      numberOfModels = this.productModel[0].NumberOfModels ;
      fromStoreId = this.productModel[0].FromStoreId ;
      fromStoreName = this.productModel[0].FromStoreName ;
      toStoreId = this.productModel[0].ToStoreId ;
      toStoreName = this.productModel[0].ToStoreName ;
      possibilityOfSale = this.productModel[0].PossibilityOfSale ;
      date = new Date(this.productModel[0].Date) ;

    }
    this.manufacturingForm = this.fb.group({
      serialNoModel: [serialNoModel],
      modelId: [modelId],
      numberOfModels: [numberOfModels],
      modelName: [modelName],
      fromStoreId: [fromStoreId],
      fromStoreName: [null],
      toStoreId: [toStoreId],
      toStoreName: [toStoreName],
      possibilityOfSale: [possibilityOfSale],
      date: [date],
      productManufacturingOutgoings: this.fb.array([this.newOutgoingLine()]),
      productManufacturingInComings: this.fb.array([this.newIncomingLine()]),
    });
    if(this.productModel){
      if (Array.isArray(this.productModel) && this.productModel.length > 0) {
        const firstItem = this.productModel[0];
        if (firstItem.ProductManufacturingInComings && Array.isArray(firstItem.ProductManufacturingInComings)) {
          firstItem.ProductManufacturingInComings.forEach((element: any, index: number) => {
            while (this.productManufacturingInComings.length <= index) {
              this.productManufacturingInComings.push(this.newIncomingLine());
            }
            this.patchProductManufacturingInComings(index, element);

          });
        } else {
          console.log('ModelManufacturingInComings is not available or not an array');
        }
        if (firstItem.ProductManufacturingOutgoings && Array.isArray(firstItem.ProductManufacturingOutgoings)) {
          firstItem.ProductManufacturingOutgoings.forEach((element: any, index: number) => {
            while (this.productManufacturingOutgoings.length <= index) {
              this.productManufacturingOutgoings.push(this.newOutgoingLine());
            }
            this.patchProductManufacturingIOutGoing(index, element);
          });
        } else {
          console.log('ModelManufacturingOutgoings is not available or not an array');
        }
      }
    }
  }
  get totalCostOutgoing(): number {
    return  this.productManufacturingOutgoings.controls
      .map(control => control.value.totalCostOutgoing || 0)
      .reduce((acc, cost) => acc + cost, 0);
  }
  get productManufacturingOutgoings(): FormArray {
    return this.manufacturingForm.get(
      'productManufacturingOutgoings'
    ) as FormArray;
  }
  get productManufacturingInComings(): FormArray {
    return this.manufacturingForm.get(
      'productManufacturingInComings'
    ) as FormArray;
  }
  patchProductManufacturingInComings(index: number, newData: any) {
    const incomingLine = this.productManufacturingInComings.at(index);
    if (incomingLine) {
      incomingLine.patchValue({
        itemsIncomingId: newData.ItemsInComingId,
        itemsIncomingName: newData.ItemsInComingName,
        unitIncomingId: newData.UnitInComingId,
        unitIncomingName: newData.UnitInComingName,
        qtyIncoming: newData.QtyInComing,
        costIncoming: newData.CostInComing,
        totalCostIncoming: newData.TotalCostInComing,
      });
    }
    this.unitsIncoming[index] = [{UnitId:newData?.UnitInComingId,UnitName:newData?.UnitInComingName}];
    this.itemsIncoming[index] = [{Id:newData?.ItemsInComingId,NameAr:newData?.ItemsInComingName}];
  }
  patchProductManufacturingIOutGoing(index: number, newData: any) {
    const OutGoingLine = this.productManufacturingOutgoings.at(index);
    if (OutGoingLine) {
      OutGoingLine.patchValue({
      itemsOutgoingId : newData.ItemsOutgoingId,
      itemsOutgoingName : newData.ItemsOutgoingName,
      unitOutgoingId : newData.UnitOutgoingId,
      unitOutgoingName : newData.UnitOutgoingName,
      qtyOutgoing : newData.QtyOutgoing,
      sellingGrowlerOutgoing : newData.SellingGrowlerOutgoing,
      costOutgoing :newData.CostOutgoing,
      totalCostOutgoing : newData.TotalCostOutgoing,

      });
    }
    this.unitsOutgoing[index] = [{UnitId:newData?.UnitOutgoingId,UnitName:newData?.UnitOutgoingName}];
    this.itemsOutgoing[index] = [{Id:newData?.ItemsOutgoingId,NameAr:newData?.ItemsOutgoingName}];
  }
  get distributedCost(): number {
    const rowCount = this.productManufacturingInComings.controls.length || 1; // عدد الصفوف، مع تجنب القسمة على صفر
    return this.totalCostOutgoing / rowCount;
  }
  get updateSecondTable() :number {
    const distributedValue = this.distributedCost;
    if(this.productManufacturingInComings&&this.productManufacturingInComings.controls){
      this.productManufacturingInComings.controls.forEach(control => {
        const qtyIncoming = control.get('qtyIncoming')?.value || 1;
        control.patchValue({
          totalCostIncoming: distributedValue,
          costIncoming: distributedValue / qtyIncoming
        });
      });
    }
    return 0

  }


  addNewOutGoingLine(value?: any): void {
    if (value) {
      this.productManufacturingOutgoings.push(this.newOutgoingLine(value));
      return;
    }
    this.shouldFocus2 = true;
    this.productManufacturingOutgoings.push(this.newOutgoingLine());
  }
  addNewInGoingLine(value?: any): void {
    if (value) {
      this.productManufacturingInComings.push(this.newIncomingLine(value));
    } else {
      this.shouldFocus2 = true;
      this.productManufacturingInComings.push(this.newIncomingLine());
    }
    // this.updateSecondTable();
  }
  newOutgoingLine(value?: any) {
    let itemsOutgoingId, itemsOutgoingName, unitOutgoingId, unitOutgoingName;
    let qtyOutgoing=1, sellingGrowlerOutgoing=0, costOutgoing=0, totalCostOutgoing=0;

    if (value) {
      itemsOutgoingId = value?.ItemsOutgoingId || null;
      itemsOutgoingName = value?.ItemsOutgoingName || '';
      unitOutgoingId = value?.UnitOutgoingId || null;
      unitOutgoingName = value?.UnitOutgoingName || '';
      qtyOutgoing = value?.QtyOutgoing || 0;
      sellingGrowlerOutgoing = value?.SellingGrowlerOutgoing || 0;
      costOutgoing = value?.CostOutgoing || 0;
      totalCostOutgoing = value?.TotalCostOutgoing || 0;
    }
// this.productManufacturingOutgoings.controls.forEach(control => {
//   this.totalCostOutgoing += control.get('totalCostOutgoing')?.value || 0;
// });
// console.log(this.totalCostOutgoing);
    return this.fb.group({
      itemsOutgoingId: [itemsOutgoingId],
      itemsOutgoingName: [itemsOutgoingName],
      unitOutgoingId: [unitOutgoingId],
      unitOutgoingName: [unitOutgoingName],
      qtyOutgoing: [qtyOutgoing, [Validators.required, Validators.min(0)]],
      sellingGrowlerOutgoing: [sellingGrowlerOutgoing, Validators.min(0)],
      costOutgoing: [costOutgoing, Validators.min(0)],
      totalCostOutgoing: [totalCostOutgoing, Validators.min(0)],
    });

  }

  removeLine(i: number): void {
    this.productManufacturingOutgoings.removeAt(i);
  }
  removeLine2(i: number): void {
    this.productManufacturingInComings.removeAt(i);
  }

  // checkHasEmptyLine(): boolean {
  //   return this.productManufacturingOutgoings.controls.some(
  //     (control) => !control.value['treasureType']
  //   );
  // }

  submit(): void {
    var formValue = this.manufacturingForm.value;
    this.loadingService.start();
    if(this.productModel){
      firstValueFrom(
        this.dataService
          .put(`${apiUrl}/XtraAndPos_ProductManufacturing/UpdateProductManufactoringService?id=${this.productModel[0].Id}`, formValue)
          .pipe(
            tap((res) => {
              if (res.IsSuccess) {
                this.loadingService.stop();
                this.toast.show(res.Message, {
                  classname: Toast.success,
                });
                this.router.navigateByUrl('/manufactoring/product/list');
              }else{
                this.toast.show(res.Message, {
                  classname: Toast.error,
                });
              }
            })
          )
      );
    }else{
      firstValueFrom(
        this.dataService
          .post(`${apiUrl}/XtraAndPos_ProductManufacturing/CreateProductManufactoringService`, formValue)
          .pipe(
            tap((res) => {
              if (res.IsSuccess) {
                this.loadingService.stop();
                this.toast.show(res.Message, {
                  classname: Toast.success,
                });
                this.router.navigateByUrl('/manufactoring/product/list');
              }else{
                this.toast.show(res.Message, {
                  classname: Toast.error,
                });
              }
            })
          )
      );
    }

  }
}
