import { Route } from '@angular/router';
import { ExchangeChequesListComponent } from './exchange-cheques-list/exchange-cheques-list.component';
import { AddExchangeChequeComponent } from './add-exchange-cheque/add-exchange-cheque.component';
import {
  exchangeChequeResolver,
  exchangeChequesResolver,
} from '../accounts.resolver';

export const ExchangeChequesRoutes: Route[] = [
  {
    path: '',
    component: ExchangeChequesListComponent,
    resolve: {
      exchangeCheques: exchangeChequesResolver,
    },
  },
  {
    path: 'add',
    component: AddExchangeChequeComponent,
  },
  {
    path: ':docNo/:branchId',
    component: AddExchangeChequeComponent,
    resolve: {
      exchangeCheque: exchangeChequeResolver,
    },
  },
];
