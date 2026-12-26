export const nav = {
  home: 'Home',
  scan: 'Scan',
  pos: 'Sell',
  tasks: 'Tasks',
  profile: 'Profile'
}

export const pos = {
  // header — work mode / currency / bill switcher
  workModeLabel: 'Work Mode',
  workModeDomestic: 'Domestic',
  workModeInternational: 'International',
  currencyLabel: 'Currency',
  rateLabel: 'Exchange Rate',
  vatPercentLabel: 'VAT Rate (%)',
  billLabel: 'Bill {n}/{total} ({count})',
  newCartBtn: 'New Bill',
  removeCartBtn: 'Remove Bill',
  confirmRemoveCartTitle: 'Confirm Remove Bill',
  confirmRemoveCartMsg: 'Remove this bill and all its items?',
  helpBtn: 'User Guide',
  pastBillsLabel: 'Past Bills / Cancel Bill',

  // scan bar
  scanCameraBtn: 'Scan Camera',
  scanPlaceholder: 'Enter or scan the product code (new or old)',
  warnEnterCode: 'Please enter a product code',
  errorProductNotFound: 'Product not found',
  errorCheckCode: 'Please check the product code',
  errorNetworkIssue: 'Network issue — please check your internet connection and try again',
  errorNetworkTitle: 'Unable to connect to network',
  warnUnavailableItem: 'This item cannot be sold right now',
  qtyExceedAvailable: 'Qty exceeds available stock',
  remainingQty: '{qty} available',
  successAddProduct: 'Added to cart',

  // scan bar — fullscreen camera
  scanFullscreenTitle: 'Scan Product Code',
  scanFullscreenHint: 'Point at the product code label',
  torchBtn: 'Torch',
  scanDoneBtn: 'Done',
  scanTypeInsteadBtn: 'Enter code instead',
  scanCartCountLabel: 'Cart: {count} item(s)',
  scanCameraErrorTitle: 'Unable to open camera',
  scanCameraErrorPermission: 'Please allow camera access in your browser settings',
  scanCameraErrorNotFound: 'No camera found on this device',
  scanCameraErrorNotSupported: 'This browser does not support camera access — please use HTTPS',
  scanCameraErrorGeneric: 'Unable to open camera — please try again',

  // cart
  cartTitle: 'Cart Items',
  cartEmptyTitle: 'Cart is empty',
  cartEmptySubtitle: 'Scan or search a product to start selling',
  itemFieldPrice: 'Price',
  itemFieldQty: 'Qty',
  itemFieldDiscount: 'Discount (%)',
  itemTotalLabel: 'Total',
  removeItemBtn: 'Remove item',

  // customer chip
  customerTitle: 'Customer',
  customerWalkin: 'Walk-in',
  addCustomerBtn: 'Name/Phone',
  changeCustomerBtn: 'Change',
  customerFormTitle: 'Customer Info',
  fieldCustomerName: 'Customer Name',
  fieldCustomerTel: 'Phone Number',
  placeholderCustomerName: 'Enter customer name',
  placeholderCustomerTel: 'Enter phone number',
  warnEnterNameOrTel: 'Please enter a name or phone number',
  warnEnterNameForNewCustomer: 'Please enter a name to create a new customer',
  successFoundCustomer: 'Found existing customer',
  successCreateCustomer: 'New customer created',

  // customer chip — suggest matching customers while typing
  suggestListTitle: 'Matching customers — tap to select',
  confirmCreateDespiteMatchTitle: 'Create New Customer?',
  confirmCreateDespiteMatchMsg: '{count} existing customer(s) have a similar name/phone. Create a new one anyway?',
  confirmCreateDespiteMatchBtn: 'Create New',

  // summary + checkout
  summaryItemCount: 'Items',
  summaryItemUnit: 'pcs',
  summaryTotalLabel: 'Total',
  summaryVatLabel: 'VAT ({percent}%)',
  summaryEquivalent: 'Equivalent',
  summaryBahtUnit: 'THB',
  checkoutBtn: 'Charge {amount} {unit}',
  checkoutBtnEmpty: 'Charge',

  // checkout sheet — payment collection
  checkoutSheetTitle: 'Collect Payment',
  amountToCollect: 'Amount Due',
  paymentMethodCash: 'Cash',
  paymentMethodTransfer: 'Bank Transfer',
  paymentMethodCheque: 'Cheque (not yet cleared)',
  paymentMethodCreditCard: 'Credit Card',
  paymentMethodAlipay: 'Alipay',
  paymentMethodCredit: 'Not paid yet (Credit)',
  cashQuickExact: 'Exact',
  cashAmountLabel: 'Cash Received',
  changeAmountLabel: 'Change',
  paymentAmountLabel: 'Amount',
  bankLabel: 'Bank',
  bankPlaceholder: 'Select bank',
  branchLabel: 'Branch',
  branchPlaceholder: 'Enter branch',
  referenceNumberLabel: 'Reference No.',
  referenceNumberPlaceholder: 'Enter reference number (optional)',
  paymentDayLabel: 'Credit Days',
  addPaymentBtn: 'Add Payment',
  paymentListTitle: 'Payments Received',
  removePaymentBtn: 'Remove',
  summaryPaid: 'Paid',
  summaryRemaining: 'Remaining',
  confirmPaymentBtn: 'Confirm Payment',
  warnPaymentAmountRequired: 'Please enter an amount',
  warnBankRequired: 'Please select a bank',
  warnBranchRequired: 'Please enter a branch',
  confirmUnderpaidTitle: 'Confirm Outstanding Balance',
  confirmUnderpaidMsg: 'The remaining {amount} {unit} will be recorded as outstanding. Continue?',

  // checkout sheet — confirm payment directly without adding a payment line first
  confirmPaymentBtnWithAmount: 'Confirm Payment {amount} {unit}',
  entryHint: 'Tap "Confirm Payment" directly — use "Add Payment" only for split payments',
  confirmNoPaymentTitle: 'No Payment Recorded',
  confirmNoPaymentMsg: 'This bill will be saved as fully outstanding ({amount} {unit}). Continue?',
  confirmNoPaymentBtn: 'Save as Outstanding',
  confirmNoPaymentCancelBtn: 'Back to Payment',

  // pending — network failure during checkout
  pendingBannerTitle: 'Bill not sent (network issue)',
  pendingBannerMsg: 'No duplicate bill will be created — tap "Resend" to try again',
  resendBtn: 'Resend',
  editCartInsteadBtn: 'Edit Cart Instead',

  // duplicate key guard — first submit (not "Resend") but backend says this bill was already recorded (should not happen)
  errorDuplicateBillTitle: 'This bill was already recorded',
  errorDuplicateBillMsg: 'This bill was already recorded. Please start a new bill and try again.',

  // done view — checkout complete
  doneTitle: 'Sale Complete',
  doneInvoiceLabel: 'Invoice No.',
  doneSoLabel: 'Sale Order No.',
  doneGrandTotal: 'Grand Total',
  donePaid: 'Paid',
  doneRemaining: 'Outstanding',
  shareReceiptBtn: 'Share Receipt',
  printA4InvoiceBtn: 'Tax Invoice (A4)',
  printA4InvoiceErrorMsg: 'Failed to load tax invoice data',
  sellMoreBtn: 'Sell More',
  viewAllBillsBtn: 'View All Bills',
  shareUnavailableMsg: 'This device cannot share files directly — the receipt will be downloaded instead',

  // print queue — send receipt to the booth printer queue (for iOS which cannot use Web Bluetooth)
  viewReceiptBtn: 'View Receipt',
  sendToPrintBtn: 'Send to Print',
  receiptPreviewTitle: 'Receipt Preview',
  receiptActualSizeBtn: 'Actual Size',
  receiptZoomBtn: 'Zoom',
  printQueueEnqueueErrorMsg: 'Failed to send to print queue. Please try again.',
  printQueueStatusPending: 'Sent to queue — printing at booth...',
  printQueueStatusPrinted: 'Printed',
  printQueueStatusFailed: 'Print failed',

  // receipt-print-action — view/reprint receipt from the bill list page
  receiptLoadErrorMsg: 'Unable to load receipt data. Please try again.'
}

