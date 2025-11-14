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
  receivedChequesApi,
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
import { ReceivedChequesGlComponent } from '../received-cheques-gl/received-cheques-gl.component';
import { NgbModal, NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { LoadingService } from '@services/loading.service';
import { NgxSpinnerService } from 'ngx-spinner';
import { ChequeStatusActionComponent } from '../cheque-status-action/cheque-status-action.component';
import { MenuModule } from 'primeng/menu';

@Component({
  selector: 'app-add-received-cheque',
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
    MenuModule,
  ],
  templateUrl: './add-received-cheque.component.html',
})
export class AddReceivedChequeComponent implements OnInit, AfterViewChecked {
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
  modal = inject(NgbModal);

  @ViewChildren('treasureTypeSelect')
  selects: QueryList<EbtikarSelectComponent>;
  changedColumns: any;
  receivedCheque: any;
  shouldFocus = false;
  defaultCurrency: any;
  invoiceLineKeys: any[];
  allColumns: any[] = [];
  receivedChequeInit: any;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  receivedChequeForm: FormGroup;
  customTreasuryTypes: any = [];
  customMogayer: any = [];
  screenSettings: any[] = [];
  tableStorage = 'received-cheque-form-table';
  defaultStorage = 'received-cheque-form-default-selected';
  treasuryTypesApi = `${generalLookupsApi}/GetSearchTreasuryTypesServiceTrim`;
  accountsApi = `${generalLookupsApi}/GetAccountsByTrim`;
  defaultSelected = [
    { field: 'TreasuryType', header: 'treasuryTypes' },
    { field: 'code', header: 'code' },
    { field: 'TreasureTypeName', header: 'TreasureTypeName' },
    { field: 'Amount', header: 'amount' },
    { field: 'CostCenterId', header: 'costCenter' },
    { field: 'Notes', header: 'notes' },
  ];
  chequesStatues = [
    { name: 'notCollected', value: 1 },
    { name: 'collected', value: 2 },
    { name: 'mogayer', value: 3 },
    { name: 'return', value: 4 },
  ];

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
        map((res) => res.receivedCheque),
        tap((res) => {
          if (res?.IsSuccess) {
            this.receivedCheque = res.Obj;
            this.initForm();
            this.fillLinesFromApi();
            return;
          }
          this.initForm();
        })
      )
    );
    this.getReceivedChequeInit();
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
      (el) => el?.type === this.receivedChequeForm.get('treasuryType')!.value
    );
    if (i >= 0) {
      arr[i].selected = this._selectedColumns;
    } else {
      arr.push({
        type: this.receivedChequeForm.get('treasuryType')!.value,
        selected: this._selectedColumns,
      });
    }
    this.helpers.setItemToLocalStorage(this.defaultStorage, arr);
  }

  columnsReorder(ev: any): void {
    this._selectedColumns = ev.columns;
    this.helpers.setItemToLocalStorage(this.defaultStorage, ev.columns);
  }

  getReceivedChequeInit(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .get(
          `${apiUrl}/XtraAndPos_TreasuryManagement/TreasuryTransactionInit?trxType=5`
        )
        .pipe(
          tap(async (res) => {
            if (res.Success) {
              this.spinner.hide();
              this.receivedChequeInit = res.Data.Obj;
              this.screenSettings = res.Data.Obj.TreasuryScreenSettings;
              this.invoiceLineKeys = [
                ...this.receivedChequeInit.DetailsColumns,
                'TreasuryType',
                'TreasureTypeName',
                'code',
              ];
              await this.InitTable();
              if (!this.receivedCheque) {
                this.defaultCurrency = this.receivedChequeInit.Currencyies.find(
                  (el: any) => el.IsDefault == true
                );
                this.receivedChequeForm.patchValue({
                  docNo: this.receivedChequeInit.docNo,
                  curencyId: this.defaultCurrency.Id,
                });
              } else {
                this.defaultCurrency = this.receivedChequeInit.Currencyies.find(
                  (el: any) => el.Id == this.receivedCheque.Treasury.CurencyId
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
              this.receivedChequeForm.patchValue({
                docNoManual: res.Obj.DocNoManual,
                docSymbolNoManual: res.Obj.DocSymbolNoManual,
              });
              this.receivedChequeForm.patchValue({
                chequesStatues: 1,
              });
            }
          })
        )
    );
  }

  initForm(): void {
    let id;
    let chequesStatues;
    let screenSetingId;
    let chequeDueDate = new Date();
    let docSymbolNoManual;
    let branchId;
    let docNo;
    let docDate = new Date();
    let docNoManual;
    let typeofpayment = 1;
    let nameAr = 'شيك قبض';
    let treasuryType = 3;
    let mainBank;
    let ccenter;
    let isMobile = false;
    let curencyId;
    let exchangeRate;
    let equivalentPrice;
    let notes;
    let chequeDate = new Date();
    let chequeNo;
    let collectDate;
    let tagyearAccountID;
    let tagyearAccountCode;
    let tagyearAccountName;
    if (this.receivedCheque) {
      id = this.receivedCheque.Treasury.Id;
      chequesStatues = this.receivedCheque.Treasury.chequesStatues;
      branchId = this.receivedCheque.Treasury.BranchId;
      docNo = this.receivedCheque.Treasury.DocNo;
      docDate = new Date(this.receivedCheque.Treasury.DocDate);
      docNoManual = this.receivedCheque.Treasury.DocNoManual;
      typeofpayment = this.receivedCheque.Treasury.Typeofpayment;
      nameAr = this.receivedCheque.Treasury.NameAr;
      mainBank = this.receivedCheque.Treasury.MainBank;
      ccenter = this.receivedCheque.Treasury.MainCostCenter;
      isMobile = this.receivedCheque.Treasury.IsMobile;
      curencyId = this.receivedCheque.Treasury.CurencyId;
      exchangeRate = this.receivedCheque.Treasury.ExchangeRate;
      equivalentPrice = this.receivedCheque.Treasury.EquivalentPrice;
      notes = this.receivedCheque.Treasury.Notes;
      chequeNo = this.receivedCheque.Treasury.ChequeNo;
      chequeDate = new Date(this.receivedCheque.Treasury.ChequeDate);
      chequeDueDate = new Date(this.receivedCheque.Treasury.ChequeDueDate);
      screenSetingId = this.receivedCheque.Treasury.ScreenSetingId;
      docSymbolNoManual = this.receivedCheque.Treasury.DocSymbolNoManual;
      collectDate = new Date(this.receivedCheque.Treasury.CollectDate);
      tagyearAccountID = this.receivedCheque.Treasury.TagyearAccountID || null;
      tagyearAccountCode = this.receivedCheque.Treasury.TagyearAccountCode;
      tagyearAccountName = this.receivedCheque.Treasury.TagyearAccountName;
      this.customMogayer = [
        {
          Id: this.receivedCheque.Treasury.TagyearAccountID,
          NameAr: this.receivedCheque.Treasury.TagyearAccountName,
        },
      ];
    }
    this.receivedChequeForm = this.fb.group({
      id: [id],
      chequesStatues: [chequesStatues],
      collectDate: [collectDate],
      tagyearAccountID: [tagyearAccountID],
      tagyearAccountCode: [tagyearAccountCode],
      tagyearAccountName: [tagyearAccountName],
      chequeDueDate: [chequeDueDate],
      screenSetingId: [screenSetingId],
      docSymbolNoManual: [docSymbolNoManual],
      branchId: [branchId],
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
      chequeDate: [chequeDate],
      chequeNo: [chequeNo],
      mainBank: [mainBank, [Validators.required]],
      chequeInDetails: this.fb.array([this.newLine()]),
    });
  }

  fillLinesFromApi(): void {
    if (this.receivedCheque?.Treasury?.ChequeInTransactionDetails?.length) {
      this.linesArray.clear();
      this.receivedCheque.Treasury.ChequeInTransactionDetails.forEach(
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
      this.receivedChequeForm.patchValue({ exchangeRate: 1 });
    }
    this.defaultCurrency = ev;
  }

  get linesArray(): FormArray {
    return this.receivedChequeForm.get('chequeInDetails') as FormArray;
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
    let accTreeName;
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
    this.receivedChequeForm.patchValue({ equivalentPrice });
  }

  openRestrictionsDetails(): void {
    const offCanvasRef = this.offcanvasService.open(
      ReceivedChequesGlComponent,
      {
        position: this.translate.currentLang == 'ar' ? 'start' : 'end',
        scroll: true,
        panelClass: 'w-100 w-md-75',
        animation: true,
      }
    );
    offCanvasRef.componentInstance.gl = this.receivedCheque?.gl;
  }

  selectedTagyearAccount(ev: any) {
    this.receivedChequeForm.patchValue({
      tagyearAccountCode: ev?.AccCode || null,
      tagyearAccountName: ev.NameAr || null,
    });
  }

  changedChequeStatues(ev: any): void {
    if (ev?.value !== 3) {
      this.receivedChequeForm.patchValue({
        tagyearAccountCode: null,
        tagyearAccountName: null,
        tagyearAccountID: null,
      });
    }
    if (ev?.value !== 2) {
      this.receivedChequeForm.patchValue({
        collectDate: null,
      });
    }
  }

  changeChequeStatus(): void {
    const modalRef = this.modal.open(ChequeStatusActionComponent, {
      size: 'lg',
    });
    modalRef.componentInstance.receivedCheque = this.receivedCheque;
  }

  submit(): void {
    let formValue = {
      ...this.receivedChequeForm.value,
      docDate: this.helpers.formatDate(this.receivedChequeForm.value.docDate),
      chequeDate: this.helpers.formatDate(
        this.receivedChequeForm.value.chequeDate
      ),
      chequeDueDate: this.helpers.formatDate(
        this.receivedChequeForm.value.chequeDueDate
      ),
      chequeInDetails: this.linesArray.value.filter(
        (item: any) => item['treasureType']
      ),
    };
    if (!formValue.chequeInDetails.length) {
      this.toast.show('addAtLeastOneItem', { classname: Toast.error });
      return;
    }
    this.helpers.cleanNullValues(formValue);
    this.loadingService.start();
    if (this.receivedCheque) {
      firstValueFrom(
        this.dataService
          .put(`${receivedChequesApi}/updateChequeIn`, formValue)
          .pipe(
            tap((res) => {
              if (res.IsSuccess) {
                this.loadingService.stop();
                this.toast.show(Toast.updated, { classname: Toast.success });
                this.router.navigateByUrl('/received-cheques');
              }
            })
          )
      );
      return;
    }
    firstValueFrom(
      this.dataService
        .post(`${receivedChequesApi}/CreateChequeIn`, formValue)
        .pipe(
          tap((res) => {
            if (res.IsSuccess) {
              this.loadingService.stop();
              this.toast.show(Toast.added, {
                classname: Toast.success,
              });
              this.router.navigateByUrl('/received-cheques');
            }
          })
        )
    );
  }
}
