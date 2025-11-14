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
import { apiUrl } from '@constants/api.constant';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { CommonModule } from '@angular/common';

@Component({
  standalone: true,
  imports: [
    ReactiveFormsModule,
    TranslateModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    SubmitButtonComponent,
    CommonModule
  ],
  selector: 'app-add-job-category',
  templateUrl: './add-job-category.component.html',
})
export class AddJobCategoryComponent implements OnInit {
  statusData: any[] = [
    { id: 1, name: 'Active' },
    { id: 2, name: 'Inactive' },
  ]; // Replace with API call if needed
  @Input() jobCategory: any;
  jobCategoryForm: FormGroup;
  isEdit: boolean = false;

  fb = inject(FormBuilder);
  toast = inject(ToastService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  activeDrawer = inject(NgbActiveOffcanvas);
  loadingService = inject(LoadingService);

  ngOnInit(): void {
    this.isEdit = !!this.jobCategory;
    this.initForm();
  }

  initForm(): void {
    let NameAr = this.jobCategory?.NameAr || '';
    let NameEn = this.jobCategory?.NameEn || '';
    let notes = this.jobCategory?.notes || '';
    let StatusId = this.jobCategory?.StatusId || '';
    this.jobCategoryForm = this.fb.group({
      NameAr: [NameAr, [Validators.required]],
      NameEn: [NameEn],
      notes: [notes],
      StatusId: [this.isEdit ? StatusId : 1],
    });
  }

  submit(): void {
    this.loadingService.start();
    if (this.jobCategory) {
      firstValueFrom(
        this.dataService
          .put(
            `${apiUrl}/XtraAndPOS_JobCategory/UpdateJobCategoryService?id=${this.jobCategory.Id}`,
            this.jobCategoryForm.value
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
        .post(`${apiUrl}/XtraAndPOS_JobCategory/CreateJobCategoryService`, this.jobCategoryForm.value)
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