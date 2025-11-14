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
import { docTypesApi } from '@constants/api.constant';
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
  selector: 'app-add-document-type',
  templateUrl: './add-document-type.component.html',
})
export class AddDocumentTypeComponent implements OnInit {
  @Input() documentType: any;
  documentTypeForm: FormGroup;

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
    let docNameAr;
    let docNameEn;
    let notes;
    if (this.documentType) {
      docNameAr = this.documentType.NameAr;
      docNameEn = this.documentType.NameEn;
      notes = this.documentType.Notes;
    }
    this.documentTypeForm = this.fb.group({
      docNameAr: [docNameAr, [Validators.required]],
      docNameEn: [docNameEn],
      notes: [notes],
    });
  }

  submit(): void {
    this.loadingService.start();
    if (this.documentType) {
      firstValueFrom(
        this.dataService
          .put(
            `${docTypesApi}/UpdateDocTypesService?id=${this.documentType.Id}`,
            this.documentTypeForm.value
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
          `${docTypesApi}/CreateDocTypesService`,
          this.documentTypeForm.value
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
