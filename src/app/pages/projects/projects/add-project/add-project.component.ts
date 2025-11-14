import { Component, ElementRef, OnInit, inject } from '@angular/core';
import {
  FormArray,
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { apiUrl, generalLookupsApi } from '@constants/api.constant';
import { DataService } from '@services/data.service';
import { Subscription, firstValueFrom, map, tap } from 'rxjs';
import { AddNewLocationComponent } from '../add-new-location/add-new-location.component';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { TableService } from '@services/table.service';
import { HelpersService } from '@services/helpers.service';
import { Toast } from '@enums/toast.enum';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { ToastService } from '@services/toast-service';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { CommonModule } from '@angular/common';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { ColumnValuePipe } from '@pipes/column-value.pipe';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { AppArrowFocusDirective } from '@directives/app-arrow-focus.directive';
import { LoadingService } from '@services/loading.service';

@Component({
  standalone: true,
  imports: [
    RouterModule,
    TranslateModule,
    InlineSVGModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    TableModule,
    ButtonModule,
    MultiSelectModule,
    CommonModule,
    FormsModule,
    FormatValuePipe,
    ColumnValuePipe,
    SubmitButtonComponent,
    AppArrowFocusDirective,
  ],
  selector: 'app-add-project',
  templateUrl: './add-project.component.html',
})
export class AddProjectComponent implements OnInit {
  project: any;
  projectInit: any;
  projectForm: FormGroup;
  invoiceLineKeys: any[];
  _selectedColumns: any[] = [];
  allColumns: any[] = [];
  barcodeItems: any[] = [];
  subs: Subscription[] = [];
  changedColumns: any;
  items: any[] = [];
  units: any = [];
  clientsData: any = [];
  selectedLocations: any = [];
  projectLocationsFromApi: any = [];
  isRoundToTwoNumbers: boolean;
  customPaymentCodes: any = [];
  customReservationCodes: any = [];
  customProjectCostCodes: any = [];
  customProjectRevenuesCodes: any = [];
  clientsApi = `${generalLookupsApi}/CustomerByTerm`;
  tableStorage = 'projectLines-table';
  defaultStorage = 'projectLines-default-selected';
  itemsByBarcodeApi = `${generalLookupsApi}/GetItemByBarcode`;
  itemsByTermApi = `${generalLookupsApi}/GetAllItemsByTrim`;
  accountsApi = `${generalLookupsApi}/GetAccountsByTrim`;
  defaultSelected: any[] = [
    { field: 'No', header: 'No' },
    { field: 'ProductBarcode', header: 'Barcode' },
    { field: 'ItemID', header: 'item' },
    { field: 'unitId', header: 'unit' },
    { field: 'Qty', header: 'quantity' },
    { field: 'price', header: 'price' },
    { field: 'Totalprice', header: 'TotalPrice' },
    { field: 'material', header: 'notes' },
  ];

  dataService = inject(DataService);
  fb = inject(FormBuilder);
  translate = inject(TranslateService);
  offcanvasService = inject(NgbOffcanvas);
  tableService = inject(TableService);
  helpers = inject(HelpersService);
  elementRef = inject(ElementRef);
  loadingService = inject(LoadingService);
  router = inject(Router);
  route = inject(ActivatedRoute);
  toast = inject(ToastService);

  async ngOnInit() {
    this.getProjectInit();
    this.isRoundToTwoNumbers = this.helpers.salesSettings()?.RoundToTwoNumbers;
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res?.project),
        tap((res) => {
          if (res?.IsSuccess) {
            this.project = res.Obj;
            this.projectLocationsFromApi = this.project.ProjectLocation.map(
              (el: any) => el.locationId
            );
            this.customPaymentCodes = [
              {
                AccCode: this.project.accPaymentCode,
                NameAr: this.project.accPaymentName,
                NameEn: this.project.accPaymentName,
              },
            ];
            this.customReservationCodes = [
              {
                AccCode: this.project.accReservationCode,
                NameAr: this.project.accReservationName,
                NameEn: this.project.accReservationName,
              },
            ];
            this.customProjectCostCodes = [
              {
                AccCode: this.project.accProjectCostCode,
                NameAr: this.project.accProjectCostName,
                NameEn: this.project.accProjectCostName,
              },
            ];
            this.customProjectRevenuesCodes = [
              {
                AccCode: this.project.accProjectRevenuesCode,
                NameAr: this.project.accProjectRevenuesName,
                NameEn: this.project.accProjectRevenuesName,
              },
            ];
            this.clientsData = [
              {
                Id: this.project.clientId,
                NameAr: this.project.clientName,
                NameEn: this.project.clientName,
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

  initForm(): void {
    let id = 0;
    let nameAr;
    let notes;
    let docNo = 0;
    let cartNo = 0;
    let docDate = new Date();
    let startDate = new Date();
    let endDate = new Date();
    let clientId;
    let clientName;
    let contractNo;
    let contractValue;
    let paymentPercentage;
    let reservationsRate;
    let accPaymentCode;
    let accPaymentName;
    let accReservationCode;
    let accReservationName;
    let accProjectCostCode;
    let accProjectCostName;
    let accProjectRevenuesCode;
    let accProjectRevenuesName;
    let projectLocation;

    if (this.project) {
      id = this.project.Id;
      nameAr = this.project.NameAr;
      notes = this.project.Notes;
      docNo = this.project.docNo;
      cartNo = this.project.cartNo;
      docDate = new Date(this.project.docDate);
      startDate = new Date(this.project.startDate);
      endDate = new Date(this.project.endDate);
      contractNo = this.project.contractNo;
      contractValue = this.project.contractValue;
      paymentPercentage = this.project.paymentPercentage;
      reservationsRate = this.project.reservationsRate;
      accPaymentName = this.project.accPaymentName;
      accPaymentCode = this.project.accPaymentCode || null;
      accReservationName = this.project.accReservationName;
      accReservationCode = this.project.accReservationCode || null;
      accProjectCostName = this.project.accProjectCostName;
      accProjectCostCode = this.project.accProjectCostCode || null;
      accProjectRevenuesName = this.project.accProjectRevenuesName;
      accProjectRevenuesCode = this.project.accProjectRevenuesCode || null;
      clientId = this.project.clientId || null;
      clientName = this.project.clientName;
    }

    this.projectForm = this.fb.group({
      id: [id],
      nameAr: [nameAr, [Validators.required]],
      notes: [notes],
      docNo: [docNo],
      cartNo: [cartNo],
      docDate: [docDate],
      startDate: [startDate],
      endDate: [endDate],
      clientId: [clientId, [Validators.required]],
      clientName: [clientName],
      contractNo: [contractNo],
      contractValue: [contractValue, [Validators.required]],
      paymentPercentage: [paymentPercentage, [Validators.required]],
      reservationsRate: [reservationsRate, [Validators.required]],
      accPaymentCode: [accPaymentCode],
      accPaymentName: [accPaymentName],
      accReservationCode: [accReservationCode],
      accReservationName: [accReservationName],
      accProjectCostCode: [accProjectCostCode],
      accProjectCostName: [accProjectCostName],
      accProjectRevenuesCode: [accProjectRevenuesCode],
      accProjectRevenuesName: [accProjectRevenuesName],
      projectLocation: [projectLocation],
      projectDetails: this.fb.array([this.newLine()]),
    });

    if (this.project?.ProjectDetails?.length) {
      this.linesArray.clear();
      this.project?.ProjectDetails.forEach((line: any, i: number) => {
        this.barcodeItems[i] = [{ Barcode: line.ProductBarcode }];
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

  getProjectInit(): void {
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPos_ProjectsService/ProjectInit`)
        .pipe(
          tap(async (res) => {
            if (res?.IsSuccess) {
              this.projectInit = res.Obj;
              this.projectInit.locations = this.projectInit?.locations.map(
                (el: any) => ({
                  ...el,
                  selectAllGroup: 'selectAllGroup',
                  selected: false,
                })
              );
              this.invoiceLineKeys = [...res.Obj.DetailsColumns];
              await this.InitTable();
              if (!this.project) {
                this.projectForm.patchValue({ docNo: res.Obj.docNo });
              }
            }
          })
        )
    );
  }

  get linesArray(): FormArray {
    return this.projectForm.get('projectDetails') as FormArray;
  }

  newLine(value?: any): FormGroup {
    let id;
    let productId;
    let productBarcode;
    let itemID;
    let itemName;
    let unitId;
    let unitName;
    let qty;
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
      price: [price],
      totalprice: [totalprice],
      material: [material],
    });
  }

  selectClient(ev: any): void {
    if (ev) {
      this.projectForm.patchValue({
        clientId: ev?.Id,
        clientName: ev?.NameAr || ev?.NameEn,
      });
    }
  }

  selectLocation(ev: any): void {
    if (ev) {
      this.selectedLocations = ev;
    }
  }

  checkLocations(locations: any[]) {
    let transformedLocations: any[] = [];
    locations?.forEach((el) => {
      let locationInApi = this.project?.ProjectLocation?.find(
        (ele: any) => el == ele?.locationId
      );
      if (locationInApi) {
        transformedLocations.push({
          id: locationInApi.Id,
          locationId: locationInApi.locationId,
          nameAr: locationInApi?.NameAr || locationInApi?.NameEn,
        });
      } else {
        let selectedLocation = this.selectedLocations?.find(
          (ele: any) => el == ele?.Id
        );
        if (selectedLocation) {
          transformedLocations.push({
            id: null,
            locationId: selectedLocation.Id,
            nameAr: selectedLocation?.NameAr || selectedLocation?.NameEn,
          });
        }
      }
    });
    return transformedLocations;
  }

  selectAccPaymentAccount(ev: any): void {
    if (ev) {
      this.projectForm.patchValue({
        accPaymentCode: ev?.AccCode,
        accPaymentName: ev?.NameAr || ev?.NameEn,
      });
    }
  }

  selectAccReservationAccount(ev: any): void {
    if (ev) {
      this.projectForm.patchValue({
        accReservationCode: ev?.AccCode,
        accReservationName: ev?.NameAr || ev?.NameEn,
      });
    }
  }

  selectProjectCostAccount(ev: any): void {
    if (ev) {
      this.projectForm.patchValue({
        accProjectCostCode: ev?.AccCode,
        accProjectCostName: ev?.NameAr || ev?.NameEn,
      });
    }
  }

  selectProjectRevenuesAccount(ev: any): void {
    if (ev) {
      this.projectForm.patchValue({
        accProjectRevenuesCode: ev?.AccCode,
        accProjectRevenuesName: ev?.NameAr || ev?.NameEn,
      });
    }
  }

  addNewLocation(): void {
    const offCanvasRef = this.offcanvasService.open(AddNewLocationComponent, {
      position: this.translate.currentLang == 'ar' ? 'start' : 'end',
      scroll: true,
      panelClass: 'w-100 w-md-75 w-lg-50',
    });
    offCanvasRef.result.then((result) => {
      if (result) {
        this.getProjectInit();
      }
    });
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
    let totalprice;
    if (!this.isRoundToTwoNumbers) {
      totalprice = Math.round(price * qty);
    } else {
      totalprice = Math.round(price * qty * 100) / 100;
    }
    form.patchValue({
      totalprice,
    });
  }

  remove(i: number): void {
    this.linesArray.removeAt(i);
  }

  addNewLine(value?: any): void {
    if (value) {
      this.linesArray.controls.push(this.newLine(value));
      return;
    }
    this.linesArray.push(this.newLine());
  }

  submit() {
    let formValue = {
      ...this.projectForm.value,
      projectDetails: this.linesArray.value.filter(
        (item: any) => item['itemID']
      ),
      docDate: this.helpers.formatDate(this.projectForm.value.docDate),
      startDate: this.helpers.formatDate(this.projectForm.value.startDate),
      endDate: this.helpers.formatDate(this.projectForm.value.endDate),
      contractNo: +this.projectForm.value.contractNo,
      projectLocation: this.checkLocations(
        this.projectForm.value.projectLocation
      ),
    };
    if (!formValue.projectDetails.length) {
      this.toast.show('addAtLeastOneItem', { classname: Toast.error });
      return;
    }

    this.helpers.cleanNullValues(formValue);
    this.loadingService.start();
    if (this.project) {
      firstValueFrom(
        this.dataService
          .put(`${apiUrl}/XtraAndPos_ProjectsService/UpdateProject`, formValue)
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.toast.show(Toast.updated, { classname: Toast.success });
                this.router.navigateByUrl('/projects');
              }
            })
          )
      );
      return;
    }
    firstValueFrom(
      this.dataService
        .post(`${apiUrl}/XtraAndPos_ProjectsService/CreateProject`, formValue)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.toast.show(Toast.added, { classname: Toast.success });
              this.router.navigateByUrl('/projects');
            }
          })
        )
    );
  }
}
