import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { apiUrl } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { TranslateModule } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { ToastService } from '@services/toast-service';
import { NgxSpinnerService } from 'ngx-spinner';
import { firstValueFrom, tap } from 'rxjs';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { LoadingService } from '@services/loading.service';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, TranslateModule, SubmitButtonComponent],
  selector: 'app-sales-settings',
  templateUrl: './sales-settings.component.html',
})
export class SalesSettingsComponent implements OnInit {
  salesSettingsForm: FormGroup;

  fb = inject(FormBuilder);
  toast = inject(ToastService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  loadingService = inject(LoadingService);

  ngOnInit(): void {
    this.getSalesSettings();
    this.initForm();
  }

  initForm(): void {
    let roundToTwoNumbers;
    this.salesSettingsForm = this.fb.group({
      roundToTwoNumbers: [roundToTwoNumbers],
    });
  }

  submit(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .put(
          `${apiUrl}/XtraAndPos_SalesSettings/UpdateSalesSettings`,
          this.salesSettingsForm.value
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.getSalesSettings();
              this.loadingService.stop();
              this.toast.show(Toast.updated, { classname: Toast.success });
            }
          })
        )
    );
  }

  getSalesSettings(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPos_SalesSettings/GetSalesSettings`)
        .pipe(
          tap((res: any) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.helpers.salesSettings.set(res.Obj);
              this.salesSettingsForm.patchValue({
                roundToTwoNumbers: res.Obj?.RoundToTwoNumbers,
              });
            }
          })
        )
    );
  }
}
