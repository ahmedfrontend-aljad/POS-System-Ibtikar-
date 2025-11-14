import {
  inject,
  OnInit,
  Component,
  QueryList,
  HostListener,
  ViewChildren,
  AfterViewChecked,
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

@Component({
  selector: 'app-model-manufactoring',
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
  templateUrl: './model-manufactoring.component.html',
})
export class ModelManufactoringComponent implements OnInit {
  constructor() {

  }
  selects: QueryList<EbtikarSelectComponent>;
  changedColumns: any;
  changedColumns2: any;
  modelManufactor: any;
  productModel :any;
  shouldFocus = false;
  shouldFocus2 = false;
  defaultCurrency: any;
  allColumns: any[] = [];
  allColumns2: any[] = [];
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  manufacturingForm: FormGroup;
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
  stores:any[]=[];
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
    firstValueFrom(
      this.route.data.pipe(
        tap(async (res) => {
        if(res.manufactoringList?.Obj){
          this.productModel=res.manufactoringList.Obj;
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
    this.initForm();
  }

  // ngAfterViewChecked(): void {
  //   if (this.shouldFocus) {
  //     setTimeout(() => {
  //       this.selects.last.ngSelect.focus();
  //       this.shouldFocus = false;
  //     }, 0);
  //   }
  // }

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
  selectedItemByName(ev: any, i: number): void {
    let form = this.modelManufacturingOutgoings.controls[i];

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

  }
  selectedItem2ByName(ev: any, i: number): void {
    let form = this.modelManufacturingInComings.controls[i];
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
    this.unitsIncoming[i] = ev ? ev?.ItemUnits : [];

    this.unitsIncoming[i] = [{ UnitId: ev?.ItemUnits[0]?.UnitId, UnitName: ev?.ItemUnits[0]?.UnitName }];
    this.itemsIncoming[i] = [{Id:ev?.Id,NameAr:ev?.NameAr}];

    form.patchValue({
      unitIncomingId: this.unitsIncoming[i][0].UnitId,
      itemsIncomingId: this.itemsIncoming[i][0]?.Id,
      itemsIncomingName: this.itemsIncoming[i][0]?.NameAr,
      unitIncomingName: this.unitsIncoming[i][0].UnitName,
    });
  }
  selectedUnit(ev: any, i: any): void {
    let form = this.modelManufacturingOutgoings.controls[i];
    if (ev) {
      form.patchValue({
        vat: ev?.Vat,
        productId: ev?.Id,
        quantity: 1,
        productBarcode: ev?.Barcode,
        ItemsOutgoingId: ev.ItemId,
      });
    }
  }
  selected2Unit(ev: any, i: any): void {
    let form = this.modelManufacturingInComings.controls[i];
    if (ev) {
      form.patchValue({
        vat: ev?.Vat,
        productId: ev?.Id,
        quantity: 1,
        productBarcode: ev?.Barcode,
        itemsIncomingId: ev.ItemId,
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
    let qtyIncoming, sellingGrowlerIncoming, costIncoming, totalCostIncoming;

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
    var modelName = null ;
    var fromStoreId = 1;
    var fromStoreName = null ;
    var toStoreId = 1 ;
    var toStoreName = null ;
    var possibilityOfSale = false ;
    var date = new Date() ;
    if(this.productModel){
      modelName = this.productModel[0].ModelName ;
      fromStoreId = this.productModel[0].FromStoreId ;
      fromStoreName = this.productModel[0].FromStoreName ;
      toStoreId = this.productModel[0].ToStoreId ;
      toStoreName = this.productModel[0].ToStoreName ;
      possibilityOfSale = this.productModel[0].PossibilityOfSale ;
      date = new Date(this.productModel[0].Date) ;
    }
    this.manufacturingForm = this.fb.group({
      serialNo: [0],
      modelName: [modelName, [Validators.required]],
      fromStoreId: [fromStoreId],
      fromStoreName: [fromStoreName],
      toStoreId: [toStoreId],
      toStoreName: [toStoreName],
      possibilityOfSale: [possibilityOfSale],
      date: [date],
      modelManufacturingOutgoings: this.fb.array([this.newOutgoingLine()]),
      modelManufacturingInComings: this.fb.array([this.newIncomingLine()]),
    });
    if(this.productModel){
      if (Array.isArray(this.productModel) && this.productModel.length > 0) {
        const firstItem = this.productModel[0];
        if (firstItem.ModelManufacturingInComings && Array.isArray(firstItem.ModelManufacturingInComings)) {
          firstItem.ModelManufacturingInComings.forEach((element: any, index: number) => {
            while (this.modelManufacturingInComings.length <= index) {
              this.modelManufacturingInComings.push(this.newIncomingLine());
            }
            this.patchModelManufacturingInComings(index, element);

          });
        } else {
          console.log('ModelManufacturingInComings is not available or not an array');
        }
        if (firstItem.ModelManufacturingOutgoings && Array.isArray(firstItem.ModelManufacturingOutgoings)) {
          firstItem.ModelManufacturingOutgoings.forEach((element: any, index: number) => {
            while (this.modelManufacturingOutgoings.length <= index) {
              this.modelManufacturingOutgoings.push(this.newOutgoingLine());
            }
            this.patchModelManufacturingIOutGoing(index, element);
          });
        } else {
          console.log('ModelManufacturingOutgoings is not available or not an array');
        }
      }
    }
  }
  patchModelManufacturingInComings(index: number, newData: any) {
    const incomingLine = this.modelManufacturingInComings.at(index);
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
  patchModelManufacturingIOutGoing(index: number, newData: any) {
    const OutGoingLine = this.modelManufacturingOutgoings.at(index);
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
  get modelManufacturingOutgoings(): FormArray {
    return this.manufacturingForm.get(
      'modelManufacturingOutgoings'
    ) as FormArray;
  }
  get modelManufacturingInComings(): FormArray {
    return this.manufacturingForm.get(
      'modelManufacturingInComings'
    ) as FormArray;
  }
  addNewOutGoingLine(value?: any): void {
    if (value) {
      this.modelManufacturingOutgoings.push(this.newOutgoingLine(value));
      return;
    }
    this.shouldFocus2 = true;
    this.modelManufacturingOutgoings.push(this.newOutgoingLine());
  }
  addNewInGoingLine(value?: any): void {
    if (value) {
      this.modelManufacturingInComings.push(this.newIncomingLine(value));
      return;
    }
    this.shouldFocus2 = true;
    this.modelManufacturingInComings.push(this.newIncomingLine());
  }
  newOutgoingLine(value?: any) {
    let itemsOutgoingId, itemsOutgoingName, unitOutgoingId, unitOutgoingName;
    let qtyOutgoing, sellingGrowlerOutgoing, costOutgoing, totalCostOutgoing;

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
    this.modelManufacturingOutgoings.removeAt(i);
  }
  removeLine2(i: number): void {
    this.modelManufacturingInComings.removeAt(i);
  }

  // checkHasEmptyLine(): boolean {
  //   return this.modelManufacturingOutgoings.controls.some(
  //     (control) => !control.value['treasureType']
  //   );
  // }

  submit(): void {
    var formValue = this.manufacturingForm.value;
    this.loadingService.start();
    if(this.productModel){
      firstValueFrom(
        this.dataService
          .put(`${apiUrl}/XtraAndPos_Manufactoring/UpdateModelManufactoringService?id=${this.productModel[0].Id}`, formValue)
          .pipe(
            tap((res) => {
              if (res.IsSuccess) {
                this.loadingService.stop();
                this.toast.show(res.Message, {
                  classname: Toast.success,
                });
                this.router.navigateByUrl('/manufactoring/model/list');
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
          .post(`${manufactoringApi}/CreateModelManufactoringService`, formValue)
          .pipe(
            tap((res) => {
              if (res.IsSuccess) {
                this.loadingService.stop();
                this.toast.show(res.Message, {
                  classname: Toast.success,
                });
                this.router.navigateByUrl('/manufactoring/model/list');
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
