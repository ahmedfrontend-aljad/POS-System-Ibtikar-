export const EBTIKARLANG = 'EBTIKARLANG';
export const ACCESS_TOKEN = 'E_K_T';
export const REMEMBER_ME = 'REMEMBER_ME';
export const USER_PROFILE = 'USER_PROFILE';
export const E_USER_RoleSCREENS = 'E_USER_RoleSCREENS';
export const TOKEN_EXPIRE_DATE = 'TOKEN_EXPIRE_DATE';

// export const POS_IMAGE = 'assets/media/Kanan.jpg';
// export const POS_IMAGE = 'assets/media/water-image.jpg';
export const POS_IMAGE = 'assets/media/product.jpg';
// export const POS_IMAGE = 'assets/media/food1.jpg';
// export const POS_IMAGE = 'assets/media/Mashgal.jpg';
// export const POS_IMAGE = 'assets/media/KayanCodeLogo.png';

export const PAGE_SIZE = 10;

export const ZATCA_Token = 'ZATCA_Token';

export const trackBy = (item: any): string => item.Id;

export const Movement_Sources = [
  {
    name: 'salesInvoice',
    value: 1,
    selectAllGroup: 'selectAllGroup',
    selected: false,
    route: '/sales-invoice',
  },
  {
    name: 'salesInvoice',
    value: 20,
    selectAllGroup: 'selectAllGroup',
    selected: false,
    route: '/sales-invoice',
  },
  {
    name: 'salesReturn',
    value: 2,
    selectAllGroup: 'selectAllGroup',
    selected: false,
    route: '/sales-return',
  },
  {
    name: 'purchasesInvoice',
    value: 3,
    selectAllGroup: 'selectAllGroup',
    selected: false,
    route: '/purchase-invoice',
  },
  {
    name: 'purchasesReturn',
    value: 4,
    selectAllGroup: 'selectAllGroup',
    selected: false,
    route: '/purchase-return',
  },
  {
    name: 'inventoryTransfers',
    value: 5,
    selectAllGroup: 'selectAllGroup',
    selected: false,
    route: '/inventory-transfers',
  },
  // {
  //   name: 'treasueyTransaction',
  //   value: 6,
  //   selectAllGroup: 'selectAllGroup',
  //   selected: false,
  //   route: '',
  // },
  {
    name: 'manualRestrictions',
    value: 7,
    selectAllGroup: 'selectAllGroup',
    selected: false,
    route: '/manual-restrictions',
  },
  // {
  //   name: 'gl',
  //   value: 8,
  //   selectAllGroup: 'selectAllGroup',
  //   selected: false,
  //   route: '',
  // },
  {
    name: 'initGl',
    value: 9,
    selectAllGroup: 'selectAllGroup',
    selected: false,
    route: '/initGl',
  },
  // {
  //   name: 'offerSale',
  //   value: 10,
  //   selectAllGroup: 'selectAllGroup',
  //   selected: false,
  //   route: '',
  // },
  {
    name: 'itemsOpeningBalances',
    value: 11,
    selectAllGroup: 'selectAllGroup',
    selected: false,
    route: '/items-opening-balances',
  },
  {
    name: 'stockAdjustment',
    value: 12,
    selectAllGroup: 'selectAllGroup',
    selected: false,
    route: '',
  },
  // {
  //   name: 'CollectionInvoice',
  //   value: 13,
  //   selectAllGroup: 'selectAllGroup',
  //   selected: false,
  //   route: '',
  // },
  // {
  //   name: 'SendAndReceive',
  //   value: 14,
  //   selectAllGroup: 'selectAllGroup',
  //   selected: false,
  //   route: '',
  // },
  {
    name: 'paymentVouchers',
    value: 15,
    selectAllGroup: 'selectAllGroup',
    selected: false,
    route: '/payment-vouchers',
  },
  {
    name: 'receiptVouchers',
    value: 16,
    selectAllGroup: 'selectAllGroup',
    selected: false,
    route: '/receipt-vouchers',
  },
  // {
  //   name: 'CollectingInvoice',
  //   value: 17,
  //   selectAllGroup: 'selectAllGroup',
  //   selected: false,
  //   route: '',
  // },
  // {
  //   name: 'ProductManufacturing',
  //   value: 18,
  //   selectAllGroup: 'selectAllGroup',
  //   selected: false,
  //   route: '',
  // },
  // {
  //   name: 'StoreSales',
  //   value: 19,
  //   selectAllGroup: 'selectAllGroup',
  //   selected: false,
  //   route: '',
  // },
  // {
  //   name: 'MobileSales',
  //   value: 20,
  //   selectAllGroup: 'selectAllGroup',
  //   selected: false,
  //   route: '',
  // },
  // {
  //   name: 'Medical',
  //   value: 21,
  //   selectAllGroup: 'selectAllGroup',
  //   selected: false,
  //   route: '',
  // },
  {
    name: 'receivedCheques',
    value: 22,
    selectAllGroup: 'selectAllGroup',
    selected: false,
    route: '/received-cheques',
  },
  {
    name: 'exchangeCheques',
    value: 23,
    selectAllGroup: 'selectAllGroup',
    selected: false,
    route: '/exchange-cheques',
  },
  {
    name: 'rentUnits',
    value: 24,
    selectAllGroup: 'selectAllGroup',
    selected: false,
    route: '/rent-units',
  },
  {
    name: 'notifyDebit',
    value: 25,
    selectAllGroup: 'selectAllGroup',
    selected: false,
    route: '/notify-debit',
  },
  // {
  //   name: 'notifyCredit',
  //   value: 26,
  //   selectAllGroup: 'selectAllGroup',
  //   selected: false,
  //   route: '/notify-credit',
  // },
  {
    name: 'spendOrder',
    value: 27,
    selectAllGroup: 'selectAllGroup',
    selected: false,
    route: '/spend-order',
  },
  {
    name: 'receiveOrder',
    value: 28,
    selectAllGroup: 'selectAllGroup',
    selected: false,
    route: '/receive-order',
  },

  {
    name: 'itemsCollections',
    value: 30,
    selectAllGroup: 'selectAllGroup',
    selected: false,
    route: '/items-collections',
  },
];
