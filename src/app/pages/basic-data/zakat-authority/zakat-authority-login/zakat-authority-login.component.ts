import { Component, inject, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { apiUrl } from '@constants/api.constant';
import { ZATCA_Token } from '@constants/general.constant';
import { TranslateModule } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { firstValueFrom, tap } from 'rxjs';

@Component({
  selector: 'app-zakat-authority-login',
  standalone: true,
  imports: [
    TranslateModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
  ],
  templateUrl: './zakat-authority-login.component.html',
})
export class ZakatAuthorityLoginComponent implements OnInit {
  zakatForm: FormGroup;

  fb = inject(FormBuilder);
  dataService = inject(DataService);
  router = inject(Router);
  loadingService = inject(LoadingService);
  helpers = inject(HelpersService);

  ngOnInit(): void {
    this.initForm();
  }

  initForm(): void {
    let userName;
    let password;
    let branchId = 1;
    let companyId = 1;
    let rememberMe = true;
    let getRoles = true;
    // accountNumber: 'ECB9F764-A494-4224-8BC4-DE36EEE5FCD5',
    // accountSecret: 'DC5F5681-3E52-4884-99D8-A1437871A8C6',
    this.zakatForm = this.fb.group({
      userName: [userName, [Validators.required]],
      password: [password, [Validators.required]],
      branchId: [branchId],
      companyId: [companyId],
      rememberMe: [rememberMe],
      getRoles: [getRoles],
    });
  }

  submit(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPos_ZatcaServices/LoginToZatca`,
          this.zakatForm.value
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.helpers.setItemToLocalStorage(ZATCA_Token, res.Obj);
              this.router.navigateByUrl('/zatca-management');
            }
          })
        )
    );
  }
}
