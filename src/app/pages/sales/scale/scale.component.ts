import { Component, OnInit, inject, Input } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { LoadingService } from '@services/loading.service';
import { TranslateService, TranslateModule } from '@ngx-translate/core';
import { ButtonModule } from 'primeng/button';
import { CommonModule } from '@angular/common';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { Toast } from '@enums/toast.enum';
import { firstValueFrom, tap } from 'rxjs';
import { Router, RouterModule } from '@angular/router';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { apiUrl } from '@constants/api.constant';
import { NgbActiveOffcanvas, NgbOffcanvasModule } from '@ng-bootstrap/ng-bootstrap';

@Component({
  selector: 'app-scale-entry-settings',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    ButtonModule,
    TranslateModule,
    InlineSVGModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
    NgbOffcanvasModule
  ],
  templateUrl: './scale.component.html'
})
export class ScaleComponent implements OnInit {
  scaleSettingsForm: FormGroup;
  @Input() scaleEntry: any;
  fb = inject(FormBuilder);
  toast = inject(ToastService);
  router = inject(Router);
  dataService = inject(DataService);
  loadingService = inject(LoadingService);
  translate = inject(TranslateService);
  activeOffcanvas = inject(NgbActiveOffcanvas);

  ngOnInit(): void {
    this.initForm();
  }

  initForm(): void {
    let scaleBarcode = '';
    let productCodeStart = 0;
    let productCodeLength = 0;
    let weightStart = 0;
    let weightLength = 0;
    let priceStart = 0;
    let priceLength = 0;
    let decimalPosition = 0;
    let separator = '';
    let encodingType = '';
    let dateFormat = '';

    if (this.scaleEntry) {
      scaleBarcode = this.scaleEntry.ScaleBarcode ?? '';
      productCodeStart = this.scaleEntry.ProductCodeStart ?? 0;
      productCodeLength = this.scaleEntry.ProductCodeLength ?? 0;
      weightStart = this.scaleEntry.WeightStart ?? 0;
      weightLength = this.scaleEntry.WeightLength ?? 0;
      priceStart = this.scaleEntry.PriceStart ?? 0;
      priceLength = this.scaleEntry.PriceLength ?? 0;
      decimalPosition = this.scaleEntry.DecimalPosition ?? 0;
      separator = this.scaleEntry.Separator ?? '';
      encodingType = this.scaleEntry.EncodingType ?? '';
      dateFormat = this.scaleEntry.DateFormat ?? '';
    }

    this.scaleSettingsForm = this.fb.group({
      id: [this.scaleEntry?.Id ?? 0],
      scaleBarcode: [scaleBarcode],
      productCodeStart: [productCodeStart, Validators.required],
      productCodeLength: [productCodeLength, Validators.required],
      weightStart: [weightStart, Validators.required],
      weightLength: [weightLength, Validators.required],
      priceStart: [priceStart],
      priceLength: [priceLength],
      decimalPosition: [decimalPosition, Validators.required],
      separator: [separator],
      encodingType: [encodingType],
      dateFormat: [dateFormat]
    });
  }

  async submit(): Promise<void> {
    if (this.scaleSettingsForm.invalid) return;

    this.loadingService.start();
    try {
      const formValue = this.scaleSettingsForm.getRawValue();
      if (this.scaleEntry) {
        debugger
        const response = await firstValueFrom(
          this.dataService.put(
            `${apiUrl}/XtraAndPos_ScaleEntry/UpdateScaleEntry?id=${formValue.id}`,
            formValue
          ).pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.activeOffcanvas.close(true);
                this.toast.show('تم تحديث إعدادات الميزان بنجاح', { classname: Toast.success });
              } else {
                this.toast.show(res?.Message || 'فشل تحديث الإعدادات', { classname: Toast.error });
              }
            })
          )
        );
        return;
      }

      const response = await firstValueFrom(
        this.dataService.post(
          `${apiUrl}/XtraAndPos_ScaleEntry/SaveScaleEntry`,
          formValue
        ).pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.activeOffcanvas.close(true);
              this.toast.show('تم حفظ إعدادات الميزان بنجاح', { classname: Toast.success });
            } else {
              this.toast.show(res?.Message || 'فشل حفظ الإعدادات', { classname: Toast.error });
            }
          })
        )
      );
    } catch {
      this.toast.show('فشل حفظ الإعدادات', { classname: Toast.error });
    } finally {
      this.loadingService.stop();
    }
  }
}
