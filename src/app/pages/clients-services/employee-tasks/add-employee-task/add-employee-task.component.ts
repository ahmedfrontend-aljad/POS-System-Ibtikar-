import { Component, inject, Input, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { employeeTasksApi, generalLookupsApi } from '@constants/api.constant';
import { USER_PROFILE } from '@constants/general.constant';
import { Toast } from '@enums/toast.enum';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { ToastService } from '@services/toast-service';
import { NgxSpinnerService } from 'ngx-spinner';
import { firstValueFrom, tap } from 'rxjs';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-add-employee-task',
  templateUrl: './add-employee-task.component.html',
  standalone: true,
  imports: [
    CommonModule, 
    TranslateModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
    EbtikarSelectComponent,
  ],
})
export class AddEmployeeTaskComponent implements OnInit {
  @Input() fromClient: boolean = false; 
  @Input() clientData: any = null; 

  @Input() employeeTask: any;
  pageInit: any;
  employeeTaskForm: FormGroup;
  clientsApi = `${generalLookupsApi}/CustomerByTerm`;
  statusList = [
    { name: 'newTask', value: 1 },
    { name: 'delivered', value: 2 },
    { name: 'inProgress', value: 3 },
    { name: 'notCompleted', value: 4 },
    { name: 'notMatch', value: 5 },
    { name: 'refused', value: 6 },
    { name: 'completed', value: 7 },
  ];

  fb = inject(FormBuilder);
  toast = inject(ToastService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  activeDrawer = inject(NgbActiveOffcanvas);
  loadingService = inject(LoadingService);
  spinner = inject(NgxSpinnerService);

  ngOnInit(): void {
    console.log('fromClient:', this.fromClient);
    console.log('clientData:', this.clientData);
    
    this.initForm();
    this.employeeTaskInit();
    
    if (this.fromClient && this.clientData) {
      this.employeeTaskForm.patchValue({
        clientId: this.clientData.Id,
        clientName: this.clientData.NameAr,
      });
    }
  }

  employeeTaskInit(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService.get(`${employeeTasksApi}/EmployeeTaskInit`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.spinner.hide();
            this.pageInit = res?.Obj;
            if (!this.employeeTask) {
              this.employeeTaskForm.patchValue({
                no: `${res.Obj.No}`,
              });
            }
          }
        })
      )
    );
  }

  initForm(): void {
    let id;
    let nameAr;
    let nameEn;
    let branchId;
    let no;
    let notes;
    let statues = 1;
    let clientId;
    let clientName;
    let assignEmployeeId =
      this.helpers.getItemFromLocalStorage(USER_PROFILE)?.EmployeeId;
    let assignEmployeeName =
      this.helpers.getItemFromLocalStorage(USER_PROFILE)?.UserName;
    let employeeId;
    let employeeName;
    let describtion;
    let startDateTime;
    let endDateTime;
    let assignEstimatedTime;
    let employeeEstimatedTime;
    let taskAssignId;
    
    if (this.employeeTask) {
      id = this.employeeTask.Id;
      nameAr = this.employeeTask.NameAr;
      nameEn = this.employeeTask.NameEn;
      branchId = this.employeeTask.BranchId;
      no = this.employeeTask.No;
      notes = this.employeeTask.Notes;
      statues = this.employeeTask.Statues;
      clientId = this.employeeTask?.ClientId || null;
      clientName = this.employeeTask.ClientName;
      assignEmployeeId = this.employeeTask.AssignEmployeeId;
      assignEmployeeName = this.employeeTask.AssignEmployeeName;
      employeeId = this.employeeTask?.EmployeeId || null;
      employeeName = this.employeeTask.EmployeeName;
      describtion = this.employeeTask.Describtion;
      startDateTime = this.employeeTask?.StartDateTime
        ? new Date(this.employeeTask?.StartDateTime)
        : null;
      endDateTime = this.employeeTask?.EndDateTime
        ? new Date(this.employeeTask?.EndDateTime)
        : null;
      assignEstimatedTime = this.employeeTask.AssignEstimatedTime;
      employeeEstimatedTime = this.employeeTask.EmployeeEstimatedTime;
      taskAssignId = this.employeeTask.TaskAssignId;
    }
    
    this.employeeTaskForm = this.fb.group({
      id: [id],
      no: [no],
      notes: [notes],
      nameEn: [nameEn],
      branchId: [branchId],
      nameAr: [nameAr, [Validators.required]],
      assignEmployeeId: [assignEmployeeId],
      assignEmployeeName: [assignEmployeeName],
      employeeId: [employeeId, [Validators.required]],
      employeeName: [employeeName],
      taskAssignId: [taskAssignId],
      clientId: [clientId, [Validators.required]],
      clientName: [clientName],
      statues: [statues, [Validators.required]],
      assignEstimatedTime: [assignEstimatedTime],
      employeeEstimatedTime: [employeeEstimatedTime],
      startDateTime: [startDateTime],
      endDateTime: [endDateTime],
      describtion: [describtion, [Validators.required]],
    });
  }

  changeClient(ev: any): void {
    this.employeeTaskForm.patchValue({
      clientName: ev?.NameAr || null,
    });
  }

  changeEmployee(ev: any): void {
    this.employeeTaskForm.patchValue({
      employeeName: ev?.NameAr || null,
    });
  }

  submit(): void {
    let formValue = {
      ...this.employeeTaskForm.value,
      startDateTime: this.helpers.formatDate(
        this.employeeTaskForm.value.startDateTime,
        true
      ),
      endDateTime: this.helpers.formatDate(
        this.employeeTaskForm.value.endDateTime,
        true
      ),
    };
    
    this.loadingService.start();
    this.helpers.cleanNullValues(formValue);
    
    if (this.employeeTask) {
      firstValueFrom(
        this.dataService
          .put(`${employeeTasksApi}/UpdateEmployeeTask`, formValue)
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
        .post(`${employeeTasksApi}/CreateEmployeeTask`, formValue)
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