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
import { HelpersService } from '@services/helpers.service';
import { nationalitiesApi } from '@constants/api.constant';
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
  selector: 'app-add-nationality',
  templateUrl: './add-nationality.component.html',
})
export class AddNationalityComponent implements OnInit {
  @Input() nationality: any;
  countryForm: FormGroup;

  fb = inject(FormBuilder);
  toast = inject(ToastService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  loadingService = inject(LoadingService);
  activeDrawer = inject(NgbActiveOffcanvas);

  ngOnInit(): void {
    this.initForm();
  }

  initForm(): void {
    let nationalityNameAr;
    let nationalityNameEn;
    let notes;
    if (this.nationality) {
      nationalityNameAr = this.nationality.NameAr;
      nationalityNameEn = this.nationality.NameEn;
      notes = this.nationality.Notes;
    }
    this.countryForm = this.fb.group({
      nationalityNameAr: [nationalityNameAr, [Validators.required]],
      nationalityNameEn: [nationalityNameEn],
      notes: [notes],
    });
  }

  submit(): void {
    this.loadingService.start();
    if (this.nationality) {
      firstValueFrom(
        this.dataService
          .put(
            `${nationalitiesApi}/UpdateNationalityService?id=${this.nationality.Id}`,
            this.countryForm.value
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
        .post(
          `${nationalitiesApi}/CreateNationalityService`,
          this.countryForm.value
        )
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
