import {
  Input,
  Output,
  Component,
  HostBinding,
  EventEmitter,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, TranslateModule, CommonModule],
  selector: 'app-ebtikar-filter-dropdown',
  templateUrl: './ebtikar-filter-dropdown.component.html',
})
export class EbtikarFilterDropdownComponent {
  @Input() disabled = true;
  @Input() filterFooter = true;
  @Input() filterTitle!: string;

  @Output() applyEmitChanged = new EventEmitter();
  @Output() resetEmitChanged = new EventEmitter();

  @HostBinding('attr.data-kt-menu') dataKtMenu = 'true';
  @HostBinding('class') class = 'menu menu-sub menu-sub-dropdown w-250px';

  apply(): void {
    this.applyEmitChanged.emit();
  }

  reset(): void {
    this.resetEmitChanged.emit();
  }
}
