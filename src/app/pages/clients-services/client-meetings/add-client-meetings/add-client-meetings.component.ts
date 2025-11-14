import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import {
  Component,
  inject,
  Input,
  OnChanges,
  OnInit,
  SimpleChanges,
} from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { clientsServicesMeeting } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import {
  NgbActiveOffcanvas,
  NgbOffcanvas,
  NgbOffcanvasRef,
} from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { NgxSpinnerService } from 'ngx-spinner';
import { ButtonModule } from 'primeng/button';
import { CalendarModule } from 'primeng/calendar';
import { InputSwitchModule } from 'primeng/inputswitch';
import { InputTextModule } from 'primeng/inputtext';

@Component({
  selector: 'app-add-client-meetings',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    InputTextModule,
    CalendarModule,
    InputSwitchModule,
    ButtonModule,
    EbtikarInputComponent,
    TranslateModule,
    SubmitButtonComponent,
    InlineSVGModule,
    EbtikarSelectComponent,
  ],
  templateUrl: './add-client-meetings.component.html',
})
export class AddClientMeetingsComponent implements OnInit, OnChanges {
  @Input() clientMeeting: any;
  @Input() clientIdFromClientPage: number | null = null;
  @Input() clientNameFromClientPage: string = '';

  clientsList: any[] = [];
  citiesList: any[] = [];
  hostsList: any[] = [];
  meetingForm!: FormGroup;
  isEditMode = false;
  isFromClientPage = false;

  private readonly _HttpClient = inject(HttpClient);
  private readonly _FormBuilder = inject(FormBuilder);
  private readonly _NgbActiveOffcanvas = inject(NgbActiveOffcanvas);
  private readonly _NgxSpinnerService = inject(NgxSpinnerService);
  private readonly _ToastService = inject(ToastService);
  private readonly _DataService = inject(DataService);

  ngOnInit(): void {
    this.isFromClientPage =
      this.clientIdFromClientPage !== null &&
      this.clientIdFromClientPage !== undefined;

    this.initForm();
    this.loadInitData();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['clientMeeting'] && changes['clientMeeting'].currentValue) {
      this.isEditMode = true;
      if (this.meetingForm) {
        this.patchFormValues();
      }
    }

    if (
      changes['clientIdFromClientPage'] &&
      changes['clientIdFromClientPage'].currentValue
    ) {
      this.isFromClientPage = true;
      if (this.meetingForm) {
        this.meetingForm.patchValue({
          clientId: this.clientIdFromClientPage,
          clientName: this.clientNameFromClientPage,
        });
      }
    }
  }
 
  async loadInitData() {
    this._HttpClient
      .get(`${clientsServicesMeeting}/ClientMeetingInit`)
      .subscribe({
        next: (res: any) => {
          this.clientsList = res.Obj.clients || [];
          this.citiesList = res.Obj.cities || [];
          this.hostsList = res.Obj.hosts || [];
        },
        error: (err) => {
          console.error('Error loading init data', err);
        },
      });
  }

  initForm() {
    this.meetingForm = this._FormBuilder.group({
      clientId: [this.clientIdFromClientPage || 0, Validators.required],
      clientName: [
        { value: this.clientNameFromClientPage || '', disabled: true },
      ],
      cityId: [0],
      title: [''],
      hostId: [0],
      allDay: [false],
      location: [''],
      fromDate: [new Date(), Validators.required],
      toDate: [new Date(), Validators.required],
    });

    if (this.clientMeeting) {
      this.isEditMode = true;
      this.patchFormValues();
    }
  }

  patchFormValues() {
    const clientId = this.clientMeeting.ClientId || this.clientMeeting.clientId;

    let clientName = '';
    if (clientId && this.clientsList.length > 0) {
      const client = this.clientsList.find((c) => c.Id === clientId);
      clientName = client?.NameAr || '';
    }

    this.meetingForm.patchValue({
      clientId: clientId,
      clientName: clientName,
      cityId: this.clientMeeting.CityId || this.clientMeeting.cityId || 0,
      title: this.clientMeeting.Title || this.clientMeeting.title || '',
      hostId: this.clientMeeting.HostId || this.clientMeeting.hostId,
      allDay: this.clientMeeting.AllDay || this.clientMeeting.allDay || false,
      location:
        this.clientMeeting.Location || this.clientMeeting.location || '',
      fromDate:
        this.clientMeeting.FromDate || this.clientMeeting.fromDate
          ? new Date(this.clientMeeting.FromDate || this.clientMeeting.fromDate)
          : null,
      toDate:
        this.clientMeeting.ToDate || this.clientMeeting.toDate
          ? new Date(this.clientMeeting.ToDate || this.clientMeeting.toDate)
          : null,
    });
  }

  submit() {
    if (this.meetingForm.valid) {
      const formData = {
        clientId: this.meetingForm.value.clientId,
        cityId: this.meetingForm.value.cityId,
        title: this.meetingForm.value.title,
        hostId: this.meetingForm.value.hostId,
        allDay: this.meetingForm.value.allDay,
        location: this.meetingForm.value.location,
        fromDate: this.meetingForm.value.fromDate,
        toDate: this.meetingForm.value.toDate,
      };

      let apiUrl = '';
      if (this.isEditMode) {
        const id = this.clientMeeting?.Id || this.clientMeeting?.id;
        apiUrl = `${clientsServicesMeeting}/UpdateClientMeeting?id=${id}`;
      } else {
        apiUrl = `${clientsServicesMeeting}/CreateClientMeeting`;
      }

      this._NgxSpinnerService.show();

      const request$ = this.isEditMode
        ? this._DataService.put(apiUrl, formData)
        : this._DataService.post(apiUrl, formData);

      request$.subscribe({
        next: (response: any) => {
          this._NgxSpinnerService.hide();

          if (response?.IsSuccess) {
            this._ToastService.show(
              this.isEditMode
                ? 'Meeting updated successfully'
                : 'Meeting added successfully',
              { classname: Toast.success }
            );
            this._NgbActiveOffcanvas.close(true);
          } else {
            this._ToastService.show(
              response?.Message || 'Something went wrong',
              { classname: Toast.error }
            );
          }
        },
        error: (err) => {
          this._NgxSpinnerService.hide();
          this._ToastService.show('Failed to save meeting', {
            classname: Toast.error,
          });
          console.error(err);
        },
      });
    } else {
      this.meetingForm.markAllAsTouched();
    }
  }

  cancel() {
    this._NgbActiveOffcanvas.dismiss();
  }
}
