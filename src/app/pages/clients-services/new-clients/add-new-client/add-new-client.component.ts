import { CommonModule } from '@angular/common';
import { Component, HostListener, inject, OnInit } from '@angular/core';
import {
  FormArray,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import {
  generalLookupsApi,
  nationalitiesApi,
  newClientsApi,
} from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { NgbOffcanvas, NgbOffcanvasModule } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { ToastService } from '@services/toast-service';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { NgxSpinnerService } from 'ngx-spinner';
import { TreeModule } from 'primeng/tree';
import { firstValueFrom, map, tap } from 'rxjs';
import { AddClientMeetingsComponent } from '../../client-meetings/add-client-meetings/add-client-meetings.component';
import { AddEmployeeTaskComponent } from '../../employee-tasks/add-employee-task/add-employee-task.component';

@Component({
  selector: 'app-add-new-client',
  templateUrl: './add-new-client.component.html',
  standalone: true,
  imports: [
    RouterModule,
    InlineSVGModule,
    CommonModule,
    ReactiveFormsModule,
    TranslateModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
    EbtikarSelectComponent,
    TreeModule,
    NgbOffcanvasModule,
  ],
})
export class AddNewClientComponent implements OnInit {
  newClient: any;
  showActivitiesDropdown = false;
  openNotesSection: boolean = false;
  clientsStatus: any[] = [];
  newClientForm: FormGroup;
  nationalities: any[] = [];
  employeeTasks: any[] = [];

  fb = inject(FormBuilder);
  dataService = inject(DataService);
  route = inject(ActivatedRoute);
  router = inject(Router);
  helpers = inject(HelpersService);
  toast = inject(ToastService);
  loadingService = inject(LoadingService);
  spinner = inject(NgxSpinnerService);
  offcanvasService = inject(NgbOffcanvas);
  translate = inject(TranslateService);
  ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.newClient),
        tap((res) => {
          if (res?.IsSuccess) {
            this.newClient = res.Obj;
          }
        })
      )
    );
    this.initForm();
    this.getPageInit();
    this.getClientsStatus();
    this.getNationalities();
  }

  getPageInit(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService.get(`${newClientsApi}/ClentNewInit`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.spinner.hide();
            if (!this.newClient) {
              this.newClientForm.patchValue({ mainCode: `${res.Obj.No}` });
            }
          }
        })
      )
    );
  }

  getClientsStatus(): void {
    firstValueFrom(
      this.dataService.get(`${generalLookupsApi}/ClientStatuesLookup`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.clientsStatus = res.Obj.Data;
          }
        })
      )
    );
  }
  initForm(): void {
    const c = this.newClient || {};

    this.newClientForm = this.fb.group({
      id: [c.Id],
      nameAr: [c.NameAr],
      nameEn: [c.NameEn],
      branchId: [c.BranchId],
      code: [c.Code],
      notes: [c.Notes],
      phoneNo: [c.PhoneNo, [Validators.required]],
      address: [c.Address],
      statuesId: [c.StatuesId],
      nationalAddress: [c.NationalAddress],
      specialNumber: [c.SpecialNumber],
      street: [c.Street],
      district: [c.District],
      governorate: [c.Governorate],
      mainCode: [c.MainCode],
      email: [c.Email],
      facebook: [c.Facebook],
      whatsapp: [c.Whatsapp],
      website: [c.Website],
      clientGuid: [c.ClientGuid],
      nationalityId: [c.NationalityId || null],
      title: [c.Title || null],
      newComment: [''],

      clientComments: this.fb.array([
        this.fb.group({
          comment: ['هذا تعليق تجريبي للعميل', Validators.required],
          clientId: [c.Id || 0],
        }),
      ]),

      clientMeetings: this.fb.array([
        this.createMeetingForm({
          title: 'اجتماع تجريبي للعميل',
          hostId: 1,
          allDay: false,
          location: 'قاعة الاجتماعات رقم 3',
          fromDate: '2025-10-21T10:00:00Z',
          toDate: '2025-10-21T11:00:00Z',
        }),
      ]),
    });
  }

  createMeetingForm(data?: any): FormGroup {
    return this.fb.group({
      title: [data?.title || ''],
      hostId: [data?.hostId || null],
      allDay: [data?.allDay || false],
      location: [data?.location || ''],
      fromDate: [data?.fromDate || ''],
      toDate: [data?.toDate || ''],
    });
  }
  openMeetingModal() {
    const offCanvasRef = this.offcanvasService.open(
      AddClientMeetingsComponent,
      {
        position: this.translate.currentLang === 'ar' ? 'start' : 'end',
        scroll: false,
        panelClass: 'w-100 w-md-75 w-lg-50',
      }
    );

    offCanvasRef.componentInstance.clientMeeting = null;

    if (this.newClient && this.newClient.Id) {
      offCanvasRef.componentInstance.clientIdFromClientPage = this.newClient.Id;
      offCanvasRef.componentInstance.clientNameFromClientPage =
        this.newClient.NameAr || this.newClient.NameEn || '';
    } else {
      const clientName =
        this.newClientForm.get('nameAr')?.value ||
        this.newClientForm.get('nameEn')?.value ||
        'عميل جديد';
      offCanvasRef.componentInstance.clientIdFromClientPage = 0;
      offCanvasRef.componentInstance.clientNameFromClientPage = clientName;
    }

    offCanvasRef.result.then((result) => {
      if (result) {
        this.clientMeetings.push(this.createMeetingForm(result));
      }
    });
  }

  get clientMeetings(): FormArray {
    return this.newClientForm.get('clientMeetings') as FormArray;
  }

  addMeeting(): void {
    this.clientMeetings.push(this.createMeetingForm());
  }

  get clientCommentsArray(): FormArray {
    return this.newClientForm.get('clientComments') as FormArray;
  }

  submit(): void {
    this.loadingService.start();

    let formValue = {
      ...this.newClientForm.value,
      phoneNo: this.newClientForm.value.phoneNo?.e164Number,
      clientComments: this.newClientForm.value.clientComments,
    };

    this.helpers.cleanNullValues(formValue);

    if (this.newClient) {
      firstValueFrom(
        this.dataService
          .put(`${newClientsApi}/UpdateClientNew`, formValue)
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.toast.show(Toast.updated, { classname: Toast.success });
                this.router.navigateByUrl('/new-clients');
              }
            })
          )
      );
      return;
    }

    firstValueFrom(
      this.dataService.post(`${newClientsApi}/CreateClientNew`, formValue).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.loadingService.stop();
            this.toast.show(Toast.added, { classname: Toast.success });
            this.router.navigateByUrl('/new-clients');
          }
        })
      )
    );
  }

  getNationalities(): void {
    firstValueFrom(
      this.dataService.get(`${nationalitiesApi}/GetNationalityService`).pipe(
        tap((res) => {
          if (res?.Obj?.nationality && Array.isArray(res.Obj.nationality)) {
            this.nationalities = res.Obj.nationality.map((item: any) => ({
              nationalityId: item.Id,
              label: item.NameAr,
            }));
          } else {
            this.nationalities = [];
          }
        })
      )
    );
  }

  scrollToSection(sectionId: string): void {
    if (sectionId === 'notes') {
      this.openNotesSection = true;
      setTimeout(() => {
        const element = document.getElementById(sectionId);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 100);
    } else {
      const element = document.getElementById(sectionId);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }

  showOpenActivites() {
    this.showActivitiesDropdown = !this.showActivitiesDropdown;
  }

  toggleActivitiesDropdown(event: Event) {
    event.stopPropagation();
    this.showActivitiesDropdown = !this.showActivitiesDropdown;
  }

  @HostListener('document:click')
  closeDropdown() {
    this.showActivitiesDropdown = false;
  }

  openDrawer(employeeTask?: any): void {
    const offCanvasRef = this.offcanvasService.open(AddEmployeeTaskComponent, {
      position: this.translate.currentLang === 'ar' ? 'start' : 'end',
      scroll: false,
      panelClass: 'w-100 w-md-75 w-lg-50',
    });

    offCanvasRef.componentInstance.fromClient = true;
    offCanvasRef.componentInstance.clientData = this.newClient;

    offCanvasRef.result.then((result) => {
      if (result) {
        this.getEmployeeTasks();
      }
    });
  }

  getEmployeeTasks(): void {
    this.spinner.show();
    this.dataService.get('/api/employee-tasks').subscribe((res: any) => {
      this.employeeTasks = res.Data;
      this.spinner.hide();
    });
  }

  addComment() {
    const newComment = this.newClientForm.get('newComment')?.value;

    if (newComment) {
      const commentsArray = this.newClientForm.get(
        'clientComments'
      ) as FormArray;
      commentsArray.push(
        this.fb.group({
          comment: newComment,
          clientId: this.newClient ? this.newClient.Id : 0,
        })
      );
      this.newClientForm.get('newComment')?.reset();
    }
  }

  cancelComment() {
    this.newClientForm.get('newComment')?.reset();
  }
}
