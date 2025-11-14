import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { apiUrl } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { firstValueFrom, tap } from 'rxjs';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { LoadingService } from '@services/loading.service';

@Component({
  standalone: true,
  imports: [
    TranslateModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
  ],
  selector: 'app-add-new-location',
  templateUrl: './add-new-location.component.html',
})
export class AddNewLocationComponent implements OnInit {
  locationForm: FormGroup;

  activeDrawer = inject(NgbActiveOffcanvas);
  fb = inject(FormBuilder);
  toast = inject(ToastService);
  loadingService = inject(LoadingService);
  dataService = inject(DataService);

  ngOnInit(): void {
    this.initForm();
  }

  initForm(): void {
    let nameAr;
    let nameEn;

    this.locationForm = this.fb.group({
      nameAr: [nameAr],
      nameEn: [nameEn],
    });
  }

  submit(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPos_ProjectsService/CreateLocation`,
          this.locationForm.value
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
