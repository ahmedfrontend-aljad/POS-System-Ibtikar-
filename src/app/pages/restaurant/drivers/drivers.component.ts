import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ToastService } from '@services/toast-service';
import { Toast } from '@enums/toast.enum';
import { TranslateService } from '@ngx-translate/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';
import { DataService } from '@services/data.service';
import { firstValueFrom, tap } from 'rxjs';
import { apiUrl, carsApi } from '@constants/api.constant';
import { USER_PROFILE } from '@constants/general.constant';
import { HelpersService } from '@services/helpers.service';

@Component({
  selector: 'app-drivers',
  templateUrl: './drivers.component.html',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    TranslateModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    InlineSVGModule,
    RouterModule,
  ],
})
export class DriversComponent implements OnInit {
  fb = inject(FormBuilder);
  toast = inject(ToastService);
  translate = inject(TranslateService);
  dataService = inject(DataService);
  router = inject(Router);
  route = inject(ActivatedRoute);
  spinner = inject(NgxSpinnerService);
  helpers = inject(HelpersService);
  driverId: number | null = null;
  driverForm: FormGroup;
  cars: any[];

  vehicleTypes = [
    { Id: 1, NameAr: 'دراجة نارية', NameEn: 'Motorcycle' },
    { Id: 2, NameAr: 'سيارة', NameEn: 'Car' },
  ];

  constructor() {
    this.driverForm = this.fb.group({
      nameAr: ['', [Validators.required, Validators.minLength(2)]],
      phone: ['', [Validators.required, Validators.pattern(/^[0-9]{10,15}$/)]],
      plateNumber: ['', [Validators.required]],
      licenseNumber: ['', [Validators.required]],
      address: ['', [Validators.required]],
      vehicleType: [null, [Validators.required]],
      carId: [],
    });
  }

  ngOnInit(): void {
    this.driverId = this.route.snapshot.paramMap.get('id')
      ? +this.route.snapshot.paramMap.get('id')!
      : null;

    if (this.driverId) {
      this.loadDriverData(this.driverId);
    }
    this.getCars();
  }
  loadDriverData(id: number): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPOS_Driver/GetDriverByIdService?id=${id}`)
        .pipe(
          tap((res) => {
            if (res?.Obj) {
              this.driverForm.patchValue({
                id: res.Obj.Id,
                nameAr: res.Obj.NameAr,
                phone: res.Obj.Phone,
                plateNumber: res.Obj.PlateNumber,
                licenseNumber: res.Obj.LicenseNumber,
                address: res.Obj.Address,
                vehicleType: res.Obj.VehicleType,
                carId: res.Obj.CarId,
              });
              this.spinner.hide();
            }
          })
        )
    );
  }

  getCars(): void {
    firstValueFrom(
      this.dataService.get(`${carsApi}/CarInit`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            console.log(res);
            this.cars = res.Obj.cars;
          }
        })
      )
    );
  }
  submit(): void {
    if (this.driverForm.invalid) {
      this.toast.show('pleaseFillAllFields', { classname: Toast.error });
      this.driverForm.markAllAsTouched();
      return;
    }

    this.spinner.show();
    const driverData = this.driverForm.value;
    const endpoint = this.driverId
      ? `${apiUrl}/XtraAndPOS_Driver/UpdateDriverService?id=${this.driverId}`
      : `${apiUrl}/XtraAndPOS_Driver/CreateDriverService`;

    firstValueFrom(
      this.dataService[this.driverId ? 'put' : 'post'](
        endpoint,
        driverData
      ).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.toast.show(
              this.driverId
                ? 'driverUpdatedSuccessfully'
                : 'driverAddedSuccessfully',
              {
                classname: Toast.success,
              }
            );
            this.spinner.hide();
            this.getRouteOfDrivers();
          }
        })
      )
    );
  }

  getRouteOfDrivers(): void {
    const branchSetting =
      this.helpers.getItemFromLocalStorage(USER_PROFILE)?.BranchSettings;
    if (branchSetting?.WorkWithRestaurants) {
      this.router.navigate(['drivers/']);
    } else if (branchSetting?.WbTransport) {
      this.router.navigate(['driversTransport/']);
    } else {
      this.router.navigate(['driversRentCar/']);
    }
  }

  // دالة مساعدة لعرض أخطاء الحقول
  getErrorMessage(controlName: string): string {
    const control = this.driverForm.get(controlName);
    if (control?.hasError('required')) {
      return this.translate.instant('fieldRequired');
    }
    if (control?.hasError('minlength')) {
      return this.translate.instant('minLengthError');
    }
    if (control?.hasError('pattern')) {
      return this.translate.instant('invalidPhoneNumber');
    }
    return '';
  }
}
