import { CommonModule } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';
import { LoadingService } from '@services/loading.service';
import { Component, EventEmitter, inject, Input, Output } from '@angular/core';

@Component({
  standalone: true,
  imports: [CommonModule, TranslateModule],
  selector: 'app-submit-button',
  templateUrl: './submit-button.component.html',
})
export class SubmitButtonComponent {
  @Input() buttonText: string;
  @Input() isDisabled: any;
  @Output() btnClick = new EventEmitter();

  loadingService = inject(LoadingService);

  onClick(event: MouseEvent): void {
    event.stopPropagation();
    if (this.loadingService.isLoading$.getValue()) return;
    this.btnClick.emit();
  }
}
