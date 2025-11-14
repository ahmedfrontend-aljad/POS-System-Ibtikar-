import { Component, inject, Input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { HelpersService } from '@services/helpers.service';
import { EditorModule } from 'primeng/editor';

@Component({
  selector: 'app-contract-editor',
  standalone: true,
  imports: [EditorModule, FormsModule],
  templateUrl: './contract-editor.component.html',
})
export class ContractEditorComponent {
  private readonly _HelpersService = inject(HelpersService);
  private readonly _NgbActiveOffcanvas = inject(NgbActiveOffcanvas);
  @Input() contract: any;
  text: string = '';

  saveContract() {
    const contractData = {
      text: this.text,
      date: new Date(),
    };

    this._HelpersService.saveContracts(contractData);
    this._NgbActiveOffcanvas.close(true);
  }

  closeContract() {
    this._NgbActiveOffcanvas.close(true);
  }
}