export const scan = {
  scanPlaceholder: 'Enter or scan product code (new or old code)',
  cameraBtn: 'Scan with camera',
  emptyTitle: 'Scan or enter a product code',
  emptySubtitle: 'to view product details',
  actionZoneTitle: 'Actions',
  createCostPlanBtn: 'Create Cost Plan',
  updateStockBtn: 'Update Stock',
  printLabelBtn: 'Print Label',
  changeLocationBtn: 'Change Location',
  futureFeaturesNote: 'Some action features will be developed in the future',
  warnEnterCode: 'Please enter production number or stock code',
  errorProductNotFound: 'Product not found',
  errorCheckCode: 'Please check the production number or stock code',
  errorLookupFailed: 'Product lookup failed (HTTP {status}). Please try again.',
  successCreateCostPlan: 'Cost Plan No.: {planNumber}',
  successCreateCostPlanTitle: 'Cost plan created successfully',

  // product-detail-card
  productNoImage: 'No Image',
  productNewCode: 'Stock No. (New):',
  productOldCode: 'Stock No. (Old):',
  productCode: 'Product Code:',
  productMold: 'Mold:',
  productNameEn: 'Product Name (EN):',
  productNameTh: 'Product Name (TH):',
  productType: 'Product Type:',
  productSize: 'Size:',
  productMetalColor: 'Gold/Silver Color:',
  productMetalType: 'Gold/Silver Type:',
  productWo: 'W.O.:',
  productPrice: 'Price:',
  productPriceUnit: 'Baht',
  productLocation: 'Location:',
  productMaterialTitle: 'Materials',
  productGold: 'Gold:',
  productGoldUnit: 'grams',
  productDiamond: 'Diamond:',
  productDiamondUnit: 'carats',
  productGem: 'Gem:',
  productGemUnit: 'carats',
  productRemark: 'Remark:'
}

export const dashboard = {
  quickActionsTitle: 'Topics',
  scanQrLabel: 'Scan QR',
  quotationLabel: 'Quotation',
  invoiceLabel: 'Invoice',
  rfidBindLabel: 'Bind RFID Tag',
  stockCheckLabel: 'Stock Check',
  myJobsTitle: 'My Jobs',
  viewAllBtn: 'View All',
  emptyJobTitle: 'No jobs',
  emptyJobSubtitle: 'No jobs in the system yet',
  confirmCancelJob: 'Do you want to cancel job "{jobRunning}"?',
  confirmCancelTitle: 'Confirm Cancel'
}

export const stockProduct = {
  title: 'Stock Check',
  searchPlaceholder: 'Search stock number',
  filterBtn: 'Filter',
  filterTitle: 'Search Filters',
  apply: 'Apply Filter',
  empty: 'No products found',
  loadMore: 'Load more',
  tabInfo: 'Info',
  tabBalance: 'Balance',
  tabCost: 'Cost',
  tabHistory: 'History',
  qtyOnHand: 'On Hand',
  qtyReserved: 'Reserved',
  availableShort: 'Available',
  lotBadge: 'This Lot',
  skuTotalLabel: 'SKU Total',
  selectVersion: 'Select version',
  notFoundTitle: 'Product not found',
  loadingText: 'Loading...',

  // customer gallery card (detail-info)
  customerGalleryTitle: 'Customer Photos',
  customerGalleryEmpty: 'No photos yet — the customer link page will show no photo',
  galleryCaptionSku: 'This piece only: {n}',
  galleryCaptionMold: 'Design {mold}: {n}',
  manageGalleryBtn: 'Manage Photos'
}

export const stockProductPhotos = {
  codeHint: 'Customers see up to 4 photos · this-piece photos shown first',
  skuGroupTitle: 'This Piece Only (Shown First)',
  moldGroupTitle: 'Design {mold} Photos',
  moldGroupSub: 'Used by {count} pieces',
  slotFullHint: 'Already 4 photos (maximum)',
  captureBtn: 'Take Photo',
  pickBtn: 'Choose Photo',
  scopeLabel: 'Add to',
  scopeMoldOption: 'Every piece of this design ({count})',
  scopeSkuOption: 'This piece only',
  photoOptionsAria: 'Photo {n} options',
  primaryBadge: 'Main',
  hiddenBadge: 'Not shown to customer',
  warnScopeFull: 'This group already has 4 photos. Delete an old one before adding a new one.',
  warnTooMany: 'Only {free} more photo(s) allowed in this group. Only the first ones were selected.',
  uploadErrorGeneric: 'Failed to upload photo. Please try again.',
  retryBtn: 'Retry',
  actionSheetTitle: 'Manage this photo',
  actionSetPrimary: 'Set as main photo',
  actionMoveLeft: 'Move left',
  actionMoveRight: 'Move right',
  confirmDeleteTitle: 'Confirm delete photo',
  confirmDeleteMsg: 'Delete this photo from the customer page?'
}

