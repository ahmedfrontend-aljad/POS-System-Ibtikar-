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
import { sectionsApi } from '@constants/api.constant';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { Component, inject, Input, OnInit } from '@angular/core';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
@Component({
  selector: 'app-add-sections',
  standalone: true,
  imports: [
    TranslateModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
  ],
  templateUrl: './add-sections.component.html',
})
export class AddSectionsComponent implements OnInit {
  @Input() section: any;
  sectionForm: FormGroup;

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
    let NameAr;
    let NameEn;
    if (this.section) {
      NameAr = this.section.NameAr;
      NameEn = this.section.NameEn;
    }
    this.sectionForm = this.fb.group({
      NameAr: [NameAr, [Validators.required]],
      NameEn: [NameEn],
    });
  }

  submit(): void {
    this.loadingService.start();
    if (this.section) {
      firstValueFrom(
        this.dataService
          .put(
            `${sectionsApi}/UpdateSectionsService?id=${this.section.Id}`,
            this.sectionForm.value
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
        .post(`${sectionsApi}/CreateSectionsService`, this.sectionForm.value)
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
