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
import { hospitalsApi } from '@constants/api.constant';
import { ToastService } from '@services/toast-service';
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
  selector: 'app-add-hospital',
  templateUrl: './add-hospital.component.html',
})
export class AddHospitalComponent implements OnInit {
  @Input() hospital: any;
  hospitalForm: FormGroup;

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
    let nameAr;
    let nameEn;
    let notes;
    let statusId = 1;
    if (this.hospital) {
      nameAr = this.hospital.NameAr;
      nameEn = this.hospital.NameEn;
      notes = this.hospital.Notes;
      statusId = this.hospital.StatusId;
    }
    this.hospitalForm = this.fb.group({
      nameAr: [nameAr, [Validators.required]],
      nameEn: [nameEn],
      notes: [notes],
      statusId: [statusId],
    });
  }

  submit(): void {
    this.loadingService.start();
    if (this.hospital) {
      firstValueFrom(
        this.dataService
          .put(
            `${hospitalsApi}/UpdateHospitalService?id=${this.hospital.Id}`,
            this.hospitalForm.value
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
        .post(`${hospitalsApi}/CreateHospitalService`, this.hospitalForm.value)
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
