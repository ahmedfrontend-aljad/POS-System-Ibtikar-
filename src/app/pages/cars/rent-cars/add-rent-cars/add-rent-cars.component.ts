import { CommonModule } from '@angular/common';
import {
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
} from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { generalLookupsApi, rentCarsApi } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ColumnValuePipe } from '@pipes/column-value.pipe';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { TableService } from '@services/table.service';
import { ToastService } from '@services/toast-service';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { NgxSpinnerService } from 'ngx-spinner';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { TableModule } from 'primeng/table';
import { firstValueFrom, map, Subscription, tap } from 'rxjs';

@Component({
  selector: 'app-add-rent-cars',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    EbtikarSelectComponent,
    EbtikarInputComponent,
    TableModule,
    ButtonModule,
    TranslateModule,
    MultiSelectModule,
    RouterModule,
    InlineSVGModule,
    FormatValuePipe,
    ColumnValuePipe,
    CommonModule,
    FormsModule,
    SubmitButtonComponent,
  ],
  templateUrl: './add-rent-cars.component.html',
})
export class AddRentCarsComponent implements OnInit {
  @ViewChildren(EbtikarSelectComponent)
  selects!: QueryList<EbtikarSelectComponent>;
  @ViewChildren(EbtikarInputComponent)
  calendars!: QueryList<EbtikarInputComponent>;
  rentCarForm: FormGroup;
  rentCar: any;
  customClient: any[] = [];
  _selectedColumns: any[] = [];
  allColumns: any[] = [];
  subs: Subscription[] = [];
  changedColumns: any;
  columnToFocus: number | null = 0;
  invoiceLineKeys: any[];
  customCars: any = [];
  pageInit: any;
  clientsApi = `${generalLookupsApi}/CustomerByTerm`;
  tableStorage = 'rentCarLines-table';
  defaultStorage = 'rentCarLines-default-selected';
  defaultSelected: any[] = [
    { field: 'CarId', header: 'car' },
    { field: 'Quantity', header: 'quantity' },
    { field: 'Price', header: 'price' },
    { field: 'TotalPrice', header: 'totalPrice' },
    { field: 'RentFromDate', header: 'fromDate' },
    { field: 'RentToDate', header: 'toDate' },
  ];

  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent) {
    if (event.key === 'ArrowDown') {
      if (!this.checkHasEmptyLine()) {
        this.addNewLine();
      }
    }
  }

  fb = inject(FormBuilder);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  tableService = inject(TableService);
  spinner = inject(NgxSpinnerService);
  translate = inject(TranslateService);
  toast = inject(ToastService);
  loadingService = inject(LoadingService);
  router = inject(Router);
  route = inject(ActivatedRoute);

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.rentCar),
        tap((res) => {
          if (res?.IsSuccess) {
            this.rentCar = res.Obj.rentCarDto;
          }
        })
      )
    );
    this.initForm();
    this.getPageInit();
    await this.InitTable();
  }

  getPageInit(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService.get(`${rentCarsApi}/RentCarInit`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.spinner.hide();
            this.pageInit = res.Obj;
            if (!this.rentCar) {
              this.rentCarForm.patchValue({ docNo: this.pageInit.DocNo });
            }
          }
        })
      )
    );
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

  checkHasEmptyLine(): boolean {
    return this.linesArray.controls.some((control) => !control.value['carId']);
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

  columnsReorder(ev: any): void {
    this._selectedColumns = ev.columns;
    this.helpers.setItemToLocalStorage(this.defaultStorage, ev.columns);
  }

  initForm(): void {
    let id;
    let nameAr;
    let nameEn;
    let branchId;
    let code;
    let notes;
    let docDate = new Date();
    let docNo;
    let docType;
    let clientName;
    let clientId;
    let totalInvoice = 0;
    let totalDisc = 0;
    let totalInvoiceAfterDisc = 0;
    let totalInvoiceVatAmount = 0;
    let totalInvoiceAfterVat = 0;
    let cash = 0;
    let visa = 0;
    let debt = 0;
    let paymentType;
    let bankId;
    let bankName;
    let treasuryId;
    let treasuryName;
    let totalDiscafterVat = 0;
    let wbVatlet;
    let rentFromDate;
    let rentToDate;
    if (this.rentCar) {
      id = this.rentCar.Id;
      nameAr = this.rentCar.NameAr;
      nameEn = this.rentCar.NameEn;
      branchId = this.rentCar.BranchId;
      code = this.rentCar.Code;
      notes = this.rentCar.Notes;
      docDate = new Date(this.rentCar.DocDate);
      docNo = this.rentCar.DocNo;
      docType = this.rentCar.DocType;
      clientName = this.rentCar.ClientName;
      clientId = this.rentCar.ClientId;
      totalInvoice = this.rentCar.TotalInvoice;
      totalDisc = this.rentCar.TotalDisc;
      totalInvoiceAfterDisc = this.rentCar.TotalInvoiceAfterDisc;
      totalInvoiceVatAmount = this.rentCar.TotalInvoiceVatAmount;
      totalInvoiceAfterVat = this.rentCar.TotalInvoiceAfterVat;
      cash = this.rentCar.Cash;
      visa = this.rentCar.Visa;
      debt = this.rentCar.Debt;
      paymentType = this.rentCar.PaymentType;
      bankId = this.rentCar.BankId;
      bankName = this.rentCar.BankName;
      treasuryId = this.rentCar.TreasuryId;
      treasuryName = this.rentCar.TreasuryName;
      totalDiscafterVat = this.rentCar.TotalDiscafterVat;
      wbVatlet = this.rentCar.WbVatlet;
      rentFromDate = new Date(this.rentCar.RentFromDate);
      rentToDate = new Date(this.rentCar.RentToDate);
      this.customClient = [{ Id: id, NameAr: clientName }];
    }
    this.rentCarForm = this.fb.group({
      id: [id],
      nameAr: [nameAr],
      nameEn: [nameEn],
      branchId: [branchId],
      code: [code],
      notes: [notes],
      docDate: [docDate],
      docNo: [docNo],
      docType: [docType],
      clientName: [clientName],
      clientId: [clientId],
      totalInvoice: [totalInvoice],
      totalDisc: [totalDisc],
      totalInvoiceAfterDisc: [totalInvoiceAfterDisc],
      totalInvoiceVatAmount: [totalInvoiceVatAmount],
      totalInvoiceAfterVat: [totalInvoiceAfterVat],
      cash: [cash],
      visa: [visa],
      debt: [debt],
      paymentType: [paymentType],
      bankId: [bankId],
      bankName: [bankName],
      treasuryId: [treasuryId],
      treasuryName: [treasuryName],
      totalDiscafterVat: [totalDiscafterVat],
      wbVatlet: [wbVatlet],
      rentFromDate: [rentFromDate],
      rentToDate: [rentToDate],
      rentCarDetails: this.fb.array([this.newLine()]),
    });
    if (this.rentCar?.RentCarDetails?.length) {
      this.linesArray.clear();
      this.rentCar.RentCarDetails.forEach((line: any) => {
        this.addNewLine(line);
      });
    }
  }

  get linesArray(): FormArray {
    return this.rentCarForm.get('rentCarDetails') as FormArray;
  }

  addNewLine(value?: any): void {
    if (value) {
      this.linesArray.push(this.newLine(value));
      return;
    }
    this.linesArray.push(this.newLine());
  }

  remove(i: number): void {
    this.linesArray.removeAt(i);
  }

  newLine(value?: any): FormGroup {
    let id;
    let nameAr;
    let nameEn;
    let branchId;
    let code;
    let notes;
    let rentCarId;
    let carId;
    let rentFromDate;
    let rentToDate;
    let price = 0;
    let quantity = 1;
    let totalPrice = 0;
    let totalPriceAfterVat = 0;
    let totalPriceAfterDiscount = 0;
    let discount = 0;
    let vat = 0;
    let vatAmount = 0;
    if (value) {
      id = value?.Id;
      nameAr = value?.NameAr;
      nameEn = value?.NameEn;
      branchId = value?.BranchId;
      code = value?.Code;
      notes = value?.notes;
      rentCarId = value?.rentCarId;
      carId = value?.carId;
      rentFromDate = new Date(value?.RentFromDate);
      rentToDate = new Date(value?.RentToDate);
      price = value?.Price;
      quantity = value?.Quantity;
      totalPrice = value?.TotalPrice;
      totalPriceAfterVat = value?.TotalPriceAfterVat;
      totalPriceAfterDiscount = value.TotalPriceAfterDiscount;
      discount = value.Discount;
      vat = value.Vat;
      vatAmount = value.VatAmount;
    }
    return this.fb.group({
      id: [id],
      nameAr: [nameAr],
      nameEn: [nameEn],
      branchId: [branchId],
      code: [code],
      notes: [notes],
      rentCarId: [rentCarId],
      carId: [carId],
      rentFromDate: [rentFromDate],
      rentToDate: [rentToDate],
      price: [price],
      quantity: [quantity],
      totalPrice: [totalPrice],
      totalPriceAfterVat: [totalPriceAfterVat],
      totalPriceAfterDiscount: [totalPriceAfterDiscount],
      discount: [discount],
      vat: [vat],
      vatAmount: [vatAmount],
    });
  }

  changeClient(ev: any): void {
    if (!ev) return;
    this.customClient = [ev];
    this.rentCarForm.patchValue({
      clientName: ev?.NameAr,
    });
  }
  runCalculations(i: number) {
    let form = this.linesArray.controls[i];
    let price: any = form.get('price')?.value;
    let qty: any = form.get('quantity')?.value;
    form.patchValue({
      totalPrice: price * qty,
      totalPriceAfterVat: price * qty,
      totalPriceAfterDiscount: price * qty,
    });
    this.rentCarForm.patchValue({
      totalInvoice: this.helpers.formArrayTotals(this.linesArray, 'totalPrice'),
      totalInvoiceAfterVat: this.helpers.formArrayTotals(
        this.linesArray,
        'totalPrice'
      ),
      totalInvoiceAfterDisc: this.helpers.formArrayTotals(
        this.linesArray,
        'totalPrice'
      ),
    });
  }

  selectedCar(ev: any, i: number) {
    let form = this.linesArray.controls[i];
    form.patchValue({
      NameAr: ev?.NameAr || '',
      NameEn: ev?.NameEn || '',
    });
  }

  submit(): void {
    let formValue = {
      ...this.rentCarForm.value,
      rentToDate: this.helpers.formatDate(this.rentCarForm.value.rentToDate),
      rentFromDate: this.helpers.formatDate(
        this.rentCarForm.value.rentFromDate
      ),
      rentCarDetails: this.linesArray.controls
        .map((control) => control.value)
        .filter((item: any) => item['carId'])
        ?.map((item) => ({
          ...item,
          rentFromDate: this.helpers.formatDate(item.rentFromDate),
          rentToDate: this.helpers.formatDate(item.rentToDate),
        })),
    };
    if (!formValue.rentCarDetails.length) {
      this.toast.show('addAtLeastOneItem', { classname: Toast.error });
      return;
    }
    this.helpers.cleanNullValues(formValue);
    this.loadingService.start();

    if (this.rentCar) {
      firstValueFrom(
        this.dataService
          .put(`${rentCarsApi}/UpdateRentCar?id=${this.rentCar.Id}`, formValue)
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.toast.show(Toast.updated, { classname: Toast.success });
                this.router.navigateByUrl('/rentcars');
              }
            })
          )
      );
      return;
    }
    firstValueFrom(
      this.dataService.post(`${rentCarsApi}/CreateRentCar`, formValue).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.loadingService.stop();
            this.toast.show(Toast.added, { classname: Toast.success });
            this.router.navigateByUrl('/rentcars');
          }
        })
      )
    );
  }
}
