import { CommonModule } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';
import { Component, inject, Input } from '@angular/core';
import { EBTIKARLANG } from '@constants/general.constant';
import { HelpersService } from '@services/helpers.service';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';

@Component({
  standalone: true,
  imports: [TranslateModule, CommonModule],
  selector: 'app-confirm-modal',
  templateUrl: './confirm-modal.component.html',
})
export class ConfirmModalComponent {
  @Input({ required: true }) modalInfo: any;
  @Input() deleteConfirmation = true;
  EBTIKARLANG = EBTIKARLANG;

  modal = inject(NgbActiveModal);
  helpers = inject(HelpersService);
}
