import {
  FormBuilder,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import {
  apiUrl,
  generalLookupsApi,
  treasuryManagementApi,
} from '@constants/api.constant';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { CommonModule } from '@angular/common';
import { DataService } from '@services/data.service';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MultiSelectModule } from 'primeng/multiselect';
import { Subscription, firstValueFrom, tap } from 'rxjs';
import { Component, OnInit, inject } from '@angular/core';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { Movement_Sources, USER_PROFILE } from '@constants/general.constant';
import { NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { CustomTableService } from '@services/custom-table.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { InlineSVGModule } from 'ng-inline-svg-2';

@Component({
  standalone: true,
  imports: [
    TableModule,
    FormsModule,
    CommonModule,
    ButtonModule,
    RouterModule,
    InlineSVGModule,
    TranslateModule,
    FormatValuePipe,
    MultiSelectModule,
    ReactiveFormsModule,
    NgbPaginationModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
  ],
  selector: 'app-units-stock-inventory',
  templateUrl: './units-stock-inventory.component.html',
})
export class UnitsStockInventoryNewComponent implements OnInit {
  router = inject(Router);
  fb = inject(FormBuilder);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  translate = inject(TranslateService);
  loadingService = inject(LoadingService);
  tableService = inject(CustomTableService);

  pageNo = 1;
  stores = [];
  itemsInit: any;
  filters: any = {};
  changedColumns: any;
  filterForm: FormGroup;
  newStockInventory = [];
  allColumns: any[] = [];
  customItems: any[] = [];
  showClearFilters = false;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  units: any[] = [];
  movementSources = Movement_Sources;
  userProfile = USER_PROFILE;
  tableStorage = 'stock-inventory-new-list-table';
  itemsApi = `${generalLookupsApi}/GetItemUnitByTrim`;
  defaultStorage = 'stock-inventory-new-list-default-selected';
  defaultSelected: any[] = [
    {
      field: 'Unit',
      header: this.helpers.getItemFromLocalStorage(this.userProfile)
        ?.BranchSettings?.IsGold
        ? 'caliber'
        : 'unit',
    },
    { field: 'inQty', header: 'inQty' },
    { field: 'outQty', header: 'outQty' },
    { field: 'Balance', header: 'balance' },
  ];

  async ngOnInit() {
    this.initForm();
    this.pageInit();
    this.getUnits();
    await this.initTable();
  }

  getUnits() {
    firstValueFrom(
      this.dataService.get(`${generalLookupsApi}/GetUnits`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.units = res.Obj.units;
            this.units.forEach((el: any) => {
              el['selectAllGroup'] = 'selectAllGroup';
              el['selected'] = false;
            });
          }
        })
      )
    );
  }

  async initTable() {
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
        this.newStockInventory[0] ||
          this.defaultSelected.map((obj) => obj.field),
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
    let branchId;
    let storeId;
    let source;
    let fromDate;
    let toDate;
    let unites;
    this.filterForm = this.fb.group({
      branchId: [branchId],
      storeId: [storeId],
      source: [source],
      fromDate: [fromDate],
      toDate: [toDate],
      unites: [unites],
    });
  }

  pageInit(): void {
    firstValueFrom(
      this.dataService.get(`${treasuryManagementApi}/TransferInit`).pipe(
        tap((res) => {
          if (res?.Success) {
            this.itemsInit = res.Data.Obj;
          }
        })
      )
    );
  }

  selectItem(ev: any): void {
    if (!ev) {
      this.customItems = [];
      return;
    }
    this.customItems = [
      {
        Id: ev.Id,
        NameAr: ev.NameAr,
        NameEn: ev.NameEn,
      },
    ];
    this.filterForm.patchValue({
      barcode: ev?.Barcode,
      itemId: ev?.ItemId,
    });
  }

  changeBranch(ev: any): void {
    if (!ev) return;
    this.stores = this.itemsInit?.stores.filter(
      (el: any) => ev.Id === el.BranchId
    );
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.showClearFilters = false;
    this.newStockInventory = [];
    this.customItems = [];
  }

  applyFilter(): void {
    this.showClearFilters = true;
    this.filters = {
      ...this.filterForm.value,
      toDate: this.helpers.formatDate(this.filterForm.value?.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value?.fromDate),
    };
    this.getItemMovements();
  }

  getItemMovements(): void {
    this.loadingService.start();
    this.helpers.cleanNullValues(this.filters);
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPos_StorageReportsNew/InventoryStoreByUnitReport`,
          this.filters
        )
        .pipe(
          tap(async (res) => {
            if (res.IsSuccess) {
              this.newStockInventory = res.Obj.result.Report?.map(
                (obj: any) => obj.Item
              );
              await this.initTable();
              this.loadingService.stop();
            }
          })
        )
    );
  }

  page(ev: any) {
    this.pageNo = ev;
  }

  export(): void {
    let data = this.newStockInventory.map((obj: any) => {
      let newObj: any = {
        [this.helpers.getItemFromLocalStorage(this.userProfile)?.BranchSettings
          ?.IsGold
          ? 'caliber'
          : 'unit']: obj?.Unit,
        inQty: obj?.inQty,
        outQty: obj?.outQty,
        balance: obj?.Balance,
      };
      return this.helpers.translateObjectKeys(newObj);
    });
    this.helpers.exportToExcel(data, 'تقرير الجرد المخزنى للوحدات');
  }
}
