import { Toast } from '@enums/toast.enum';
import { firstValueFrom, tap } from 'rxjs';
import { RouterModule } from '@angular/router';
import { DataService } from '@services/data.service';
import { TranslateModule } from '@ngx-translate/core';
import { ToastService } from '@services/toast-service';
import { Component, inject, OnInit } from '@angular/core';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { apiUrl, generalLookupsApi } from '@constants/api.constant';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';

@Component({
  standalone: true,
  imports: [
    RouterModule,
    TranslateModule,
    ReactiveFormsModule,
    SubmitButtonComponent,
    EbtikarInputComponent,
    EbtikarSelectComponent,
  ],
  selector: 'app-add-examination',
  templateUrl: './add-examination.component.html',
})
export class AddExaminationComponent implements OnInit {
  clients = [];
  examinationForm: FormGroup;
  clientsApi = `${generalLookupsApi}/CustomerByTerm`;

  fb = inject(FormBuilder);
  toast = inject(ToastService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  loadingService = inject(LoadingService);
  activeDrawer = inject(NgbActiveOffcanvas);

  ngOnInit(): void {
    this.initForm();
    this.getAllClients();
  }

  getAllClients(): void {
    firstValueFrom(
      this.dataService.get(`${generalLookupsApi}/GetClients`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.clients = res.Obj.clients;
            this.examinationForm.patchValue({
              clientId: res.Obj.DefaultClient.Id,
              clientName:
                res.Obj.DefaultClient?.NameAr || res.Obj.DefaultClient?.NameEn,
            });
          }
        })
      )
    );
  }

  initForm(): void {
    let clientId;
    let clientName;
    let clientNameNote;
    let phone;
    let startTime = this.helpers.formatTime(new Date());
    let endTime = this.helpers.formatTime(new Date());
    let price;
    let notes;
    this.examinationForm = this.fb.group({
      clientId: [clientId],
      clientName: [clientName],
      clientNameNote: [clientNameNote],
      phone: [phone],
      startTime: [startTime],
      endTime: [endTime],
      price: [price],
      notes: [notes],
    });
  }

  selectClient(ev: any): void {
    if (!ev) {
      this.examinationForm.patchValue({
        clientName: null,
      });
      return;
    }
    this.examinationForm.patchValue({
      clientName: ev?.NameAr || ev?.NameEn,
    });
  }

  submit(): void {
    this.loadingService.start();
    let formValue = {
      ...this.examinationForm.value,
      startTime: this.helpers.formatTime(this.examinationForm.value.startTime),
      endTime: this.helpers.formatTime(this.examinationForm.value.endTime),
      phone: this.examinationForm.value.phone?.e164Number,
    };
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/IXtraAndPOS_Examination/CreateExaminationNew`,
          formValue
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
