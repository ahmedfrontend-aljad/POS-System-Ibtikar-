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
import { clientsServicesCalls } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { NgxSpinnerService } from 'ngx-spinner';
import { ButtonModule } from 'primeng/button';
import { CalendarModule } from 'primeng/calendar';
import { InputSwitchModule } from 'primeng/inputswitch';
import { InputTextModule } from 'primeng/inputtext';
import { firstValueFrom } from 'rxjs';
@Component({
  selector: 'app-add-clients-calls',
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
  templateUrl: './add-clients-calls.component.html',
})
export class AddClientsCallsComponent implements OnInit, OnChanges {
  @Input() clientCalls: any;
  @Input() clientIdFromClientPage: number | null = null;
  @Input() clientNameFromClientPage: string = '';

  clientsList: any[] = [];
  users: any[] = [];
  callsForm!: FormGroup;
  isEditMode = false;
  isFromClientPage = false;

  private readonly _HttpClient = inject(HttpClient);
  private readonly _FormBuilder = inject(FormBuilder);
  private readonly _NgbActiveOffcanvas = inject(NgbActiveOffcanvas);
  private readonly _NgxSpinnerService = inject(NgxSpinnerService);
  private readonly _ToastService = inject(ToastService);
  private readonly _DataService = inject(DataService);
  readonly _TranslateService = inject(TranslateService);

  CallType = [
    { Id: 1, NameAr: this._TranslateService.instant('incomingCall') },
    { Id: 2, NameAr: this._TranslateService.instant('outgoingCall') },
  ];

  OutgoingCallStatus = [
    { Id: 1, NameAr: this._TranslateService.instant('scheduled') },
    { Id: 2, NameAr: this._TranslateService.instant('other') },
  ];

  ngOnInit(): void {
    this.initForm();
    this.loadInitData();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['clientIdFromClientPage']) {
      const clientId = changes['clientIdFromClientPage'].currentValue;
      this.isFromClientPage = clientId !== null && clientId !== undefined;

      if (this.isFromClientPage && this.callsForm) {
        this.callsForm.patchValue({
          clientId: this.clientIdFromClientPage,
          clientName: this.clientNameFromClientPage,
        });
      }
    }

    if (changes['clientCalls'] && changes['clientCalls'].currentValue) {
      this.isEditMode = true;
      setTimeout(() => {
        if (this.callsForm && this.clientsList.length) {
          this.patchFormValues();
        }
      }, 100);
    }
  }

  async loadInitData() {
    this._HttpClient
      .get(`${clientsServicesCalls}/ClientCallingInit`)
      .subscribe({
        next: (res: any) => {
          this.clientsList = res.Obj.clients || [];
          this.users = res.Obj.users || [];
        },
        error: (err) => {
          console.error('Error loading init data', err);
        },
      });
  }

  initForm() {
    this.callsForm = this._FormBuilder.group({
      clientId: [this.clientIdFromClientPage || 0, Validators.required],
      clientName: [
        { value: this.clientNameFromClientPage || '', disabled: true },
      ],
      callType: [0],
      outgoingCallStatus: [0],
      callStartTime: [''],
      userId: [0],
      notes: [''],
    });

    if (this.clientCalls) {
      this.isEditMode = true;
      this.patchFormValues();
    }
  }

  patchFormValues() {
    const c = this.clientCalls;

    const clientId = c.ClientId || c.clientId;
    const callType = c.CallType || c.callType || 0;
    const outgoingCallStatus =
      c.OutgoingCallStatus || c.outgoingCallStatus || 0;
    const userId = c.UserId || c.userId || 0;
    const notes = c.Notes || c.notes || '';
    const callStartTime =
      c.CallStartTime || c.callStartTime
        ? new Date(c.CallStartTime || c.callStartTime)
        : null;

    let clientName = '';
    if (clientId && this.clientsList.length > 0) {
      const client = this.clientsList.find((cl) => cl.Id === clientId);
      clientName = client?.NameAr || '';
    }

    this.callsForm.patchValue({
      clientId,
      clientName,
      callType,
      outgoingCallStatus,
      userId,
      notes,
      callStartTime,
    });
  }

  async submit() {
    if (this.callsForm.invalid) {
      this.callsForm.markAllAsTouched();
      return;
    }

    const formData = this.callsForm.getRawValue();
    const apiUrl = this.isEditMode
      ? `${clientsServicesCalls}/UpdateClientCalling?id=${
          this.clientCalls?.Id || this.clientCalls?.id
        }`
      : `${clientsServicesCalls}/CreateClientCalling`;

    this._NgxSpinnerService.show();
    try {
      const request$ = this.isEditMode
        ? this._DataService.put(apiUrl, formData)
        : this._DataService.post(apiUrl, formData);

      const response: any = await firstValueFrom(request$);
      this._NgxSpinnerService.hide();

      if (response?.IsSuccess) {
        this._ToastService.show(
          this.isEditMode
            ? 'Call updated successfully'
            : 'Call added successfully',
          { classname: Toast.success }
        );
        this._NgbActiveOffcanvas.close(true);
      } else {
        this._ToastService.show(response?.Message || 'Something went wrong', {
          classname: Toast.error,
        });
        this._NgbActiveOffcanvas.dismiss();
      }
    } catch (err) {
      this._NgxSpinnerService.hide();
      this._ToastService.show('Failed to save Call', {
        classname: Toast.error,
      });
      console.error(err);
      this._NgbActiveOffcanvas.dismiss();
    }
  }

  cancel() {
    this._NgbActiveOffcanvas.dismiss();
  }
}
