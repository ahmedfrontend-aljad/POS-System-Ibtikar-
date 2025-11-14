import {
  OnInit,
  inject,
  OnDestroy,
  QueryList,
  Component,
  HostListener,
  ViewChildren,
  AfterViewChecked,
} from '@angular/core';
import {
  FormGroup,
  FormArray,
  FormBuilder,
  FormControl,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import {
  apiUrl,
  initGlApi,
  branchesApi,
  generalLookupsApi,
} from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { CommonModule } from '@angular/common';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { MultiSelectModule } from 'primeng/multiselect';
import { USER_PROFILE } from '@constants/general.constant';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { HelpersService } from '@services/helpers.service';
import { ColumnValuePipe } from '@pipes/column-value.pipe';
import { LoadingService } from '@services/loading.service';
import { firstValueFrom, map, Subscription, tap } from 'rxjs';
import { CustomTableService } from '@services/custom-table.service';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';

@Component({
  selector: 'app-add-new-init-gl',
  standalone: true,
  imports: [
    FormsModule,
    TableModule,
    CommonModule,
    RouterModule,
    ButtonModule,
    InlineSVGModule,
    TranslateModule,
    ColumnValuePipe,
    FormatValuePipe,
    MultiSelectModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
    EbtikarSelectComponent,
  ],
  templateUrl: './add-new-initGl.component.html',
})
export class AddNewInitGlComponent
  implements OnInit, AfterViewChecked, OnDestroy
{
  @ViewChildren(EbtikarSelectComponent)
  selects!: QueryList<EbtikarSelectComponent>;
  @ViewChildren(EbtikarInputComponent)
  calendars!: QueryList<EbtikarInputComponent>;
  initGl: any;
  branches: any;
  pageInit: any;
  columnToFocus: number | null = 0;
  changedColumns: any;
  selectedCurrency: any;
  initGlForm: FormGroup;
  invoiceLineKeys: any[];
  allColumns: any[] = [];
  subs: Subscription[] = [];
  userProfile = USER_PROFILE;
  _selectedColumns: any[] = [];
  treasuryTypesData: any[] = [];
  totalDebit = new FormControl(0);
  totalCredit = new FormControl(0);
  tableStorage = 'add-initGl-table';
  defaultStorage = 'initGl-form-default-selected';
  treasuryTypesApi = `${generalLookupsApi}/GetSearchTreasuryTypesServiceTrim`;
  defaultSelected = [
    { field: 'TreasuryType', header: 'treasuryTypes' },
    { field: 'code', header: 'code' },
    { field: 'TreasureTypeName', header: 'TreasureTypeName' },
    { field: 'Credit', header: 'CrAmount' },
    { field: 'Debit', header: 'DrAmount' },
    { field: 'CostCenterId', header: 'costCenter' },
    { field: 'Notes', header: 'notes' },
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

  async ngOnInit() {
    this.getBranches();
    this.getPageInit();
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.initGl),
        tap((res) => {
          if (res?.IsSuccess) {
            this.initGl = res.Obj;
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

  getPageInit(): void {
    firstValueFrom(
      this.dataService
        .get(
          `${apiUrl}/XtraAndPos_TreasuryManagement/TreasuryTransactionInit?trxType=4`
        )
        .pipe(
          map((res) => res.Data),
          tap(async (res) => {
            if (res?.IsSuccess) {
              this.pageInit = res.Obj;
              this.invoiceLineKeys = [
                ...res.Obj.DetailsColumns,
                'TreasuryType',
                'TreasureTypeName',
                'code',
              ];
              await this.InitTable();
              if (!this.initGl) {
                this.initGlForm.patchValue({ docNo: this.pageInit.docNo });
                this.selectedCurrency = this.pageInit.Currencyies.find(
                  (el: any) => el.IsDefault == true
                );
                this.initGlForm.patchValue({
                  currencyId: this.selectedCurrency.Id,
                });
              } else {
                this.selectedCurrency = this.pageInit.Currencyies.find(
                  (el: any) => el.Id == this.initGl.CurrencyId
                );
              }
            }
          })
        )
    );
  }

  getBranches(): void {
    firstValueFrom(
      this.dataService.get(`${branchesApi}/GetAllForDropDown`).pipe(
        tap((res) => {
          this.branches = res;
        })
      )
    );
  }

  initForm(): void {
    let id;
    let docName;
    let docType;
    let docDate = new Date();
    let equivalentPrice = 0;
    let ccenter;
    let branchId;
    let branchName;
    let currencyId;
    let docNoManual;
    let exchangeRate = 1;
    let notes;
    let docNo;
    if (this.initGl) {
      id = this.initGl.Id;
      docName = this.initGl.DocName;
      docType = `${this.initGl.DocType}`;
      docDate = new Date(this.initGl.DocDate);
      ccenter = this.initGl?.CostCenterId || null;
      branchId = this.initGl.BranchId;
      branchName = this.initGl.BranchName;
      currencyId = this.initGl.CurrencyId;
      docNoManual = this.initGl.DocNoManual;
      exchangeRate = this.initGl.ExchangePriceId;
      notes = this.initGl.Notes;
      docNo = this.initGl.DocNo;
      this.totalCredit.setValue(this.initGl.CrAmount);
      this.totalDebit.setValue(this.initGl.DrAmount);
    }
    this.initGlForm = this.fb.group({
      id: [id],
      docName: [docName],
      docType: [docType],
      docDate: [docDate],
      equivalentPrice: [equivalentPrice],
      ccenter: [ccenter],
      branchId: [branchId],
      branchName: [branchName],
      currencyId: [currencyId],
      docNoManual: [docNoManual],
      exchangeRate: [exchangeRate],
      notes: [notes],
      docNo: [docNo],
      glDetail: this.fb.array([this.newLine()]),
    });
    if (this.initGl?.GlDetails?.length) {
      this.linesArray.clear();
      this.fillLinesFromApi();
    }
  }

  fillLinesFromApi(): void {
    this.initGl.GlDetails.forEach((line: any, i: number) => {
      this.addNewLine(line);
      let form = this.linesArray.controls[i];
      if (
        line?.AccTreeId &&
        !line?.ClientId &&
        !line?.MainBank &&
        !line?.TreasuryId &&
        !line?.SupplierId
      ) {
        form.patchValue({
          code: line.AccTreeCode,
          treasureType: line.AccTreeId,
          treasureTypeName:
            this.translate.currentLang === 'ar' ? 'شجرة الحسابات' : 'Acc Tree',
        });
        this.treasuryTypesData[i] = [
          { Id: line.AccTreeId, NameAr: line.AccTreeName },
        ];
      }
      if (line?.ClientId) {
        form.patchValue({
          code: line?.ClientCode,
          treasureType: line?.ClientId,
          treasureTypeName:
            this.translate.currentLang === 'ar' ? 'عملاء' : 'Clients',
        });
        this.treasuryTypesData[i] = [
          { Id: line?.ClientId, NameAr: line?.ClientName },
        ];
      }
      if (line?.SupplierId) {
        form.patchValue({
          code: line?.SupplierCode,
          treasureType: line?.SupplierId,
          treasureTypeName:
            this.translate.currentLang === 'ar' ? 'الموردين' : 'Suppliers',
        });
        this.treasuryTypesData[i] = [
          { Id: line.SupplierId, NameAr: line?.SupplierName },
        ];
      }
      if (line?.TreasuryId) {
        form.patchValue({
          treasureType: line.TreasuryId,
          treasureTypeName:
            this.translate.currentLang === 'ar' ? 'الخزينة' : 'Safe',
        });
        this.treasuryTypesData[i] = [
          { Id: line.TreasuryId, NameAr: line?.TreasuryName },
        ];
      }
      if (line?.MainBank) {
        form.patchValue({
          code: line.BankCode,
          treasureType: line.MainBank,
          treasureTypeName:
            this.translate.currentLang === 'ar' ? 'بنوك' : 'Banks',
        });
        this.treasuryTypesData[i] = [
          { Id: line.MainBank, NameAr: line.BankName },
        ];
      }
    });
  }

  changeCurrency(ev: any): void {
    if (ev?.IsDefault) {
      this.initGlForm.patchValue({ exchangeRate: 1 });
    }
    this.selectedCurrency = ev;
  }

  selectedBranch(ev: any): void {
    this.initGlForm.patchValue({
      branchName: ev?.NameEn
        ? ev?.NameAr + '-' + ev?.NameEn
        : ev?.NameAr || null,
    });
  }

  get linesArray(): FormArray {
    return this.initGlForm.get('glDetail') as FormArray;
  }

  addNewLine(value?: any) {
    if (value) {
      this.linesArray.push(this.newLine(value));
      return;
    }
    this.linesArray.push(this.newLine());
  }

  newLine(value?: any) {
    let treasureType;
    let code;
    let treasureTypeName;
    let accTreeId;
    let accTreeName;
    let accTreeCode;
    let treasuryId;
    let treasuryName;
    let supplierId;
    let supplierCode;
    let supplierName;
    let clientId;
    let clientCode;
    let clientName;
    let mainBank;
    let bankCode;
    let bankName;
    let credit;
    let debit;
    let docName;
    let costCenterId;
    let notes;
    if (value) {
      accTreeId = value.AccTreeId;
      accTreeName = value.AccTreeName;
      accTreeCode = value.AccTreeCode;
      treasuryId = value.TreasuryId || null;
      treasuryName = value.TreasuryName;
      supplierId = value.SupplierId || null;
      supplierCode = value.SupplierCode;
      supplierName = value.SupplierName;
      clientId = value.ClientId || null;
      clientCode = value.ClientCode;
      clientName = value.ClientName;
      mainBank = value?.MainBank ? value?.MainBank : null;
      bankCode = value?.BankCode;
      bankName = value?.BankName;
      credit = value.Credit;
      debit = value.Debit;
      docName = value.DocName;
      costCenterId = value.CostCenterId ? value.CostCenterId : null;
      notes = value.Notes;
    }
    return this.fb.group({
      treasureType: [treasureType],
      code: [code],
      treasureTypeName: [treasureTypeName],
      accTreeId: [accTreeId],
      treasuryName: [treasuryName],
      accTreeName: [accTreeName],
      accTreeCode: [accTreeCode],
      credit: [credit],
      debit: [debit],
      docName: [docName],
      treasuryId: [treasuryId],
      mainBank: [mainBank],
      costCenterId: [costCenterId],
      bankName: [bankName],
      clientId: [clientId],
      clientCode: [clientCode],
      clientName: [clientName],
      bankCode: [bankCode],
      supplierCode: [supplierCode],
      supplierId: [supplierId],
      supplierName: [supplierName],
      notes: [notes],
    });
  }

  remove(i: number): void {
    this.linesArray.removeAt(i);
    this.getTotals();
  }

  selectTreasuryType(ev: any, i: number, ci: number) {
    let form = this.linesArray.controls[i];
    this.resetLine(i);
    if (ev?.IsClient) {
      form.patchValue({
        treasureType: ev?.Id,
        code: ev?.ClientCode,
        clientId: ev?.Id,
        clientName: ev?.NameAr,
        clientCode: ev?.ClientCode,
        treasureTypeName:
          this.translate.currentLang === 'ar' ? 'عملاء' : 'Clients',
      });
    }
    if (ev?.IsBank) {
      form.patchValue({
        treasureType: ev?.Id,
        code: ev?.Code,
        mainBank: ev?.Id,
        bankName: ev?.NameAr,
        bankCode: ev?.Code,
        treasureTypeName:
          this.translate.currentLang === 'ar' ? 'بنوك' : 'Banks',
      });
    }
    if (ev?.IsAcctree) {
      form.patchValue({
        treasureType: ev?.Id,
        code: ev?.AccCode,
        accTreeId: ev?.Id,
        accTreeName: ev?.NameAr,
        accTreeCode: ev?.AccCode,
        treasureTypeName:
          this.translate.currentLang === 'ar' ? 'شجرة الحسابات' : 'Acc Tree',
      });
    }
    if (ev?.IsTreasury) {
      form.patchValue({
        treasureType: ev?.Id,
        treasuryId: ev?.Id,
        treasuryName: ev?.NameAr,
        treasureTypeName:
          this.translate.currentLang === 'ar' ? 'الخزينة' : 'Safe',
      });
    }
    if (ev?.IsSupplier) {
      form.patchValue({
        treasureType: ev?.Id,
        code: ev?.SupplierCode,
        supplierCode: ev?.SupplierCode,
        supplierId: ev?.Id,
        supplierName: ev?.NameAr || ev?.NameEn,
        treasureTypeName:
          this.translate.currentLang === 'ar' ? 'موردين' : 'Suppliers',
      });
    }
    this.addRowIfLast(i, ci);
  }

  addRowIfLast(rowIndex: number, columnIndex: number): void {
    if (rowIndex === this.linesArray.length - 1) {
      this.addNewLine();
      this.columnToFocus = columnIndex;
    }
  }

  resetLine(i: number) {
    let form = this.linesArray.controls[i];
    form.patchValue({
      treasureType: null,
      code: null,
      treasureTypeName: null,
      accTreeId: null,
      accTreeName: null,
      accTreeCode: null,
      treasuryId: null,
      treasuryName: null,
      supplierId: null,
      supplierCode: null,
      supplierName: null,
      clientId: null,
      clientCode: null,
      clientName: null,
      mainBank: null,
      bankCode: null,
      bankName: null,
      docName: null,
      costCenterId: null,
      notes: null,
    });
  }

  getTotals(): void {
    let totalCredit = this.linesArray.controls
      .map((line: any) => +line.value?.credit)
      .reduce((acc, curr) => acc + curr, 0);
    let totalDebit = this.linesArray.controls
      .map((line: any) => +line.value?.debit)
      .reduce((acc, curr) => acc + curr, 0);
    totalDebit = Math.round(totalDebit * 100) / 100;
    totalCredit = Math.round(totalCredit * 100) / 100;
    this.totalDebit.setValue(totalDebit);
    this.totalCredit.setValue(totalCredit);
  }

  checkHasEmptyLine(): boolean {
    return this.linesArray.controls.some(
      (control) => !control.value['treasureType']
    );
  }

  submit(): void {
    if (
      this.totalDebit.value !== this.totalCredit.value ||
      this.totalDebit.value == 0
    ) {
      this.toast.show('unbalancedRestriction', {
        classname: Toast.error,
      });
      return;
    }
    let formValue = {
      ...this.initGlForm.value,
      docDate: this.helpers.formatDate(this.initGlForm.value.docDate),
      glDetail: this.linesArray.value.filter(
        (item: any) => item['treasureType']
      ),
    };
    if (!formValue.glDetail.length) {
      this.toast.show('addAtLeastOneItem', { classname: Toast.error });
      return;
    }
    this.helpers.cleanNullValues(formValue);
    this.loadingService.start();
    if (this.initGl) {
      firstValueFrom(
        this.dataService.put(`${initGlApi}/UpdateInitGl`, formValue).pipe(
          tap((res) => {
            if (res.IsSuccess) {
              this.loadingService.stop();
              this.toast.show(Toast.updated, { classname: Toast.success });
              this.router.navigateByUrl('/initGl');
            }
          })
        )
      );
      return;
    }
    firstValueFrom(
      this.dataService.post(`${initGlApi}/CreateInitGl`, formValue).pipe(
        tap((res) => {
          if (res.IsSuccess) {
            this.loadingService.stop();
            this.toast.show(Toast.added, {
              classname: Toast.success,
            });
            this.router.navigateByUrl('/initGl');
          }
        })
      )
    );
  }

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe());
  }
}
