import {
  FormGroup,
  Validators,
  FormBuilder,
  ReactiveFormsModule,
} from '@angular/forms';
import { Toast } from '@enums/toast.enum';
import { TranslateModule } from '@ngx-translate/core';
import { ToastService } from '@services/toast-service';
import { HelpersService } from '@services/helpers.service';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { Component, inject, Input, OnInit } from '@angular/core';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';

@Component({
  standalone: true,
  imports: [TranslateModule, ReactiveFormsModule, EbtikarInputComponent],
  selector: 'app-rent-car-details',
  templateUrl: './rent-car-details.component.html',
})
export class RentCarDetailsComponent implements OnInit {
  @Input() car: any;
  @Input() line: any;
  @Input() lineFromApi: any;
  bookingForm: FormGroup;

  fb = inject(FormBuilder);
  modal = inject(NgbActiveModal);
  helpers = inject(HelpersService);
  toast = inject(ToastService);

  ngOnInit() {
    this.initForm();
  }

  initForm(): void {
    let Notes = this.car?.Notes;
    let NameAr = this.car?.NameAr;
    let NameEn = this.car?.NameEn;
    let BranchId = this.car?.BranchId;
    let rentCarId;
    let CarId = this.car.Id;
    let Code = this.car.Code;
    let Price = 0;
    let Quantity = 0;
    let Vat = 15;
    let VatAmount = 0;
    let Discount = 0;
    let RentFromDate = new Date();
    let RentToDate = new Date();
    let TotalPrice = 0;
    let TotalPriceAfterVat = 0;
    let TotalPriceAfterDiscount = 0;
    if (this.line) {
      Price = this.line.price;
      Quantity = this.line.quantity;
      Vat = this.line.vat;
      VatAmount = this.line.vatAmount;
      Discount = this.line.discount || 0;
      TotalPrice = this.line.totalPrice;
      TotalPriceAfterVat = this.line.totalPriceAfterVat;
      TotalPriceAfterDiscount = this.line.totalPriceAfterDiscount;
      RentFromDate = new Date(this.line.rentFromDate);
      RentToDate = new Date(this.line.rentToDate);
    }
    this.bookingForm = this.fb.group({
      NameAr: [NameAr],
      NameEn: [NameEn],
      BranchId: [BranchId],
      Notes: [Notes],
      rentCarId: [rentCarId],
      CarId: [CarId],
      RentFromDate: [RentFromDate, [Validators.required]],
      RentToDate: [RentToDate, [Validators.required]],
      Price: [Price, [Validators.required]],
      Quantity: [Quantity],
      Vat: [Vat],
      Code: [Code],
      TotalPrice: [TotalPrice],
      VatAmount: [VatAmount],
      Discount: [Discount],
      TotalPriceAfterVat: [TotalPriceAfterVat],
      TotalPriceAfterDiscount: [TotalPriceAfterDiscount],
    });
  }

  runCalculations(): void {
    let Price: any = this.bookingForm.get('Price')?.value;
    let Quantity: any = this.bookingForm.get('Quantity')?.value;
    let Discount: any = this.bookingForm.get('Discount')?.value;
    let Vat: any = this.bookingForm.get('Vat')?.value;
    let TotalPriceAfterVat: any =
      this.bookingForm.get('TotalPriceAfterVat')?.value;
    let TotalPriceAfterDiscount: any = this.bookingForm.get(
      'TotalPriceAfterDiscount'
    )?.value;

    let TotalPrice = this.helpers.roundToDecimal(true, Price * Quantity);
    TotalPriceAfterDiscount = this.helpers.roundToDecimal(
      true,
      TotalPrice - Discount
    );
    let p3 = this.helpers.roundToDecimal(true, TotalPriceAfterDiscount * Vat);
    let VatAmount = this.helpers.roundToDecimal(true, p3 / 100);
    TotalPriceAfterVat = this.helpers.roundToDecimal(
      true,
      TotalPriceAfterDiscount + VatAmount
    );
    this.bookingForm.patchValue({
      TotalPriceAfterVat,
      VatAmount,
      TotalPrice,
      TotalPriceAfterDiscount,
    });
  }

  checkDate(): void {
    let startDate = this.bookingForm.get('RentFromDate')!.value;
    let toDate = this.bookingForm.get('RentToDate')!.value;
    if (this.helpers.getDaysFromTwoDates(startDate, toDate) < 0) {
      this.toast.show('startDateLargeThanToData', {
        classname: Toast.error,
        delay: 10000,
      });
      this.bookingForm.patchValue({
        RentFromDate: toDate,
      });
      return;
    }
    this.bookingForm.patchValue({
      Quantity: this.helpers.getDaysFromTwoDates(startDate, toDate),
    });
    this.runCalculations();
  }

  addToCard(): void {
    let formValue = {
      ...this.bookingForm.value,
      RentFromDate: this.helpers.formatDate(
        this.bookingForm.value.RentFromDate,
        true
      ),
      RentToDate: this.helpers.formatDate(
        this.bookingForm.value.RentToDate,
        true
      ),
    };
    this.modal.close(formValue);
  }

  runCalculations2(): void {
    let Quantity: any = this.bookingForm.get('Quantity')?.value;
    let vat: any = this.bookingForm.get('Vat')?.value;
    let totalPriceAfterVat: any =
      this.bookingForm.get('TotalPriceAfterVat')?.value;
    let TotalPriceAfterDiscount = this.helpers.roundToDecimal(
      true,
      totalPriceAfterVat / (vat ? 1.15 : 1)
    );
    let VatAmount = this.helpers.roundToDecimal(
      true,
      totalPriceAfterVat - TotalPriceAfterDiscount
    );
    this.bookingForm.patchValue({
      VatAmount,
      TotalPriceAfterDiscount,
      Price: this.helpers.roundToDecimal(
        true,
        TotalPriceAfterDiscount / Quantity
      ),
    });
  }
}
