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
import { workCardApi } from '@constants/api.constant';
import { ToastService } from '@services/toast-service';
import { Component, inject, OnInit } from '@angular/core';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';

@Component({
  standalone: true,
  imports: [
    RouterModule,
    TranslateModule,
    InlineSVGModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
    EbtikarSelectComponent,
  ],
  selector: 'app-add-work-card',
  templateUrl: './add-work-card.component.html',
})
export class AddWorkCardComponent implements OnInit {
  workCard: any;
  workCardForm: FormGroup;
  statusList = [
    { name: 'active', value: 1 },
    { name: 'notActive', value: 2 },
  ];
  allowedList = [
    { name: 'hoursByDays', value: 1 },
    { name: 'hoursByMonths', value: 2 },
  ];
  daysOfWeek: any = [
    {
      value: 1,
      name: 'saturday',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      value: 2,
      name: 'sunday',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      value: 3,
      name: 'monday',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      value: 4,
      name: 'tuesday',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      value: 5,
      name: 'wednesday',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      value: 6,
      name: 'thursday',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      value: 7,
      name: 'friday',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
  ];

  router = inject(Router);
  fb = inject(FormBuilder);
  toast = inject(ToastService);
  route = inject(ActivatedRoute);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  loadingService = inject(LoadingService);

  ngOnInit(): void {
    debugger
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.workCard),
        tap((res) => {
          if (res?.IsSuccess) {
            this.workCard = res.Obj.card;
            console.log(this.workCard);
            console.log(res.Obj);
          }
        })
      )
    );
    this.initForm();
  }

  initForm(): void {
    let cardNameAr;
    let cardNameEn;
    let statusId = 1;
    let unspecifiedHours = false;
    let startWorkTime;
    let endWorkTime;
    let latenessAllowed;
    let latenessAllowedPeriod;
    let latenessAllowedPercent;
    let overTimeAllowed;
    let overTimeAllowedPeriod;
    let overTimeAllowedPercent;
    let holidaysDayIds;
    let notes;
    if (this.workCard) {
      debugger
      cardNameAr = this.workCard.NameAr;
      cardNameEn = this.workCard.NameEn;
      statusId = this.workCard.StatusId;
      unspecifiedHours = this.workCard.UnspecifiedHours;
      startWorkTime = this.workCard.StartWorkTime;
      endWorkTime = this.workCard.EndWorkTime;
      latenessAllowed = this.workCard.LatenessAllowed;
      latenessAllowedPeriod = this.workCard.LatenessAllowedPeriod;
      latenessAllowedPercent = this.workCard.LatenessAllowedPercent;
      overTimeAllowed = this.workCard.OverTimeAllowed;
      overTimeAllowedPeriod = this.workCard.OverTimeAllowedPeriod;
      overTimeAllowedPercent = this.workCard.OverTimeAllowedPercent;
      notes = this.workCard.Notes;
    }
    this.workCardForm = this.fb.group({
      cardNameAr: [cardNameAr, [Validators.required]],
      cardNameEn: [cardNameEn],
      statusId: [statusId],
      unspecifiedHours: [unspecifiedHours],
      startWorkTime: [startWorkTime],
      endWorkTime: [endWorkTime],
      latenessAllowed: [latenessAllowed],
      latenessAllowedPeriod: [latenessAllowedPeriod],
      latenessAllowedPercent: [latenessAllowedPercent],
      overTimeAllowed: [overTimeAllowed],
      overTimeAllowedPeriod: [overTimeAllowedPeriod],
      overTimeAllowedPercent: [overTimeAllowedPercent],
      holidaysDayIds: [holidaysDayIds],
      notes: [notes],
    });
  }

  submit(): void {
    let formValue = {
      ...this.workCardForm.value,
      startWorkTime: this.helpers.formatTime(
        this.workCardForm.value.startWorkTime
      ),
      endWorkTime: this.helpers.formatTime(this.workCardForm.value.endWorkTime),
    };
    this.helpers.cleanNullValues(formValue);

    this.loadingService.start();
    if (this.workCard) {
      firstValueFrom(
        this.dataService
          .put(
            `${workCardApi}/UpdateWorkCardService?id=${this.workCard.Id}`,
            formValue
          )
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.router.navigateByUrl('/work-card');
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
        .post(`${workCardApi}/CreateWorkCardService`, formValue)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.router.navigateByUrl('/work-card');
              this.toast.show(Toast.added, {
                classname: Toast.success,
              });
            }
          })
        )
    );
  }
}
