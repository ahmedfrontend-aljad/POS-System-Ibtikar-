import { Component, inject, Input, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { proceduresTypesApi } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { ToastService } from '@services/toast-service';
import { firstValueFrom, tap } from 'rxjs';

@Component({
  selector: 'app-add-procedure-type',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    TranslateModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
  ],
  templateUrl: './add-procedure-type.component.html',
})
export class AddProcedureTypeComponent implements OnInit {
  @Input() procedureType: any;
  procedureTypeForm: FormGroup;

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
    let proceduresNameAr;
    let proceduresNameEn;
    let notes;
    if (this.procedureType) {
      proceduresNameAr = this.procedureType.NameAr;
      proceduresNameEn = this.procedureType.NameEn;
      notes = this.procedureType.Notes;
    }
    this.procedureTypeForm = this.fb.group({
      proceduresNameAr: [proceduresNameAr, [Validators.required]],
      proceduresNameEn: [proceduresNameEn],
      notes: [notes],
    });
  }

  submit(): void {
    this.loadingService.start();
    if (this.procedureType) {
      firstValueFrom(
        this.dataService
          .put(
            `${proceduresTypesApi}/UpdateProceduresService?id=${this.procedureType.Id}`,
            this.procedureTypeForm.value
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
          `${proceduresTypesApi}/CreateProceduresService`,
          this.procedureTypeForm.value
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