export const tasks = {
  pageTitle: 'My Jobs',
  pageSubtitle: 'All jobs list',
  filterAll: 'All',
  filterActive: 'In Progress',
  filterCompleted: 'Completed',
  emptyTitle: 'No jobs',
  emptySubtitle: 'No jobs in the system yet',
  loadMoreBtn: 'Load More',
  confirmCancelJob: 'Do you want to cancel job "{jobRunning}"?',
  confirmCancelTitle: 'Confirm Cancel'
}

export const profile = {
  personalInfoItem: 'Personal Info',
  changePasswordItem: 'Change Password',
  notificationsItem: 'Notifications',
  logoutBtn: 'Logout',
  confirmLogoutTitle: 'Logout',
  defaultUserName: 'User',
  defaultRole: 'Pending Approval'
}

export const quotation = {
  // Loading state
  loadingText: 'Loading...',

  // index
  dateFilterLabel: 'Quotation Date',
  dateFilterPlaceholder: 'Select date',
  unknownCustomer: 'Unknown Customer',
  loadMoreBtn: 'Load More',
  emptyTitle: 'No Quotations',
  emptySubtitle: 'No quotations found for the selected date',

  // detail
  detailInfoTitle: 'Quotation Info',
  detailNumberLabel: 'No.:',
  detailDateLabel: 'Date:',
  detailCurrencyLabel: 'Currency:',
  detailExchangeRateLabel: 'Exchange Rate:',
  detailRemarkLabel: 'Remark:',
  customerInfoTitle: 'Customer Info',
  customerNameLabel: 'Customer Name:',
  customerPhoneLabel: 'Tel:',
  customerEmailLabel: 'Email:',
  customerAddressLabel: 'Address:',
  itemsTitle: 'Items ({count})',
  itemPriceLabel: 'Price:',
  itemQtyLabel: 'Qty:',
  itemDiscountLabel: 'Discount:',
  itemTotalLabel: 'Total:',
  summaryTitle: 'Price Summary',
  summaryTotal: 'Total ({currency})',
  summaryEquivalentThb: 'Equivalent (THB)',
  summarySpecialDiscount: 'Special Discount',
  summarySpecialAddition: 'Special Surcharge',
  summaryGrandTotal: 'Grand Total',
  createSoBtn: 'Create Sale Order',
  exportPdfBtn: 'Export PDF',
  exportingPdfBtn: 'Generating PDF...',
  errorLoadTitle: 'Not Found',
  errorLoadSubtitle: 'Unable to load quotation data',
  retryBtn: 'Try Again',
  errorExportPdf: 'Error exporting PDF',
  errorTitle: 'Error'
}

export const notifications = {
  pageTitle: 'Notifications',
  emptyTitle: 'No pending items',
  emptySubtitle: 'You have cleared all notifications',
  allModulesTab: 'All',
  overdueDays: 'Overdue {days} days',
  loadMoreBtn: 'Load More',
  openBtn: 'Open',
  snoozeBtn: 'Snooze',
  doneBtn: 'Done',
  openUnsupportedHint: 'Not supported on mobile yet',
  severityCrit: 'Critical',
  severityWarn: 'Action needed',
  severityInfo: 'For your information'
}

export const saleIndex = {
  pageTitle: 'Invoice',
  unknownCustomer: 'Unknown Customer',
  loadMoreBtn: 'Load More',
  soEmptyTitle: 'No Sale Orders',
  soEmptySubtitle: 'No sale orders created by you yet',
  invoiceEmptyTitle: 'No Invoices',
  invoiceEmptySubtitle: 'No invoices created by you yet',
  createSoBtn: 'Create Sale Order',
  totalLabel: 'Total',
  bahtUnit: 'Baht',
  itemsUnit: 'items',

  // list-filter-bar
  searchFieldNumber: 'Bill Number',
  searchFieldCustomer: 'Customer Name',
  searchPlaceholderNumber: 'Search by bill number',
  searchPlaceholderCustomer: 'Search by customer name',
  searchBtn: 'Search',
  clearBtn: 'Clear',
  scopeMine: 'Mine',
  scopeAll: 'All Booth'
}

export const costVersion = {
  // Header
  headerTitle: 'Cost Version Detail',

  // Loading / empty states
  loadingText: 'Loading...',
  emptyTitle: 'Not Found',
  emptySubtitle: 'Unable to load appraisal data',
  retryBtn: 'Try Again',

  // Stock info card
  stockInfoTitle: 'Stock Information',
  stockNumberLabel: 'Stock No.:',
  runningLabel: 'Appraisal No.:',
  createDateLabel: 'Create Date:',
  createByLabel: 'Created By:',

  // Customer info card
  customerInfoTitle: 'Customer Information',
  customerCodeLabel: 'Customer Code:',
  customerNameLabel: 'Customer Name:',
  customerTelLabel: 'Tel:',
  customerEmailLabel: 'Email:',
  customerAddressLabel: 'Address:',

  // Currency conversion card
  currencyTitle: 'Currency Conversion',
  currencyUnitLabel: 'Currency',
  currencyRateLabel: 'Exchange Rate (1 unit = ? THB)',
  currencyUnitPlaceholder: 'e.g. US$, EUR',
  currencyRatePlaceholder: 'e.g. 33.50',

  // Cost details card
  costDetailsTitle: 'Cost Items',
  equivalentBaht: 'Equivalent {amount} THB',
  tagPriceLabel: 'Tag Price (× {multiplier})',

  // Cost item table
  tableQty: 'Qty',
  tablePricePerUnit: 'Price/Unit',
  tableWeight: 'Weight',
  tablePricePerWeight: 'Price/Weight',
  tableTotal: 'Total',

  // Cost groups
  groupGold: 'Gold Items',
  groupGem: 'Material Items',
  groupWorker: 'Craftsman Items',
  groupEmbed: 'Embed Items',
  groupEtc: 'Additional Items',

  // Remark card
  remarkTitle: 'Remark',

  // Export PDF button
  exportPdfBtn: 'Export PDF',
  exportingPdfBtn: 'Generating PDF...',

  // Alerts
  warnNoCostVersion: 'Appraisal data not found',
  warnLoadingStock: 'Loading stock data, please wait',
  successExportPdf: 'PDF exported successfully',
  successTitle: 'Success',
  errorExportPdf: 'Error exporting PDF',
  errorTitle: 'Error'
}

