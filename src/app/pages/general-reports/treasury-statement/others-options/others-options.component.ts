import { Component, inject, Input } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';

@Component({
  selector: 'app-others-options',
  templateUrl: './others-options.component.html',
  standalone: true,
  imports: [TranslateModule, SubmitButtonComponent, ReactiveFormsModule],
})
export class OthersOptionsComponent {
  @Input() form: FormGroup;
  modal = inject(NgbActiveModal);

  submit(): void {
    this.modal.close(this.form.value);
  }
}
