import { Directive, ElementRef, HostListener, Input } from '@angular/core';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { EBTIKARLANG } from '@constants/general.constant';
import { HelpersService } from '@services/helpers.service';

@Directive({
  standalone: true,
  selector: '[appAppArrowFocus]',
})
export class AppArrowFocusDirective {
  @Input() ngSelectComponent: EbtikarSelectComponent;
  @Input() calenderComponent: EbtikarInputComponent;

  constructor(private el: ElementRef, private helpers: HelpersService) {}

  @HostListener('keydown', ['$event']) onKeyDown(event: KeyboardEvent) {
    const td = this.el.nativeElement.closest('td');
    const tr = td.parentElement;
    const allCells: any = Array.from(tr.querySelectorAll('td'));
    const index = allCells.indexOf(td);
    const allRows = Array.from(tr.parentElement.querySelectorAll('tr'));
    const rowIndex = allRows.indexOf(tr);
    let nextIndex: number;
    const isEnglish =
      this.helpers.getItemFromLocalStorage(EBTIKARLANG) === 'en';

    switch (event.key) {
      case 'ArrowLeft':
        nextIndex = isEnglish
          ? Math.max(index - 1, 0)
          : Math.min(index + 1, allCells.length - 1);
        break;
      case 'ArrowRight':
        nextIndex = isEnglish
          ? Math.min(index + 1, allCells.length - 1)
          : Math.max(index - 1, 0);
        break;
      case 'ArrowUp':
        const prevRow: any = rowIndex > 0 ? allRows[rowIndex - 1] : null;
        nextIndex = prevRow
          ? Math.min(index, prevRow.children.length - 1)
          : index;
        this.focusNextElement(prevRow?.children[nextIndex]);
        break;
      case 'ArrowDown':
        const nextRow: any =
          rowIndex < allRows.length - 1 ? allRows[rowIndex + 1] : null;
        nextIndex = nextRow
          ? Math.min(index, nextRow.children.length - 1)
          : index;
        this.focusNextElement(nextRow?.children[nextIndex]);
        break;
      default:
        return;
    }
    if (nextIndex !== undefined && nextIndex !== index) {
      const totalCells = allCells.length;
      while (nextIndex >= 0 && nextIndex < totalCells) {
        const cell = allCells[nextIndex];
        if (cell?.querySelector('input, textarea')) {
          this.focusNextElement(cell);
          break;
        }
        if (event.key === 'ArrowLeft') {
          isEnglish ? nextIndex-- : nextIndex++;
        }
        if (event.key === 'ArrowRight') {
          isEnglish ? nextIndex++ : nextIndex--;
        }
      }
    }
  }

  focusNextElement(cell?: HTMLElement) {
    const input = cell?.querySelector('input, textarea') as HTMLElement;
    this.calenderComponent?.calendar?.hideOverlay();
    this.ngSelectComponent?.ngSelect?.close();
    if (input) {
      input.focus();
    }
  }
}
