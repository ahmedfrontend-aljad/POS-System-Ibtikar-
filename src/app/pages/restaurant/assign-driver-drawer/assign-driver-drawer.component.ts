import { Component, Input, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { LoadingService } from '@services/loading.service';
import { NgxSpinnerService } from 'ngx-spinner';
import { apiUrl } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { firstValueFrom } from 'rxjs';
import { tap } from 'rxjs/operators';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';

@Component({
  standalone: true,
  imports: [
    CommonModule,
    TranslateModule,
    ReactiveFormsModule,
    EbtikarSelectComponent,
    SubmitButtonComponent,
  ],
  selector: 'app-assign-driver-drawer',
  templateUrl: './assign-driver-drawer.component.html',
})
export class AssignDriverDrawerComponent {
  @Input() invoice: any;
  driverForm: FormGroup;
  drivers: any[] = [];

  activeModal = inject(NgbActiveModal);
  fb = inject(FormBuilder);
  dataService = inject(DataService);
  toast = inject(ToastService);
  spinner = inject(NgxSpinnerService);
  loadingService = inject(LoadingService);

  constructor() {
    this.driverForm = this.fb.group({
      driverId: [null, Validators.required],
    });
  }

  ngOnInit(): void {
    this.getDrivers();
    if (this.invoice?.inv?.DriverId) {
      this.driverForm.patchValue({
        driverId: this.invoice.inv.DriverId,
      });
    }
  }

  getDrivers(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPOS_Driver/GetDriverService`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.drivers = res.Obj?.drivers?.map((driver: any) => ({
                Id: driver.Id,
                NameAr: driver.NameAr,
              }));
            }
          }),
          tap(() => this.spinner.hide())
        )
    );
  }

  submit(): void {
    if (this.driverForm.invalid) {
      this.driverForm.markAllAsTouched();
      return;
    }

    this.spinner.show();
    const payload = {
      invoiceId: this.invoice.Id,
      driverId: this.driverForm.get('driverId')?.value,
    };

    firstValueFrom(
      this.dataService
        .put(`${apiUrl}/XtraAndPos_StoreInvoices/updateSalesDriver`, payload)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.toast.show(Toast.updated, { classname: Toast.success });
              this.activeModal.close(true);
            }
          }),
          tap(() => this.spinner.hide())
        )
    );
  }

  close(): void {
    this.activeModal.dismiss();
  }
}