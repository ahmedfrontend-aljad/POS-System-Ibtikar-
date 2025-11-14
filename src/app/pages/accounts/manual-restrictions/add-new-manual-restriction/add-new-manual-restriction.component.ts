import {
  FormArray,
  FormGroup,
  Validators,
  FormBuilder,
  FormControl,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import {
  inject,
  OnInit,
  Component,
  QueryList,
  ElementRef,
  HostListener,
  ViewChildren,
  AfterViewChecked,
} from '@angular/core';
import {
  apiUrl,
  branchesApi,
  generalLookupsApi,
  treasuryManagementApi,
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
import { Subscription, firstValueFrom, map, tap } from 'rxjs';
import { CustomTableService } from '@services/custom-table.service';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { AppArrowFocusDirective } from '@directives/app-arrow-focus.directive';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { GlDetailsComponent } from '../gl-details/gl-details.component';
import { NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';

@Component({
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
    ColumnValuePipe,
    MultiSelectModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
    EbtikarSelectComponent,
    AppArrowFocusDirective,
  ],
  selector: 'app-add-new-manual-restriction',
  templateUrl: './add-new-manual-restriction.component.html',
})
export class AddNewManualRestrictionComponent
  implements OnInit, AfterViewChecked
{
  @ViewChildren('treasureType')
  selects: QueryList<EbtikarSelectComponent>;
  pageInit: any;
  changedColumns: any;
  customGl: any[];
  branches: any;
  shouldFocus = false;
  selectedCurrency: any;
  invoiceLineKeys: any[];
  manualRestriction: any;
  allColumns: any[] = [];
  userProfile = USER_PROFILE;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  treasuryTypesData: any[] = [];
  totalDebit = new FormControl(0);
  totalCredit = new FormControl(0);
  glControl = new FormControl();
  manualRestrictionForm: FormGroup;
  glApi = `${generalLookupsApi}/GetPagedGlTrim`;
  tableStorage = 'manual-restriction-form-table';
  defaultStorage = 'manual-restriction-form-default-selected';
  treasuryTypesApi = `${generalLookupsApi}/GetSearchTreasuryTypesServiceTrim`;
  defaultSelected = [
    { field: 'TreasuryType', header: 'treasuryTypes' },
    { field: 'code', header: 'code' },
    { field: 'TreasureTypeName', header: 'TreasureTypeName' },
    { field: 'Credit', header: 'CrAmount' },
    { field: 'Debit', header: 'DrAmount' },
    { field: 'isVatchecked', header: 'includeVat' },
    { field: 'vatVal', header: 'vatValue' },
    { field: 'isVatcheckedNotes', header: 'vatNotes' },
    { field: 'CostCenterId', header: 'costCenter' },
    { field: 'Notes', header: 'notes' },
  ];

  router = inject(Router);
  fb = inject(FormBuilder);
  toast = inject(ToastService);
  route = inject(ActivatedRoute);
  elementRef = inject(ElementRef);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  translate = inject(TranslateService);
  loadingService = inject(LoadingService);
  tableService = inject(CustomTableService);
  offcanvasService = inject(NgbOffcanvas);

  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent) {
    if (event.key === 'ArrowDown') {
      if (!this.checkHasEmptyLine()) {
        this.addNewLine();
      }
    }
  }

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.manualRestriction),
        tap((res) => {
          if (res?.IsSuccess) {
            this.manualRestriction = res.Obj.Treasury;
            this.initForm();
            return;
          }
          this.initForm();
        })
      )
    );
    this.getTreasuryTransactionInit();
    this.getBranches();
    await this.InitTable();
  }

  ngAfterViewChecked(): void {
    if (this.shouldFocus) {
      setTimeout(() => {
        this.selects.last.ngSelect.focus();
        this.shouldFocus = false;
      }, 0);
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

  getBranches(): void {
    firstValueFrom(
      this.dataService.get(`${branchesApi}/GetAllForDropDown`).pipe(
        tap((res) => {
          this.branches = res;
        })
      )
    );
  }

  get linesArray(): FormArray {
    return this.manualRestrictionForm.get('glDetail') as FormArray;
  }

  addNewLine(value?: any) {
    if (value) {
      this.linesArray.push(this.newLine(value));
      return;
    }
    this.shouldFocus = true;
    this.linesArray.push(this.newLine());
  }

  removeLine(i: number): void {
    this.linesArray.removeAt(i);
    this.getTotals();
  }

  initForm(): void {
    let id;
    let docName = 'قيد يدوي';
    let ccenter;
    let branchId;
    let docType;
    let docDate = new Date();
    let branchName;
    let currencyId;
    let docNo;
    let docNoManual;
    let exchangeRate = 1;
    let notes;
    let equivalentPrice = 0;
    let totalAmount = 0;
    let totalVat = 0;
    let totalAfterVat = 0;
    if (this.manualRestriction) {
      id = this.manualRestriction.Id;
      docName = this.manualRestriction.DocName;
      docDate = new Date(this.manualRestriction.DocDate);
      ccenter = this.manualRestriction?.CostCenterId || null;
      currencyId = this.manualRestriction.CurrencyId;
      docNoManual = this.manualRestriction.DocNoManual;
      exchangeRate = this.manualRestriction.ExchangePriceId;
      notes = this.manualRestriction.Notes;
      branchId = this.manualRestriction.BranchId;
      branchName = this.manualRestriction.BranchName;
      docNo = this.manualRestriction.DocNo;
      totalAmount = this.manualRestriction.TotalAmount;
      totalVat = this.manualRestriction.TotalVat;
      equivalentPrice = this.manualRestriction.EquivalentPrice;
      totalAfterVat = this.manualRestriction.TotalAfterVat;
      this.totalCredit.setValue(this.manualRestriction.CrAmount);
      this.totalDebit.setValue(this.manualRestriction.DrAmount);
    }
    this.manualRestrictionForm = this.fb.group({
      id: [id],
      docName: [docName],
      docType: [docType],
      docDate: [docDate],
      equivalentPrice: [equivalentPrice],
      ccenter: [ccenter],
      currencyId: [currencyId],
      docNo: [docNo],
      docNoManual: [docNoManual],
      exchangeRate: [exchangeRate],
      notes: [notes],
      branchId: [branchId, [Validators.required]],
      branchName: [branchName],
      totalAmount: [totalAmount],
      totalVat: [totalVat],
      totalAfterVat: [totalAfterVat],
      glDetail: this.fb.array([this.newLine()]),
    });
    if (this.manualRestriction?.GlDetails?.length) {
      this.fillLineFromDetails(this.manualRestriction.GlDetails);
    }
  }

  getTreasuryTransactionInit(): void {
    firstValueFrom(
      this.dataService
        .get(`${treasuryManagementApi}/TreasuryTransactionInit?trxType=3`)
        .pipe(
          map((res) => res.Data),
          tap(async (res) => {
            if (res?.IsSuccess) {
              this.pageInit = res.Obj;
              this.invoiceLineKeys = [
                ...this.pageInit?.DetailsColumns,
                'TreasuryType',
                'TreasureTypeName',
                'code',
              ];
              await this.InitTable();
              if (!this.manualRestriction) {
                this.selectedCurrency = this.pageInit.Currencyies.find(
                  (el: any) => el.IsDefault == true
                );
                this.manualRestrictionForm.patchValue({
                  currencyId: this.selectedCurrency.Id,
                  docNo: res.Obj.docNo,
                });
              } else {
                this.selectedCurrency = this.pageInit.Currencyies.find(
                  (el: any) => el.Id == this.manualRestriction.CurrencyId
                );
              }
            }
          })
        )
    );
  }

  changeCurrency(ev: any): void {
    if (ev?.IsDefault) {
      this.manualRestrictionForm.patchValue({ exchangeRate: 1 });
    }
    this.selectedCurrency = ev;
  }

  selectedBranch(ev: any): void {
    this.manualRestrictionForm.patchValue({
      branchName: ev?.NameAr || ev?.NameEn || null,
    });
  }

  newLine(value?: any): FormGroup {
    let code;
    let accTreeId;
    let treasuryName;
    let accTreeName;
    let accTreeCode;
    let credit = 0;
    let debit = 0;
    let docName = 'قيد يدوي';
    let treasuryId;
    let mainBank;
    let bankName;
    let bankCode;
    let costCenterId;
    let clientId;
    let clientName;
    let clientCode;
    let notes;
    let treasureType;
    let treasureTypeName;
    let supplierId;
    let supplierName;
    let supplierCode;
    let isVatchecked = false;
    let isVatcheckedNotes;
    let vatVal = 0;
    if (value) {
      credit = value?.Credit;
      debit = value?.Debit;
      docName = value?.DocName;
      costCenterId = value?.CostCenterId || null;
      accTreeId = value?.AccTreeId || null;
      accTreeName = value?.AccTreeName;
      accTreeCode = value?.AccTreeCode || null;
      clientCode = value?.ClientCode || null;
      clientId = value?.ClientId || null;
      clientName = value?.ClientName;
      mainBank = value?.MainBank || null;
      bankName = value?.BankName;
      bankCode = value?.BankCode || null;
      treasuryName = value?.TreasuryName;
      treasuryId = value?.TreasuryId || null;
      supplierCode = value?.SupplierCode || null;
      supplierName = value?.SupplierName;
      supplierId = value?.SupplierId || null;
      notes = value?.Notes;
      isVatchecked = value?.IsVatchecked;
      isVatcheckedNotes = value?.IsVatcheckedNotes;
      vatVal = value?.vatVal;
    }
    return this.fb.group({
      code: [code],
      accTreeId: [accTreeId],
      accTreeName: [accTreeName],
      accTreeCode: [accTreeCode],
      credit: [credit],
      debit: [debit],
      docName: [docName],
      clientId: [clientId],
      clientName: [clientName],
      clientCode: [clientCode],
      notes: [notes],
      costCenterId: [costCenterId],
      mainBank: [mainBank],
      bankName: [bankName],
      bankCode: [bankCode],
      treasuryId: [treasuryId],
      treasuryName: [treasuryName],
      treasureType: [treasureType],
      treasureTypeName: [treasureTypeName],
      supplierId: [supplierId],
      supplierName: [supplierName],
      supplierCode: [supplierCode],
      isVatchecked: [isVatchecked],
      isVatcheckedNotes: [isVatcheckedNotes],
      vatVal: [vatVal],
    });
  }

  getTotalVat(): number {
    return this.linesArray.controls
      .map((line: any) => +line.value?.vatVal)
      .reduce((acc, curr) => acc + curr, 0);
  }

  getEquivalentPrice(): number {
    return this.linesArray.controls
      .map((line: any) => +line.value?.debit + +line.value?.credit)
      .reduce((acc, curr) => acc + curr, 0);
  }

  runCalculations(i: number): void {
    let form = this.linesArray.controls[i];
    let isVatchecked = form.get('isVatchecked')!.value;
    let vatVal = form.get('vatVal')!.value;
    let amount = form.get('debit')!.value || form.get('credit')!.value;
    let netAmount = Math.round((amount / 1.15) * 100) / 100;

    vatVal = isVatchecked ? Math.round((amount - netAmount) * 100) / 100 : 0;
    form.patchValue({ vatVal });
    this.manualRestrictionForm.patchValue({
      equivalentPrice: this.getEquivalentPrice(),
      totalAfterVat: this.getEquivalentPrice(),
      totalAmount: this.getEquivalentPrice() - this.getTotalVat(),
      totalVat: this.getTotalVat(),
    });
  }

  selectTreasuryType(ev: any, i: number): void {
    let form = this.linesArray.controls[i];
    this.resetForm(i);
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
    if (!this.checkHasEmptyLine()) {
      this.addNewLine();
    }
  }

  checkHasEmptyLine(): boolean {
    return this.linesArray.controls.some(
      (control) => !control.value['treasureType']
    );
  }

  resetForm(i: number): void {
    let form = this.linesArray.controls[i];
    form.patchValue({
      treasureType: null,
      code: null,
      treasureTypeName: null,
      accTreeId: null,
      accTreeName: null,
      treasuryId: null,
      treasuryName: null,
      accTreeCode: null,
      mainBank: null,
      bankName: null,
      bankCode: null,
      clientId: null,
      clientName: null,
      clientCode: null,
      supplierCode: null,
      supplierId: null,
      supplierName: null,
    });
  }

  setLineValue(i: number, fieldToReset: 'credit' | 'debit'): void {
    let form = this.linesArray.controls[i];
    form.patchValue({ [fieldToReset]: 0 });
    this.runCalculations(i);
    this.getTotals();
  }

  getTotals(): void {
    let creditTotal = this.linesArray.controls
      .map((line: any) => +line.value?.credit)
      .reduce((acc, curr) => acc + curr, 0);
    let debitTotal = this.linesArray.controls
      .map((line: any) => +line.value?.debit)
      .reduce((acc, curr) => acc + curr, 0);
    debitTotal = Math.round(debitTotal * 100) / 100;
    creditTotal = Math.round(creditTotal * 100) / 100;
    this.totalCredit.setValue(creditTotal);
    this.totalDebit.setValue(debitTotal);
  }

  fillLineCustomData(i: number, line: any): void {
    let form = this.linesArray.controls[i];
    form.patchValue({
      code: line?.code || null,
      treasureType: line?.id,
      treasureTypeName: line?.treasureTypeName,
    });
    this.treasuryTypesData[i] = [
      {
        Id: line?.id,
        NameAr: line?.name,
      },
    ];
  }

  fillLineFromDetails(list: any[]): void {
    this.linesArray.clear();
    list.forEach((line: any, i: number) => {
      this.addNewLine(line);
      let form = this.linesArray.controls[i];
      if (
        line?.AccTreeId &&
        !line?.ClientId &&
        !line?.MainBank &&
        !line?.TreasuryId &&
        !line?.SupplierId
      ) {
        this.fillLineCustomData(i, {
          id: line.AccTreeId,
          name: line?.AccTreeName,
          code: line.AccTreeCode,
          treasureTypeName:
            this.translate.currentLang === 'ar' ? 'شجرة الحسابات' : 'Acc Tree',
        });
      }
      if (line?.ClientId) {
        this.fillLineCustomData(i, {
          id: line.ClientId,
          name: line?.ClientName,
          code: line.ClientCode,
          treasureTypeName:
            this.translate.currentLang === 'ar' ? 'عملاء' : 'Clients',
        });
      }
      if (line?.MainBank) {
        this.fillLineCustomData(i, {
          id: line.MainBank,
          code: line.BankCode,
          name: line?.BankName,
          treasureTypeName:
            this.translate.currentLang === 'ar' ? 'بنوك' : 'Banks',
        });
      }
      if (line?.TreasuryId) {
        this.fillLineCustomData(i, {
          id: line.TreasuryId,
          name: line?.TreasuryName,
          treasureTypeName:
            this.translate.currentLang === 'ar' ? 'الخزينة' : 'Safe',
        });
      }
      if (line?.SupplierId) {
        this.fillLineCustomData(i, {
          id: line.SupplierId,
          code: line.SupplierCode,
          name: line?.SupplierName,
          treasureTypeName:
            this.translate.currentLang === 'ar' ? 'الموردين' : 'Suppliers',
        });
      }
    });
  }

  getGlData(ev: any): void {
    if (!ev) return;
    this.manualRestrictionForm.patchValue({
      notes: ev?.Notes,
      ccenter: ev?.CostCenterId || null,
      currencyId: ev.CurrencyId,
      exchangeRate: ev?.ExchangePriceId,
      branchId: ev?.BranchId,
      branchName: ev?.BranchName,
    });
    this.totalCredit.setValue(ev?.CrAmount);
    this.totalDebit.setValue(ev?.DrAmount);
    if (ev?.GlDetails?.length) {
      this.fillLineFromDetails(ev.GlDetails);
    }
  }

  downloadPdf(id: number): void {
    firstValueFrom(
      this.dataService
        .post(`${apiUrl}/GLReport/PrintGLSettlement?id=${id}`, null)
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

  openRestrictionsDetails(): void {
    const offCanvasRef = this.offcanvasService.open(GlDetailsComponent, {
      position: this.translate.currentLang == 'ar' ? 'start' : 'end',
      scroll: true,
      panelClass: 'w-100 w-md-75',
      animation: true,
    });
    offCanvasRef.componentInstance.manualRestriction = this.manualRestriction;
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
      ...this.manualRestrictionForm.value,
      docDate: this.helpers.formatDate(
        this.manualRestrictionForm.value.docDate
      ),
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
    if (this.manualRestriction) {
      firstValueFrom(
        this.dataService
          .put(`${treasuryManagementApi}/updateManualGeneralLedger`, formValue)
          .pipe(
            tap((res) => {
              if (res.IsSuccess) {
                this.loadingService.stop();
                this.toast.show(Toast.updated, { classname: Toast.success });
                this.router.navigateByUrl('/manual-restrictions');
                // if (
                //   this.helpers.getItemFromLocalStorage(USER_PROFILE)
                //     ?.BranchSettings?.PrintInvAuto
                // ) {
                //   this.downloadPdf(res.Obj.Id);
                // }
              }
            })
          )
      );
      return;
    }
    firstValueFrom(
      this.dataService
        .post(`${treasuryManagementApi}/CreateManualGeneralLedger`, formValue)
        .pipe(
          tap((res) => {
            if (res.IsSuccess) {
              this.loadingService.stop();
              this.toast.show(Toast.added, {
                classname: Toast.success,
              });
              this.router.navigateByUrl('/manual-restrictions');
              if (
                this.helpers.getItemFromLocalStorage(USER_PROFILE)
                  ?.BranchSettings?.PrintInvAuto
              ) {
                this.downloadPdf(res.Obj.Id);
              }
            }
          })
        )
    );
  }
}
