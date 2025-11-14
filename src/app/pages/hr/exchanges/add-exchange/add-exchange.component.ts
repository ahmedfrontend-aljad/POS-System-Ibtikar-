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
import { exchangesApi } from '@constants/api.constant';
import { LoadingService } from '@services/loading.service';
import { HelpersService } from '@services/helpers.service';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { Component, inject, Input, OnInit } from '@angular/core';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';

@Component({
  standalone: true,
  imports: [
    TranslateModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
  ],
  selector: 'app-add-exchange',
  templateUrl: './add-exchange.component.html',
})
export class AddExchangeComponent implements OnInit {
  @Input() exchange: any;
  exchangeForm: FormGroup;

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
    let nameAr;
    let nameEn;
    let notes;
    let statusId = 1;
    if (this.exchange) {
      nameAr = this.exchange.NameAr;
      nameEn = this.exchange.NameEn;
      notes = this.exchange.Notes;
      statusId = this.exchange.StatusId;
    }
    this.exchangeForm = this.fb.group({
      nameAr: [nameAr, [Validators.required]],
      nameEn: [nameEn],
      notes: [notes],
      statusId: [statusId],
    });
  }

  submit(): void {
    this.loadingService.start();
    if (this.exchange) {
      firstValueFrom(
        this.dataService
          .put(
            `${exchangesApi}/UpdateAllowanceService?id=${this.exchange.Id}`,
            this.exchangeForm.value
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
        .post(`${exchangesApi}/CreateAllowanceService`, this.exchangeForm.value)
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
