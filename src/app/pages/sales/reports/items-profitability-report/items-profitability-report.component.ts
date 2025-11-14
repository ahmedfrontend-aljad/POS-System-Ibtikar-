import { CommonModule, DatePipe } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { apiUrl, generalLookupsApi } from '@constants/api.constant';
import { Movement_Sources } from '@constants/general.constant';
import { NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { CustomTableService } from '@services/custom-table.service';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { TableModule } from 'primeng/table';
import { firstValueFrom, Subscription, tap } from 'rxjs';

@Component({
  standalone: true,
  imports: [
    FormsModule,
    TableModule,
    ButtonModule,
    CommonModule,
    TranslateModule,
    FormatValuePipe,
    MultiSelectModule,
    ReactiveFormsModule,
    EbtikarSelectComponent,
    EbtikarInputComponent,
    RouterModule,
    NgbPaginationModule,
    InlineSVGModule,
  ],
  providers: [DatePipe],
  selector: 'app-items-profitability-report',
  templateUrl: './items-profitability-report.component.html',
})
export class ItemsProfitabilityReportComponent implements OnInit {
  stores = [];
  itemsInit: any;
  itemsProfitability = [];
  changedColumns: any;
  filterForm: FormGroup;
  allColumns: any[] = [];
  customItems: any[] = [];
  showClearFilters = false;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  filters: any = {};
  pageNo = 1;
  movementSources = Movement_Sources;
  currentBalance = new FormControl(0);
  tableStorage = 'items-profitability-list-table';
  itemsApi = `${generalLookupsApi}/GetItemUnitByTrim`;
  defaultStorage = 'items-profitability-list-default-selected';
  defaultSelected: any[] = [
    { field: 'ProducttName', header: 'item' },
    { field: 'StoreName', header: 'StoreName' },
    { field: 'DocDate', header: 'DocDate' },
    { field: 'Qty', header: 'quantity' },
    { field: 'StockType', header: 'stockType' },
    { field: 'balance', header: 'balance' },
    { field: 'AverageCost', header: 'AverageCost' },
    { field: 'ProfitWA', header: 'profitWa' },
  ];

  fb = inject(FormBuilder);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  translate = inject(TranslateService);
  loadingService = inject(LoadingService);
  tableService = inject(CustomTableService);
  route = inject(ActivatedRoute);
  datePipe = inject(DatePipe);

  async ngOnInit() {
    this.initForm();
    this.pageInit();
    await this.initTable();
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
        this.itemsProfitability[0] ||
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
    let branchId: any;
    let barcode: any;
    let itemUnitId: any;
    let storeId: any;
    let source = [1];
    let itemId: any;
    let fromDate: any;
    let toDate: any;
    this.filterForm = this.fb.group({
      barcode: [barcode],
      branchId: [branchId],
      itemUnitId: [itemUnitId, [Validators.required]],
      storeId: [storeId],
      itemId: [itemId],
      source: [source],
      fromDate: [fromDate],
      toDate: [toDate],
    });
  }

  pageInit(): void {
    firstValueFrom(
      this.dataService
        .get(
          `${apiUrl}/XtraAndPos_StorageReportsNew/GetItemTransactionReportInit`
        )
        .pipe(
          tap(async (res) => {
            if (res?.IsSuccess) {
              this.itemsInit = res.Obj;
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
    this.itemsProfitability = [];
    this.customItems = [];
  }

  applyFilter(): void {
    this.showClearFilters = true;
    this.filters = {
      ...this.filterForm.value,
      toDate: this.helpers.formatDate(this.filterForm.value?.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value?.fromDate),
    };
    this.getitemsProfitability();
  }

  getitemsProfitability(): void {
    this.loadingService.start();
    this.helpers.cleanNullValues(this.filters);
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPos_StorageReportsNew/GetItemTransactionProfitReport`,
          this.filters
        )
        .pipe(
          tap(async (res) => {
            if (res.IsSuccess) {
              this.itemsProfitability = res.Obj.trans;
              this.currentBalance.setValue(res.Obj.Balance);
              this.loadingService.stop();
              await this.initTable();
            }
          })
        )
    );
  }

  page(ev: any) {
    this.pageNo = ev;
  }

  getRoute(docType: number): any {
    return this.movementSources.find((doc) => doc.value == docType)?.route;
  }

  // export(): void {
  //   let data = this.itemsProfitability.map((obj: any) => {
  //     let newObj: any = {
  //       item: obj.ProducttName,
  //       StoreName: obj.StoreName,
  //       DocDate: this.datePipe.transform(obj.DocDate, 'dd/MM/yyyy')!,
  //       DocName: this.getDocTypeName(obj.DocType)
  //         ? this.translate.instant(`${this.getDocTypeName(obj.DocType)}`)
  //         : '',
  //       quantity: obj.Qty,
  //       stockType: obj.StockType,
  //       balance: obj.balance,
  //     };
  //     return this.helpers.translateObjectKeys(newObj);
  //   });
  //   this.helpers.exportToExcel(data, 'تقارير الربحية للأصناف');
  // }
}
