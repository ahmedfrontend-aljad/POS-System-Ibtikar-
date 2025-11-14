import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Toast } from '@enums/toast.enum';
import { firstValueFrom, tap } from 'rxjs';
import { DataService } from '@services/data.service';
import { TranslateModule } from '@ngx-translate/core';
import { ToastService } from '@services/toast-service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { Component, inject, Input, OnInit } from '@angular/core';
import { citiesApi, countriesApi } from '@constants/api.constant';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';

@Component({
  standalone: true,
  imports: [
    ReactiveFormsModule,
    TranslateModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    SubmitButtonComponent,
  ],
  selector: 'app-add-city',
  templateUrl: './add-city.component.html',
})
export class AddCityComponent implements OnInit {
  countries: any[];
  @Input() city: any;
  cityForm: FormGroup;

  fb = inject(FormBuilder);
  toast = inject(ToastService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  activeDrawer = inject(NgbActiveOffcanvas);
  loadingService = inject(LoadingService);

  ngOnInit(): void {
    this.initForm();
    this.getCountries();
  }

  initForm(): void {
    let cityNameAr;
    let cityNameEn;
    let notes;
    let countryId;
    if (this.city) {
      cityNameAr = this.city.NameAr;
      cityNameEn = this.city.NameEn;
      notes = this.city.Notes;
      countryId = this.city.CountryId;
    }
    this.cityForm = this.fb.group({
      cityNameAr: [cityNameAr, [Validators.required]],
      cityNameEn: [cityNameEn],
      notes: [notes],
      countryId: [countryId, [Validators.required]],
    });
  }

  getCountries(): void {
    firstValueFrom(
      this.dataService.get(`${countriesApi}/GetCountryService`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.countries = res.Obj.country;
          }
        })
      )
    );
  }

  submit(): void {
    this.loadingService.start();
    if (this.city) {
      firstValueFrom(
        this.dataService
          .put(
            `${citiesApi}/UpdateCityService?id=${this.city.Id}`,
            this.cityForm.value
          )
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
        .post(`${citiesApi}/CreateCityService`, this.cityForm.value)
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
