import { Component, inject, Input } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';

@Component({
  selector: 'app-report-options',
  templateUrl: './report-options.component.html',
  standalone: true,
  imports: [TranslateModule, SubmitButtonComponent, ReactiveFormsModule],
})
export class ReportOptionsComponent {
  @Input() form: FormGroup;
  modal = inject(NgbActiveModal);

  changeCommonVal(): void {
    this.form.patchValue({
      client: null,
      supplier: null,
      clientAndSupplier: null,
    });
    switch (this.form.get('commonVal')?.value) {
      case 1:
        this.form.patchValue({
          client: true,
        });
        break;
      case 2:
        this.form.patchValue({
          supplier: true,
        });
        break;
      default:
        this.form.patchValue({
          clientAndSupplier: true,
        });
        break;
    }
  }

  submit(): void {
    this.modal.close(this.form.value);
  }
}
