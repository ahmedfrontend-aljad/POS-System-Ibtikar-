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
    CommonModule,
  ],
  selector: 'app-add-jobs',
  templateUrl: './add-jobs.component.html',
})
export class AddJobsComponent implements OnInit {
  statusData: any[] = [
    { id: 1, name: 'Active' },
    { id: 2, name: 'Inactive' },
  ]; // Replace with API call if needed
  jobCatData: any[] = [];
  jobDifServiceData: any[] = [];
  jobDifNames: string[] = [];
  @Input() job: any;
  jobForm: FormGroup;
  isEdit: boolean = false;

  fb = inject(FormBuilder);
  toast = inject(ToastService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  activeDrawer = inject(NgbActiveOffcanvas);
  loadingService = inject(LoadingService);

  ngOnInit(): void {
    this.isEdit = !!this.job;
    this.initForm();
    this.getJobCategories();
    this.getOrgStructLevels();
  }

  initForm(): void {
    let NameAr = this.job?.NameAr || '';
    let NameEn = this.job?.NameEn || '';
    let notes = this.job?.notes || '';
    let SNO = this.job?.SNO || null;
    let BranchId = this.job?.BranchId || null;
    let JobCategoryId = this.job?.JobCategoryId || null;
    let MaxJobsNo = this.job?.MaxJobsNo || null;
    let StatusId = this.job?.StatusId || (this.isEdit ? null : 1);
    let Level1Id = this.job?.Level1Id || null;
    let Level2Id = this.job?.Level2Id || null;
    let Level3Id = this.job?.Level3Id || null;
    let Level4Id = this.job?.Level4Id || null;

    this.jobForm = this.fb.group({
      NameAr: [NameAr, [Validators.required]],
      NameEn: [NameEn],
      notes: [notes],
      SNO: [SNO, [Validators.required]],
      BranchId: [BranchId],
      JobCategoryId: [JobCategoryId],
      MaxJobsNo: [MaxJobsNo, [Validators.required]],
      StatusId: [StatusId],
      Level1Id: [Level1Id],
      Level2Id: [Level2Id],
      Level3Id: [Level3Id],
      Level4Id: [Level4Id],
    });
  }


  getJobCategories(): void {
    firstValueFrom(
      this.dataService.get(`${apiUrl}/XtraAndPOS_JobCategory/GetJobCategoryService`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.jobCatData = res.Obj.jobCat;
          }
        })
      )
    );
  }

  getOrgStructLevels(): void {
    firstValueFrom(
      this.dataService.get(`${apiUrl}/XtraAndPOS_JobDifinition/GetOrgStructLevelsService?branchId=1`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.jobDifServiceData = res.Obj;
            this.jobDifNames = res.Obj.map((item: any) => item.LevelName);
          }
        })
      )
    );
  }

  submit(): void {
    this.loadingService.start();
    if (this.job) {
      firstValueFrom(
        this.dataService
          .put(
            `${apiUrl}/XtraAndPOS_JobDifinition/UpdateJobDifinitionService?id=${this.job.Id}`,
            this.jobForm.value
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
        .post(`${apiUrl}/XtraAndPOS_JobDifinition/CreateJobDifinitionService`, this.jobForm.value)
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