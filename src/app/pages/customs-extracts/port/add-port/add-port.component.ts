import { Component, inject, Input, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { portsApi } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { ToastService } from '@services/toast-service';
import { firstValueFrom, tap } from 'rxjs';

@Component({
  selector: 'app-add-port',
  templateUrl: './add-port.component.html',
  standalone: true,
  imports: [
    TranslateModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
  ],
})
export class AddPortComponent implements OnInit {
  @Input() port: any;
  portForm: FormGroup;

  fb = inject(FormBuilder);
  toast = inject(ToastService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  loadingService = inject(LoadingService);
  activeDrawer = inject(NgbActiveOffcanvas);

  ngOnInit(): void {
    this.initForm();
  }

  initForm(): void {
    let id;
    let branchId;
    let code;
    let nameAr;
    let nameEn;
    let notes;
    if (this.port) {
      id = this.port.Id;
      branchId = this.port.branchId;
      nameAr = this.port.NameAr;
      nameEn = this.port.NameEn;
      notes = this.port.Notes;
      code = this.port.Code;
    }
    this.portForm = this.fb.group({
      id: [id],
      branchId: [branchId],
      nameAr: [nameAr, [Validators.required]],
      code: [code],
      nameEn: [nameEn],
      notes: [notes],
    });
  }

  submit(): void {
    this.loadingService.start();
    this.helpers.cleanNullValues(this.portForm.value);
    if (this.port) {
      firstValueFrom(
        this.dataService
          .put(`${portsApi}/UpdatePort`, this.portForm.value)
          .pipe(
            tap((res: any) => {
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
      this.dataService.post(`${portsApi}/AddPort`, this.portForm.value).pipe(
        tap((res: any) => {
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
