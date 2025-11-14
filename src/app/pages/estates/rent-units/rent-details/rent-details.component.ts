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
import { Router } from '@angular/router';

@Component({
  standalone: true,
  imports: [TranslateModule, ReactiveFormsModule, EbtikarInputComponent],
  selector: 'app-rent-details',
  templateUrl: './rent-details.component.html',
})
export class RentDetailsComponent implements OnInit {
  @Input() unit: any;
  @Input() line: any;
  @Input() lineFromApi: any;
  bookingForm: FormGroup;

  fb = inject(FormBuilder);
  modal = inject(NgbActiveModal);
  helpers = inject(HelpersService);
  toast = inject(ToastService);
  router = inject(Router);

  ngOnInit() {
    this.initForm();
  }

  initForm(): void {
    let RoomId = this.router.url.includes('rentBeds')
      ? this.unit?.Roomid
      : this.unit?.Id;
    let RoomComponentId = this.router.url.includes('rentBeds')
      ? this.unit?.Id
      : null;
    let Notes = this.unit?.Notes;
    let NameAr = this.unit?.NameAr;
    let NameEn = this.unit?.NameEn;
    let FloorId = this.unit?.FloorId;
    let RoomType = this.unit?.RoomType;
    let Capacity = this.unit?.Capacity;
    let BranchId = this.unit?.BranchId;
    let BuildingId = this.unit?.BuildingId;
    let RoomCapacity = this.unit?.RoomCapacity;
    let CostCenterId = this.unit?.CostCenterId;
    let CostCenterName = this.unit?.CostCenterName;
    let RentUnitId;
    let RentUnitNo;
    let Price = 0;
    let Quantity = 0;
    let Vat = this.unit?.IsVat ? this.unit?.Vat : 0;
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
      RentUnitId: [RentUnitId],
      RentUnitNo: [RentUnitNo],
      BuildingId: [BuildingId],
      FloorId: [FloorId],
      RoomComponentId: [RoomComponentId],
      RoomId: [RoomId],
      RoomCapacity: [RoomCapacity],
      RoomType: [RoomType],
      Capacity: [Capacity],
      RentFromDate: [RentFromDate, [Validators.required]],
      RentToDate: [RentToDate, [Validators.required]],
      Price: [Price, [Validators.required]],
      Quantity: [Quantity],
      Vat: [Vat],
      TotalPrice: [TotalPrice],
      VatAmount: [VatAmount],
      Discount: [Discount],
      TotalPriceAfterVat: [TotalPriceAfterVat],
      TotalPriceAfterDiscount: [TotalPriceAfterDiscount],
      CostCenterId: [CostCenterId],
      CostCenterName: [CostCenterName],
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
