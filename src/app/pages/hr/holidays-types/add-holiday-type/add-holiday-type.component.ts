import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Toast } from '@enums/toast.enum';
import { firstValueFrom, map, tap } from 'rxjs';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { DataService } from '@services/data.service';
import { TranslateModule } from '@ngx-translate/core';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { ToastService } from '@services/toast-service';
import { Component, inject, OnInit } from '@angular/core';
import { LoadingService } from '@services/loading.service';
import { holidaysTypesApi } from '@constants/api.constant';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';

@Component({
  standalone: true,
  imports: [
    RouterModule,
    InlineSVGModule,
    TranslateModule,
    ReactiveFormsModule,
    SubmitButtonComponent,
    EbtikarInputComponent,
    EbtikarSelectComponent,
  ],
  selector: 'app-add-holiday-type',
  templateUrl: './add-holiday-type.component.html',
})
export class AddHolidayTypeComponent implements OnInit {
  holidayType: any;
  holidayTypesForm: FormGroup;
  statusList = [
    { name: 'active', value: 1 },
    { name: 'notActive', value: 2 },
  ];
  staticList = [
    { name: 'yes', value: true },
    { name: 'no', value: false },
  ];
  salaryDeductionList = [
    { name: 'withoutSalary', value: 1 },
    { name: 'fullSalary', value: 2 },
    { name: 'halfSalary', value: 3 },
    { name: 'quarterSalary', value: 4 },
  ];

  router = inject(Router);
  fb = inject(FormBuilder);
  toast = inject(ToastService);
  dataService = inject(DataService);
  loadingService = inject(LoadingService);
  route = inject(ActivatedRoute);

  ngOnInit(): void {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.holidaysTypes),
        tap((res) => {
          if (res?.IsSuccess) {
            this.holidayType = res?.Obj;
          }
        })
      )
    );
    this.initForm();
  }

  initForm(): void {
    let nameAr;
    let nameEn;
    let salaryDeduction;
    let maxVacDays = 0;
    let vacRejectPeriod;
    let isMustAlternative;
    let isExtendOrCut;
    let isDeportation;
    let notes;
    let statusId = 1;
    if (this.holidayType) {
      nameAr = this.holidayType?.vac?.NameAr ?? null;
      nameEn = this.holidayType?.vac?.NameEn ?? null;
      salaryDeduction = this.holidayType?.vac?.SalaryDeduction ?? null;
      maxVacDays = this.holidayType?.vac?.MaxVacDays ?? 0;
      vacRejectPeriod = this.holidayType?.vac?.VacRejectPeriod ?? null;
      isMustAlternative = this.holidayType?.vac?.IsMustAlternative ??null;
      isExtendOrCut = this.holidayType?.vac?.IsExtendOrCut ??null;
      isDeportation = this.holidayType?.vac?.IsDeportation ??null;
      notes = this.holidayType?.vac?.Notes ?? '';
      statusId = this.holidayType?.vac?.StatusId ?? 1;
   }
    this.holidayTypesForm = this.fb.group({
      nameAr: [nameAr, [Validators.required]],
      nameEn: [nameEn],
      salaryDeduction: [salaryDeduction],
      maxVacDays: [maxVacDays],
      vacRejectPeriod: [vacRejectPeriod],
      isMustAlternative: [isMustAlternative],
      isExtendOrCut: [isExtendOrCut],
      isDeportation: [isDeportation],
      notes: [notes],
      statusId: [statusId],
    });
  }

  submit(): void {
    this.loadingService.start();
    if (this.holidayType) {
      firstValueFrom(
        this.dataService
          .put(
            `${holidaysTypesApi}/UpdateEmpVacationTypesService?id=${this.holidayType.vac.Id}`,
            this.holidayTypesForm.value
          )
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.router.navigateByUrl('/holidays-types');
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
        .post(
          `${holidaysTypesApi}/CreateEmpVacationTypesService`,
          this.holidayTypesForm.value
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.router.navigateByUrl('/holidays-types');
              this.toast.show(Toast.added, {
                classname: Toast.success,
              });
            }
          })
        )
    );
  }
}
