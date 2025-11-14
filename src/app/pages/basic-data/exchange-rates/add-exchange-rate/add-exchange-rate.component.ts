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
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';

@Component({
  standalone: true,
  imports: [
    TranslateModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
    EbtikarSelectComponent,
  ],
  selector: 'app-add-exchange-rate',
  templateUrl: './add-exchange-rate.component.html',
})
export class AddExchangeRateComponent implements OnInit {
  @Input() exchangeRate: any;
  exchangeRateInit: any;
  exchangeRateForm: FormGroup;

  fb = inject(FormBuilder);
  toast = inject(ToastService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  loadingService = inject(LoadingService);
  activeDrawer = inject(NgbActiveOffcanvas);

  ngOnInit(): void {
    this.initForm();
    this.getExchangeRateInit();
  }

  getExchangeRateInit(): void {
    firstValueFrom(
      this.dataService.get(`${currenciesApi}/CurrencyExchangeInit`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.exchangeRateInit = res.Obj;
            if (!this.exchangeRate) {
              this.exchangeRateForm.patchValue({
                docNo: res.Obj.DocNo,
              });
            }
          }
        })
      )
    );
  }

  initForm(): void {
    let id;
    let docNo;
    let notes;
    let currencyId;
    let currencyName;
    let exchangeRate = 0;
    let docDate = new Date();
    if (this.exchangeRate) {
      id = this.exchangeRate.Id;
      docNo = this.exchangeRate.DocNo;
      notes = this.exchangeRate.Notes;
      currencyId = this.exchangeRate.CurrencyId;
      docDate = new Date(this.exchangeRate.DocDate);
      currencyName = this.exchangeRate.CurrencyName;
      exchangeRate = this.exchangeRate.ExchangeRate;
    }
    this.exchangeRateForm = this.fb.group({
      id: [id],
      docNo: [docNo],
      notes: [notes],
      docDate: [docDate],
      exchangeRate: [exchangeRate],
      currencyName: [currencyName],
      currencyId: [currencyId, [Validators.required]],
    });
  }

  selectCurrency(ev: any): void {
    this.exchangeRateForm.patchValue({
      currencyName: ev?.NameAr || ev?.NameEn || null,
    });
  }

  submit(): void {
    this.loadingService.start();
    let formValue = {
      ...this.exchangeRateForm.value,
      docDate: this.helpers.formatDate(this.exchangeRateForm.value.docDate),
    };
    this.helpers.cleanNullValues(formValue);
    if (this.exchangeRate) {
      firstValueFrom(
        this.dataService
          .put(`${currenciesApi}/UpdateCurrencyExchange`, formValue)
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
        .post(`${currenciesApi}/CreateCurrencyExchange`, formValue)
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
