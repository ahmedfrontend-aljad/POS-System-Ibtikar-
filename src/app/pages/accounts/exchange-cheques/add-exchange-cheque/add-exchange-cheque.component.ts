import {
  AfterViewChecked,
  Component,
  HostListener,
  inject,
  OnInit,
  QueryList,
  ViewChildren,
} from '@angular/core';
import {
  FormArray,
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  apiUrl,
  exchangeChequesApi,
  generalLookupsApi,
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
import { NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { HelpersService } from '@services/helpers.service';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { firstValueFrom, map, Subscription, tap } from 'rxjs';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ColumnValuePipe } from '@pipes/column-value.pipe';
import { AppArrowFocusDirective } from '@directives/app-arrow-focus.directive';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { ExchangeChequeGlComponent } from '../exchange-cheque-gl/exchange-cheque-gl.component';
import { LoadingService } from '@services/loading.service';
import { NgxSpinnerService } from 'ngx-spinner';

@Component({
  selector: 'app-add-exchange-cheque',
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
  templateUrl: './add-exchange-cheque.component.html',
})
export class AddExchangeChequeComponent implements OnInit, AfterViewChecked {
  @ViewChildren('treasureTypeSelect')
  selects: QueryList<EbtikarSelectComponent>;
  changedColumns: any;
  exchangeCheque: any;
  shouldFocus = false;
  defaultCurrency: any;
  invoiceLineKeys: any[];
  allColumns: any[] = [];
  exchangeChequeInit: any;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  exchangeChequeForm: FormGroup;
  screenSettings: any[] = [];
  customTreasuryTypes: any = [];
  tableStorage = 'exchange-cheque-form-table';
  defaultStorage = 'exchange-cheque-form-default-selected';
  treasuryTypesApi = `${generalLookupsApi}/GetSearchTreasuryTypesServiceTrim`;
  defaultSelected = [
    { field: 'TreasuryType', header: 'treasuryTypes' },
    { field: 'code', header: 'code' },
    { field: 'TreasureTypeName', header: 'TreasureTypeName' },
    { field: 'Amount', header: 'amount' },
    { field: 'CostCenterId', header: 'costCenter' },
    { field: 'Notes', header: 'notes' },
  ];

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
  spinner = inject(NgxSpinnerService);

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
        map((res) => res.exchangeCheque),
        tap((res) => {
          if (res?.IsSuccess) {
            this.exchangeCheque = res.Obj;
            this.initForm();
            this.fillLinesFromApi();
            return;
          }
          this.initForm();
        })
      )
    );
    this.getExchangeChequeInit();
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
    let arr: any[] =
      this.helpers.getItemFromLocalStorage(this.defaultStorage) || [];
    let i = arr?.findIndex(
      (el) => el?.type === this.exchangeChequeForm.get('treasuryType')!.value
    );
    if (i >= 0) {
      arr[i].selected = this._selectedColumns;
    } else {
      arr.push({
        type: this.exchangeChequeForm.get('treasuryType')!.value,
        selected: this._selectedColumns,
      });
    }
    this.helpers.setItemToLocalStorage(this.defaultStorage, arr);
  }

  columnsReorder(ev: any): void {
    this._selectedColumns = ev.columns;
    this.helpers.setItemToLocalStorage(this.defaultStorage, ev.columns);
  }

  getExchangeChequeInit(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .get(
          `${apiUrl}/XtraAndPos_TreasuryManagement/TreasuryTransactionInit?trxType=6`
        )
        .pipe(
          tap(async (res) => {
            if (res.Success) {
              this.spinner.hide();
              this.exchangeChequeInit = res.Data.Obj;
              this.screenSettings = res.Data.Obj.TreasuryScreenSettings;
              this.invoiceLineKeys = [
                ...this.exchangeChequeInit.DetailsColumns,
                'TreasuryType',
                'TreasureTypeName',
                'code',
              ];
              await this.InitTable();
              if (!this.exchangeCheque) {
                this.defaultCurrency = this.exchangeChequeInit.Currencyies.find(
                  (el: any) => el.IsDefault == true
                );
                this.exchangeChequeForm.patchValue({
                  docNo: this.exchangeChequeInit.docNo,
                  curencyId: this.defaultCurrency.Id,
                });
              } else {
                this.defaultCurrency = this.exchangeChequeInit.Currencyies.find(
                  (el: any) =>
                    el.Id == this.exchangeCheque.TreasuryOut.CurencyId
                );
              }
            }
          })
        )
    );
  }

  getScreenSetting(ev: any): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .get(
          `${apiUrl}/XtraAndPOS_ScreenSettingsNew/GetScreenSetting?id=${ev.Id}`
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.spinner.hide();
              this.exchangeChequeForm.patchValue({
                docNoManual: res.Obj.DocNoManual,
                docSymbolNoManual: res.Obj.DocSymbolNoManual,
              });
            }
          })
        )
    );
  }

  initForm(): void {
    let id;
    let screenSetingId;
    let nameAr = 'شيك صرف';
    let notes;
    let ccenter;
    let docDate = new Date();
    let equivalentPrice;
    let treasuryType = 3;
    let docNo;
    let docNoManual;
    let docSymbolNoManual;
    let typeofpayment = 1;
    let mainBank;
    let isMobile = false;
    let curencyId;
    let exchangeRate;
    let totalAmount = 0;
    let totalVat = 0;
    let totalAfterVat = 0;
    let chequeDate = new Date();
    let chequeNo;
    let chequeDueDate = new Date();
    if (this.exchangeCheque) {
      id = this.exchangeCheque.TreasuryOut.Id;
      docNo = this.exchangeCheque.TreasuryOut.DocNo;
      docDate = new Date(this.exchangeCheque.TreasuryOut.DocDate);
      docNoManual = this.exchangeCheque.TreasuryOut.DocNoManual;
      typeofpayment = this.exchangeCheque.TreasuryOut.Typeofpayment;
      nameAr = this.exchangeCheque.TreasuryOut.NameAr;
      mainBank = this.exchangeCheque.TreasuryOut.MainBank;
      ccenter = this.exchangeCheque.TreasuryOut.MainCostCenter || null;
      isMobile = this.exchangeCheque.TreasuryOut.IsMobile;
      curencyId = this.exchangeCheque.TreasuryOut.CurencyId;
      exchangeRate = this.exchangeCheque.TreasuryOut.ExchangeRate;
      equivalentPrice = this.exchangeCheque.TreasuryOut.EquivalentPrice;
      notes = this.exchangeCheque.TreasuryOut.Notes;
      chequeNo = this.exchangeCheque.TreasuryOut.ChequeNo;
      chequeDate = new Date(this.exchangeCheque.TreasuryOut.ChequeDate);
      chequeDueDate = new Date(this.exchangeCheque.TreasuryOut.ChequeDueDate);
      screenSetingId = this.exchangeCheque.TreasuryOut.ScreenSetingId;
      docSymbolNoManual = this.exchangeCheque.TreasuryOut.DocSymbolNoManual;
    }
    this.exchangeChequeForm = this.fb.group({
      id: [id],
      screenSetingId: [screenSetingId],
      chequeDueDate: [chequeDueDate],
      docSymbolNoManual: [docSymbolNoManual],
      docDate: [docDate],
      nameAr: [nameAr],
      notes: [notes],
      equivalentPrice: [equivalentPrice],
      typeofpayment: [typeofpayment],
      treasuryType: [treasuryType],
      ccenter: [ccenter],
      docNoManual: [docNoManual],
      docNo: [docNo],
      isMobile: [isMobile],
      curencyId: [curencyId],
      exchangeRate: [exchangeRate],
      mainBank: [mainBank, [Validators.required]],
      totalAmount: [totalAmount],
      totalVat: [totalVat],
      totalAfterVat: [totalAfterVat],
      chequeDate: [chequeDate],
      chequeNo: [chequeNo],
      chequeOutDetails: this.fb.array([this.newLine()]),
    });
  }

  fillLinesFromApi(): void {
    if (this.exchangeCheque?.TreasuryOut?.ChequeoutTransactionDetails?.length) {
      this.linesArray.clear();
      this.exchangeCheque.TreasuryOut.ChequeoutTransactionDetails.forEach(
        (line: any, i: number) => {
          this.addNewLine(line);
          let form = this.linesArray.controls[i];
          if (
            line?.AccTreeId &&
            !line?.ClientId &&
            !line?.BankId &&
            !line?.TreasuryId &&
            !line?.SupplierId
          ) {
            form.patchValue({
              accTreeId: line?.AccTreeId || null,
              accTreeName: line?.AccTreeName,
              accTreeCode: line.AccTreeCode,
              code: line.AccTreeCode,
              treasureType: line.AccTreeId,
              treasureTypeName:
                this.translate.currentLang === 'ar'
                  ? 'شجرة الحسابات'
                  : 'Acc Tree',
            });
            this.customTreasuryTypes[i] = [
              {
                Id: line.AccTreeId,
                NameAr: line?.AccTreeName,
              },
            ];
          }
          if (line?.ClientId) {
            form.patchValue({
              code: line.ClientCode,
              treasureType: line.ClientId,
              treasureTypeName:
                this.translate.currentLang === 'ar' ? 'عملاء' : 'Clients',
            });
            this.customTreasuryTypes[i] = [
              {
                Id: line.ClientId,
                NameAr: line?.ClientName,
              },
            ];
          }
          if (line?.BankId) {
            form.patchValue({
              code: line?.BankCode,
              treasureType: line.BankId,
              treasureTypeName:
                this.translate.currentLang === 'ar' ? 'بنوك' : 'Banks',
            });
            this.customTreasuryTypes[i] = [
              {
                Id: line.BankId,
                NameAr: line?.BankName,
              },
            ];
          }
          if (line?.TreasuryId) {
            form.patchValue({
              treasureType: line.TreasuryId,
              treasureTypeName:
                this.translate.currentLang === 'ar' ? 'الخزينة' : 'Safe',
            });
            this.customTreasuryTypes[i] = [
              {
                Id: line.TreasuryId,
                NameAr: line?.TreasuryName,
              },
            ];
          }
          if (line?.SupplierId) {
            form.patchValue({
              code: line?.SupplierCode,
              treasureType: line.SupplierId,
              treasureTypeName:
                this.translate.currentLang === 'ar' ? 'الموردين' : 'Suppliers',
            });
            this.customTreasuryTypes[i] = [
              {
                Id: line.SupplierId,
                NameAr: line?.SupplierName,
              },
            ];
          }
        }
      );
    }
  }

  changeCurrency(ev: any): void {
    if (!ev) return;
    if (ev.IsDefault) {
      this.exchangeChequeForm.patchValue({ exchangeRate: 1 });
    }
    this.defaultCurrency = ev;
  }

  get linesArray(): FormArray {
    return this.exchangeChequeForm.get('chequeOutDetails') as FormArray;
  }

  addNewLine(value?: any): void {
    if (value) {
      this.linesArray.push(this.newLine(value));
      return;
    }
    this.shouldFocus = true;
    this.linesArray.push(this.newLine());
  }

  newLine(value?: any) {
    let code;
    let treasureType;
    let treasureTypeName;
    let costCenterId;
    let notes;
    let amount;
    let accTreeId;
    let accTreeCode;
    let accTreeName;
    let clientCode;
    let clientId;
    let clientName;
    let supplierCode;
    let supplierName;
    let supplierId;
    let treasuryId;
    let treasuryName;
    let bankId;
    let bankName;
    let bankCode;
    if (value) {
      costCenterId = value?.CostCenterId || null;
      notes = value?.Notes;
      amount = value?.Amount;
      bankId = value?.BankId || null;
      bankName = value?.BankName;
      bankCode = value?.BankCode;
      treasuryName = value?.TreasuryName;
      treasuryId = value?.TreasuryId || null;
      supplierCode = value?.SupplierCode;
      supplierName = value?.SupplierName;
      supplierId = value?.SupplierId || null;
      clientCode = value.ClientCode;
      clientId = value.ClientId || null;
      clientName = value?.ClientName;
    }
    return this.fb.group({
      code: [code],
      treasureType: [treasureType],
      accTreeId: [accTreeId],
      clientId: [clientId],
      clientName: [clientName],
      accTreeCode: [accTreeCode],
      clientCode: [clientCode],
      supplierCode: [supplierCode],
      supplierName: [supplierName],
      amount: [amount],
      supplierId: [supplierId],
      treasuryId: [treasuryId],
      costCenterId: [costCenterId],
      bankId: [bankId],
      treasuryName: [treasuryName],
      bankName: [bankName],
      bankCode: [bankCode],
      notes: [notes],
      treasureTypeName: [treasureTypeName],
      accTreeName: [accTreeName],
    });
  }

  removeLine(i: number): void {
    this.linesArray.removeAt(i);
    this.changeAmount();
  }

  checkHasEmptyLine(): boolean {
    return this.linesArray.controls.some(
      (control) => !control.value['treasureType']
    );
  }

  selectTreasuryType(ev: any, i: number): void {
    let form = this.linesArray.controls[i];
    this.resetLine(i);
    if (!ev) return;
    if (ev?.IsClient) {
      form.patchValue({
        code: ev?.ClientCode,
        treasureType: ev?.Id,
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
        bankId: ev?.Id,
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

  resetLine(i: number): void {
    let form = this.linesArray.controls[i];
    form.patchValue({
      code: null,
      treasureType: null,
      treasureTypeName: null,
      costCenterId: null,
      notes: null,
      amount: 0,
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
      bankId: null,
      bankName: null,
    });
  }

  changeAmount(): void {
    let equivalentPrice = this.linesArray.controls
      .map((line: any) => +line.value?.amount)
      .reduce((acc, curr) => acc + curr, 0);
    this.exchangeChequeForm.patchValue({ equivalentPrice });
  }

  openRestrictionsDetails(): void {
    const offCanvasRef = this.offcanvasService.open(ExchangeChequeGlComponent, {
      position: this.translate.currentLang == 'ar' ? 'start' : 'end',
      scroll: true,
      panelClass: 'w-100 w-md-75',
      animation: true,
    });
    offCanvasRef.componentInstance.gl = this.exchangeCheque.gl;
  }

  submit(): void {
    let formValue = {
      ...this.exchangeChequeForm.value,
      docDate: this.helpers.formatDate(this.exchangeChequeForm.value.docDate),
      chequeDate: this.helpers.formatDate(
        this.exchangeChequeForm.value.chequeDate
      ),
      chequeDueDate: this.helpers.formatDate(
        this.exchangeChequeForm.value.chequeDueDate
      ),
      chequeOutDetails: this.linesArray.value.filter(
        (item: any) => item['treasureType']
      ),
    };
    if (!formValue.chequeOutDetails.length) {
      this.toast.show('addAtLeastOneItem', { classname: Toast.error });
      return;
    }
    this.helpers.cleanNullValues(formValue);
    this.loadingService.start();
    if (this.exchangeCheque) {
      firstValueFrom(
        this.dataService
          .put(`${exchangeChequesApi}/updateChequeOut`, formValue)
          .pipe(
            tap((res) => {
              if (res.IsSuccess) {
                this.loadingService.stop();
                this.toast.show(Toast.updated, { classname: Toast.success });
                this.router.navigateByUrl('/exchange-cheques');
              }
            })
          )
      );
      return;
    }
    firstValueFrom(
      this.dataService
        .post(`${exchangeChequesApi}/CreateChequeOut`, formValue)
        .pipe(
          tap((res) => {
            if (res.IsSuccess) {
              this.loadingService.stop();
              this.toast.show(Toast.added, {
                classname: Toast.success,
              });
              this.router.navigateByUrl('/exchange-cheques');
            }
          })
        )
    );
  }
}