export const components = {
  jobCard: {
    // job-card.vue has no hardcoded Thai text (uses store data)
  }
}

export const sale = {
  // Loading state
  loadingText: 'Loading...',

  // add-item-method-selector
  methodAppraisal: 'From Appraisal List',
  methodScan: 'Scan Product',

  // appraisal-job-list
  loadingAppraisalJobs: 'Loading appraisal list...',
  emptyAppraisalTitle: 'No Appraisal Items',
  emptyAppraisalSubtitle: 'No completed appraisal jobs yet',
  warnItemAlreadyAdded: 'This item has already been added',

  // customer-form
  customerSectionTitle: 'Customer Info',
  btnSearchCustomer: 'Search Customer',
  btnCreateCustomer: 'Add New Customer',
  fieldCustomerName: 'Customer Name',
  fieldCustomerTel: 'Phone Number',
  fieldCustomerEmail: 'Email',
  fieldCustomerAddress: 'Address',

  // customer-create-modal
  createModalTitle: 'Add New Customer',
  btnClose: 'Close',
  btnSave: 'Save',
  fieldCustomerCode: 'Customer Code',
  fieldCustomerType: 'Customer Type',
  placeholderCustomerCode: 'CUST-YYMMDD-XXXX',
  placeholderCustomerType: 'Select customer type',
  fieldNameTh: 'Thai Name',
  fieldNameEn: 'English Name',
  placeholderNameTh: 'Customer Name (Thai)',
  placeholderNameEn: 'Customer Name (English)',
  placeholderAddress: 'Contact address',
  fieldTel: 'Phone Number',
  placeholderTel: 'Contact phone number',
  placeholderEmail: "email{'@'}example.com",
  fieldContactName: 'Contact Person',
  placeholderContactName: 'Contact person name',
  placeholderRemark: 'Remark (optional)',
  warnEnterCodeAndName: 'Please enter customer code and name',
  warnSelectType: 'Please select customer type',
  warnIncompleteTitle: 'Incomplete Information',
  successCreateCustomer: 'Customer added successfully',

  // customer-search-modal
  searchModalTitle: 'Search Customer',
  searchPlaceholder: 'Customer name, customer code...',
  loadMoreBtn: 'Load More',
  searchEmptyFound: 'No customers found',
  searchEmptyPrompt: 'Please search for a customer',

  // item-card
  itemCostLabel: 'Cost',
  itemCostUnit: 'Baht',
  itemFieldPrice: 'Tag Price/piece',
  itemFieldQty: 'Quantity',
  itemFieldDiscount: 'Discount %',
  itemTotalLabel: 'Total',
  itemTotalUnit: 'Baht',
  qtyExceedAvailable: 'Qty exceeds available stock',
  itemSourceAppraisal: 'Appraisal',
  itemSourceQuotation: 'Quotation',
  itemSourceScan: 'Scan',

  // item-list
  itemListTitle: 'Items ({count})',
  itemListEmpty: 'No items in the list yet',

  // so-item-card
  soItemFieldCode: 'Product Code',
  soItemFieldPrice: 'Price',
  soItemFieldQty: 'Quantity',
  soItemFieldDiscount: 'Discount',
  soItemTotalLabel: 'Total',
  soItemTotalUnit: 'Baht',
  soItemPriceUnit: 'Baht',
  soItemDiscountUnit: '%',
  statusConfirmed: 'Confirmed',
  statusInvoicedItem: 'Invoiced',

  // so-summary
  summaryItemCount: 'Item Count',
  summaryItemUnit: 'items',
  summaryTotalLabel: 'Total',
  summaryEquivalent: 'Equivalent',
  summaryBahtUnit: 'Baht',

  // invoice-creation-form
  invoiceFormTitle: 'Create Invoice',
  invoiceNoSection: 'Invoice No. (DK)',
  invoiceNoPlaceholder: 'Enter Invoice number (optional)',
  invoiceItemsSection: 'Select Items',
  invoiceSelectAll: 'Select All ({count} items)',
  invoiceSummarySection: 'Price Summary ({currency})',
  invoiceFob: 'F.O.B Bangkok (Items Total)',
  invoiceSpecialDiscount: 'Special Discount',
  invoiceSpecialAddition: 'Special Surcharge',
  invoiceAfterAdjust: 'Total After Adjustment',
  invoiceFreight: 'Freight & Insurance',
  invoiceBeforeVat: 'Total Before VAT',
  invoiceVat: 'VAT (%)',
  invoiceVatAmount: 'VAT Amount',
  invoiceGrandTotal: 'Invoice Total',
  invoicePaymentSection: 'Payment Information',
  invoicePaymentMethod: 'Payment Method',
  invoicePaymentDays: 'Payment Term (days)',
  invoicePaymentCash: 'Pay Immediately',
  invoiceDeposit: 'Deposit ({currency})',
  invoiceDepositApply: 'Deduct Deposit ({currency})',
  invoiceDepositBalanceHint: 'Remaining SO deposit balance {balance} {currency}',
  invoiceNoDepositBalance: 'No deposit balance — if the customer pays a deposit, close this window and record it in the sale order deposit section first, then create the invoice',
  invoiceRemaining: 'Remaining Balance',
  invoiceCreateBtn: 'Create Invoice ({count} items)',
  invoiceWarnSelectItems: 'Please select at least 1 item',
  invoiceConfirmTitle: 'Create Invoice',
  invoiceConfirmMsg: 'Confirm create Invoice with {count} items?',
  invoiceErrConfirmStock: 'Unable to confirm stock',
  invoiceErrCreate: 'Unable to create invoice',
  invoiceReloadFailed: 'Could not load the latest sale order. Press "Reload sale order", then check the items before creating the invoice',
  invoiceNoAvailableItems: 'No items are available to invoice. Press "Cancel" to see the latest status',
  invoiceReloadBtn: 'Reload sale order',
  invoiceSuccessMsg: 'Invoice No.: {number}',
  invoiceSuccessTitle: 'Invoice created successfully',

  // invoice-detail-view
  invoiceDetailTitle: 'Invoice Info',
  invoiceDetailNumber: 'Invoice No.:',
  invoiceDetailSoNumber: 'SO No.:',
  invoiceDetailCreateDate: 'Create Date:',
  invoiceDetailCreateBy: 'Created By:',
  invoiceDetailCurrency: 'Currency:',
  invoiceCustomerTitle: 'Customer Info',
  invoiceCustomerName: 'Customer Name:',
  invoiceCustomerTel: 'Tel:',
  invoiceCustomerAddress: 'Address:',
  invoiceItemsTitle: 'Items ({count})',
  invoiceFobLabel: 'F.O.B Bangkok (Subtotal)',
  invoiceSpecialDiscountLabel: 'Special Discount',
  invoiceSpecialAdditionLabel: 'Special Addition',
  invoiceFreightLabel: 'Freight & Insurance',
  invoiceBeforeVatLabel: 'Total Before VAT',
  invoiceVatLabel: 'VAT ({percent}%)',
  invoiceGrandTotalLabel: 'C.I.F (Grand Total)',
  invoicePaymentTitle: 'Payment Information',
  invoicePaymentMethodLabel: 'Method:',
  invoicePaymentDayLabel: 'Term:',
  invoicePaymentDayUnit: 'days',
  invoiceDepositLabel: 'Deposit:',
  invoicePaidAmountLabel: 'Paid Amount:',
  invoiceOutstandingLabel: 'Outstanding:',
  invoicePaymentRecordsTitle: 'Payment Records',
  invoiceStatusPaidLabel: 'Paid',
  invoiceStatusPartialLabel: 'Partially Paid',
  invoiceStatusUnpaidLabel: 'Unpaid',
  invoiceRemarkTitle: 'Remark',
  invoicePrintSettingsTitle: 'Print Settings',
  invoicePrintNote: 'Changes only affect the printed document. Original data is not modified.',
  invoicePrintNumber: 'Invoice Number',
  invoicePrintDate: 'Invoice Date',
  invoiceShowSeller: 'Show Seller Name',
  invoicePrintBtn: 'Print Document',
  invoiceGeneratingBtn: 'Generating PDF...',
  invoicePrintInvoiceBtn: 'Print Invoice',
  invoiceCancelBtn: 'Cancel Invoice + Sale Order',
  invoiceCancellingBtn: 'Cancelling...',
  invoiceBackBtn: 'Back',
  invoiceEmptyTitle: 'Not Found',
  invoiceEmptySubtitle: 'Unable to load Invoice data',
  invoiceRetryBtn: 'Try Again',
  invoiceMaterialNoticeTitle: 'Material Invoice',
  invoiceMaterialNotice: 'This is a material invoice — view its details on the web app.',
  invoiceSuccessPdf: 'Invoice PDF',
  invoiceSuccessPdfMsg: 'PDF created successfully',
  invoiceCancelConfirmMsg: 'The system will cancel both invoice {invoiceNumber} and sale order {soNumber}',
  invoiceCancelConfirmItemsMsg: '{count} item(s) will be returned to stock',
  invoiceCancelConfirmPaymentWarningMsg: 'This invoice has {count} payment record(s) totalling {amount} {currency} — they will be cancelled as well',
  invoiceCancelConfirmVoidDocsMsg: 'This invoice issued {cert} product certificate(s) and {guarantee} guarantee card print(s). They become void after cancellation, please collect them back from the customer.',
  invoiceCancelConfirmVoidCertNosMsg: 'Certificate numbers to collect:',
  invoiceCancelConfirmVoidMoreMsg: 'and {count} more',
  invoiceCancelConfirmIrreversibleMsg: 'This action cannot be undone',
  invoiceCancelKeepBtn: 'Keep invoice',
  invoiceCancelConfirmBtn: 'Cancel Both Documents',
  invoiceCancelConfirmTitle: 'Confirm Cancel',
  invoiceCancelSuccessMsg: 'Invoice and sale order cancelled successfully',
  invoiceCancelSuccessWithPaymentMsg: 'Invoice, sale order and {count} payment record(s) cancelled successfully',
  invoiceCancelSuccessTitle: 'Success',

  // invoice-detail-view — record payment
  invoiceRecordPaymentBtn: 'Record Payment',
  invoiceDeletePaymentBtn: 'Delete Payment',
  invoiceConfirmDeletePaymentTitle: 'Confirm Delete Payment',
  invoiceConfirmDeletePaymentMsg: 'Delete payment of {amount} {currency} dated {date}? This action cannot be undone.',
  invoiceConfirmDeletePaymentBtn: 'Delete',
  invoiceDeletePaymentSuccessMsg: 'Payment deleted successfully',
  invoicePaymentSuccessMsg: 'Payment recorded successfully',
  invoicePaymentSheetPreviousRecordedMsg: 'The payment you saved earlier has already been recorded. Nothing new was saved this time. Please check the payment history before making another entry.',
  invoicePaymentSheetOutcomeUnknownMsg:
    'We do not know yet whether the payment was saved. Please stay on this page. You can press Save again; it will not be recorded twice.',

  // payment-record-sheet
  invoicePaymentSheetSaveAndAddBtn: 'Save and add another method',
  invoicePaymentSheetReceivedTitle: '{count} payment(s) received',
  invoicePaymentSheetRecordedMsg: 'Saved {method} {amount} {unit}. {remaining} {unit} remaining.',
  invoicePaymentSheetSlipUnusableTitle: 'Receipt image cannot be used',
  invoicePaymentSheetSlipUnusableConfirmMsg: 'The selected image cannot be used. Save without attaching a receipt?',
  invoicePaymentSheetWarnCompressError: 'Unable to attach the receipt image. Please take or choose another one.',
  invoiceReceivedWithLabel: 'Received by:',
  invoicePaymentSheetTitle: 'Record Payment',
  invoicePaymentSheetOutstandingLabel: 'Outstanding',
  invoicePaymentSheetDateLabel: 'Payment Date',
  invoicePaymentSheetDatePlaceholder: 'Select payment date',
  invoicePaymentSheetAmountLabel: 'Amount',
  invoicePaymentSheetMethodLabel: 'Payment Method',
  invoicePaymentSheetMethodPlaceholder: 'Select payment method',
  invoicePaymentSheetBankLabel: 'Bank',
  invoicePaymentSheetBankPlaceholder: 'Select bank',
  invoicePaymentSheetBranchLabel: 'Bank Branch',
  invoicePaymentSheetBranchPlaceholder: 'Enter bank branch',
  invoicePaymentSheetReferenceLabel: 'Reference Number',
  invoicePaymentSheetReferencePlaceholder: 'Enter reference number (optional)',
  invoicePaymentSheetRemarkLabel: 'Remark',
  invoicePaymentSheetRemarkPlaceholder: 'Enter remark (optional)',
  invoicePaymentSheetOverpayRemarkPlaceholder: 'Enter the reason for receiving more than the balance',
  invoicePaymentSheetImageLabel: 'Receipt Image',
  invoicePaymentSheetCaptureBtn: 'Take Receipt Photo',
  invoicePaymentSheetRemoveImageBtn: 'Remove Image',
  invoicePaymentMethodCash: 'Cash',
  invoicePaymentMethodTransfer: 'Transfer',
  invoicePaymentMethodCheque: 'Cheque (not yet cleared)',
  invoicePaymentMethodCreditCard: 'Credit Card',
  invoicePaymentMethodAlipay: 'Alipay',
  invoicePaymentMethodCredit: 'Not paid yet (Credit)',
  invoicePaymentMethodUnpaid: 'Unpaid (method not specified)',
  invoicePaymentSheetWarnDateRequired: 'Please select a payment date',
  invoicePaymentSheetWarnAmountRequired: 'Please enter a valid amount',
  invoicePaymentSheetWarnMethodRequired: 'Please select a payment method',
  invoicePaymentSheetWarnBankRequired: 'Please select a bank',
  invoicePaymentSheetWarnBranchRequired: 'Please enter a bank branch',
  invoicePaymentSheetWarnOverpayRemarkRequired: 'Amount exceeds the outstanding balance. Please enter a remark.',
  invoicePaymentSheetWarnOverpayLimit: 'Total received would exceed 110% of the invoice amount. Maximum for this payment is {max}\u00a0{unit}.',
  invoicePaymentSheetConfirmOverpayTitle: 'Confirm Amount Exceeds Outstanding',
  invoicePaymentSheetConfirmOverpayMsg: 'The amount entered {amount} {unit} exceeds the outstanding balance {outstanding} {unit}. Continue?',

  // Shared (create + detail)
  addItem: 'Add Item',
  searchBy: 'Search by',
  fieldNewCode: 'New Stock Code',
  fieldOldCode: 'Old Stock Code',
  orDivider: 'or',
  currencySection: 'Currency',
  cancelBtn: 'Cancel',
  scanInputPlaceholderNew: 'Enter new stock number (Stock Number)',
  scanInputPlaceholderOld: 'Enter old stock code (Origin)',
  searchProduct: 'Search Product',

  // create-view
  quotationRefBanner: 'Quotation Reference:',
  createSoBtn: 'Create SO',
  createSoAndInvoiceBtn: 'Create SO + Invoice',

  // create-view alerts / validation
  warningEnterStockNumber: 'Please enter stock number',
  errorProductNotFound: 'Product not found',
  errorCheckStockNumber: 'Please check the stock number',
  warnProductAlreadyAdded: 'This product is already in the list',
  successAddProduct: 'Product added successfully',
  warnAddAtLeastOne: 'Please add at least 1 product',
  warnSelectCustomer: 'Please select a customer',
  warnIncompleteData: 'Incomplete information',
  warnSelectCurrency: 'Please specify the currency',
  statusLabelDraft: 'Save Draft',
  statusLabelCreate: 'Create Sale Order',
  currencyUnitPlaceholder: 'e.g. US$, EUR',
  successCreateSoMessage: 'No.: {soNumber}',
  successCreateSoTitle: '{label} successfully',

  // detail-view info
  soInfoTitle: 'Sale Order Info',
  soNumberLabel: 'SO Number:',
  createDateLabel: 'Create Date:',
  createByLabel: 'Created By:',
  currencyLabel: 'Currency:',
  customerInfoTitle: 'Customer Info',
  customerNameLabel: 'Customer Name:',
  customerTelLabel: 'Tel:',
  customerAddressLabel: 'Address:',

  // detail-view edit mode
  currencyEditLabel: 'Currency',
  currencyRateLabel: 'Exchange Rate',
  invoicedItemsTitle: 'Invoiced Items',

  // detail-view summary
  summaryFob: 'F.O.B Bangkok (Total)',
  summarySpecialDiscount: 'Special Discount',
  summarySpecialAddition: 'Special Surcharge',
  summaryBeforeVat: 'Total Before VAT',
  summaryNetTotal: 'Net Total',
  summaryGrandTotal: 'Grand Total',

  // detail-view other cards
  remarkTitle: 'Remark',
  invoiceInfoTitle: 'Invoice Info',
  invoiceNumberLabel: 'Invoice No.:',

  // detail-view action buttons
  saveEditBtn: 'Save Changes',
  editItemsBtn: 'Edit Items',
  pdfLoadingBtn: 'Generating PDF...',
  printSoBtn: 'Print Sale Order',
  showCifLabel: 'Show C.I.F Label',
  invoicedAllBtn: 'All Items Invoiced',
  confirmAndInvoiceBtn: 'Confirm Stock + Invoice',
  invoiceBtn: 'Create Invoice',
  deleteSoBtn: 'Delete Sale Order',

  // detail-view empty state
  emptyTitle: 'Not Found',
  emptySubtitle: 'Unable to load sale order data',
  retryBtn: 'Try Again',

  // detail-view alerts / validation
  warnNoSoData: 'Sale order data not found',
  successCreatePdf: 'PDF created successfully',
  errorCreatePdf: 'Error generating PDF',
  warnCannotDeleteInvoiced: 'Cannot delete sale order because some items have been invoiced. Please cancel the invoice first.',
  warnCannotDeleteTitle: 'Cannot Delete',
  successSaveEdit: 'Changes saved successfully',
  successDeleteSo: 'Sale order deleted successfully',
  confirmDeleteTitle: 'Confirm Delete',

  // detail-view status labels
  statusDraft: 'Draft',
  statusInvoiced: 'Invoiced'
}

