import {
  map,
  tap,
  Subscription,
  debounceTime,
  firstValueFrom,
  distinctUntilChanged,
} from 'rxjs';
import {
  FormGroup,
  FormArray,
  FormBuilder,
  FormControl,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  NgbModal,
  NgbNavModule,
  NgbOffcanvas,
  NgbPaginationModule,
} from '@ng-bootstrap/ng-bootstrap';
import { Toast } from '@enums/toast.enum';
import { ButtonModule } from 'primeng/button';
import { CommonModule } from '@angular/common';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { DataService } from '@services/data.service';
import { trackBy } from '@constants/general.constant';
import { ToastService } from '@services/toast-service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import {
  apiUrl,
  generalLookupsApi,
  rentCarsApi,
} from '@constants/api.constant';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { Component, inject, OnInit, signal } from '@angular/core';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { EbtikarFilterDropdownComponent } from '@components/ebtikar-filter-dropdown/ebtikar-filter-dropdown.component';
import { RentDetailsComponent } from 'src/app/pages/estates/rent-units/rent-details/rent-details.component';
import { RentglListListComponent } from 'src/app/pages/estates/rent-units/rent-gl-list/rent-gl-list.component';
import { RentCarDetailsComponent } from '../rent-car-details/rent-car-details.component';

@Component({
  standalone: true,
  imports: [
    CommonModule,
    ButtonModule,
    NgbNavModule,
    RouterModule,
    TranslateModule,
    InlineSVGModule,
    ReactiveFormsModule,
    NgbPaginationModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
    EbtikarSelectComponent,
    EbtikarFilterDropdownComponent,
  ],
  selector: 'app-add-simple-rent-car',
  templateUrl: './add-simple-rent-car.component.html',
})
export class AddSimpleRentCarComponent implements OnInit {
  pageNo = 1;
  rentUnit: any;
  cars: any[] = [];
  filteredCars: any[] = [];
  carInitObj: any = {};
  customClient: any[] = [];
  rentUnitForm: FormGroup;
  itemsSearchControl = new FormControl();
  totalDiscountControl = new FormControl();
  filterRoomControl = new FormControl(2);
  showSideDetails = signal(true);
  subs: Subscription[] = [];
  roundToTwoNums = true;
  payMethodNumber = 1;
  trackBy = trackBy;
  clientsApi = `${generalLookupsApi}/CustomerByTerm`;
  statusList = [
    { name: 'all', value: 1 },
    { name: 'available', value: 2 },
  ];

  fb = inject(FormBuilder);
  toast = inject(ToastService);
  route = inject(ActivatedRoute);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  translate = inject(TranslateService);
  loadingService = inject(LoadingService);
  offcanvasService = inject(NgbOffcanvas);
  modal = inject(NgbModal);
  router = inject(Router);

