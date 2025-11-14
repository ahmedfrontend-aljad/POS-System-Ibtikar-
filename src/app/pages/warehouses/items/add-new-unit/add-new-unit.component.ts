import { Component, inject, Input, input, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { apiUrl } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { firstValueFrom, tap } from 'rxjs';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { LoadingService } from '@services/loading.service';

@Component({
  selector: 'app-add-new-unit',
  standalone: true,
  imports: [TranslateModule, EbtikarInputComponent, SubmitButtonComponent],
  templateUrl: './add-new-unit.component.html',
})
export class AddNewUnitComponent implements OnInit {
  @Input() title: string;
  unitForm: FormGroup;

  modal = inject(NgbActiveModal);
  fb = inject(FormBuilder);
  dataService = inject(DataService);
  loadingService = inject(LoadingService);
  toast = inject(ToastService);

  ngOnInit(): void {
    this.initForm();
  }

  initForm() {
    let nameAr;
    let nameEn;
    let code;
    this.unitForm = this.fb.group({
      nameAr: [nameAr, [Validators.required]],
      nameEn: [nameEn],
      code: [code],
    });
  }

  submit(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .post(`${apiUrl}/XtraAndPos_ItemsGroupNew/AddUnit`, this.unitForm.value)
        .pipe(
          tap((res) => {
            if (res.IsSuccess) {
              this.loadingService.stop();
              this.modal.close(true);
              this.toast.show(Toast.added, {
                classname: Toast.success,
              });
            }
          })
        )
    );
  }
}
