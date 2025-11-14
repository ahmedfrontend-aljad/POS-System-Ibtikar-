import { Component, inject, Input } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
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

  submit(): void {
    this.modal.close(this.form.value);
  }
}
