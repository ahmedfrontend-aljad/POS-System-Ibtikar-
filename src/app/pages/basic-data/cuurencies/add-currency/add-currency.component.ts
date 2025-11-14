import {
  FormGroup,
  Validators,
  FormBuilder,
  ReactiveFormsModule,
} from '@angular/forms';
import { Toast } from '@enums/toast.enum';
import { firstValueFrom, tap } from 'rxjs';
import { DataService } from '@services/data.service';
import { TranslateModule } from '@ngx-translate/core';
import { ToastService } from '@services/toast-service';
import { currenciesApi } from '@constants/api.constant';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { Component, inject, Input, OnInit } from '@angular/core';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';

@Component({
  standalone: true,
  imports: [
    TranslateModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
  ],
  selector: 'app-add-currency',
  templateUrl: './add-currency.component.html',
})
export class AddCurrencyComponent implements OnInit {
  @Input() currency: any;
  currencyForm: FormGroup;

  fb = inject(FormBuilder);
  toast = inject(ToastService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  activeDrawer = inject(NgbActiveOffcanvas);
  loadingService = inject(LoadingService);

  ngOnInit(): void {
    this.initForm();
  }

  initForm(): void {
    let id;
    let faka;
    let code;
    let nameAr;
    let nameEn;
    let isDefault;
    if (this.currency) {
      id = this.currency.Id;
      code = this.currency.Code;
      faka = this.currency.Faka;
      nameAr = this.currency.NameAr;
      nameEn = this.currency.NameEn;
      isDefault = this.currency.IsDefault;
    }
    this.currencyForm = this.fb.group({
      id: [id],
      faka: [faka],
      code: [code],
      nameEn: [nameEn],
      isDefault: [isDefault],
      nameAr: [nameAr, [Validators.required]],
    });
  }

  submit(): void {
    this.loadingService.start();
    this.helpers.cleanNullValues(this.currencyForm.value);
    if (this.currency) {
      firstValueFrom(
        this.dataService
          .put(`${currenciesApi}/UpdateCurrency`, this.currencyForm.value)
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.activeDrawer.close(true);
                this.toast.show(Toast.updated, {
                  classname: Toast.success,
                });
              }
            })
          )
      );
      return;
    }
    firstValueFrom(
      this.dataService
        .post(`${currenciesApi}/AddCurrency`, this.currencyForm.value)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.activeDrawer.close(true);
              this.toast.show(Toast.added, {
                classname: Toast.success,
              });
            }
          })
        )
    );
  }
}
