import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { apiUrl, generalLookupsApi } from '@constants/api.constant';
import { IPagination } from '@models/IPagination.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { TableService } from '@services/table.service';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { TableModule } from 'primeng/table';
import { Subscription, firstValueFrom, tap } from 'rxjs';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { FormatValuePipe } from '@pipes/format-value.pipe';

@Component({
  standalone: true,
  imports: [
    TranslateModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    TableModule,
    ButtonModule,
    CommonModule,
    MultiSelectModule,
    FormsModule,
    FormatValuePipe,
  ],
  selector: 'app-warehouse-inventory',
  templateUrl: './warehouse-inventory.component.html',
})
export class WarehouseInventoryComponent implements OnInit {
  filters: any;
  branches: any;
  warehouseInventory: any[];
  stores: any[];
  changedColumns: any;
  showClearFilters: any;
  filterForm: FormGroup;
  allColumns: any[] = [];
  pagination: IPagination;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  tableStorage = 'warehouse-inventory-list-table';
  defaultStorage = 'warehouse-inventory-default-selected';
  itemsByTermApi = `${generalLookupsApi}/GetAllItemsByTrim`;
  defaultSelected: any[] = [
    { field: 'ProductName', header: 'NameAr' },
    { field: 'Stores', header: 'balance' },
  ];

  fb = inject(FormBuilder);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  tableService = inject(TableService);
  translate = inject(TranslateService);

  async ngOnInit() {
    this.getStores();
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
      this.warehouseInventory?.length
        ? this.warehouseInventory[0]
        : ['ProductName', 'Stores'],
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

  getStores(): void {
    firstValueFrom(
      this.dataService.get(`${generalLookupsApi}/GetStoresForTransfers`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.stores = res.Obj;
            this.stores.forEach((el: any) => {
              el['selectAllGroup'] = 'selectAllGroup';
              el['selected'] = false;
            });
          }
        })
      )
    );
  }

  initForm(): void {
    let fromDate;
    let toDate;
    let itemID;
    let stores: any;

    let storeId;
    let itemUnitId = 0;
    let weight = 0;
    let modelTypeName;
    let modelName;
    let pricingID = 0;
    let fromExpirationDate;
    let toExpirationDate;
    let searchBy = 1;
    let patchCode;

    this.filterForm = this.fb.group({
      fromDate: [fromDate, [Validators.required]],
      toDate: [toDate, [Validators.required]],
      stores: [stores, [Validators.required]],
      itemID: [itemID, [Validators.required]],

      itemUnitId: [itemUnitId],
      weight: [weight],
      modelTypeName: [modelTypeName],
      modelName: [modelName],
      pricingID: [pricingID],
      fromExpirationDate: [fromExpirationDate],
      toExpirationDate: [toExpirationDate],
      searchBy: [searchBy],
      patchCode: [patchCode],
      storeId: [storeId],
    });
  }

  applyFilter() {
    this.showClearFilters = true;
    this.filters = {
      ...this.filterForm.value,
      toDate: this.helpers.formatDate(this.filterForm.value.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value.fromDate),
    };
    this.getStockInventory();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.warehouseInventory = [];
  }

  getStockInventory(): void {
    firstValueFrom(
      this.dataService
        .post(`${apiUrl}/ExtraAndPOS_StorageTransfer/search`, this.filters)
        .pipe(
          tap(async (res) => {
            if (res?.IsSuccess) {
              this.warehouseInventory = res.Obj;
              await this.InitTable();
            }
          })
        )
    );
  }

  printPdf(): void {
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPosMobileReport/StorageBalanceReport`,
          this.filters
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.helpers.getPdfFromBase64(
                res.Obj.LayoutData,
                res.Obj?.DisplayName
              );
            }
          })
        )
    );
  }
}
