import {
  apiUrl,
  generalLookupsApi,
  treasuryManagementApi,
} from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { TableService } from '@services/table.service';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { HelpersService } from '@services/helpers.service';
import { Subscription, firstValueFrom, map, tap } from 'rxjs';
import { Component, ElementRef, OnInit, inject } from '@angular/core';
import {
  FormArray,
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { USER_PROFILE } from '@constants/general.constant';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { ColumnValuePipe } from '@pipes/column-value.pipe';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { CommonModule } from '@angular/common';
import { MultiSelectModule } from 'primeng/multiselect';
import { NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { ReceiptVoucherRestrictionsComponent } from '../receipt-voucher-restrictions/receipt-voucher-restrictions.component';
import { AppArrowFocusDirective } from '@directives/app-arrow-focus.directive';
import { LoadingService } from '@services/loading.service';
import { ShiftDataComponent } from 'src/app/pages/basic-data/shifts/shift-data/shift-data.component';
import { NgxSpinnerService } from 'ngx-spinner';

@Component({
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    InlineSVGModule,
    ReactiveFormsModule,
    MultiSelectModule,
    FormsModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    FormatValuePipe,
    ColumnValuePipe,
    SubmitButtonComponent,
    TranslateModule,
    ButtonModule,
    TableModule,
    AppArrowFocusDirective,
  ],
  selector: 'app-add-new-receipt-voucher',
  templateUrl: './add-new-receipt-voucher.component.html',
})
export class AddNewReceiptVoucherComponent implements OnInit {
  banks: any[];
  suppliers: any[];
  currencies: any[];
  treasuries: any[];
  banksInLine: any[];
  costCenters: any[];
  receiptVoucher: any;
  changedColumns: any;
  defaultCurrency: any;
  employeeTreasury: any;
  invoiceLineKeys: any[];
  allColumns: any[] = [];
  clientsData: any[] = [];
  treasuriesInLine: any[];
  suppliersData: any[] = [];
  subs: Subscription[] = [];
  userProfile = USER_PROFILE;
  clientInvoices: any[] = [];
  USER_PROFILE = USER_PROFILE;
  salesInvoices: any[] = [];
  rentUnits: any[] = [];
  _selectedColumns: any[] = [];
  receiptVoucherForm: FormGroup;
  accTreeAccountsData: any[] = [];
  screenSettings: any[] = [];
  receiptVoucherRestrictions: any;
  salesPersons: any;
  tableStorage = 'receipt-voucher-form-table';
  clientsApi = `${generalLookupsApi}/CustomerByTerm`;
  accountsApi = `${generalLookupsApi}/GetAccountsByTrim`;
  defaultStorage = 'receipt-voucher-form-default-selected';
  suppliersApi = `${apiUrl}/XtraAndPOS_Global/SupplierByTerm`;
  typeOfDealing = [
    { value: 1, name: 'bank' },
    { value: 2, name: 'safe' },
  ];
  treasuryTypes = [
    { value: 1, name: 'accountsTree' },
    { value: 2, name: 'clients' },
    { value: 3, name: 'bank' },
    { value: 4, name: 'anotherSafe' },
    { value: 5, name: 'suppliers' },
  ];
  defaultSelected = [
    { field: 'ClientCode', header: 'ClientCode' },
    { field: 'ClientId', header: 'clients' },
    { field: 'DocType', header: 'DocType' },
    { field: 'Amount', header: 'amount' },
    { field: 'CostCenterId', header: 'costCenter' },
    { field: 'Notes', header: 'notes' },
  ];
  invoiceTypes = [
    {
      value: 1,
      name: 'salesInvoice',
    },
    {
      value: 24,
      name: 'rentUnits',
    },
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
  offcanvasService = inject(NgbOffcanvas);
  spinner = inject(NgxSpinnerService);

  async ngOnInit() {
    this.getSalesPersons();
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.receiptVoucher),
        tap(async (res) => {
          if (res?.IsSuccess) {
            this.receiptVoucher = res.Obj.Treasury;
            this.receiptVoucherRestrictions = res.Obj.gl;
            this.initForm();
            await this.changeTreasuryType({
              value: this.receiptVoucher.TreasuryType,
            });
            this.fillLinesFromApi();
            return;
          }
          this.initForm();
        })
      )
    );
    this.getTreasuryTransactionInit();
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

  getSalesPersons(): void {
    firstValueFrom(
      this.dataService.get(`${generalLookupsApi}/GetSalesPersons`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.salesPersons = res.Obj;
          }
        })
      )
    );
  }

  getTreasuryTransactionInit(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .get(
          `${apiUrl}/XtraAndPos_TreasuryManagement/TreasuryTransactionInit?trxType=1`
        )
        .pipe(
          map((res) => res.Data),
          tap(async (res) => {
            if (res?.IsSuccess) {
              this.spinner.hide();
              this.invoiceLineKeys = res.Obj.DetailsColumns;
              await this.InitTable();
              this.treasuries = res.Obj.treasuries;
              this.banks = res.Obj.Banks;
              this.costCenters = res.Obj.CostCenters;
              this.banksInLine = res.Obj.BankInMainBranch;
              this.treasuriesInLine = res.Obj.TreasuryInMainBranch;
              this.screenSettings = res.Obj.TreasuryScreenSettings;
              this.currencies = res.Obj.Currencyies;
              if (!this.receiptVoucher) {
                this.defaultCurrency = this.currencies.find(
                  (el) => el.IsDefault == true
                );
                this.receiptVoucherForm.patchValue({
                  curencyId: this.defaultCurrency.Id,
                  docNo: res.Obj.docNo,
                  treasuryId: res.Obj.employee.TreasuryId,
                });
              } else {
                this.defaultCurrency = this.currencies.find(
                  (el) => el.Id == this.receiptVoucher.CurencyId
                );
              }
            }
          })
        )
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
        this._selectedColumns,
        this.receiptVoucherForm.get('treasuryType')!.value
      );
  }

  changeInHideShow(ev: any): void {
    this._selectedColumns = ev.value;
    let arr: any[] =
      this.helpers.getItemFromLocalStorage(this.defaultStorage) || [];
    let i = arr?.findIndex(
      (el) => el?.type === this.receiptVoucherForm.get('treasuryType')!.value
    );
    if (i >= 0) {
      arr[i].selected = this._selectedColumns;
    } else {
      arr.push({
        type: this.receiptVoucherForm.get('treasuryType')!.value,
        selected: this._selectedColumns,
      });
    }
    this.helpers.setItemToLocalStorage(this.defaultStorage, arr);
  }

  columnsReorder(ev: any): void {
    this._selectedColumns = ev.columns;
    this.helpers.setItemToLocalStorage(this.defaultStorage, ev.columns);
  }

  initForm() {
    let id;
    let screenSetingId;
    let docNo;
    let docDate = new Date();
    let nameAr = 'سند قبض';
    let notes;
    let treasuryType = 2;
    let treasuryId;
    let equivalentPrice = 0;
    let typeofpayment = 2;
    let ccenter;
    let docNoManual;
    let isMobile = false;
    let exchangeRate = 1;
    let curencyId;
    let mainBank;
    let salesManId;
    let salesManName;
    let trxNo;
    let docSymbolNoManual;
    if (this.receiptVoucher) {
      docSymbolNoManual = this.receiptVoucher.DocSymbolNoManual;
      id = this.receiptVoucher.Id;
      docDate = new Date(this.receiptVoucher.DocDate);
      docNo = this.receiptVoucher.DocNo;
      nameAr = this.receiptVoucher.NameAr;
      notes = this.receiptVoucher.Notes;
      treasuryType = this.receiptVoucher.TreasuryType;
      treasuryId = this.receiptVoucher.TreasuryId;
      equivalentPrice = this.receiptVoucher.EquivalentPrice;
      typeofpayment = this.receiptVoucher.Typeofpayment;
      ccenter = this.receiptVoucher.MainCostCenter || null;
      docNoManual = this.receiptVoucher.DocNoManual;
      isMobile = this.receiptVoucher.IsMobile;
      exchangeRate = this.receiptVoucher.ExchangeRate;
      curencyId = this.receiptVoucher.CurencyId || null;
      mainBank = this.receiptVoucher.MainBank;
      salesManId = this.receiptVoucher.SalesManId;
      salesManName = this.receiptVoucher.SalesManName;
      trxNo = this.receiptVoucher.TrxNo;
      screenSetingId = this.receiptVoucher.ScreenSetingId;
    }
    this.receiptVoucherForm = this.fb.group({
      id: [id],
      docSymbolNoManual: [docSymbolNoManual],
      screenSetingId: [screenSetingId],
      docNo: [docNo],
      nameAr: [nameAr],
      docDate: [docDate],
      typeofpayment: [typeofpayment],
      treasuryId: [treasuryId],
      treasuryType: [treasuryType],
      ccenter: [ccenter],
      curencyId: [curencyId],
      exchangeRate: [exchangeRate],
      notes: [notes],
      equivalentPrice: [equivalentPrice, [Validators.required]],
      docNoManual: [docNoManual],
      isMobile: [isMobile],
      mainBank: [mainBank],
      salesManId: [salesManId],
      salesManName: [salesManName],
      trxNo: [trxNo],
      treasuryTransactionDetails: this.fb.array([this.newLine()]),
    });
  }

  fillLinesFromApi(): void {
    if (this.receiptVoucher?.TreasuryTransactionsDetails?.length) {
      this.linesArray.clear();
      this.receiptVoucher.TreasuryTransactionsDetails.forEach(
        (line: any, i: number) => {
          this.addNewLine(line);
          if (this.receiptVoucher.TreasuryType === 1) {
            this.accTreeAccountsData[i] = [
              {
                Id: line.AccTreeId,
                NameAr: line.AccTreeName,
                NameEn: line.AccTreeName,
              },
            ];
          }
          if (this.receiptVoucher.TreasuryType === 2) {
            this.clientsData[i] = [
              {
                Id: line.ClientId,
                NameAr: line.ClientName,
                NameEn: line.ClientName,
              },
            ];
            this.selectInvoiceType({ value: line?.DocType }, i);
          }
          if (this.receiptVoucher.TreasuryType === 5) {
            this.getInvoicesBySupplierId(line.SupplierId, i);
            this.suppliersData[i] = [
              {
                Id: line.SupplierId,
                NameAr: line.SupplierName,
                NameEn: line.SupplierName,
              },
            ];
          }
        }
      );
    }
  }

  get linesArray(): FormArray {
    return this.receiptVoucherForm.get(
      'treasuryTransactionDetails'
    ) as FormArray;
  }

  addNewLine(value?: any): void {
    if (value) {
      this.linesArray.push(this.newLine(value));
      return;
    }
    this.linesArray.push(this.newLine());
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
              this.receiptVoucherForm.patchValue({
                docNoManual: res.Obj.DocNoManual,
                docSymbolNoManual: res.Obj.DocSymbolNoManual,
              });
            }
          })
        )
    );
  }

  removeLine(i: number) {
    if (this.linesArray?.length > 1) {
      this.linesArray.removeAt(i);
      this.changeAmount();
    }
  }

  newLine(value?: any) {
    let accTreeId;
    let accTreeCode;
    let clientId;
    let clientName;
    let clientCode;
    let saleInvoiceId;
    let amount = 0;
    let supplierId;
    let supplierName;
    let supplierCode;
    let treasuryId;
    let costCenterId;
    let bankId;
    let treasuryName;
    let bankName;
    let notes;
    let docType;
    let rentInvoiceId;

    if (value) {
      accTreeId = value.AccTreeId || null;
      clientId = value.ClientId || null;
      supplierId = value.SupplierId || null;
      clientName = value.ClientName;
      saleInvoiceId = value.SaleInvoiceId ? value.SaleInvoiceId : null;
      rentInvoiceId = value.RentInvoiceId ? value.RentInvoiceId : null;
      docType = value.DocType;
      amount = value.Amount;
      treasuryId = value.TreasuryId || null;
      costCenterId = value.CostCenterId || null;
      bankId = value.BankId || null;
      treasuryName = value.TreasuryName;
      bankName = value.BankName;
      notes = value.Notes;
      supplierName = value?.SupplierName;
      clientCode = value?.ClientCode || null;
      accTreeCode = value?.AccTreeCode || null;
      supplierCode = value?.SupplierCode || null;
    }
    return this.fb.group({
      docType: [docType],
      rentInvoiceId: [rentInvoiceId],
      clientId: [clientId],
      clientName: [clientName],
      clientCode: [clientCode],
      saleInvoiceId: [saleInvoiceId],
      notes: [notes],
      amount: [amount],
      costCenterId: [costCenterId],
      accTreeId: [accTreeId],
      accTreeCode: [accTreeCode],
      bankId: [bankId],
      bankName: [bankName],
      treasuryId: [treasuryId],
      treasuryName: [treasuryName],
      supplierId: [supplierId],
      supplierName: [supplierName],
      supplierCode: [supplierCode],
    });
  }

  selectClientInLine(ev: any, i: number): void {
    let form = this.linesArray.controls[i];
    if (ev) {
      form.patchValue({
        clientName: ev.NameAr,
        clientCode: ev?.ClientCode || null,
        clientId: ev?.Id,
      });
      this.addNewLine();
      setTimeout(() => {
        this.helpers.focusOnNextRow(i + 1, 'client', this.elementRef);
      });
    }
  }

  selectClientCodeInLine(ev: any, i: number): void {
    let form = this.linesArray.controls[i];
    if (ev) {
      form.patchValue({
        clientId: ev.Id,
        clientName: ev.NameAr,
        clientCode: ev?.ClientCode,
      });
      this.clientsData[i] = [
        {
          Id: ev.Id,
          NameAr: ev.NameAr,
          NameEn: ev.NameEn,
        },
      ];
      this.addNewLine();
      setTimeout(() => {
        this.helpers.focusOnNextRow(i + 1, 'clientCode', this.elementRef);
      });
    }
  }

  getInvoicesByClientId(id: number, i: number): void {
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/ExtraAndPOS_SaleInvoice/GetInvoicesByClientIs?id=${id}`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.clientInvoices[i] = res.Obj;
            }
          })
        )
    );
  }

  async changeTreasuryType(ev: any) {
    let commonDefaultSelected = this.defaultSelected.slice(
      this.defaultSelected.length - 3
    );
    if (ev?.value === 1) {
      this.defaultSelected = [
        { field: 'AccTreeCode', header: 'AccTreeCode' },
        { field: 'AccTreeId', header: 'accounts' },
        ...commonDefaultSelected,
      ];
    }
    if (ev?.value === 2) {
      this.defaultSelected = [
        { field: 'ClientCode', header: 'ClientCode' },
        { field: 'ClientId', header: 'clients' },
        { field: 'DocType', header: 'DocType' },
        ...commonDefaultSelected,
      ];
    }
    if (ev?.value === 3) {
      this.defaultSelected = [
        { field: 'BankId', header: 'banks' },
        ...commonDefaultSelected,
      ];
    }
    if (ev?.value === 4) {
      this.defaultSelected = [
        { field: 'TreasuryId', header: 'safe' },
        ...commonDefaultSelected,
      ];
    }
    if (ev?.value === 5) {
      this.defaultSelected = [
        { field: 'SupplierCode', header: 'SupplierCode' },
        { field: 'SupplierId', header: 'suppliers' },
        { field: 'SaleInvoiceId', header: 'salesInvoice' },
        ...commonDefaultSelected,
      ];
    }
    this._selectedColumns = this.defaultSelected;
    await this.InitTable();
    this.linesArray.clear();
    this.addNewLine();
    this.accTreeAccountsData = [];
    this.suppliersData = [];
    this.salesInvoices = [];
    this.rentUnits = [];
    this.clientsData = [];
    this.clientInvoices = [];
  }

  selectAccTree(ev: any, i: any) {
    let form = this.linesArray.controls[i];
    if (ev) {
      form.patchValue({ accTreeCode: ev?.AccCode, accTreeId: ev?.Id });
      this.addNewLine();
      setTimeout(() => {
        this.helpers.focusOnNextRow(i + 1, 'accTree', this.elementRef);
      });
    }
  }

  selectAccTreeCode(ev: any, i: any) {
    let form = this.linesArray.controls[i];
    if (ev) {
      form.patchValue({ accTreeId: ev?.Id, accTreeCode: ev?.AccCode });
      this.accTreeAccountsData[i] = [
        {
          Id: ev.Id,
          NameAr: ev.NameAr,
          NameEn: ev.NameEn,
        },
      ];
      this.addNewLine();
      setTimeout(() => {
        this.helpers.focusOnNextRow(i + 1, 'accTreeCode', this.elementRef);
      });
    }
  }

  selectBankInLine(ev: any, i: any) {
    let form = this.linesArray.controls[i];
    if (ev) {
      form.patchValue({ bankName: ev.NameAr });
      this.addNewLine();
      setTimeout(() => {
        this.helpers.focusOnNextRow(i + 1, 'bank', this.elementRef);
      });
    }
  }

  selectSupplier(ev: any, i: any): void {
    let form = this.linesArray.controls[i];
    if (ev) {
      form.patchValue({
        supplierId: ev?.Id,
        supplierName: ev.NameAr,
        supplierCode: ev?.SupplierCode || null,
      });
      this.getInvoicesBySupplierId(ev.Id, i);
      this.addNewLine();
      setTimeout(() => {
        this.helpers.focusOnNextRow(i + 1, 'supplier', this.elementRef);
      });
    }
  }

  selectSupplierCode(ev: any, i: any) {
    let form = this.linesArray.controls[i];
    if (ev) {
      form.patchValue({
        supplierId: ev?.Id,
        supplierName: ev.NameAr,
        supplierCode: ev?.SupplierCode,
      });
      this.suppliersData[i] = [
        {
          Id: ev?.Id,
          NameAr: ev.NameAr,
          NameEn: ev.NameEn,
        },
      ];
      this.getInvoicesBySupplierId(ev.Id, i);
      this.addNewLine();
      setTimeout(() => {
        this.helpers.focusOnNextRow(i + 1, 'supplierCode', this.elementRef);
      });
    }
  }

  selectTreasuryInLine(ev: any, i: number) {
    let form = this.linesArray.controls[i];
    if (ev) {
      form.patchValue({ treasuryName: ev.NameAr });
      this.addNewLine();
      setTimeout(() => {
        this.helpers.focusOnNextRow(i + 1, 'treasury', this.elementRef);
      });
    }
  }

  getInvoicesBySupplierId(id: number, i: number): void {
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/ExtraAndPOS_BuyInvoice/GetInvoicesBySuppliers?id=${id}`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.salesInvoices[i] = res?.Obj;
            }
          })
        )
    );
  }

  getRentUnitsByClientId(id: number, i: number): void {
    firstValueFrom(
      this.dataService
        .get(
          `${apiUrl}/XtraAndPos_GeneralLookups/GetRentInvoicesByClient?id=${id}`
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.rentUnits[i] = res.Obj;
            }
          })
        )
    );
  }

  changeAmount(): void {
    let equivalentPrice = this.linesArray.controls
      .map((line: any) => +line.value?.amount)
      .reduce((acc, curr) => acc + curr, 0);
    this.receiptVoucherForm.patchValue({ equivalentPrice });
  }

  changePaymentType(ev: any): void {
    if (ev.value === 1) {
      this.receiptVoucherForm.patchValue({ treasuryId: null });
    }
    if (ev.value === 2) {
      this.receiptVoucherForm.patchValue({
        mainBank: null,
        treasuryId: this.employeeTreasury,
      });
    }
  }

  changeCurrency(ev: any): void {
    if (ev) {
      if (ev.IsDefault) {
        this.receiptVoucherForm.patchValue({ exchangeRate: 1 });
      }
      this.defaultCurrency = ev;
    }
  }

  selectSalesPerson(ev: any): void {
    if (!ev) return;
    this.receiptVoucherForm.patchValue({ salesManName: ev.NameAr });
  }

  openRestrictionsDetails(): void {
    const offCanvasRef = this.offcanvasService.open(
      ReceiptVoucherRestrictionsComponent,
      {
        position: this.translate.currentLang == 'ar' ? 'start' : 'end',
        scroll: true,
        panelClass: 'w-100 w-md-75',
        animation: true,
      }
    );
    offCanvasRef.componentInstance.restrictionsDetails =
      this.receiptVoucherRestrictions;
  }

  async selectInvoiceType(ev: any, i: number): Promise<void> {
    let form = this.linesArray.controls[i];
    let clientId =
      form.get('clientId')!.value?.Id || form.get('clientId')!.value;

    if (!ev) return;
    let commonDefaultSelected = this.defaultSelected.slice(
      this.defaultSelected.length - 3
    );
    if (ev?.value === 1) {
      form.patchValue({ rentInvoiceId: null });
      this.defaultSelected = [
        ...this.defaultSelected.slice(0, 3),
        { field: 'SaleInvoiceId', header: 'salesInvoice' },
        ...commonDefaultSelected,
      ];
      this.getInvoicesByClientId(clientId, i);
    }
    if (ev?.value === 24) {
      form.patchValue({ saleInvoiceId: null });
      this.defaultSelected = [
        ...this.defaultSelected.slice(0, 3),
        { field: 'RentInvoiceId', header: 'rentUnits' },
        ...commonDefaultSelected,
      ];
      this.getRentUnitsByClientId(clientId, i);
    }
    this._selectedColumns = this.defaultSelected;
    await this.InitTable();
  }

  openShiftDetails(): void {
    const offCanvasRef = this.offcanvasService.open(ShiftDataComponent, {
      position: this.translate.currentLang == 'ar' ? 'start' : 'end',
      scroll: true,
      panelClass: 'w-100 w-md-75 w-lg-50',
    });
  }

  selectedSaleInvoice(ev: any, i: number): void {
    let form = this.linesArray.controls[i];
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .get(
          `${apiUrl}/ExtraAndPOS_SaleInvoice/GetInvoicePaidValue?saleInvoiceId=${ev.Id}`
        )
        .pipe(
          tap((res) => {
            if (res.IsSuccess) {
              this.spinner.hide();
              form.patchValue({
                amount: res.Obj.result || 0,
              });
              this.changeAmount();
            }
          })
        )
    );
    // let form = this.linesArray.controls[i];
    // form.patchValue({
    //   amount: ev?.TotalInvoiceAfterVat || 0,
    // });
    // this.changeAmount();
  }

  submit(): void {
    let formValue = {
      ...this.receiptVoucherForm.value,
      docDate: this.helpers.formatDate(this.receiptVoucherForm.value.docDate),
      treasuryTransactionDetails: this.linesArray.value.filter(
        (item: any) =>
          item['clientId'] ||
          item['accTreeId'] ||
          item['bankId'] ||
          item['treasuryId'] ||
          item['supplierId']
      ),
    };
    if (!formValue.treasuryTransactionDetails.length) {
      this.toast.show('addAtLeastOneItem', { classname: Toast.error });
      return;
    }
    this.loadingService.start();
    this.helpers.cleanNullValues(formValue);
    if (this.receiptVoucher) {
      firstValueFrom(
        this.dataService
          .put(`${treasuryManagementApi}/updateTreasury`, formValue)
          .pipe(
            tap((res) => {
              if (res.IsSuccess) {
                this.loadingService.stop();
                this.toast.show(Toast.updated, { classname: Toast.success });
                this.router.navigateByUrl('/receipt-vouchers');
              }
            })
          )
      );
      return;
    }
    firstValueFrom(
      this.dataService
        .post(`${treasuryManagementApi}/CreateTreasury`, formValue)
        .pipe(
          tap((res) => {
            if (res.IsSuccess) {
              this.loadingService.stop();
              this.toast.show(Toast.added, { classname: Toast.success });
              this.router.navigateByUrl('/receipt-vouchers');
            }
          })
        )
    );
  }
}