export const receipt = {
  shopName: 'Duang Kaew Jewelry',
  customer: 'Customer',
  noItems: 'No items',
  subtotal: 'Subtotal',
  specialDiscount: 'Special Discount',
  specialAddition: 'Special Addition',
  freight: 'Freight',
  vat: 'VAT',
  grandTotal: 'Grand Total',
  depositApplied: 'Deposit Applied',
  paidBy: 'Paid By',
  paid: 'Paid',
  remaining: 'Remaining',
  // Payment method label on the PDF receipt (receipt-80mm-builder.js) — always translated from the
  // payment code first. labelKey matches src/constants/payment-methods.js (same key names as
  // view.mobile.pos / view.report.saleByChannel)
  paymentMethodCash: 'Cash',
  paymentMethodTransfer: 'Transfer',
  paymentMethodCheque: 'Cheque (not yet cleared)',
  paymentMethodCreditCard: 'Credit Card',
  paymentMethodAlipay: 'Alipay',
  paymentMethodCredit: 'Not paid yet (Credit)',
  paymentMethodUnpaid: 'Unpaid (method not specified)',
  signatureTitle: 'Signatures',
  signatureSeller: 'Seller',
  signatureCustomer: 'Customer',
  thankYou: 'Thank you',
  scanToShopFollow: 'Scan to shop & follow',
  channelWeb: 'Web',
  channelLine: 'LINE',
  channelFacebook: 'Facebook',
  channelInstagram: 'Instagram',
  channelTiktok: 'TikTok'
}

