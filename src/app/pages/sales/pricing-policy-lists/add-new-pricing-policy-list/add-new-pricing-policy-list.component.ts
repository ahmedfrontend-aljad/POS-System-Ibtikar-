import {
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  inject,
} from '@angular/core';
import {
  FormArray,
  FormBuilder,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import {
  apiUrl,
  generalLookupsApi,
  pricePolicyListApi,
} from '@constants/api.constant';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { TableService } from '@services/table.service';
import { ToastService } from '@services/toast-service';
import { NgxSpinnerService } from 'ngx-spinner';
import {
  Subscription,
  debounceTime,
  distinctUntilChanged,
  firstValueFrom,
  map,
  tap,
} from 'rxjs';
import * as XLSX from 'xlsx';
import { Toast } from '@enums/toast.enum';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { CommonModule } from '@angular/common';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { MultiSelectModule } from 'primeng/multiselect';
import { IPagination } from '@models/IPagination.model';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { NgbModal, NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { ColumnValuePipe } from '@pipes/column-value.pipe';
import { AppArrowFocusDirective } from '@directives/app-arrow-focus.directive';
import { FileUploadComponent } from '@components/file-upload/file-upload.component';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { PaginatorModule } from 'primeng/paginator';
import { PAGE_SIZE } from '@constants/general.constant';
import { EbtikarFilterDropdownComponent } from '@components/ebtikar-filter-dropdown/ebtikar-filter-dropdown.component';
import { LoadingService } from '@services/loading.service';

@Component({
  standalone: true,
  imports: [
    RouterModule,
    InlineSVGModule,
    CommonModule,
    TranslateModule,
    ReactiveFormsModule,
    FormsModule,
    TableModule,
    ButtonModule,
    MultiSelectModule,
    NgbPaginationModule,
    EbtikarSelectComponent,
    EbtikarInputComponent,
    SubmitButtonComponent,
    FileUploadComponent,
    FormatValuePipe,
    ColumnValuePipe,
    AppArrowFocusDirective,
    PaginatorModule,
    EbtikarFilterDropdownComponent,
  ],
  selector: 'app-add-new-pricing-policy-list',
  templateUrl: './add-new-pricing-policy-list.component.html',
})
export class AddNewPricingPolicyListComponent implements OnInit, OnDestroy {
  pricingListInit: any;
  pricingList: any;
  customItems: any[] = [];
  updatedRows: any[] = [];
  changedColumns: any;
  allColumns: any[] = [];
  invoiceLineKeys: any[];
  pagination: IPagination;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  pricingListForm: FormGroup;
  searchControl = new FormControl();
  priceSearchControl = new FormControl();
  pageNo = 1;
  pageSize = PAGE_SIZE;
  uploadedItemsFromExcel: any[] = [];
  defaultStorage = 'pricingPolicyLists-default-selected';
  tableStorage = 'pricingPolicyLists-table';
  itemsApi = `${generalLookupsApi}/GetItemUnitByTrim`;
  defaultSelected: any[] = [
    { field: 'ParCode', header: 'ParCode' },
    { field: 'ItemCode', header: 'ProductCode' },
    { field: 'ItemUniteId', header: 'ItemUniteId' },
    { field: 'Price', header: 'Price' },
    { field: 'PriceMax', header: 'PriceMax' },
    { field: 'PriceMin', header: 'PriceMin' },
    { field: 'CommissionPercentage', header: 'CommissionPercentage' },
    { field: 'CommissionValue', header: 'CommissionValue' },
  ];

  router = inject(Router);
  fb = inject(FormBuilder);
  toast = inject(ToastService);
  route = inject(ActivatedRoute);
  elementRef = inject(ElementRef);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  loadingService = inject(LoadingService);
  tableService = inject(TableService);
  translate = inject(TranslateService);
  modal = inject(NgbModal);

  async ngOnInit() {
    this.getPriceListInit();
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res?.pricingPolicyList),
        tap((res: any) => {
          if (res?.IsSuccess) {
            this.setData(res.Obj);
          }
        })
      )
    );
    this.subs.push(
      this.searchControl.valueChanges
        .pipe(
          distinctUntilChanged(),
          debounceTime(500),
          tap(() => {
            this.pagination.PageNumber = 1;
            this.getPaginatedItems();
          })
        )
        .subscribe()
    );
    this.initForm();
    await this.InitTable();
  }

  applyPriceFilter(): void {
    this.getPaginatedItems();
  }

  resetPriceFilter(): void {
    this.priceSearchControl.reset();
    this.getPaginatedItems();
  }

  getPriceListInit(): void {
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPos_PricePolicyList/PriceListInit`)
        .pipe(
          tap(async (res) => {
            if (res?.IsSuccess) {
              this.pricingListInit = res?.Obj;
              this.pricingListInit?.Branches?.forEach((el: any) => {
                el['selectAllGroup'] = 'selectAllGroup';
                el['selected'] = false;
              });
              this.pricingListInit?.itemgroup?.forEach((el: any) => {
                el['selectAllGroup'] = 'selectAllGroup';
                el['selected'] = false;
              });
              this.invoiceLineKeys = res?.Obj?.Detailcolumns;
              await this.InitTable();
            }
          })
        )
    );
  }

  initForm(): void {
    let pricePolicyId;
    let branches;
    let priceListItemsgroups: any = [];
    let fromExcel = false;

    this.pricingListForm = this.fb.group({
      pricePolicyId: [pricePolicyId, [Validators.required]],
      priceListItemsgroups: [priceListItemsgroups],
      branches: [branches, [Validators.required]],
      fromExcel: [fromExcel],
      priceListDetail: this.fb.array([this.newLine()]),
    });
    if (this.pricingList) {
      this.pricingList.Branches = this.pricingList?.Branches.map(
        (el: any) => (el = el.BranchId)
      );
      this.pricingList.PriceListItemsgroups =
        this.pricingList?.PriceListItemsgroups.map(
          (el: any) => (el = el.ItemgroupId)
        );
      if (this.pricingList.pagedResult?.length) {
        this.fillLinesFromApi();
      }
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

  get linesArray(): FormArray {
    return this.pricingListForm.get('priceListDetail')! as FormArray;
  }

  addNewLine(value?: any): void {
    if (value) {
      this.linesArray.push(this.newLine(value));
      return;
    }
    this.linesArray.push(this.newLine());
  }

  newLine(value?: any): FormGroup {
    let id = 0;
    let priceListId;
    let parCode;
    let itemCode;
    let itemUniteId;
    let price = 0;
    let priceMin = 0;
    let priceMax = 0;
    let commissionValue = 0;
    let commissionPercentage = 0;
    let nameAr;
    let groupId;
    let groupName;
    if (value) {
      id = value?.Id || 0;
      parCode = value?.ParCode;
      itemCode = value?.ItemCode;
      itemUniteId = value?.ItemUniteId;
      nameAr = value?.NameAr;
      price = value?.Price;
      priceMin = value?.PriceMin || 0;
      priceMax = value?.PriceMax || 0;
      commissionValue = value?.CommissionValue || 0;
      commissionPercentage = value?.CommissionPercentage || 0;
      groupId = value?.GroupId;
      groupName = value?.GroupName;
    }
    return this.fb.group({
      id: [id],
      priceListId: [priceListId],
      itemUniteId: [itemUniteId],
      nameAr: [nameAr],
      parCode: [parCode],
      itemCode: [itemCode],
      price: [price],
      priceMin: [priceMin],
      priceMax: [priceMax],
      commissionValue: [commissionValue],
      commissionPercentage: [commissionPercentage],
      groupName: [groupName],
      groupId: [groupId],
    });
  }

  remove(i: number, line?: any): void {
    if (!this.pricingList) {
      this.linesArray.removeAt(i);
      return;
    }
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteItem',
      description: `areYouSureToDelete`,
      name: this.translate.instant(`itemPermanently`),
    };
    modalRef.result.then((res) => {
      if (res) {
        this.loadingService.start();
        firstValueFrom(
          this.dataService
            .delete(
              `${apiUrl}/XtraAndPos_PricePolicyList/RemoveItemFromPriceList`,
              {
                params: { PriceListId: this.pricingList.Id, id: line.value.id },
              }
            )
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.loadingService.stop();
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getPaginatedItems();
                }
              })
            )
        );
      }
    });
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
      let exactColumns = [
        'الباركود *',
        'كود مجموعة الصنف',
        'كود الصنف',
        'السعر',
        'اقصى سعر',
        'اقل سعر',
        'نسبة العمولة',
        'قيمة العمولة',
      ];
      let isValidExcel = headers.every((el: any) => exactColumns.includes(el));
      if (!isValidExcel) {
        this.toast.show('invalidFile', {
          classname: Toast.error,
        });
        return;
      }
      this.linesArray.clear();
      fileData = fileData.map((row: any) => {
        return {
          ParCode: row['الباركود *'] ? `${row['الباركود *']}` : null,
          ItemCode: row['كود الصنف'] ? `${row['كود الصنف']}` : null,
          Price: row['السعر'] || 0,
          PriceMin: row['اقل سعر'] || 0,
          PriceMax: row['اقصى سعر'] || 0,
          CommissionValue: row['قيمة العمولة'] || 0,
          CommissionPercentage: row['نسبة العمولة'] || 0,
          GroupId: row['كود مجموعة الصنف'] ? row['كود مجموعة الصنف'] : null,
        };
      });
      this.uploadItems(
        fileData.map((row) => {
          return { barcode: row.ParCode, price: row.Price };
        })
      );
    };
    reader.readAsArrayBuffer(file);
  }

  uploadItems(list: any): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .post(`${apiUrl}/XtraAndPos_PricePolicyList/GetItemsByBarcode`, list)
        .pipe(
          tap((res: any) => {
            if (res?.IsSuccess) {
              this.uploadedItemsFromExcel = res?.Obj.orderedData;
              this.getItemsFromExcel();
              if (res.Obj?.notExistBarcodes?.length) {
                let failedItems = res?.Obj?.notExistBarcodes.map(
                  (item: any) => {
                    return { 'Failed Items': `Barcode ${item} not exist` };
                  }
                );
                this.helpers.exportToExcel(failedItems, 'Failed Items');
              }
            }
          })
        )
    );
  }

  getItemsFromExcel() {
    this.loadingService.start();
    this.linesArray.clear();
    const start = (this.pageNo - 1) * this.pageSize;
    const end = start + this.pageSize;
    let list = this.uploadedItemsFromExcel.slice(start, end);
    list.forEach((line: any, i: number) => {
      this.customItems[i] = [line.Item];
      let newLine = {
        ParCode: line?.Barcode || null,
        ItemUniteId: line?.ItemId || null,
        Price: line?.ExcelPrice,
        NameAr: line?.NameAr,
      };
      this.addNewLine(newLine);
    });
    this.loadingService.stop();
  }

  page(pageNo: number): void {
    this.pageNo = pageNo;
    if (!this.pricingList) {
      this.getItemsFromExcel();
      return;
    }
    this.getPaginatedItems();
  }

  getPaginatedItems(): void {
    this.loadingService.start();
    let params: any = {
      pageNumber: this.pageNo,
      pageSize: this.pagination.PageSize,
      priceListId: this.pricingList?.Id,
    };
    if (this.searchControl.value) {
      params.searchValue = this.searchControl.value;
    }
    if (this.priceSearchControl.value) {
      params.price = this.priceSearchControl.value;
    }
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPos_PricePolicyList/GetPagedPriceListDetail`, {
          params,
        })
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.setData(res.Obj);
              this.fillLinesFromApi();
            }
          })
        )
    );
  }

  setData(res: any): void {
    this.pricingList = { ...res.PriceList, pagedResult: res.PagedResult };
    this.pagination = {
      PageSize: res.PageSize,
      PageNumber: res.PageNumber,
      TotalCount: res.TotalCount,
    };
  }

  fillLinesFromApi(): void {
    this.linesArray.clear();
    this.pricingList.pagedResult.forEach((line: any, i: number) => {
      this.customItems[i] = [
        {
          Id: line?.ItemUniteId,
          NameAr: line?.NameAr,
          NameEn: line?.NameEn,
        },
      ];
      let newObj = {
        ...line,
        ParCode: line?.ParCode || null,
        ItemCode: line?.ItemCode,
        ItemUniteId: line?.ItemUniteId || null,
      };
      let changedRow = this.updatedRows.find((row) => row.id == line.Id);
      if (changedRow) {
        newObj = {
          ...newObj,
          Price: changedRow?.price,
          PriceMin: changedRow?.priceMin,
          PriceMax: changedRow?.priceMax,
          CommissionValue: changedRow?.commissionValue,
          CommissionPercentage: changedRow?.commissionPercentage,
        };
      }
      this.addNewLine(newObj);
    });
  }

  changedRow(i: number): void {
    if (this.pricingList) {
      let row = this.linesArray.controls[i]?.value!;
      let index = this.updatedRows.findIndex((el) => el.id == row.id);
      if (index < 0) {
        this.updatedRows.push(row);
      } else {
        this.updatedRows[index] = row;
      }
    }
  }

  selectedItemByBarcode(ev: any, i: any) {
    let form = this.linesArray.controls[i];
    if (!ev) {
      this.customItems[i] = [];
      form.patchValue({
        itemUniteId: null,
        itemCode: null,
        price: 0,
        priceMin: 0,
        priceMax: 0,
        commissionValue: 0,
        commissionPercentage: 0,
      });
      return;
    }
    form.patchValue({
      parCode: ev?.Barcode,
      itemCode: ev?.Code || null,
      itemUniteId: ev.Id,
      price: ev?.Price,
      nameAr: ev?.NameAr,
    });
    this.customItems[i] = [ev];
    if (!this.linesArray.value.some((item: any) => !item['itemUniteId'])) {
      this.addNewLine();
    }
    setTimeout(() => {
      this.helpers.focusOnNextRow(i + 1, 'parCode', this.elementRef);
    });
  }

  selectItemByCode(ev: any, i: any) {
    let form = this.linesArray.controls[i];
    if (!ev) {
      this.customItems[i] = [];
      form.patchValue({
        itemUniteId: null,
        itemCode: null,
        price: 0,
        priceMin: 0,
        priceMax: 0,
        commissionValue: 0,
        commissionPercentage: 0,
      });
      return;
    }
    this.customItems[i] = [ev];

    form.patchValue({
      parCode: ev?.Barcode || null,
      itemUniteId: ev.Id,
      price: ev?.Price,
      nameAr: ev?.NameAr,
    });
    if (!this.linesArray.value.some((item: any) => !item['itemUniteId'])) {
      this.addNewLine();
    }
    setTimeout(() => {
      this.helpers.focusOnNextRow(i + 1, 'itemCode', this.elementRef);
    });
  }

  selectedItemByName(ev: any, i: any) {
    let form = this.linesArray.controls[i];
    if (!ev) {
      this.customItems[i] = [];
      form.patchValue({
        parCode: null,
        itemCode: null,
        price: 0,
        priceMin: 0,
        priceMax: 0,
        commissionValue: 0,
        commissionPercentage: 0,
      });
      return;
    }
    form.patchValue({
      parCode: ev.Barcode,
      itemCode: ev?.ItemCode || null,
      itemUniteId: ev?.Id,
      price: ev?.Price,
      nameAr: ev?.NameAr,
    });
    if (!this.linesArray.value.some((item: any) => !item['itemUniteId'])) {
      this.addNewLine();
    }
  }

  getItemsByGroups(): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'confirmYourChanges',
      description: 'itemsWillChange',
    };
    modalRef.componentInstance.deleteConfirmation = false;
    modalRef.result.then((res) => {
      if (res) {
        this.loadingService.start();
        this.linesArray.clear();
        firstValueFrom(
          this.dataService
            .post(
              `${apiUrl}/XtraAndPos_PricePolicyList/GetItemsByGroupAndPriceList?PriceListId=${
                this.pricingList ? this.pricingList.Id : '0'
              }`,
              this.pricingListForm.value.priceListItemsgroups
            )
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.loadingService.stop();
                  if (!this.pricingList) {
                    res.Obj?.forEach((item: any, i: number) => {
                      this.customItems[i] = [
                        {
                          Id: item?.Id,
                          NameAr: item?.NameAr,
                          NameEn: item?.NameEn,
                        },
                      ];
                      let line = {
                        ParCode: item?.Barcode || null,
                        ItemUniteId: item?.Id || null,
                        NameAr: item?.NameAr,
                        Price: item?.Price,
                        GroupId: item?.ItemGroupId,
                        PriceMin: 0,
                        PriceMax: 0,
                        CommissionValue: 0,
                        CommissionPercentage: 0,
                      };
                      this.addNewLine(line);
                    });
                    this.addNewLine();
                  }
                  if (this.pricingList) {
                    this.getPaginatedItems();
                  }
                }
              })
            )
        );
      }
    });
  }

  export(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .get(
          `${apiUrl}/XtraAndPos_PricePolicyList/ExportPriceListDetailToExcel?pricelistid=${this.pricingList.Id}`
        )
        .pipe(
          tap((res) => {
            if (res.IsSuccess) {
              this.loadingService.stop();
              let exportedData = res?.Obj?.list?.map((obj: any) => {
                let newObj: any = {
                  ParCode: obj.ParCode,
                  ItemCode: obj.ItemCode,
                  ItemUniteId: obj.NameAr,
                  Price: obj.Price,
                  PriceMax: obj.PriceMax,
                  PriceMin: obj.PriceMin,
                  CommissionPercentage: obj.CommissionPercentage,
                  CommissionValue: obj.CommissionValue,
                };
                return this.helpers.translateObjectKeys(newObj);
              });
              this.helpers.exportToExcel(exportedData, 'اصناف قايمة التسعير');
            }
          })
        )
    );
  }

  submit(): void {
    let formValue = {
      ...this.pricingListForm.value,
      priceListDetail: this.linesArray.value.filter(
        (item: any) => item['itemUniteId']
      ),
    };
    if (formValue?.branches?.length) {
      formValue.branches = formValue.branches.map((id: any) => ({
        branchId: id,
      }));
    }
    if (formValue?.priceListItemsgroups?.length) {
      formValue.priceListItemsgroups = formValue.priceListItemsgroups.map(
        (id: any) => ({
          itemgroupId: id,
        })
      );
    }
    if (this.uploadedItemsFromExcel?.length) {
      formValue = {
        ...formValue,
        priceListDetail: this.uploadedItemsFromExcel.map((line) => {
          return {
            parCode: line?.Barcode,
            itemUniteId: line?.Id,
            price: line?.ExcelPrice,
            nameAr: line?.NameAr,
            groupId: line?.ItemGroupId,
          };
        }),
      };
    }

    formValue.priceListDetail.forEach((field: any) => {
      field.priceListId = this.pricingListForm.value.pricePolicyId;
    });
    if (!formValue.priceListDetail.length) {
      this.toast.show('addAtLeastOneItem', { classname: Toast.error });
      return;
    }
    this.loadingService.start();
    if (this.pricingList) {
      firstValueFrom(
        this.dataService
          .post(`${pricePolicyListApi}/UpdatePriceListDetail`, this.updatedRows)
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.router.navigateByUrl('/pricing-policy-lists');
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
      this.dataService.post(`${pricePolicyListApi}/Create`, formValue).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.loadingService.stop();
            this.router.navigateByUrl('/pricing-policy-lists');
            this.toast.show(Toast.added, {
              classname: Toast.success,
            });
          }
        })
      )
    );
  }

  ngOnDestroy(): void {
    this.subs.forEach((el) => el.unsubscribe());
  }
}