  ngOnInit(): void {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.simpleRentCar),
        tap(async (res) => {
          if (res?.IsSuccess) {
            this.rentUnit = {
              ...res?.Obj?.rentCarDto,
              totalCredit: res?.Obj?.CrAmount,
              totalDebt: res?.Obj?.DrAmount,
              gl: res?.Obj?.Gl,
            };
          }
        })
      )
    );
    this.pageInit();
    this.initForm();
    this.subs.push(
      this.itemsSearchControl.valueChanges
        .pipe(
          distinctUntilChanged(),
          debounceTime(500),
          tap((_) => {
            this.filterItems();
          })
        )
        .subscribe()
    );
  }

  filterItems(): void {
    const searchTerm = this.itemsSearchControl?.value?.toLowerCase();
    this.pageNo = 1;
    this.filteredCars = this.cars.filter((room) => {
      const matchesArabic = searchTerm
        ? room.NameAr?.includes(searchTerm)
        : true;
      const matchesEnglish = searchTerm
        ? room.NameEn?.toLowerCase().includes(searchTerm)
        : true;

      return matchesArabic || matchesEnglish;
    });
  }

  pageInit(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService.get(`${rentCarsApi}/RentCarInit`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.loadingService.stop();
            this.carInitObj = res.Obj;
            this.cars = this.carInitObj.Cars;
            this.filteredCars = this.carInitObj.Cars;
            if (!this.rentUnit) {
              this.customClient = [this.carInitObj.DefaultClient];
              this.rentUnitForm.patchValue({
                clientId: this.carInitObj.DefaultClient?.Id,
                clientName: this.carInitObj.DefaultClient?.NameAr,
              });
            }
          }
        })
      )
    );
  }

  changedStatus(ev: any): void {
    if (!ev) return;
    this.cars =
      ev.value === 1
        ? this.carInitObj?.Allcars
        : this.carInitObj?.carsAvailable;
    this.filteredCars = this.cars;
  }

  initForm(): void {
    let id;
    let branchId;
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
    let paymentType = 1;
    let exchangePrice = 1;
    let rentFromDate = new Date();
    let rentToDate;
    if (this.rentUnit) {
      id = this.rentUnit.Id;
      branchId = this.rentUnit.BranchId;
      notes = this.rentUnit?.Notes;
      docDate = new Date(this.rentUnit?.DocDate);
      rentFromDate = new Date(this.rentUnit?.RentFromDate);
      rentToDate = new Date(this.rentUnit?.RentToDate);
      docNo = this.rentUnit?.DocNo;
      docType = this.rentUnit?.DocType;
      clientName = this.rentUnit?.ClientName;
      clientId = this.rentUnit?.ClientId || null;
      totalInvoice = this.rentUnit?.TotalInvoice;
      totalDisc = this.rentUnit.TotalDisc;
      totalInvoiceAfterDisc = this.rentUnit.TotalInvoiceAfterDisc;
      totalInvoiceVatAmount = this.rentUnit.TotalInvoiceVatAmount;
      totalInvoiceAfterVat = this.rentUnit.TotalInvoiceAfterVat;
      cash = this.rentUnit.Cash;
      visa = this.rentUnit.Visa;
      debt = this.rentUnit.Debt;
      paymentType = this.rentUnit?.PaymentType;
      exchangePrice = this.rentUnit?.ExchangePrice;
      this.customClient = [{ Id: clientId, NameAr: clientName }];
      if (this.rentUnit.PaymentType == 1 && this.rentUnit.Cash) {
        this.payMethodNumber = this.rentUnit.Cash && this.rentUnit.Visa ? 2 : 1;
      }
      if (this.rentUnit.PaymentType == 2) {
        this.payMethodNumber = 3;
      }
    }
    this.rentUnitForm = this.fb.group({
      id: [id],
      branchId: [branchId],
      docNo: [docNo],
      clientName: [clientName],
      clientId: [clientId],
      paymentType: [paymentType],
      docDate: [docDate],
      notes: [notes],
      totalDisc: [totalDisc],
      cash: [cash],
      visa: [visa],
      debt: [debt],
      exchangePrice: [exchangePrice],
      docType: [docType],
      totalInvoice: [totalInvoice],
      totalInvoiceAfterDisc: [totalInvoiceAfterDisc],
      totalInvoiceVatAmount: [totalInvoiceVatAmount],
      totalInvoiceAfterVat: [totalInvoiceAfterVat],
      rentFromDate: [rentFromDate, [Validators.required]],
      rentToDate: [rentToDate],
      rentCarDetails: this.fb.array([]),
      // saleInvNotesDto: this.fb.array([]),
    });
    if (this.rentUnit?.RentCarDetails?.length) {
      this.displayRentUnitLines();
    }
  }

  displayRentUnitLines(): void {
    this.rentUnit.RentCarDetails.forEach((line: any, i: number) => {
      this.addNewLine(line);
    });
  }

  get linesArray(): FormArray {
    return this.rentUnitForm.get('rentCarDetails') as FormArray;
  }

  addNewLine(value?: any): void {
    this.linesArray.push(this.newLine(value));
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
      notes = value?.Notes;
      rentCarId = value?.rentCarId;
      carId = value?.CarId;
      rentFromDate = value?.RentFromDate;
      rentToDate = value?.RentToDate;
      price = value?.Price;
      quantity = value?.Quantity;
      vat = value.Vat;
      totalPrice = value.TotalPrice;
      vatAmount = value.VatAmount;
      discount = value.Discount;
      totalPriceAfterVat = value.TotalPriceAfterVat;
      totalPriceAfterDiscount = value?.TotalPriceAfterDiscount;
      code = value?.Code;
    }
    return this.fb.group({
      id: [id],
      code: [code],
      nameAr: [nameAr],
      nameEn: [nameEn],
      branchId: [branchId],
      rentCarId: [rentCarId],
      carId: [carId],
      rentFromDate: [rentFromDate],
      rentToDate: [rentToDate],
      totalPrice: [totalPrice],
      vat: [vat],
      vatAmount: [vatAmount],
      quantity: [quantity],
      price: [price],
      discount: [discount],
      totalPriceAfterVat: [totalPriceAfterVat],
      notes: [notes],
      totalPriceAfterDiscount: [totalPriceAfterDiscount],
    });
  }

  remove(i: number): void {
    this.linesArray.removeAt(i);
    this.getTotalsOfInvoice();
  }

  fillPaymentMethodWithTotal(): void {
    let paymentType = this.rentUnitForm.get('paymentType')!.value;
    let totalNet = this.rentUnitForm.get('totalInvoiceAfterVat')!.value;
    let visa = this.rentUnitForm.get('visa')!.value;
    const paymentValues: any = {
      1: { cash: totalNet - visa, debt: 0 },
      2: { debt: totalNet - visa, cash: 0 },
    };
    if (paymentValues[paymentType]) {
      this.rentUnitForm.patchValue(paymentValues[paymentType]);
    }
  }

  changeInVisa(ev: any): void {
    if (ev.value >= 0) {
      let paymentType = this.rentUnitForm.get('paymentType')!.value;
      let totalNet = this.rentUnitForm.get('totalInvoiceAfterVat')!.value;
      let cash = this.rentUnitForm.get('cash')!.value;
      let debt = this.rentUnitForm.get('debt')!.value;
      const paymentValues: any = {
        1: { cash: totalNet - debt - ev.value },
        2: { debt: totalNet - cash - ev.value },
      };
      if (paymentValues[paymentType]) {
        this.rentUnitForm.patchValue(paymentValues[paymentType]);
      }
    }
  }

  changeInCash(ev: any): void {
    if (ev.value >= 0) {
      let val = ev.value;
      let totalNet = this.rentUnitForm.get('totalInvoiceAfterVat')!.value;
      let visa = this.rentUnitForm.get('visa')!.value;
      this.rentUnitForm.patchValue({
        debt: totalNet - visa - val,
      });
    }
  }

  changeClient(ev: any): void {
    if (!ev) return;
    this.customClient = [ev];
    this.rentUnitForm.patchValue({
      clientName: ev?.NameAr,
    });
  }

  applyDiscount(): void {
    let totalNet = this.rentUnitForm.get('totalNet')!.value;
    let allDiscountValue = this.totalDiscountControl.value / totalNet;
    this.linesArray.controls.forEach((control, i: number) => {
      let totalPriceAfterVat: any = control.get('totalPriceAfterVat')?.value;
      let vatAmount: any = control.get('vatAmount')?.value;
      let discount = totalPriceAfterVat * allDiscountValue - vatAmount;
      control.patchValue({ discount });
    });
  }

  getTotalsOfInvoice(): void {
    let totalInvoice = this.helpers.formArrayTotals(
      this.linesArray,
      'totalPrice'
    );
    let totalInvoiceAfterVat = this.helpers.formArrayTotals(
      this.linesArray,
      'totalPriceAfterVat'
    );
    let totalInvoiceVatAmount = this.helpers.formArrayTotals(
      this.linesArray,
      'vatAmount'
    );
    let totalDisc = this.helpers.formArrayTotals(this.linesArray, 'discount');
    let totalInvoiceAfterDisc = this.helpers.formArrayTotals(
      this.linesArray,
      'totalPriceAfterDiscount'
    );
    this.rentUnitForm.patchValue({
      totalInvoice: this.helpers.roundToDecimal(
        this.roundToTwoNums,
        totalInvoice
      ),
      totalInvoiceAfterVat: this.helpers.roundToDecimal(
        this.roundToTwoNums,
        totalInvoiceAfterVat
      ),
      totalInvoiceVatAmount: this.helpers.roundToDecimal(
        this.roundToTwoNums,
        totalInvoiceVatAmount
      ),
      totalDisc: this.helpers.roundToDecimal(this.roundToTwoNums, totalDisc),
      totalPriceBeforeVat: this.helpers.roundToDecimal(
        this.roundToTwoNums,
        totalInvoiceAfterDisc
      ),
    });
    this.paymentChange({
      target: { value: this.payMethodNumber },
    });
  }

  deleteAllLines(): void {
    this.linesArray.clear();
    this.getTotalsOfInvoice();
  }

  paymentChange(ev: any): void {
    if (ev.target.value == 1) {
      this.payMethodNumber = 1;
      this.rentUnitForm.patchValue({ paymentType: 1 });
    }
    if (ev.target.value == 2) {
      this.payMethodNumber = 2;
      this.rentUnitForm.patchValue({ paymentType: 1 });
    }
    if (ev.target.value == 3) {
      this.payMethodNumber = 3;
      this.rentUnitForm.patchValue({ paymentType: 2 });
    }
    this.fillPaymentMethodWithTotal();
  }

  toggleDetailsSection(): void {
    this.showSideDetails.set(!this.showSideDetails());
  }

  page(ev: any): void {
    this.pageNo = ev;
  }

  openRestrictionsDetails(): void {
    const offCanvasRef = this.offcanvasService.open(RentglListListComponent, {
      position: this.translate.currentLang == 'ar' ? 'start' : 'end',
      scroll: true,
      panelClass: 'w-100 w-md-75',
      animation: true,
    });
    offCanvasRef.componentInstance.glList = this.rentUnit.gl;
    offCanvasRef.componentInstance.glTotalCredit = this.rentUnit.totalCredit;
    offCanvasRef.componentInstance.glTotalDebt = this.rentUnit.totalDebt;
  }

  openCarDetails(car: any): void {
    const modalRef = this.modal.open(RentCarDetailsComponent);
    modalRef.componentInstance.car = car;
    modalRef.result.then((res) => {
      if (res) {
        this.addNewLine(res);
        this.getTotalsOfInvoice();
        this.fillPaymentMethodWithTotal();
      }
    });
  }

  viewUnitDetails(i: number, unitId: any) {
    let form = this.linesArray.controls[i];
    let unit = this.cars.find((room) => room.Id === unitId);
    const modalRef = this.modal.open(RentDetailsComponent);
    modalRef.componentInstance.unit = unit;
    modalRef.componentInstance.line = form.value;
    modalRef.result.then((res) => {
      if (res) {
        form.patchValue({
          rentFromDate: res?.RentFromDate,
          rentToDate: res?.RentToDate,
          price: res?.Price,
          quantity: res?.Quantity,
          vat: res.Vat,
          totalPrice: res.TotalPrice,
          vatAmount: res.VatAmount,
          discount: res.Discount,
          totalPriceAfterVat: res.TotalPriceAfterVat,
          totalPriceAfterDiscount: res?.TotalPriceAfterDiscount,
        });
        this.getTotalsOfInvoice();
        this.fillPaymentMethodWithTotal();
      }
    });
  }

  resetForm() {
    this.rentUnitForm.patchValue({
      id: null,
      branchId: null,
      notes: null,
      docDate: new Date(),
      docNo: null,
      docType: null,
      clientName: null,
      clientId: null,
      totalInvoice: 0,
      totalDisc: 0,
      totalInvoiceAfterDisc: 0,
      totalInvoiceVatAmount: 0,
      totalInvoiceAfterVat: 0,
      cash: 0,
      visa: 0,
      debt: 0,
      paymentType: 1,
      exchangePrice: 1,
      rentFromDate: new Date(),
      rentToDate: null,
      buildingId: null,
    });
    this.linesArray.clear();
  }

  submit(): void {
    let formValue = {
      ...this.rentUnitForm.value,
      rentToDate: this.helpers.formatDate(this.rentUnitForm.value.rentToDate),
      rentFromDate: this.helpers.formatDate(
        this.rentUnitForm.value.rentFromDate
      ),
      rentCarDetails: this.linesArray.controls
        .map((control) => control.value)
        .filter((item: any) => item['carId']),
    };

    if (!formValue?.rentCarDetails?.length) {
      this.toast.show('addAtLeastOneItem', { classname: Toast.error });
      return;
    }
    this.helpers.cleanNullValues(formValue);
    this.loadingService.start();
    if (this.rentUnit) {
      firstValueFrom(
        this.dataService
          .put(`${rentCarsApi}/UpdateRentCar?id=${this.rentUnit.Id}`, formValue)
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.toast.show(Toast.updated, { classname: Toast.success });
                this.router.navigateByUrl('/simpleRentCars');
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
            this.resetForm();
            this.pageInit();
          }
        })
      )
    );
  }
}