// posHelp — in-app POS user guide (fully static content, works offline)
// Structure: quickStart (always-visible 4-step summary card) + topics[] (accordion, collapsed by default)
export const posHelp = {
  pageTitle: 'POS User Guide',

  quickStart: {
    title: 'Sell One Bill in 4 Steps',
    steps: [
      {
        title: 'Scan the product',
        desc: 'Scan the tag with the camera, or type the code and press Enter to add it to the cart instantly'
      },
      {
        title: 'Enter customer name/phone',
        desc: 'Optional — the system uses "Walk-in" automatically if skipped'
      },
      {
        title: 'Tap "Charge"',
        desc: 'Choose a payment method, then tap "Confirm Payment"'
      },
      {
        title: 'Hand over the receipt and sell the next one',
        desc: '"Share Receipt" sends it via LINE/email, or "Print Receipt" to print it'
      }
    ]
  },

  topics: [
    {
      icon: 'bi-gear-fill',
      title: 'Set Up Before Opening the Booth',
      intro: 'Set once and use for the whole event — tap the settings bar at the top of the POS page',
      table: {
        headers: ['Field', 'Set To', 'Affects'],
        rows: [
          ['Work Mode', 'Domestic / International', 'Default currency + the customer type the system creates'],
          [
            'Currency',
            'THB for events in Thailand',
            'The currency shown on screen, on the receipt, and used to collect payment'
          ],
          ['Exchange Rate', 'Enter 1 for events in Thailand', 'Used to convert the tag price (Baht) into the selling currency'],
          ['VAT Rate (%)', 'Normally 0 · enter 7 for events issuing VAT', 'Adds VAT to the amount collected and the receipt']
        ]
      },
      warning:
        "Don't change these mid-event. If you must change them, close out all open bills first — otherwise open bills will be calculated at a different rate."
    },
    {
      icon: 'bi-upc-scan',
      title: 'Add Products to the Cart',
      list: [
        { label: 'Scan Camera', desc: 'Tap "Scan Camera" and scan the tag' },
        {
          label: 'Type the code',
          desc: 'Type either the new or old stock code and press Enter — the system searches both automatically'
        },
        {
          label: 'Edit on the item line',
          desc: 'Price (if agreeing on a price different from the tag), Qty, or Discount (%) — for that item only'
        }
      ],
      tip: 'Scanning the same item again shows "This item is already in the cart" because every item is unique. If the customer wants more than one, adjust the "Qty" field instead.'
    },
    {
      icon: 'bi-person-fill',
      title: 'Customer',
      list: [
        { desc: 'Defaults to "Walk-in" — you can sell right away without filling anything in' },
        {
          desc: 'Tap "Name/Phone" and enter a phone number → if they\'ve bought before, it links to the existing customer and shows "Found existing customer"; a new customer is created automatically with its own code'
        },
        {
          desc: 'Type a name or phone (≥ 6 digits) — matching customers appear below the field, tap to select'
        }
      ],
      tip: "Ask for a phone number every time — the system will recognize the customer instantly next time, and their total purchases stay under one name."
    },
    {
      icon: 'bi-receipt-cutoff',
      title: 'Hold Bills — Sell Multiple Queues at Once',
      list: [
        { desc: '"New Bill" opens another cart / tap a bill name (Bill 1, Bill 2) to switch / "Remove Bill" to delete it' }
      ],
      tip: 'Carts are never lost — closing the app, screen off, or a dead battery — reopen and everything is still there.'
    },
    {
      icon: 'bi-credit-card-fill',
      title: 'Collect Payment',
      list: [
        { desc: 'The amount to collect is shown on the button, e.g. "Charge 19,300 THB"' },
        {
          desc: 'Payment methods: Cash (tap "Exact" or enter the cash received — the system calculates change) / Bank Transfer (bank required) / Cheque (bank and branch required) / Credit Card / Alipay / Credit (Term) (enter number of days)'
        },
        { desc: 'Single method: choose a method, enter the amount, then tap "Confirm Payment" directly (no need to tap "Add Payment")' },
        { desc: 'Split across multiple methods: tap "Add Payment" for each method — the remaining balance always stays visible' },
        { desc: 'Underpaid: the system asks for confirmation, then records the remaining balance as outstanding' }
      ],
      warning:
        'Tapping "Confirm Payment" is final: it issues a real bill, deducts real stock, and records real payment immediately — this is not a test.'
    },
    {
      icon: 'bi-printer-fill',
      title: 'Receipt',
      intro: 'After "Sale Complete" appears',
      list: [
        { desc: '"Share Receipt" → opens the device share sheet — send via LINE / email / AirDrop / a printer app' },
        { desc: '"Print Receipt" → sends it to a printer connected to the phone (80mm paper)' },
        { desc: '"Sell More" → clears the cart and starts a new bill' }
      ],
      tip: "Some devices can't share files directly — the system downloads the receipt file instead and shows a message. Open it from your downloads to share it manually."
    },
    {
      icon: 'bi-exclamation-triangle-fill',
      title: 'When Something Goes Wrong',
      table: {
        headers: ['System Shows', 'Meaning', 'What To Do'],
        rows: [
          [
            'Bill not sent (network issue)',
            'The bill did not reach the system because the connection dropped',
            'Tap "Resend" — no duplicate bill will ever be created. To go back and edit the items instead, tap "Edit Cart Instead"'
          ],
          [
            'Product … was already sold in bill …',
            'A teammate at the booth already sold this item',
            'Remove it from the cart and let the customer pick another item (the message also shows who sold it)'
          ],
          [
            'Product not found',
            "The code doesn't match either the new or old stock code",
            'Double-check the code on the tag and try again'
          ],
          [
            'This item has already been sold / is reserved on another bill',
            'The system checks the product status instantly when scanned',
            'Remove it from the cart and let the customer pick another item'
          ],
          [
            'This item is already in the cart',
            'The same item was scanned twice',
            'If more than one is needed, increase the "Qty" field instead'
          ]
        ]
      },
      note: 'You cannot cancel an issued bill from the POS page. Tap the settings button (⚙) at the top of the Sell page → "Past Bills / Cancel Bill", or tap "View All Bills" on the completion screen after a sale — open that bill and cancel the Invoice; the system will return the item to stock automatically.'
    },
    {
      icon: 'bi-check2-square',
      title: '4 Rules for the Booth',
      rules: [
        'Set up the event correctly before the first sale (currency, VAT rate)',
        "Ask for the customer's phone number whenever possible",
        "Don't panic if the network drops — the cart is never lost, and resending never creates a duplicate bill",
        "Don't tap Confirm Payment for fun — every tap creates a real bill and deducts real stock"
      ]
    }
  ]
}


