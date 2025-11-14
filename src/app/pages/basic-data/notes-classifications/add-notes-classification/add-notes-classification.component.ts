import { Component, inject, Input, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { notesClassificationsApi } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { ToastService } from '@services/toast-service';
import { NgxSpinnerService } from 'ngx-spinner';
import { firstValueFrom, tap } from 'rxjs';

@Component({
  selector: 'app-add-notes-classification',
  standalone: true,
  imports: [
    EbtikarInputComponent,
    TranslateModule,
    ReactiveFormsModule,
    SubmitButtonComponent,
  ],
  templateUrl: './add-notes-classification.component.html',
})
export class AddNotesClassificationComponent implements OnInit {
  @Input() notesClassification: any;
  notesClassificationForm: FormGroup;

  helpers = inject(HelpersService);
  activeDrawer = inject(NgbActiveOffcanvas);
  fb = inject(FormBuilder);
  dataService = inject(DataService);
  toast = inject(ToastService);
  loadingService = inject(LoadingService);

  ngOnInit(): void {
    this.initForm();
  }

  initForm(): void {
    let id;
    let nameAr;
    let branchId;
    if (this.notesClassification) {
      id = this.notesClassification.Id;
      nameAr = this.notesClassification.NameAr;
      branchId = this.notesClassification.BranchId;
    }
    this.notesClassificationForm = this.fb.group({
      id: [id],
      nameAr: [nameAr, [Validators.required]],
      branchId: [branchId],
    });
  }

  submit(): void {
    this.loadingService.start();
    this.helpers.cleanNullValues(this.notesClassificationForm.value);
    if (this.notesClassification) {
      firstValueFrom(
        this.dataService
          .put(
            `${notesClassificationsApi}/UpdateInvoiceNotes`,
            this.notesClassificationForm.value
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
          `${notesClassificationsApi}/CreateInvoiceNotes`,
          this.notesClassificationForm.value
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
