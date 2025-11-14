import { Component, inject, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { clientsApi } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { NgxSpinnerService } from 'ngx-spinner';
import { firstValueFrom, tap } from 'rxjs';

@Component({
  standalone: true,
  imports: [
    TranslateModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
  ],
  selector: 'app-add-client-shortcut',
  templateUrl: './add-client-shortcut.component.html',
})
export class AddClientShortcutComponent implements OnInit {
  clientForm: FormGroup;
  clientInit: any;

  fb = inject(FormBuilder);
  spinner = inject(NgxSpinnerService);
  modal = inject(NgbActiveModal);
  dataService = inject(DataService);
  toast = inject(ToastService);
  router = inject(Router);

  ngOnInit() {
    this.initForm();
    this.getPageInit();
  }

  initForm(): void {
    let docNo;
    let nationalID;
    let residentCount;
    let clientCode;
    let nameAr;
    let customerGroups;
    let customerGroupName;
    let phoneNo;
    let prescriptionGlasses;
    let rSph;
    let lSph;
    let rCyl;
    let lCyl;
    let vatClient = false;

    this.clientForm = this.fb.group({
      docNo: [docNo],
      clientCode: [clientCode],
      phoneNo: [phoneNo],
      vatClient: [vatClient],
      customerGroupName: [customerGroupName],
      nameAr: [nameAr, [Validators.required]],
      customerGroups: [customerGroups, [Validators.required]],
      prescriptionGlasses: [prescriptionGlasses],
      rSph: [rSph],
      lSph: [lSph],
      rCyl: [rCyl],
      lCyl: [lCyl],
      nationalID: [nationalID],
      residentCount: [residentCount],
    });
  }

  getPageInit(): void {
    firstValueFrom(
      this.dataService.get(`${clientsApi}/ClientInit`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.clientInit = res.Obj;
            this.clientForm.patchValue({
              docNo: `${this.clientInit.docNo}`,
              clientCode: `${this.clientInit.docNo}`,
            });
          }
        })
      )
    );
  }

  selectClientGroup(ev: any): void {
    this.clientForm.patchValue({
      customerGroupName: ev?.NameAr || null,
    });
  }

  submit(): void {
    this.spinner.show();
    let formValue = {
      ...this.clientForm.value,
      phoneNo: this.clientForm.value.phoneNo?.e164Number,
    };
    firstValueFrom(
      this.dataService.post(`${clientsApi}/CreateClient`, formValue).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.spinner.hide();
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