export const rfidBind = {
  pageTitle: 'Bind RFID Tag',
  stepPiece: '1. Select piece',
  stepTag: '2. Read tag',
  stepConfirm: '3. Confirm binding',
  piecePlaceholder: 'Enter or scan stock number',
  cameraBtn: 'Camera scan',
  warnEnterCode: 'Please enter a stock number or product code',
  errorProductNotFound: 'Product not found',
  errorCheckCode: 'Please check the stock number or product code',
  errorLookupFailed: 'Product lookup failed (HTTP {status}). Please try again.',
  errorNoProductCode: 'Product code of this piece not found. Cannot bind a tag.',
  emptyTitle: 'Select a piece to bind a tag',
  emptySubtitle: 'Scan or enter the stock number, then read its RFID tag',
  pieceStockNumber: 'Stock no.',
  pieceStockNumberOrigin: 'Stock no. (old)',
  pieceProductCode: 'Product code',
  pieceName: 'Product name',
  pieceLocation: 'Location',
  pieceStatus: 'Status',
  unbindBtn: 'Unbind tag',
  unbindConfirmTitle: 'Confirm unbind tag',
  unbindConfirmMsg: 'Unbind tag {epc} from piece {stockNumber}?',
  unbindSuccess: 'Tag unbound',
  unbindNothing: 'No bound tag found',
  readBtn: 'Read tag',
  stopReadBtn: 'Stop reading',
  readingHint: 'Reading... bring the device close to the tag of this piece',
  readOneAtATime: 'Read one tag at a time, away from other tags',
  rereadBtn: 'Read again',
  manualToggleBtn: 'Enter EPC manually',
  manualPlaceholder: 'Enter EPC (digits 0-9 and letters A-F)',
  manualUseBtn: 'Use this EPC',
  warnInvalidEpc: 'EPC must contain only digits 0-9 and letters A-F',
  noTagYet: 'No tag read yet',
  multiTagWarn: '{count} tags were read. Please choose one (strongest signal first).',
  tagCount: 'Read {count} times',
  tagRssi: 'Signal {rssi}',
  epcFree: 'This tag is free and can be bound',
  epcBoundToOther: 'This tag is already bound to another piece and cannot be bound again',
  epcBoundToThis: 'This tag is already bound to this piece',
  epcBoundOwner: 'Bound to {stockNumber} ({name})',
  bindBtn: 'Bind tag to this piece',
  bindConfirmTitle: 'Confirm bind tag',
  bindConfirmMsg: 'Bind tag {epc} to piece {stockNumber}?',
  bindSuccessTitle: 'Tag bound',
  bindSuccessMsg: '{epc} → {stockNumber}',
  nextPieceBtn: 'Bind next piece',
  unitTitle: 'Piece {unit}',
  unitAuto: 'Let the system pick the lowest free piece (auto)',
  unitUntagged: 'No tag yet',
  unitInStock: 'In stock',
  unitReserved: 'Reserved',
  unitSold: 'Sold',
  lotUnitsSummary: '{tagged} of {total} pieces tagged (lot has {qty} pieces)',
  noUnits: 'No pieces found for this lot',
  boundUnit: 'Piece {unit}',
  bindTargetAuto: 'Will bind to the lowest free piece automatically',
  bindTargetChosen: 'Will bind to piece {unit}',
  lotFullyTaggedBlock: 'Every piece of this lot already has a tag. Unbind a piece first.',
  soldMismatchWarn: 'This piece is recorded as sold but was scanned in store. Please check its status.'
}
