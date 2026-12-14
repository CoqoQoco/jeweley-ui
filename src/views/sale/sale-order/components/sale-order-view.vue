<template>
  <div class="mt-2">
    <!-- Sale Order Information Section -->
    <div class="card-container">
      <div class="card-header">
        <h6 class="mb-0">{{ $t('view.sale.saleOrder.saleOrderInfo') }}</h6>
      </div>
      <div class="card-body">
        <div class="form-col-container">
          <!-- Sale Order Number -->
          <div>
            <span class="title-text">{{ $t('view.sale.saleOrder.soNumber') }}</span>
            <div class="d-flex align-items-center">
              <input
                :class="['form-control bg-input']"
                type="text"
                v-model.trim="formSaleOrder.number"
                readonly
                :disabled="isSONumberLocked"
              />
            </div>
          </div>

          <!-- Sale Order Date -->
          <div>
            <span class="title-text">{{ $t('view.sale.saleOrder.soDate') }}</span>
            <CalendarGeneric
              class="w-100"
              v-model="formSaleOrder.date"
              :showIcon="true"
              :manualInput="false"
              :placeholder="$t('view.sale.saleOrder.selectDatePlaceholder')"
              dateFormat="dd/mm/yy"
              :disabled="isViewMode"
            />
          </div>

          <!-- Expected Delivery Date -->
          <div>
            <span class="title-text">{{ $t('view.sale.saleOrder.deliveryDate') }}</span>
            <CalendarGeneric
              class="w-100"
              v-model="formSaleOrder.expectedDeliveryDate"
              :showIcon="true"
              :manualInput="false"
              :placeholder="$t('view.sale.saleOrder.selectDatePlaceholder')"
              dateFormat="dd/mm/yy"
              :disabled="isViewMode"
            />
          </div>
        </div>

        <div class="form-col-container mt-2">
          <!-- Quotation Reference -->
          <div>
            <span class="title-text">{{ $t('view.sale.saleOrder.quotationRef') }}</span>
            <input
              :class="['form-control bg-input']"
              type="text"
              v-model.trim="formSaleOrder.quotationNumber"
              placeholder="QUO-2025-001"
              readonly
            />
          </div>

          <!-- Priority -->
          <div>
            <span class="title-text">{{ $t('view.sale.saleOrder.priority') }}</span>
            <DropdownGeneric
              v-model="formSaleOrder.priority"
              :options="priorityOptions"
              optionLabel="label"
              optionValue="value"
              :placeholder="$t('view.sale.saleOrder.selectPriorityPlaceholder')"
              class="w-100"
              :disabled="isViewMode"
            />
          </div>

          <!-- Sale Person -->
          <div>
            <span class="title-text">{{ $t('view.sale.saleOrder.salePerson') }}</span>
            <AutoCompleteGeneric
              v-model="formSaleOrder.salePerson"
              :useStaticList="true"
              :staticOptions="saleUserOptions"
              optionLabel="name"
              :forceSelection="false"
              :dropdown="true"
              :minLength="1"
              :placeholder="$t('view.sale.saleOrder.selectSalePersonPlaceholder')"
              class="w-100"
              :disabled="isViewMode"
              @item-select="onSalePersonSelect"
            />
          </div>

          <!-- Sale Support -->
          <div>
            <span class="title-text">{{ $t('view.sale.saleOrder.saleSupport') }}</span>
            <AutoCompleteGeneric
              v-model="formSaleOrder.saleSupport"
              :useStaticList="true"
              :staticOptions="saleUserOptions"
              optionLabel="name"
              :forceSelection="false"
              :dropdown="true"
              :minLength="1"
              :placeholder="$t('view.sale.saleOrder.selectSalePersonPlaceholder')"
              class="w-100"
              :disabled="isViewMode"
              @item-select="onSaleSupportSelect"
            />
          </div>
        </div>

        <div class="form-col-container mt-2">
          <div class="currency-group">
            <div class="cg-field cg-currency">
              <span class="title-text">Currency</span>
              <AutoCompleteGeneric
                :modelValue="formSaleOrder.currencyUnit"
                :staticOptions="CURRENCY_UNITS"
                :useStaticList="true"
                optionLabel="code"
                placeholder="เช่น US$, EUR"
                :forceSelection="false"
                :disabled="isViewMode"
                customClass="currency-ac"
                @update:modelValue="onCurrencyChange"
              >
                <template #option="{ option }">
                  <span>{{ option.label }}</span>
                </template>
              </AutoCompleteGeneric>
            </div>
            <div class="cg-field">
              <span class="title-text">Rate</span>
              <input
                class="form-control bg-input input-bg cg-input"
                type="number"
                v-model.number="formSaleOrder.currencyRate"
                min="0"
                step="any"
                :readonly="isViewMode"
                @input="recalculateAll"
              />
            </div>
            <div class="cg-field" v-if="canViewMargin">
              <span class="title-text">Markup</span>
              <input
                class="form-control bg-input input-bg cg-input"
                type="number"
                v-model.number="formSaleOrder.markup"
                min="0"
                step="any"
                :readonly="isViewMode"
              />
            </div>
            <div class="cg-field" v-if="canViewMargin">
              <span class="title-text">Discount (%)</span>
              <InputWithButton
                v-model.number="overallDiscountPercent"
                type="number"
                width="100px"
                min="0"
                max="100"
                step="any"
                :btnTitle="$t('view.sale.quotation.setDiscount')"
                :disabled="isViewMode"
                @btn-click="applyOverallDiscount"
              >
                <template #btn-content>
                  <i class="bi bi-check-all"></i>
                </template>
              </InputWithButton>
            </div>
          </div>
          <div></div>
          <div></div>
        </div>
      </div>
    </div>

    <!-- Customer Information Section (Like Quotation) -->
    <div class="card-container mt-3">
      <div class="card-header">
        <h6 class="mb-0">{{ $t('view.sale.saleOrder.customerSection') }}</h6>
      </div>
      <div class="card-body">
        <div class="">
          <div class="d-flex justify-content-between align-items-center mb-2">
            <div>
              <button
                :class="[
                  'btn btn-sm mr-2',
                  `${isCustomerChangeLocked ? 'btn-dark ' : 'btn-green'}`
                ]"
                type="button"
                @click="onSearchCustomer"
                :title="customerLockTitle || $t('common.btn.search')"
                :disabled="isCustomerChangeLocked"
              >
                <i class="bi bi-search mr-1"></i>
                <span>{{ $t('common.btn.search') }}</span>
              </button>
              <button
                :class="['btn btn-sm mr-2', isCustomerChangeLocked ? 'btn-dark' : 'btn-green']"
                type="button"
                @click="onCreateCustomer"
                :title="customerLockTitle || $t('common.btn.add')"
                :disabled="isCustomerChangeLocked"
              >
                <i class="bi bi-plus-circle mr-1"></i><span>{{ $t('common.btn.add') }}</span>
              </button>
              <button
                v-if="formSaleOrder.customerCode"
                class="btn btn-sm btn-outline-main ml-2"
                type="button"
                @click="onEditCustomer"
                :title="isViewMode ? $t('view.sale.saleOrder.customerLockedViewMode') : $t('common.btn.edit')"
                :disabled="isViewMode"
              >
                <i class="bi bi-pencil mr-1"></i><span>{{ $t('common.btn.edit') }}</span>
              </button>
            </div>
          </div>

          <div class="customer-info-display">
            <div class="form-col-container">
              <div>
                <span class="title-text">{{ $t('view.sale.saleOrder.customerName') }}</span>
                <div class="customer-display-field">
                  {{ formSaleOrder.customerName || '-' }}
                </div>
              </div>
              <div>
                <span class="title-text">{{ $t('view.sale.saleOrder.address') }}</span>
                <div class="customer-display-field">
                  {{ formSaleOrder.customerAddress || '-' }}
                </div>
              </div>
              <div>
                <span class="title-text">{{ $t('view.sale.saleOrder.tel') }}</span>
                <div class="customer-display-field">
                  {{ formSaleOrder.customerPhone || '-' }}
                </div>
              </div>
              <div>
                <span class="title-text">{{ $t('common.field.email') }}</span>
                <div class="customer-display-field">
                  {{ formSaleOrder.customerEmail || '-' }}
                </div>
              </div>
            </div>
            <div class="form-col-container mt-2">
              <div>
                <span class="title-text">{{ $t('common.field.remark') }}</span>
                <input
                  :class="['form-control bg-input', 'input-bg']"
                  type="text"
                  v-model.trim="formSaleOrder.customerRemark"
                  :readonly="isViewMode"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Product Search Section (Like Quotation) -->
    <div class="card-container mt-3">
      <div class="card-header">
        <h6 class="mb-0">{{ $t('view.sale.saleOrder.searchAddProduct') }}</h6>
      </div>
      <div class="card-body">
        <form @submit.prevent="onSearchProduct">
          <div class="form-col-sm-container">
            <!-- Stock number (new) -->
            <div>
              <span class="title-text">{{ $t('view.sale.saleOrder.stockNumberNew') }}</span>
              <input
                :class="['form-control bg-input']"
                type="text"
                v-model.trim="productSearch.stockNumber"
                placeholder="EX: DK-2502-00X"
              />
            </div>

            <!-- Stock number (old) -->
            <div>
              <span class="title-text">{{ $t('view.sale.saleOrder.stockNumberOld') }}</span>
              <input
                :class="['form-control bg-input']"
                type="text"
                v-model.trim="productSearch.stockNumberOrigin"
                placeholder="EX: AD054XX"
              />
            </div>

            <!-- Product number -->
            <div>
              <span class="title-text">{{ $t('view.sale.saleOrder.productCode') }}</span>
              <input
                :class="['form-control bg-input']"
                type="text"
                v-model.trim="productSearch.productNumber"
                placeholder="EX: R08X50XXXL"
              />
            </div>

            <div class="btn-submit-container-custom">
              <button class="btn btn-sm btn-green mr-2" type="submit" :title="$t('common.btn.search')">
                <i class="bi bi-search"></i>
                <span class="ml-2">{{ $t('common.btn.search') }}</span>
              </button>
            </div>
          </div>
        </form>

      </div>
    </div>

    <!-- Stock Items Table (T1: ตารางเดียว รวมบรรทัดสินค้าจริง + รายการรอผลิต/รอแปลงเป็นบรรทัดลูก) -->
    <StockItemsTable
      :stockItems="stockItems"
      :copyItems="copyItems"
      :formSaleOrder="formSaleOrder"
      :soTotalAfterSpecial="soTotalAfterSpecial"
      :soTotalBeforeVat="soTotalBeforeVat"
      :soVatAmount="soVatAmount"
      :grandTotalRaw="grandTotalRaw"
      :grandTotalRounded="grandTotalRounded"
      :copyItemsCount="copyItems.length"
      :copySubTotal="copySubTotal"
      :docSubTotal="documentTotals.subTotal"
      :isViewMode="isViewMode"
      :isUnconfirming="isUnconfirming"
      :filledQtyByCopyLineKey="filledQtyByCopyLineKey"
      @delete-item="onDeleteItem($event)"
      @edit-item="onEditItem($event)"
      @copy-item="onCopyStockToProduction($event)"
      @cancel-confirmation="reverseStockConfirm($event)"
      @move-item="moveStockItem($event)"
      @move-item-to="moveStockItemTo($event)"
      @blur-price="onBlurPriceRouter($event.item, $event.stockNumber, $event.field)"
      @blur-qty="onBlurQtyRouter($event.item, $event.stockNumber, $event.field)"
      @blur-description="onBlurDescription($event.item, $event.stockNumber, $event.field)"
      @blur-copy-stock-number="onCopyStockNumberBlur($event)"
      @fill-from-stock="onOpenFillFromStockModal($event)"
      @replace-confirmed-stock="onOpenReplaceConfirmedModal($event)"
      @create-convert="onCreateConvertForCopyLine($event)"
      @update:special-discount="formSaleOrder.specialDiscount = $event"
      @update:special-addition="formSaleOrder.specialAddition = $event"
      @update:freight="formSaleOrder.freight = $event"
      @update:vat-percent="formSaleOrder.vatPercent = $event"
    />

    <!-- P5-4: แจ้งเตือนใบแปลงสินค้าที่แปลงเสร็จแล้ว รอเติมเข้าบรรทัดรอผลิต/รอแปลง -->
    <PendingConvertNotice :items="pendingConversions" @fill="onFillPendingConversion" />

    <!-- Order Summary -->
    <OrderSummarySection
      :invoiceItemsCount="invoiceItemsCount"
      :invoiceItemsTotal="invoiceItemsTotal"
      :confirmedItemsCount="confirmedItemsCount"
      :confirmedItemsTotal="confirmedItemsTotal"
      :pendingItemsCount="pendingItemsCount"
      :pendingItemsTotal="pendingItemsTotal"
      :productionItemsCount="productionItemsCount"
      :productionItemsTotal="productionItemsTotal"
      :selectedItemsCount="selectedItemsCount"
      :selectedItemsTotal="selectedItemsTotal"
      :totalOrderAmount="totalOrderAmount"
      :formSaleOrder="formSaleOrder"
      :isViewMode="isViewMode"
      :validationErrors="validationErrors"
      @update:remark="formSaleOrder.remark = $event"
    />

    <!-- Deposit Section — แสดงเฉพาะเมื่อ SO มีเลขที่แล้ว -->
    <DepositSection
      v-if="hasSaleOrderNumber"
      ref="depositSection"
      class="mt-3"
      :soNumber="formSaleOrder.number"
      :currencyUnit="formSaleOrder.currencyUnit"
      :grandTotalRounded="grandTotalRounded"
      :customerName="formSaleOrder.customerName"
      :customerAddress="formSaleOrder.customerAddress"
      :customerPhone="formSaleOrder.customerPhone"
    />

    <!-- Action Buttons -->
    <div class="mt-4 pb-2">
      <!-- Edit Mode Buttons (hidden in view mode) -->

      <div v-if="!isViewMode" class="d-flex justify-content-center align-items-center" style="flex-wrap: wrap; gap: 12px;">

        <!-- Danger Group -->
        <div class="action-btn-group">
          <button class="btn btn-sm btn-red" type="button"
                  @click="inactiveSaleOrder()">
            <i class="bi bi-trash mr-1"></i>
            {{ $t('view.sale.saleOrder.deleteSOBtn') }}
          </button>
        </div>

        <!-- Confirm Group -->
        <div class="action-btn-group">
          <button
            class="btn btn-sm btn-green"
            type="button"
            @click="openConfirmStockModal"
            :disabled="
              selectedItemsCount === 0 ||
              hasValidationErrors ||
              pendingConfirmationStockItemsCount === 0 ||
              !hasSaleOrderNumber
            "
          >
            <i class="bi bi-check-square mr-1"></i>
            {{ $t('view.sale.saleOrder.confirmItemsBtn') }}
            <span v-if="pendingConfirmationStockItemsCount > 0" class="badge badge-warning ml-1">
              {{ pendingConfirmationStockItemsCount }}
            </span>
          </button>

          <button
            class="btn btn-sm btn-green"
            type="button"
            @click="openInvoiceModal"
            :disabled="
              selectedItemsCount === 0 || hasValidationErrors || confirmedStockItemsCount === 0
            "
          >
            <i class="bi bi-receipt mr-1"></i>
            {{ $t('view.sale.saleOrder.invoiceBtn') }}
            <span v-if="pendingInvoiceStockItemsCount > 0" class="badge badge-warning ml-1">
              {{ pendingInvoiceStockItemsCount }}
            </span>
          </button>

          <button
            class="btn btn-sm btn-green"
            type="button"
            @click="openConfirmAndInvoiceModal"
            :disabled="
              selectedItemsCount === 0 ||
              hasValidationErrors ||
              !hasSaleOrderNumber ||
              stockItemsForConfirmAndInvoice.length === 0
            "
          >
            <i class="bi bi-lightning-charge mr-1"></i>
            {{ $t('view.sale.saleOrder.confirmAndInvoiceBtn') }}
            <span
              v-if="stockItemsForConfirmAndInvoice.length > 0"
              class="badge badge-warning ml-1"
            >
              {{ stockItemsForConfirmAndInvoice.length }}
            </span>
          </button>
        </div>

        <!-- PDF Group -->
        <div class="action-btn-group">
          <button
            class="btn btn-sm btn-main"
            type="button"
            @click="exportPDF"
            :disabled="(stockItems.length === 0 && copyItems.length === 0) || isExportingPDF"
          >
            <span v-if="isExportingPDF" class="spinner-border spinner-border-sm mr-2"></span>
            <i v-else class="bi bi-file-earmark-pdf mr-1"></i>
            Export PDF
          </button>
          <button
            class="btn btn-sm btn-outline-main"
            type="button"
            @click="previewPDF"
            :disabled="(stockItems.length === 0 && copyItems.length === 0) || isPreviewingPDF"
          >
            <span v-if="isPreviewingPDF" class="spinner-border spinner-border-sm mr-2"></span>
            <i v-else class="bi bi-eye mr-1"></i>
            Preview
          </button>
          <button
            class="btn btn-sm btn-outline-main"
            type="button"
            @click="exportExcel"
            :disabled="(stockItems.length === 0 && copyItems.length === 0) || isExportingExcel"
          >
            <span v-if="isExportingExcel" class="spinner-border spinner-border-sm mr-2"></span>
            <i v-else class="bi bi-file-earmark-excel mr-1"></i>
            Export Excel
          </button>
          <button
            class="btn btn-sm btn-outline-main"
            type="button"
            @click="exportSummaryExcel"
            :disabled="(stockItems.length === 0 && copyItems.length === 0) || isExportingSummaryExcel"
          >
            <span v-if="isExportingSummaryExcel" class="spinner-border spinner-border-sm mr-2"></span>
            <i v-else class="bi bi-file-earmark-excel mr-1"></i>
            {{ $t('view.sale.saleOrder.summaryExcelBtn') }}
          </button>
          <button
            class="btn btn-sm btn-outline-main"
            type="button"
            @click="exportPhotoSheet"
            :disabled="stockItems.length === 0 && copyItems.length === 0"
          >
            <i class="bi bi-images mr-1"></i>
            {{ $t('view.sale.saleOrder.photoSheetBtn') }}
          </button>
          <button
            class="btn btn-sm btn-outline-main"
            type="button"
            @click="onDownloadImagesZip"
            :disabled="(stockItems.length === 0 && copyItems.length === 0) || isDownloadingImagesZip"
          >
            <span v-if="isDownloadingImagesZip" class="spinner-border spinner-border-sm mr-2"></span>
            <i v-else class="bi bi-download mr-1"></i>
            {{ $t('view.sale.saleOrder.downloadImagesZip') }}
          </button>
          <button
            class="btn btn-sm btn-outline-main"
            type="button"
            @click="exportInternalPDF"
            :disabled="(stockItems.length === 0 && copyItems.length === 0) || isExportingInternalPDF"
          >
            <span v-if="isExportingInternalPDF" class="spinner-border spinner-border-sm mr-2"></span>
            <i v-else class="bi bi-file-earmark-text mr-1"></i>
            {{ $t('view.sale.saleOrder.printInternalBtn') }}
          </button>
          <div
            class="d-flex align-items-center"
            style="gap: 4px; cursor: pointer; white-space: nowrap"
            @click="pdfShowCifLabel = !pdfShowCifLabel"
          >
            <input
              type="checkbox"
              v-model="pdfShowCifLabel"
              style="width: 14px; height: 14px; cursor: pointer"
            />
            <span style="font-size: 0.8rem; color: #555; cursor: pointer">C.I.F</span>
          </div>
          <CheckboxGeneric
            v-model="pdfShowDecimals"
            :label="$t('common.field.showDecimals')"
            @update:modelValue="onPdfShowDecimalsChange"
          />
        </div>

        <!-- Save Group -->
        <div class="action-btn-group">
          <button
            class="btn btn-sm btn-main"
            type="button"
            @click="saveDraft"
            :disabled="selectedItemsCount === 0"
          >
            <span v-if="isOnDraft" class="spinner-border spinner-border-sm mr-2"></span>
            <i class="bi bi-file-earmark mr-1"></i>
            {{ $t('view.sale.saleOrder.saveDraft') }}
          </button>
          <span v-if="isOrderDirty" class="order-dirty-hint">
            <i class="bi bi-exclamation-circle mr-1 order-dirty-icon"></i>
            {{ $t('view.sale.saleOrder.orderNotSavedHint') }}
          </span>
        </div>

      </div>

      <!-- Back to List Button (visible in view mode) -->
      <button v-if="isViewMode" class="btn btn-outline-main mr-2" type="button" @click="backToList">
        <i class="bi bi-arrow-left mr-1"></i>
        {{ $t('view.sale.saleOrder.backToList') }}
      </button>
    </div>
  </div>

  <!-- Edit Stock Modal -->
  <edit-stock-view
    :isShow="isShow.isEditStock"
    :modelStock="modelEditStock"
    :uploadMode="true"
    :mode="editStockMode"
    :markup="formSaleOrder.markup"
    :currencyUnit="formSaleOrder.currencyUnit"
    :currencyRate="formSaleOrder.currencyRate"
    @closeModal="onCloseEditStockModal"
  />

  <!-- Customer Modals -->
  <CustomerSearchModal
    :showModal="isShow.searchCustomer"
    @closeModal="onCloseCustomerModal"
    @customerSelected="onCustomerSelected"
  />

  <CustomerCreateModal
    :showModal="isShow.createCustomer"
    @closeModal="onCloseCustomerModal"
    @customerCreated="onCustomerCreated"
  />

  <CustomerEditModal
    :isShow="isShow.editCustomer"
    :customerData="editCustomerData"
    :hasActiveInvoice="hasActiveInvoice"
    @closeModal="isShow.editCustomer = false"
    @customerUpdated="onCustomerUpdated"
  />

  <!-- Confirm Stock Modal -->
  <ConfirmStockModal
    :isShowModal="isShow.confirmStockModal"
    :saleOrderData="formSaleOrder"
    :stockItems="stockItemsForInvoice"
    :isSaving="isOnDraft"
    @close-modal="onCloseConfirmStockModal"
    @items-confirmed="onStockItemsConfirmed"
    @save-draft="saveDraft"
    @adjust-qty="onAdjustQty"
  />

  <!-- Invoice Modal -->
  <SaleOrderInvoiceModal
    :isShowModal="isShow.invoiceModal"
    :saleOrderData="formSaleOrder"
    :stockItems="confirmedStockItemsOnly"
    @close-modal="onCloseInvoiceModal"
    @invoice-created="onInvoiceCreated"
  />

  <!-- Confirm + Invoice (Combined) Modal -->
  <ConfirmAndInvoiceModal
    :isShowModal="isShow.confirmAndInvoiceModal"
    :saleOrderData="formSaleOrder"
    :stockItems="stockItemsForConfirmAndInvoice"
    :isSaving="isOnDraft"
    @close-modal="onCloseConfirmAndInvoiceModal"
    @invoice-created="onInvoiceCreated"
    @adjust-qty="onAdjustQty"
  />

  <!-- Fill Copy Line From Stock Modal -->
  <FillFromStockModal
    :isShow="isShow.fillFromStockModal"
    :copyItem="fillFromStockCopyItem"
    :usedQtyByStockNumber="unconfirmedQtyByStockNumber"
    :initialStockNumber="fillFromStockInitialStockNumber"
    @closeModal="onCloseFillFromStockModal"
    @confirm="onFillCopyLineFromStock"
  />

  <!-- P5-4: เลือกชิ้นต้นทางเพื่อสร้างใบแปลงสินค้าจากบรรทัดรอผลิต/รอแปลง -->
  <sourcePickerModal
    :isShow="isShow.sourcePickerModal"
    @closeModal="isShow.sourcePickerModal = false"
    @confirm="onSourcePickerConfirm"
  />

  <!-- P5-4: เลือกบรรทัดรอผลิต/รอแปลงที่จะเติม เมื่อ soLineKey ของใบแปลงไม่ตรงกับบรรทัดใดแล้ว (บรรทัดถูกลบไปก่อน) -->
  <PickCopyLineModal
    :isShow="isShow.pickCopyLineModal"
    :copyItems="copyItems"
    @closeModal="isShow.pickCopyLineModal = false"
    @confirm="onPickCopyLineConfirm"
  />

  <!-- T5: สลับบรรทัดรอผลิต/รอแปลงที่ยืนยันแล้วให้เป็นของจริง -->
  <ReplaceConfirmedStockModal
    :isShow="isShow.replaceConfirmedModal"
    :copyItem="replaceConfirmedCopyItem"
    :initialStockNumber="replaceConfirmedInitialStockNumber"
    @closeModal="onCloseReplaceConfirmedModal"
    @confirm="onReplaceConfirmedStockConfirm"
  />

  <PhotoSheetDocNoModal
    v-model="showPhotoSheetModal"
    :defaultDocNo="formSaleOrder.number"
    @confirm="onPhotoSheetConfirm"
  />
</template>

<script>
import CalendarGeneric from '@/components/prime-vue/CalendarGeneric.vue'
import DropdownGeneric from '@/components/prime-vue/DropdownGeneric.vue'
import AutoCompleteGeneric from '@/components/prime-vue/AutoCompleteGeneric.vue'
import InputWithButton from '@/components/input/input-with-button.vue'
import editStockView from '@/views/sale/quotation/modal/edit-stock-view.vue'
import CustomerSearchModal from '@/views/sale/quotation/modal/customer-search-modal.vue'
import CustomerCreateModal from '@/views/sale/quotation/modal/customer-create-modal.vue'
import CustomerEditModal from '../modal/customer-edit-modal.vue'
import SaleOrderInvoiceModal from '../modal/invoice-modal.vue'
import ConfirmStockModal from '../modal/confirm-stock-modal.vue'
import ConfirmAndInvoiceModal from '../modal/confirm-and-invoice-modal.vue'
import { formatDecimal } from '@/services/utils/decimal.js'
import { computeDocumentTotals, convertedUnitPrice, lineAmount } from '@/services/utils/money.js'
import { success, error, warning, confirmSubmit } from '@/services/alert/sweetAlerts.js'
import { confirmThenSubmit } from '@/composables/useConfirmSubmit.js'
import { formatISOString } from '@/services/utils/dayjs.js'
import { storage } from '@/services/storage.js'
import { createLineKey, ensureLineKey } from '@/services/utils/line-key.js'
import { buildCopyItem, isPlaceholderItem } from '@/services/utils/copy-item.js'
import { moveMovableItem } from '@/services/utils/item-reorder.js'
import { getPieceQtyAvailable, sumUnconfirmedQtyByStockNumber } from '@/services/utils/stock-piece-qty.js'
import { lookupStockProduct } from '@/services/utils/stock-scan.js'
import { isSameStockNumber, normalizeStockNumber } from '@/services/helper/stock-number.js'
import { CURRENCY_UNITS } from '@/constants/currency-units.js'
import CheckboxGeneric from '@/components/prime-vue/CheckboxGeneric.vue'
import { hasMarginAccess } from '@/services/permission/margin-access.js'

import { SaleOrderPdfBuilder } from '@/services/helper/pdf/sale-order/sale-order-pdf-builder.js'
import { generatePhotoSheetPdf } from '@/services/helper/pdf/photo-sheet/photo-sheet-pdf-integration.js'
import PhotoSheetDocNoModal from '@/components/modal/photo-sheet-doc-no-modal.vue'
import { downloadItemImagesZip, summarizeFailedCodes } from '@/services/helper/file/download-item-images.js'
import { SaleOrderExcelBuilder } from '@/services/helper/excel/sale-order/sale-order-excel-builder.js'
import { SaleSummaryExcelBuilder } from '@/services/helper/excel/sale-summary/sale-summary-excel-builder.js'
import { buildProductTypeLabelMap } from '@/services/helper/sale-summary/sale-summary-data.js'
import { useMasterApiStore } from '@/stores/modules/api/master-store.js'
import { usrSaleOrderApiStore } from '@/stores/modules/api/sale/sale-order-store.js'
import { usrStockProductApiStore } from '@/stores/modules/api/stock/product-api.js'
import { useUserApiStore } from '@/stores/modules/api/user/user-store.js'
import { useStockConvertApiStore } from '@/stores/modules/api/stock/stock-convert-store.js'
import StockItemsTable from './stock-items-table.vue'
import OrderSummarySection from './order-summary-section.vue'
import FillFromStockModal from '../modal/fill-from-stock-modal.vue'
import PendingConvertNotice from './pending-convert-notice.vue'
import PickCopyLineModal from '../modal/pick-copy-line-modal.vue'
import ReplaceConfirmedStockModal from '../modal/replace-confirmed-stock-modal.vue'
import sourcePickerModal from '@/views/stock/convert/components/source-picker-modal.vue'
import DepositSection from './deposit-section.vue'
import { classifyMaterial, getDocMaterialMode } from '@/services/helper/sale-material-columns.js'

const SALE_ROLE_ID = 6 // tbm_user_role: 6 = Sale

// ฟิลด์หนักที่มากับ StockProduct/Get แต่หน้าใบสั่งขาย/ใบแจ้งหนี้ไม่ได้อ่าน ตัดออกก่อนบันทึกเพื่อลดขนาด payload
const HEAVY_ITEM_FIELDS = ['imageBase64', 'priceTransactions', 'planPriceItems', 'reservations']
// รายการรอผลิต/รอแปลง (copyItems) ต้องเก็บ priceTransactions (ต้นทุนไว้ใช้ตอนแปลงเป็นสินค้าจริงใน Phase ถัดไป)
// และ imageBase64 (รูปที่ถ่ายเอง ไม่มี endpoint อัปโหลด blob ให้ของที่ยังไม่มี stockNumber จริง)
const HEAVY_COPY_ITEM_FIELDS = ['planPriceItems', 'reservations']

function stripHeavyItemFields(item) {
  const cleaned = { ...item, imageBlobPath: null }
  HEAVY_ITEM_FIELDS.forEach((field) => {
    delete cleaned[field]
  })
  return cleaned
}

function stripHeavyCopyItemFields(item) {
  const cleaned = { ...item, imageBlobPath: null }
  HEAVY_COPY_ITEM_FIELDS.forEach((field) => {
    delete cleaned[field]
  })
  return cleaned
}

export default {
  name: 'SaleOrderView',

  components: {
    PhotoSheetDocNoModal,
    CalendarGeneric,
    DropdownGeneric,
    AutoCompleteGeneric,
    InputWithButton,
    SaleOrderInvoiceModal,
    ConfirmStockModal,
    ConfirmAndInvoiceModal,
    editStockView,
    CustomerSearchModal,
    CustomerCreateModal,
    CustomerEditModal,
    StockItemsTable,
    OrderSummarySection,
    CheckboxGeneric,
    FillFromStockModal,
    PendingConvertNotice,
    PickCopyLineModal,
    ReplaceConfirmedStockModal,
    sourcePickerModal,
    DepositSection
  },

  setup() {
    const productStore = usrStockProductApiStore()
    const saleOrderStore = usrSaleOrderApiStore()
    const userApiStore = useUserApiStore()
    const stockConvertStore = useStockConvertApiStore()
    const masterStore = useMasterApiStore()
    return { saleOrderStore, productStore, userApiStore, stockConvertStore, masterStore }
  },

  emits: ['update:modelForm', 'update:modelQuotation', 'update:modelSaleOrder'],

  props: {
    modelForm: {
      type: Object,
      default: () => ({})
    },
    modelQuotation: {
      type: Object,
      default: () => ({})
    },
    modelSaleOrder: {
      type: Object,
      default: () => ({})
    },
    isViewMode: {
      type: Boolean,
      default: false
    },
    isLoading: {
      type: Boolean,
      default: false
    }
  },

  data() {
    return {
      showPhotoSheetModal: false,
      isDownloadingImagesZip: false,
      CURRENCY_UNITS,
      isSONumberLocked: false,
      isOnDraft: false,
      isExportingPDF: false,
      isPreviewingPDF: false,
      isExportingExcel: false,
      isExportingSummaryExcel: false,
      isExportingInternalPDF: false,
      pdfShowCifLabel: true,
      pdfShowDecimals: true,
      productSearch: {
        stockNumber: '',
        stockNumberOrigin: '',
        productNumber: ''
      },
      stockItems: [],
      copyItems: [],
      saleUserOptions: [],
      type: 'STOCK-PRODUCT',
      isLoadingData: false,
      customerLocallyEdited: false,
      isUnconfirming: false,
      isOrderDirty: false,

      // Modal states
      isShow: {
        isEditStock: false,
        searchCustomer: false,
        createCustomer: false,
        editCustomer: false,
        invoiceModal: false,
        confirmStockModal: false,
        confirmAndInvoiceModal: false,
        fillFromStockModal: false,
        sourcePickerModal: false,
        pickCopyLineModal: false,
        replaceConfirmedModal: false
      },
      fillFromStockCopyItem: {},
      fillFromStockInitialStockNumber: '',
      replaceConfirmedCopyItem: {},
      replaceConfirmedInitialStockNumber: '',
      pendingConversions: [],
      createConvertCopyItem: null,
      pendingConvertTarget: null,
      modelEditStock: {},
      editStockLineKey: null,
      editStockMode: 'stock',
      overallDiscountPercent: 0,

      formSaleOrder: {
        salesOrderId: null,
        quotationId: null,
        customerId: null,
        customerName: '',
        customerAddress: '',
        customerPhone: '',
        customerEmail: '',
        number: '',
        date: new Date(),
        expectedDeliveryDate: null,
        quotationNumber: '',
        depositRequired: false,
        priority: 'normal',
        totalAmount: 0,
        remark: '',
        salePerson: '',
        saleSupport: '',
        customerRemark: '',
        currencyUnit: 'US$',
        currencyRate: 33.0,
        markup: 3.5,
        goldPerOz: 2000,
        freight: 0,
        copyFreight: 0,
        specialDiscount: 0,
        specialAddition: 0,
        vatPercent: 0,
        saleChannelCode: null,
        saleChannelName: null
      },

    }
  },

  computed: {
    canViewMargin() {
      return hasMarginAccess()
    },

    priorityOptions() {
      return [
        { label: this.$t('view.sale.saleOrder.priorityNormal'), value: 'normal', id: 1 },
        { label: this.$t('view.sale.saleOrder.priorityHigh'), value: 'high', id: 2 },
        { label: this.$t('view.sale.saleOrder.priorityUrgent'), value: 'urgent', id: 3 },
        { label: this.$t('view.sale.saleOrder.priorityCritical'), value: 'critical', id: 4 }
      ]
    },
    stockItemsWithGrouping() {
      return this.stockItems
        .map((item) => {
          let groupKey = ''
          let sortOrder = 0

          if (item.invoice) {
            groupKey = `invoice_${item.invoice}`
            sortOrder = 1
          } else if (item.isConfirm) {
            groupKey = 'confirmed_pending_invoice'
            sortOrder = 2
          } else {
            groupKey = 'pending_confirmation'
            sortOrder = 3
          }

          return {
            ...item,
            groupKey,
            sortOrder
          }
        })
        .sort((a, b) => {
          if (a.sortOrder !== b.sortOrder) {
            return a.sortOrder - b.sortOrder
          }

          if (a.invoice && b.invoice) {
            return a.invoice.localeCompare(b.invoice)
          }

          return 0
        })
    },

    hasQuotationData() {
      return this.stockItems.length > 0 || this.copyItems.length > 0
    },

    selectedItemsCount() {
      return this.stockItems.length + this.copyItems.length
    },

    selectedStockItemsCount() {
      return this.stockItems.length
    },

    selectedProductionItemsCount() {
      return this.copyItems.length
    },

    // T3: modal ยืนยันสินค้า/ยืนยัน+ออกใบแจ้งหนี้ ต้องเห็นบรรทัดรอผลิต/รอแปลง (copyItems) ด้วย ไม่ใช่แค่ stockItems
    allItemsForConfirmModals() {
      return [...this.stockItems, ...this.copyItems]
    },

    stockItemsForInvoice() {
      return this.allItemsForConfirmModals.map((item) => ({
        ...item,
        isConfirm: item.isConfirm || false
      }))
    },

    // T4: modal ออกใบแจ้งหนี้ต้องเห็นบรรทัดรอผลิต/รอแปลงที่ยืนยันแล้วด้วย (แสดงแบบ disabled พร้อมเหตุผล)
    confirmedStockItemsOnly() {
      return this.allItemsForConfirmModals.filter((item) => item.isConfirm && !item.isInvoice)
    },

    confirmedStockItemsCount() {
      return this.confirmedStockItemsOnly.length
    },

    pendingConfirmationStockItems() {
      return this.stockItemsForInvoice.filter((item) => !item.isConfirm && item.isRemainProduct)
    },

    pendingConfirmationStockItemsCount() {
      return this.pendingConfirmationStockItems.length
    },

    pendingInvoiceStockItems() {
      return this.stockItemsForInvoice.filter((item) => item.isConfirm && !item.invoice)
    },
    pendingInvoiceStockItemsCount() {
      return this.pendingInvoiceStockItems.length
    },

    stockItemsForConfirmAndInvoice() {
      return this.stockItemsForInvoice.filter(
        (item) => !item.invoice && item.isRemainProduct === true
      )
    },

    selectedItemsTotal() {
      const stockTotal = this.stockItems.reduce(
        (sum, item) => sum + this.getTotalConvertedPrice(item),
        0
      )
      const copyTotal = this.copyItems.reduce(
        (sum, item) => sum + this.getTotalConvertedPrice(item),
        0
      )
      return stockTotal + copyTotal
    },

    stockItemsTotal() {
      return this.stockItems.reduce((sum, item) => sum + (item.price || 0) * (item.qty || 0), 0)
    },

    productionItemsTotal() {
      return this.copyItems.reduce((sum, item) => sum + this.getTotalConvertedPrice(item), 0)
    },

    // Summary by status - Invoice Items
    invoiceItems() {
      return this.stockItems.filter((item) => item.invoice)
    },

    invoiceItemsCount() {
      return this.invoiceItems.length
    },

    invoiceItemsTotal() {
      return this.invoiceItems.reduce((sum, item) => sum + this.getTotalConvertedPrice(item), 0)
    },

    // Summary by status - Confirmed Items (no invoice yet)
    confirmedItems() {
      return this.stockItems.filter((item) => item.isConfirm && !item.invoice)
    },

    confirmedItemsCount() {
      return this.confirmedItems.length
    },

    confirmedItemsTotal() {
      return this.confirmedItems.reduce((sum, item) => sum + this.getTotalConvertedPrice(item), 0)
    },

    // Summary by status - Pending Confirmation Items
    pendingItems() {
      return this.stockItems.filter(
        (item) => !item.isConfirm && !item.invoice && item.isRemainProduct
      )
    },

    pendingItemsCount() {
      return this.pendingItems.length
    },

    pendingItemsTotal() {
      return this.pendingItems.reduce((sum, item) => sum + this.getTotalConvertedPrice(item), 0)
    },

    // Summary by status - Production Items (Copy Items)
    productionItemsCount() {
      return this.copyItems.length
    },

    // ต้องเท่ากับ grandTotalRounded เสมอ (P2-3) — ตัวเลขเดียวกับที่บันทึกเป็นยอดรวมของใบสั่งขายและพิมพ์บน PDF
    totalOrderAmount() {
      return this.grandTotalRounded
    },

    validationErrors() {
      const errors = []

      if (!this.hasQuotationData) {
        errors.push(this.$t('view.sale.saleOrder.validation.selectQuotationFirst'))
      }

      return errors
    },

    hasValidationErrors() {
      return this.validationErrors.length > 0
    },

    hasActiveInvoice() {
      return [...this.stockItems, ...this.copyItems].some((item) => !!item.invoice)
    },

    isCustomerChangeLocked() {
      return this.isViewMode || this.hasActiveInvoice
    },

    customerLockTitle() {
      return this.hasActiveInvoice ? this.$t('view.sale.saleOrder.customerLockedByInvoice') : ''
    },

    hasSaleOrderNumber() {
      //return this.formSaleOrder.number === null
      //return this.formSaleOrder.number && this.formSaleOrder.number.trim() !== ''
      //เช็คว่าเคยมีเลขที่ใบสั่งขายหรือไม่
      return this.formSaleOrder.number != null && this.formSaleOrder.number !== ''
    },

    hasCustomerInfo() {
      return !!(this.formSaleOrder.customerCode && this.formSaleOrder.customerName)
    },

    // ยอดรวม F.O.B. ของใบสั่งขาย — ต้องคิดจากตัวกลาง computeDocumentTotals เพื่อให้เกณฑ์การปัดตรงกับใบ PDF (half-up)
    // รวม copyItems ด้วยเสมอ (P2-3) — มัดจำจะตัดจากยอดรวมนี้ในเฟสถัดไป จึงต้องครอบคลุมทั้งใบ ไม่ใช่แค่สินค้าที่มีอยู่ในคลัง
    documentTotals() {
      return computeDocumentTotals({
        items: [...this.stockItems, ...this.copyItems],
        currencyRate: this.formSaleOrder.currencyRate,
        currencyUnit: this.formSaleOrder.currencyUnit,
        specialDiscount: this.formSaleOrder.specialDiscount,
        specialAddition: this.formSaleOrder.specialAddition,
        freight: this.formSaleOrder.freight,
        vatPercent: this.formSaleOrder.vatPercent
      })
    },
    // ยอดรวมเฉพาะ copyItems — สูตรเดียวกับที่ documentTotals ใช้คิด subTotal (lineAmount ตรงๆ) กันตัวเลขเพี้ยน
    // จาก getAppraisalPrice fallback ที่ตาราง stock-items-table ใช้แสดงผลแถวอื่น (ดู footer bridge rows)
    copySubTotal() {
      return this.copyItems.reduce(
        (sum, item) => sum + lineAmount(item, this.formSaleOrder.currencyRate, this.formSaleOrder.currencyUnit),
        0
      )
    },
    soTotalAfterSpecial() {
      const total = Number(this.documentTotals.subTotal) || 0
      return total - this.documentTotals.specialDiscount + this.documentTotals.specialAddition
    },
    soTotalBeforeVat() {
      return this.soTotalAfterSpecial + this.documentTotals.freight
    },
    soVatAmount() {
      return this.documentTotals.vatAmount
    },
    soGrandTotal() {
      return this.documentTotals.grandTotalRaw
    },
    // P4-1: qty รวมของบรรทัดที่ยังไม่ confirm ต่อ stockNumber — ใช้หัก available ก่อนเติมของจากคลัง
    unconfirmedQtyByStockNumber() {
      return sumUnconfirmedQtyByStockNumber(this.stockItems)
    },
    // P4-2: lineKey ของ copyItem → qty รวมของบรรทัดสินค้าจริงที่เติมมาจากบรรทัดนั้น (sourceCopyLineKey ตรงกัน)
    filledQtyByCopyLineKey() {
      const map = {}
      this.stockItems.forEach((item) => {
        if (!item.sourceCopyLineKey) return
        map[item.sourceCopyLineKey] = (map[item.sourceCopyLineKey] || 0) + (Number(item.qty) || 0)
      })
      return map
    },
    grandTotalRaw() {
      return this.documentTotals.grandTotalRaw
    },
    grandTotalRounded() {
      return this.documentTotals.grandTotalRounded
    },

    editCustomerData() {
      return {
        code: this.formSaleOrder.customerCode,
        nameTh: this.formSaleOrder.customerName,
        nameEn: '',
        address: this.formSaleOrder.customerAddress,
        telephone1: this.formSaleOrder.customerPhone,
        email: this.formSaleOrder.customerEmail
      }
    }
  },

  watch: {
    modelForm: {
      handler(newVal) {
        if (newVal && Object.keys(newVal).length > 0) {
          this.handleProductSearch(newVal)
        }
      },
      deep: true
    },

    modelQuotation: {
      handler(newVal) {
        if (newVal && newVal.Number) {
          this.handleQuotationSearch(newVal)
        }
      },
      deep: true
    },

    modelSaleOrder: {
      handler(newVal) {
        if (this.isLoadingData) return

        if (newVal && Object.keys(newVal).length > 0) {
          if (newVal.items && Array.isArray(newVal.items) && newVal.items.length > 0) {
            this.loadQuotationData(newVal)
          } else if (newVal.number || newVal.customer || newVal.currencyUnit) {
            this.loadSaleOrderData(newVal)
          }
        }
      },
      deep: true,
      immediate: true
    }
  },

  mounted() {
    const saved = storage.getItem('sale-order-print-show-decimals-v2')
    this.pdfShowDecimals = saved !== null ? saved === 'true' : true
    this.loadSaleUserOptions()
  },

  methods: {
    onPdfShowDecimalsChange(val) {
      storage.setItem('sale-order-print-show-decimals-v2', String(val))
    },

    // โหลดรายชื่อพนักงานที่มี role Sale ไว้ให้เลือกในช่องผู้ขาย/ผู้ช่วยขาย (พิมพ์ชื่อเองก็ได้ ไม่บังคับเลือกจากลิสต์)
    async loadSaleUserOptions() {
      try {
        const res = await this.userApiStore.fetchDataList({
          take: 200,
          skip: 0,
          sort: null,
          form: { roleId: SALE_ROLE_ID, isActive: true }
        })
        const list = res?.data || []
        this.saleUserOptions = list
          .map((u) => {
            const firstName = (u.firstName || '').trim()
            const lastName = (u.lastName || '').trim()
            const fullName = `${firstName} ${lastName}`.trim()
            return { code: u.username, name: fullName || u.username }
          })
          .sort((a, b) => a.name.localeCompare(b.name))
      } catch {
        this.saleUserOptions = []
      }
    },

    // AutoCompleteGeneric ส่ง event.value เป็น object {code,name} ทั้งก้อนเมื่อเลือกจากลิสต์ ต้อง coerce กลับเป็น string
    // กันหลุด object เข้าไปใน formSaleOrder.salePerson ที่บันทึกและพิมพ์จริง
    onSalePersonSelect(event) {
      const selected = event?.value
      this.formSaleOrder.salePerson = (selected && typeof selected === 'object'
        ? selected.name ?? selected.code
        : selected) ?? ''
    },

    onSaleSupportSelect(event) {
      const selected = event?.value
      this.formSaleOrder.saleSupport = (selected && typeof selected === 'object'
        ? selected.name ?? selected.code
        : selected) ?? ''
    },

    // ============================================
    // DATA LOADING METHODS
    // ============================================

    loadQuotationData(saleOrderData) {
      if (!saleOrderData || !saleOrderData.items) return

      this.isLoadingData = true

      const newStockItems = saleOrderData.items.filter((item) => !isPlaceholderItem(item))
      const newCopyItems = saleOrderData.items.filter((item) => isPlaceholderItem(item))

      this.formSaleOrder = {
        ...this.formSaleOrder,
        quotationNumber: saleOrderData.quotationNumber,
        customerName: this.customerLocallyEdited ? this.formSaleOrder.customerName : (saleOrderData.customer?.name || ''),
        customerAddress: this.customerLocallyEdited ? this.formSaleOrder.customerAddress : (saleOrderData.customer?.address || ''),
        customerPhone: this.customerLocallyEdited ? this.formSaleOrder.customerPhone : (saleOrderData.customer?.phone || ''),
        customerEmail: this.customerLocallyEdited ? this.formSaleOrder.customerEmail : (saleOrderData.customer?.email || ''),
        freight: saleOrderData.freight || 0,
        currencyUnit: saleOrderData.currencyUnit || 'US$',
        currencyRate: saleOrderData.currencyRate || 33.0,
        markup: saleOrderData.markup || 3.5,
        goldPerOz: saleOrderData.goldPerOz || 2000,
        number: null,
        salePerson: '',
        saleSupport: '',
        specialDiscount: saleOrderData.specialDiscount || 0,
        specialAddition: saleOrderData.specialAddition || 0,
        vatPercent: saleOrderData.vatPercent || 0
      }

      newStockItems.forEach((item) => {
        if (!item.appraisalPrice) {
          item.appraisalPrice = item.price || 0
        }
        item.isPlaceholder = false
        ensureLineKey(item)
      })
      newCopyItems.forEach((item) => {
        if (!item.appraisalPrice) {
          item.appraisalPrice = item.price || 0
        }
        item.isPlaceholder = true
        ensureLineKey(item)
      })

      this.stockItems = newStockItems
      this.copyItems = newCopyItems

      this.$nextTick(() => {
        this.isLoadingData = false
      })

      this.refreshStockAvailability()
    },

    loadSaleOrderData(saleOrderData) {
      if (!saleOrderData) return

      this.isLoadingData = true

      Object.assign(this.formSaleOrder, {
        number: saleOrderData.number || '',
        date: saleOrderData.date || new Date(),
        expectedDeliveryDate: saleOrderData.expectedDeliveryDate || null,
        quotationNumber: saleOrderData.quotationNumber || '',
        depositRequired: saleOrderData.depositRequired || false,
        priority: saleOrderData.priority || 'normal',
        remark: saleOrderData.remark || '',
        salePerson: saleOrderData.salePerson || '',
        saleSupport: saleOrderData.saleSupport || '',
        customerRemark: saleOrderData.customer?.remark || '',

        customerCode: this.customerLocallyEdited ? this.formSaleOrder.customerCode : (saleOrderData.customer?.code || ''),
        customerName: this.customerLocallyEdited ? this.formSaleOrder.customerName : (saleOrderData.customer?.name || ''),
        customerAddress: this.customerLocallyEdited ? this.formSaleOrder.customerAddress : (saleOrderData.customer?.address || ''),
        customerPhone: this.customerLocallyEdited ? this.formSaleOrder.customerPhone : (saleOrderData.customer?.phone || ''),
        customerEmail: this.customerLocallyEdited ? this.formSaleOrder.customerEmail : (saleOrderData.customer?.email || ''),

        currencyUnit: saleOrderData.currencyUnit || 'US$',
        currencyRate: saleOrderData.currencyRate || 33.0,
        markup: saleOrderData.markup || 3.5,
        goldPerOz: saleOrderData.goldPerOz || 2000,
        freight: saleOrderData.freight || 0,
        copyFreight: saleOrderData.copyFreight || 0,
        specialDiscount: saleOrderData.specialDiscount || 0,
        specialAddition: saleOrderData.specialAddition || 0,
        vatPercent: saleOrderData.vatPercent || 0,
        saleChannelCode: saleOrderData.saleChannelCode || null,
        saleChannelName: saleOrderData.saleChannelName || null
      })

      if (saleOrderData.items) {
        if (saleOrderData.items.stockItems || saleOrderData.items.copyItems) {
          this.stockItems = saleOrderData.items.stockItems || []
          this.copyItems = saleOrderData.items.copyItems || []
        } else if (Array.isArray(saleOrderData.items)) {
          this.stockItems = saleOrderData.items.filter((item) => !isPlaceholderItem(item))
          this.copyItems = saleOrderData.items.filter((item) => isPlaceholderItem(item))
        } else if (Array.isArray(saleOrderData.items.allItems)) {
          this.stockItems = saleOrderData.items.allItems.filter((item) => !isPlaceholderItem(item))
          this.copyItems = saleOrderData.items.allItems.filter((item) => isPlaceholderItem(item))
        }
      }

      // เติม lineKey ย้อนหลังให้ใบเก่าที่ยังไม่มี (ใบสั่งขายที่บันทึกไว้ก่อนมี lineKey) + normalize isPlaceholder
      this.stockItems.forEach((item) => {
        item.isPlaceholder = false
        ensureLineKey(item)
      })
      this.copyItems.forEach((item) => {
        item.isPlaceholder = true
        ensureLineKey(item)
      })

      // จับคู่กับ confirmedItems ด้วย lineKey ก่อน (ถ้ามี) แล้ว fallback เป็น stockNumber แบบ "ใช้แล้วตัดออก"
      // กันสองบรรทัดที่เลขสินค้าเดียวกันแย่งจับคู่กับ confirmedItem ตัวเดียวกัน
      // T3: บรรทัดรอผลิต/รอแปลง (copyItems) ก็ยืนยันได้แล้ว — ต้อง match กับ pool เดียวกันด้วย ไม่ใช่แค่ stockItems
      const confirmedItemsPool = [...(saleOrderData.confirmedItems || [])]

      this.stockItems.forEach((item) => this.applyConfirmedMatch(item, confirmedItemsPool))
      this.copyItems.forEach((item) => this.applyConfirmedMatch(item, confirmedItemsPool))

      // T5: หลังเติมของจริงแทนบรรทัดรอผลิต/รอแปลงที่ยืนยันแล้ว (ReplaceConfirmedStock) backend จะตอบ isPlaceholder:false
      // กลับมาที่บรรทัดนั้น — ต้องย้ายบรรทัดจาก copyItems ไป stockItems ให้ตรงกับสถานะจริง ไม่งั้นตารางจะยังจัดกลุ่มเป็นบรรทัดลูก/ไม่ผูก
      const movedToStock = this.copyItems.filter((item) => item.isPlaceholder === false)
      if (movedToStock.length > 0) {
        this.copyItems = this.copyItems.filter((item) => item.isPlaceholder !== false)
        movedToStock.forEach((item) => {
          item.parentLineKey = null
        })
        this.stockItems = [...this.stockItems, ...movedToStock]
      }

      this.$nextTick(() => {
        this.isLoadingData = false
      })

      // ข้อมูลสดจาก server ถือว่าตรงกับที่แสดงผลแล้วเสมอ — ล้างป้ายเตือน "ยังไม่บันทึก"
      this.isOrderDirty = false

      this.refreshStockAvailability()
      this.loadPendingConversions()
    },

    // ใช้ร่วมกันทั้ง stockItems และ copyItems — เขียนทับสถานะยืนยัน/invoice ของบรรทัดจาก stockConfirm[] ที่ match กัน
    // (match ด้วย lineKey ก่อนเสมอ fallback เป็น stockNumber เฉพาะรายการเก่าที่ไม่มี lineKey)
    applyConfirmedMatch(item, confirmedItemsPool) {
      item.isConfirm = false
      item.isInvoice = false
      item.invoice = null
      item.invoiceItem = null
      item.dkInvoiceNumber = null

      let matchIndex = confirmedItemsPool.findIndex(
        (ci) => ci.lineKey && item.lineKey && ci.lineKey === item.lineKey
      )
      if (matchIndex === -1) {
        matchIndex = confirmedItemsPool.findIndex(
          (ci) => !ci.lineKey && ci.stockNumber === item.stockNumber
        )
      }
      if (matchIndex === -1) return

      const [confirmedItem] = confirmedItemsPool.splice(matchIndex, 1)

      item.id = confirmedItem.id
      item.stockNumber = confirmedItem.stockNumber

      item.isConfirm = confirmedItem.isConfirm
      item.invoiceItem = confirmedItem.invoiceItem
      item.dkInvoiceNumber = confirmedItem.dkInvoiceNumber
      item.isInvoice = confirmedItem.isInvoice
      item.invoice = confirmedItem.invoice

      if (confirmedItem.isConfirm) {
        item.appraisalPrice = confirmedItem.priceOrigin
        item.discountPercent = confirmedItem.discount
        item.qty = confirmedItem.qty
      }

      if (Object.prototype.hasOwnProperty.call(confirmedItem, 'isPlaceholder')) {
        item.isPlaceholder = confirmedItem.isPlaceholder
      }

      item.isRemainProduct = confirmedItem.isRemainProduct
      item.message = confirmedItem.message
    },

    async getSaleOrderData(soNumber) {
      this.customerLocallyEdited = false

      const response = await this.saleOrderStore.fetchGet({
        formValue: { soNumber: soNumber }
      })

      let saleOrderData = {}

      if (response) {
        saleOrderData = {
          ...response,
          number: soNumber || '',
          date: response.createDate ? new Date(response.createDate) : new Date(),
          expectedDeliveryDate: response.deliveryDate ? new Date(response.deliveryDate) : null,
          quotationNumber: response.refQuotation || null,
          depositRequired: response.depositPercent ? true : false,
          priority: response.priority || 'normal',
          discount: response.discount || 0,
          freight: response.freight || 0,
          specialDiscount: response.specialDiscount || 0,
          specialAddition: response.specialAddition || 0,
          vatPercent: response.vat || 0,
          remark: response.remark || null,
          salePerson: response.salePerson || null,
          saleSupport: response.saleSupport || null,
          items: response.data
            ? (() => {
                try {
                  const parsedData = JSON.parse(response.data)
                  return parsedData
                } catch {
                  return []
                }
              })()
            : [],
          confirmedItems: response.stockConfirm || [],
          currencyUnit: response.currencyUnit || 'US$',
          currencyRate: response.currencyRate || 33.0,
          markup: response.markup || 3.5,
          goldPerOz: response.goldRate || 2000,
          saleChannelCode: response.saleChannelCode || null,
          saleChannelName: response.saleChannelName || null,
          customer: {
            code: response.customerCode || '',
            name: response.customerName || '',
            address: response.customerAddress || '',
            phone: response.customerTel || '',
            email: response.customerEmail || '',
            remark: response.customerRemark || ''
          }
        }
      }

      return saleOrderData
    },

    async handleQuotationSearch(quotationData) {
      this.formSaleOrder.quotationNumber = quotationData.Number
      await this.loadQuotationDataFromAPI()
    },

    loadQuotationDataFromAPI() {},

    handleProductSearch() {},

    // ============================================
    // CUSTOMER MANAGEMENT METHODS
    // ============================================

    onSearchCustomer() {
      this.isShow.searchCustomer = true
    },

    onCreateCustomer() {
      this.isShow.createCustomer = true
    },

    onCurrencyChange(value) {
      this.formSaleOrder.currencyUnit = typeof value === 'object' ? value.code : value
    },

    onCustomerSelected(customerData) {
      this.formSaleOrder = {
        ...this.formSaleOrder,
        customerCode: customerData.code,
        customerName: customerData.nameTh || customerData.nameEn,
        customerAddress: customerData.address,
        customerPhone: customerData.telephone1,
        customerEmail: customerData.email,
        customerId: customerData.id
      }
      this.markCustomerChanged()
      this.isShow.searchCustomer = false
    },

    onCustomerCreated(customerData) {
      this.formSaleOrder = {
        ...this.formSaleOrder,
        customerCode: customerData.code || '',
        customerName: customerData.nameTh || customerData.nameEn || '',
        customerAddress: customerData.address || '',
        customerPhone: customerData.telephone1 || '',
        customerEmail: customerData.email || '',
        customerId: customerData.id
      }
      this.markCustomerChanged()
      this.isShow.createCustomer = false
    },

    onCloseCustomerModal() {
      this.isShow.searchCustomer = false
      this.isShow.createCustomer = false
    },

    onEditCustomer() {
      this.isShow.editCustomer = true
    },

    onCustomerUpdated(data) {
      this.formSaleOrder = {
        ...this.formSaleOrder,
        customerName: data.nameTh || data.nameEn || '',
        customerAddress: data.address || '',
        customerPhone: data.telephone1 || '',
        customerEmail: data.email || ''
      }
      this.markCustomerChanged()
      this.isShow.editCustomer = false
    },

    markCustomerChanged() {
      this.customerLocallyEdited = true
      this.isOrderDirty = true
    },

    // ============================================
    // ITEM MANAGEMENT METHODS
    // ============================================

    resetProductSearch() {
      this.productSearch = {
        stockNumber: '',
        stockNumberOrigin: '',
        productNumber: ''
      }
    },

    async onSearchProduct() {
      const rawData = await lookupStockProduct(this.productStore, this.productSearch, this.$t)
      if (!rawData) {
        this.resetProductSearch()
        return
      }

      const stockNumberOrigin = rawData.stockNumberOrigin || rawData.stockNumber

      // ของซ้ำ (เลขสินค้าเดียวกัน) ไม่บล็อกอีกต่อไป — เพิ่มเป็นบรรทัดใหม่ต่อท้ายตามลำดับที่ scan
      // ราคา/ส่วนลดของบรรทัดใหม่ ให้คัดลอกจากบรรทัดแรกที่เลขสินค้าเดียวกัน (ถ้ามี) แทนราคาจากคลัง
      const existingSameStock = this.stockItems.find(
        (item) => item.stockNumber === rawData.stockNumber
      )

      const data = {
        ...rawData,
        price: existingSameStock
          ? existingSameStock.price
          : rawData.productPrice
            ? Number(rawData.productPrice).toFixed(2)
            : 0,
        appraisalPrice: existingSameStock
          ? existingSameStock.appraisalPrice
          : rawData.productPrice
            ? Number(rawData.productPrice).toFixed(2)
            : 0,
        ...(existingSameStock ? { discountPercent: existingSameStock.discountPercent } : {}),
        description: rawData.productNameEn,
        group: 'product',
        planQty: rawData.planQty || 1,
        qty: 1,
        lineKey: createLineKey(),
        stockNumberOrigin,
        isRemainProduct: true,
        isConfirm: false,
        isInvoice: false,
        isPlaceholder: false
      }

      // สินค้าหมด (ขายแล้ว/ไม่มีของ) — ถามก่อนว่าจะเพิ่มเป็นรายการรอผลิต/รอแปลงแทนไหม แทนที่จะบล็อกเฉยๆ
      if (String(rawData.status).toUpperCase() === 'SOLD' || Number(rawData.qty) <= 0) {
        confirmSubmit(
          this.$t('view.sale.saleOrder.confirm.stockSoldAddCopyMessage', {
            stockNumber: stockNumberOrigin
          }),
          this.$t('view.sale.saleOrder.confirm.stockSoldAddCopyTitle'),
          (result) => {
            if (!result.isConfirmed) return
            const copy = buildCopyItem(data, { qty: 1 })
            this.copyItems = [...this.copyItems, copy]
            this.recalculateAll()
          },
          { confirmText: this.$t('common.btn.confirm'), cancelText: this.$t('common.btn.cancel') },
          'question'
        )
        this.resetProductSearch()
        return
      }

      if (existingSameStock) {
        warning(
          this.$t('view.sale.saleOrder.warn.duplicateItemNewLine', {
            stockNumber: stockNumberOrigin
          })
        )
      }

      const others = (rawData.reservations || []).filter(
        (r) => r.soNumber && r.soNumber !== this.formSaleOrder.number
      )
      if (others.length) {
        const soNumbers = [...new Set(others.map((r) => r.soNumber))].join(', ')
        warning(
          this.$t('view.sale.saleOrder.warn.stockReservedOther', {
            stockNumber: stockNumberOrigin,
            soNumbers
          })
        )
      } else if (!rawData.reservations && Number(rawData.qtyAvailable) <= 0) {
        warning(
          this.$t('view.sale.saleOrder.warn.stockReserved', { stockNumber: stockNumberOrigin })
        )
      }

      this.stockItems.push(data)

      const available = Number(data.qtyAvailable)
      const totalQty = this.stockItems
        .filter((item) => item.stockNumber === data.stockNumber)
        .reduce((sum, item) => sum + (Number(item.qty) || 0), 0)

      if (totalQty > available) {
        warning(
          this.$t('view.sale.saleOrder.warn.qtyExceedAvailableTotal', {
            stockNumber: stockNumberOrigin,
            total: totalQty,
            available
          })
        )
      }

      this.recalculateAll()
      this.refreshStockAvailability()

      this.productSearch = {
        stockNumber: '',
        stockNumberOrigin: '',
        productNumber: ''
      }
    },

    // U2: รีเฟรช qtyAvailable สดจากคลังลงทุกบรรทัดที่ยังไม่ confirm/invoice — เขียนทับ snapshot เดิมที่ scan มา
    // เงียบเมื่อ fail (fetchStockAvailability คืน [] เอง) กันไม่ให้ block หน้า
    async refreshStockAvailability() {
      const stockNumbers = [
        ...new Set(
          this.stockItems
            .filter((item) => !item.isConfirm && !item.invoice && item.stockNumber)
            .map((item) => item.stockNumber)
        )
      ]

      if (stockNumbers.length === 0) return

      const list = await this.productStore.fetchStockAvailability(stockNumbers)
      if (!Array.isArray(list) || list.length === 0) return

      const availabilityMap = new Map(list.map((row) => [normalizeStockNumber(row.stockNumber), row.qtyAvailable]))

      this.stockItems.forEach((item) => {
        if (item.isConfirm || item.invoice) return
        const key = normalizeStockNumber(item.stockNumber)
        if (!availabilityMap.has(key)) return
        item.qtyAvailable = availabilityMap.get(key)
      })
    },

    // U3: parent ถือ stockItems จริง — modal ปรับจำนวนแล้ว emit กลับมาให้ parent เขียนทับ + บันทึกผ่าน path เดิม (fetchSaveSaleOrder → SaleOrder/Upsert)
    // ต้อง await ให้ save จบก่อน — ไม่งั้น modal กดยืนยันซ้อนได้ระหว่าง Upsert ตัวนี้ยังไม่เสร็จ แล้ว Upsert ของ confirm มาทับด้วยข้อมูลเก่า
    // P2-1.3: ส่วนที่ขาด (shortage > 0) ต้องเพิ่มเป็นบรรทัดรอผลิต/รอแปลงในการ save รอบเดียวกันนี้ด้วย ไม่ปล่อยหาย
    async onAdjustQty(updates) {
      if (!Array.isArray(updates) || updates.length === 0) return

      const newCopyItems = []

      updates.forEach(({ lineKey, qty, shortage, remove }) => {
        const idx = this.stockItems.findIndex((i) => i.lineKey === lineKey)
        if (idx === -1) return

        const original = this.stockItems[idx]

        if (Number(shortage) > 0) {
          newCopyItems.push(buildCopyItem(original, { qty: shortage, parentLineKey: original.lineKey }))
        }

        if (remove) {
          this.stockItems.splice(idx, 1)
        } else {
          this.stockItems[idx] = { ...original, qty }
        }
      })

      if (newCopyItems.length > 0) {
        this.copyItems = [...this.copyItems, ...newCopyItems]
      }

      this.recalculateAll()
      await this.fetchSaveSaleOrder()
    },

    // T1: emit เดียวกันจากตารางรวม ต้องแยกว่าเป็นบรรทัดสินค้าจริงหรือบรรทัดรอผลิต/รอแปลงก่อนลบ
    onDeleteItem(item) {
      if (item.isPlaceholder) {
        this.deleteCopyItem(item)
      } else {
        this.deleteStockItem(item)
      }
    },

    onEditItem(item) {
      if (item.isPlaceholder) {
        this.onEditCopyItem(item)
      } else {
        this.onEditStock(item)
      }
    },

    // P4-2: ลบบรรทัดที่ยังไม่ confirm ซึ่งเติมมาจากรายการรอผลิต/รอแปลง (sourceCopyLineKey) — ต้องคืน qty กลับให้ copy line เดิม (ถ้ายังอยู่)
    // T1: ถ้ามีบรรทัดลูก (parentLineKey ตรงกับบรรทัดนี้) ต้องเตือนก่อนว่าบรรทัดลูกจะไม่ผูกกับบรรทัดแม่อีกต่อไป
    deleteStockItem(item) {
      const children = this.copyItems.filter((c) => c.parentLineKey === item.lineKey)

      const doDelete = () => {
        this.stockItems = this.stockItems.filter((i) => i.lineKey !== item.lineKey)

        if (children.length > 0) {
          this.copyItems = this.copyItems.map((c) =>
            c.parentLineKey === item.lineKey ? { ...c, parentLineKey: null } : c
          )
        }

        if (!item.isConfirm && item.sourceCopyLineKey) {
          const copyIndex = this.copyItems.findIndex((c) => c.lineKey === item.sourceCopyLineKey)
          if (copyIndex !== -1) {
            const updatedCopyItems = [...this.copyItems]
            const current = updatedCopyItems[copyIndex]
            updatedCopyItems[copyIndex] = {
              ...current,
              qty: (Number(current.qty) || 0) + (Number(item.qty) || 0)
            }
            this.copyItems = updatedCopyItems
          }
        }

        this.recalculateAll()
      }

      if (children.length > 0) {
        confirmThenSubmit(
          this.$t('view.sale.saleOrder.confirm.unlinkChildrenOnDeleteParent', { count: children.length }),
          this.$t('view.sale.saleOrder.confirm.unlinkChildrenOnDeleteParentTitle'),
          (result) => {
            if (result.isConfirmed) doDelete()
          },
          { confirmText: this.$t('common.btn.confirm'), cancelText: this.$t('common.btn.cancel') },
          'warning'
        )
        return
      }

      doDelete()
    },

    deleteCopyItem(item) {
      this.copyItems = this.copyItems.filter((i) => i.lineKey !== item.lineKey)
      this.recalculateAll()
    },

    // P2-1.1: คัดลอกบรรทัดสินค้าจริงเป็นรายการ "รอผลิต/รอแปลง" — จำนวนเริ่มต้น = ส่วนที่ขาด (ถ้ามี) ไม่งั้น 1
    // T1: ผูก parentLineKey กับบรรทัดต้นทางเสมอ — บรรทัดใหม่จะแสดงเป็นบรรทัดลูกใต้บรรทัดนี้ในตารางรวม
    onCopyStockToProduction(item) {
      const available = getPieceQtyAvailable(item)
      const shortage = (Number(item.qty) || 0) - available
      const qty = shortage > 0 ? shortage : 1
      const copy = buildCopyItem(item, { qty, parentLineKey: item.lineKey })
      this.copyItems = [...this.copyItems, copy]
      this.recalculateAll()
    },

    onEditStock(item) {
      this.modelEditStock = JSON.parse(JSON.stringify(item))
      this.editStockLineKey = item.lineKey
      this.editStockMode = 'stock'
      this.isShow.isEditStock = true
    },

    onEditCopyItem(item) {
      this.modelEditStock = JSON.parse(JSON.stringify(item))
      this.editStockLineKey = item.lineKey
      this.editStockMode = 'copy'
      this.isShow.isEditStock = true
    },

    onCloseEditStockModal(payload) {
      this.isShow.isEditStock = false
      if (payload && payload.action === 'save' && payload.data) {
        const targetList = this.editStockMode === 'copy' ? this.copyItems : this.stockItems
        const realIndex = targetList.findIndex((i) => i.lineKey === this.editStockLineKey)
        if (realIndex !== -1) {
          targetList[realIndex] = JSON.parse(JSON.stringify(payload.data))

          if (payload.data.priceDiscount !== undefined && payload.data.priceDiscount !== null) {
            targetList[realIndex].discountPrice = payload.data.priceDiscount
          }
        }
      }
      this.modelEditStock = {}
      this.editStockLineKey = null
      this.editStockMode = 'stock'
    },

    // P4-1: เปิด modal เติมของจากคลังให้กับรายการรอผลิต/รอแปลง (copyItem) ที่เลือก
    // P5-4: initialStockNumber (optional) — มาจากใบแปลงสินค้าที่เสร็จแล้ว กรอก+ค้นหาให้อัตโนมัติ
    onOpenFillFromStockModal(copyItem, initialStockNumber = '') {
      this.fillFromStockCopyItem = copyItem
      this.fillFromStockInitialStockNumber = initialStockNumber || ''
      this.isShow.fillFromStockModal = true
    },

    onCloseFillFromStockModal() {
      this.isShow.fillFromStockModal = false
      this.fillFromStockCopyItem = {}
      this.fillFromStockInitialStockNumber = ''
    },

    // P4-1: บันทึกบรรทัดสินค้าจริงใหม่ (เติมมาจากคลัง) + ลด qty ของ copyItem เดิม แล้ว save ผ่าน path เดิม (เหมือน onAdjustQty)
    async onFillCopyLineFromStock({ copyItem, newLine, qty }) {
      const copyIndex = this.copyItems.findIndex((c) => c.lineKey === copyItem.lineKey)
      if (copyIndex === -1) {
        this.onCloseFillFromStockModal()
        return
      }

      this.stockItems = [...this.stockItems, newLine]

      const updatedCopyItems = [...this.copyItems]
      const current = updatedCopyItems[copyIndex]
      const orderedQty = current.orderedQty ?? current.qty
      updatedCopyItems[copyIndex] = {
        ...current,
        orderedQty,
        qty: Math.max(0, (Number(current.qty) || 0) - (Number(qty) || 0))
      }
      this.copyItems = updatedCopyItems

      this.recalculateAll()
      this.onCloseFillFromStockModal()

      await this.fetchSaveSaleOrder()
      await this.loadPendingConversions()

      success(
        this.$t('view.sale.saleOrder.success.fillFromStock', {
          stockNumber: newLine.stockNumberOrigin || newLine.stockNumber
        })
      )
    },

    // P5-4: ใบแปลงสินค้าที่แปลงเสร็จแล้วของใบสั่งขายนี้ ที่ยังไม่ถูกเติมเข้าบรรทัดไหน
    async loadPendingConversions() {
      if (!this.formSaleOrder.number) {
        this.pendingConversions = []
        return
      }
      const res = await this.stockConvertStore.pendingForSaleOrder(this.formSaleOrder.number)
      this.pendingConversions = Array.isArray(res) ? res : []
    },

    // P5-4: กดปุ่ม "สร้างใบแปลงสินค้า" จากบรรทัดรอผลิต/รอแปลง — เปิดตัวเลือกชิ้นต้นทาง
    onCreateConvertForCopyLine(copyItem) {
      if (!this.formSaleOrder.number) {
        warning(this.$t('view.sale.saleOrder.warn.saveSoBeforeConvert'))
        return
      }
      this.createConvertCopyItem = copyItem
      this.isShow.sourcePickerModal = true
    },

    async onSourcePickerConfirm(items) {
      const stockNumbers = (items || []).map((it) => it.stockNumber).filter(Boolean)
      const copyItem = this.createConvertCopyItem
      this.createConvertCopyItem = null

      const res = await this.stockConvertStore.create({
        soNumber: this.formSaleOrder.number,
        soLineKey: copyItem?.lineKey || null,
        sourceStockNumbers: stockNumbers,
        remark: null
      })

      if (res && res.running) {
        success(
          this.$t('view.sale.saleOrder.success.convertCreated', { running: res.running }),
          this.$t('view.sale.saleOrder.success.confirmTitle'),
          () => {
            confirmSubmit(
              this.$t('view.sale.saleOrder.confirm.openConvertMessage', { running: res.running }),
              this.$t('view.sale.saleOrder.confirm.openConvertTitle'),
              () => this.$router.push({ name: 'stock-convert-detail', params: { running: res.running } }),
              { confirmText: this.$t('common.btn.confirm'), cancelText: this.$t('common.btn.cancel') },
              'question'
            )
          }
        )
      }
    },

    // P5-4: กดปุ่ม "เติมของ" จากแถบแจ้งเตือนใบแปลงที่เสร็จแล้ว — จับคู่ soLineKey กับบรรทัดรอผลิต/รอแปลงเดิม
    // ถ้าบรรทัดนั้นถูกลบไปแล้ว ให้ผู้ใช้เลือกบรรทัดอื่นแทน
    // T5: บรรทัดที่ยืนยันแล้วต้องสลับด้วย ReplaceConfirmedStock ไม่ใช่ FillFromStockModal (ซึ่งใช้กับบรรทัดที่ยังไม่ยืนยันเท่านั้น)
    onFillPendingConversion(pending) {
      const matched = this.copyItems.find((c) => c.lineKey === pending.soLineKey)
      if (matched) {
        if (matched.isConfirm) {
          this.onOpenReplaceConfirmedModal(matched, pending.resultStockNumber)
        } else {
          this.onOpenFillFromStockModal(matched, pending.resultStockNumber)
        }
        return
      }
      this.pendingConvertTarget = pending
      this.isShow.pickCopyLineModal = true
    },

    onPickCopyLineConfirm(copyItem) {
      this.isShow.pickCopyLineModal = false
      const pending = this.pendingConvertTarget
      this.pendingConvertTarget = null
      if (!pending) return
      if (copyItem.isConfirm) {
        this.onOpenReplaceConfirmedModal(copyItem, pending.resultStockNumber)
      } else {
        this.onOpenFillFromStockModal(copyItem, pending.resultStockNumber)
      }
    },

    // T5: เปิด modal สลับบรรทัดรอผลิต/รอแปลงที่ยืนยันแล้ว ให้เป็นของจริง (SaleOrder/ReplaceConfirmedStock)
    onOpenReplaceConfirmedModal(copyItem, initialStockNumber = '') {
      this.replaceConfirmedCopyItem = copyItem
      this.replaceConfirmedInitialStockNumber = initialStockNumber || ''
      this.isShow.replaceConfirmedModal = true
    },

    onCloseReplaceConfirmedModal() {
      this.isShow.replaceConfirmedModal = false
      this.replaceConfirmedCopyItem = {}
      this.replaceConfirmedInitialStockNumber = ''
    },

    async onReplaceConfirmedStockConfirm({ copyItem, stockNumber, stockNumberOrigin, locationCode }) {
      const res = await this.saleOrderStore.replaceConfirmedStock({
        soNumber: this.formSaleOrder.number,
        saleOrderProductId: copyItem.id,
        newStockNumber: stockNumber,
        qty: copyItem.qty,
        locationCode
      })

      this.onCloseReplaceConfirmedModal()

      if (!res) return

      success(
        this.$t('view.sale.saleOrder.success.replaceConfirmedStock', {
          stockNumber: res.stockNumber || stockNumberOrigin || stockNumber
        })
      )

      if (this.formSaleOrder.number) {
        // ต้องบันทึกร่างก่อนโหลดทับจาก server เสมอ กันลำดับที่เพิ่งจัด (และการแก้อื่นที่ยังไม่ save) หายเงียบๆ
        // ปลอดภัย: applyConfirmedMatch() รีเซ็ต isConfirm/invoice/invoiceItem เป็นค่าว่างก่อน merge จาก stockConfirm[]
        // ของ server ทุกครั้ง สถานะยืนยันเก่าที่ติดไปใน JSON จึงไม่ทำให้ข้อมูลเพี้ยน
        await this.fetchSaveSaleOrder()
        const response = await this.getSaleOrderData(this.formSaleOrder.number)
        if (response) this.loadSaleOrderData(response)
      }
    },

    // ============================================
    // MODAL CONTROL METHODS
    // ============================================

    async openConfirmStockModal() {
      if (!this.hasCustomerInfo) {
        warning(this.$t('view.sale.saleOrder.warn.selectCustomerFirst'), this.$t('view.sale.saleOrder.warn.incompleteCustomer'))
        this.isShow.searchCustomer = true
        return
      }

      if (this.stockItems.length === 0) {
        warning(this.$t('view.sale.saleOrder.warn.noItemsToConfirm'))
        return
      }

      this.isShow.confirmStockModal = true
    },

    onCloseConfirmStockModal() {
      this.isShow.confirmStockModal = false
    },

    async onStockItemsConfirmed() {
      await this.fetchSaveSaleOrder()

      if (this.formSaleOrder.number) {
        const response = await this.getSaleOrderData(this.formSaleOrder.number)

        if (response) {
          this.loadSaleOrderData(response)
        }
      }
    },

    async saveBeforeInvoiceIfNeeded() {
      if (!this.isOrderDirty) return true
      return await this.fetchSaveSaleOrder()
    },

    async openInvoiceModal() {
      if (this.confirmedStockItemsCount === 0) {
        warning(this.$t('view.sale.saleOrder.warn.confirmFirstForInvoice'))
        return
      }

      if (this.stockItems.length === 0) {
        warning(this.$t('view.sale.saleOrder.warn.noItemsForInvoice'))
        return
      }

      if (!(await this.saveBeforeInvoiceIfNeeded())) return

      this.isShow.invoiceModal = true
    },

    onCloseInvoiceModal() {
      this.isShow.invoiceModal = false
    },

    async openConfirmAndInvoiceModal() {
      if (!this.hasCustomerInfo) {
        warning(this.$t('view.sale.saleOrder.warn.selectCustomerFirst'), this.$t('view.sale.saleOrder.warn.incompleteCustomer'))
        this.isShow.searchCustomer = true
        return
      }

      if (this.stockItems.length === 0) {
        warning(this.$t('view.sale.saleOrder.warn.noItemsToProcess'))
        return
      }

      if (!(await this.saveBeforeInvoiceIfNeeded())) return

      this.isShow.confirmAndInvoiceModal = true
    },

    onCloseConfirmAndInvoiceModal() {
      this.isShow.confirmAndInvoiceModal = false
    },

    async onInvoiceCreated(invoiceData) {
      this.isShow.invoiceModal = false

      success(this.$t('view.sale.saleOrder.success.invoiceCreated', { invoiceNumber: invoiceData.invoiceNumber }), this.$t('view.sale.saleOrder.success.confirmTitle'))

      await this.fetchSaveSaleOrder()

      if (this.formSaleOrder.number) {
        const response = await this.getSaleOrderData(this.formSaleOrder.number)

        if (response) {
          this.loadSaleOrderData(response)
        }
      }

      // D5: มัดจำ SO อาจถูกหักไปแล้วตอนออก invoice — โหลดยอดคงเหลือ/ประวัติมัดจำใหม่
      await this.$refs.depositSection?.reloadDeposits()
    },

    openInvoiceDetail(invoiceNumber) {
      this.$router.push({
        path: '/invoice-detail',
        query: { invoiceNumber: invoiceNumber }
      })
    },

    // ============================================
    // ACTION METHODS
    // ============================================

    async saveDraft() {
      if (!this.hasCustomerInfo) {
        warning(this.$t('view.sale.saleOrder.warn.saveCustomerFirst'), this.$t('view.sale.saleOrder.warn.incompleteCustomer'))
        this.isShow.searchCustomer = true
        return
      }

      await this.fetchSaveSaleOrder('Draft')
      this.isSONumberLocked = true
    },

    async fetchSaveSaleOrder() {
      this.isOnDraft = true
      let saved = false

      const stockItemsData = this.stockItems.map(stripHeavyItemFields)

      const copyItemsData = this.copyItems.map(stripHeavyCopyItemFields)

      const formValue = {
        soNumber: this.formSaleOrder.number || '',
        soDate: this.formSaleOrder.date ? formatISOString(this.formSaleOrder.date) : null,
        deliveryDate: this.formSaleOrder.expectedDeliveryDate
          ? formatISOString(this.formSaleOrder.expectedDeliveryDate)
          : null,
        refQuotation: this.formSaleOrder.quotationNumber ?? null,
        priority: this.formSaleOrder.priority || null,
        customerName: this.formSaleOrder.customerName || null,
        customerCode: this.formSaleOrder.customerCode || null,
        customerAddress: this.formSaleOrder.customerAddress || null,
        customerTel: this.formSaleOrder.customerPhone || null,
        customerEmail: this.formSaleOrder.customerEmail || null,
        customerRemark: this.formSaleOrder.customerRemark || null,
        currencyUnit: this.formSaleOrder.currencyUnit || 'THB',
        currencyRate: this.formSaleOrder.currencyRate || 1.0,
        markup: this.formSaleOrder.markup || 0,
        goldRate: this.formSaleOrder.goldPerOz || 0,
        specialDiscount: this.formSaleOrder.specialDiscount || 0,
        specialAddition: this.formSaleOrder.specialAddition || 0,
        vat: this.formSaleOrder.vatPercent || 0,
        // ต้องส่งเป็น top-level เสมอ (ไม่ใช่แค่ใน data JSON) — backend เก็บ Freight เป็นคอลัมน์แยก
        // และ getSaleOrderData() อ่านค่ากลับมาจาก response.freight (top-level) ตอนโหลดใบ
        freight: this.formSaleOrder.freight || 0,
        remark: this.formSaleOrder.remark || '',
        salePerson: (this.formSaleOrder.salePerson || '').trim() || null,
        saleSupport: (this.formSaleOrder.saleSupport || '').trim() || null,
        subTotal: Number(this.documentTotals.subTotal) || 0,
        grandTotalRaw: this.grandTotalRaw,
        data: JSON.stringify({
          stockItems: stockItemsData,
          copyItems: copyItemsData,
          freight: this.formSaleOrder.freight || 0,
          copyFreight: this.formSaleOrder.copyFreight || 0
        })
      }

      try {
        const res = await this.saleOrderStore.fetchSave({
          formValue: formValue,
          skipLoading: true
        })
        if (res) {
          this.formSaleOrder.number = res
          saved = true
        }
        this.isOrderDirty = false
      } catch {
        // fetchSave error handled by axios-helper
      } finally {
        this.isOnDraft = false
      }
      return saved
    },

    // เงื่อนไข "ย้ายลำดับได้" แหล่งเดียว — ยืนยันแล้ว + ยังไม่ออกใบแจ้งหนี้ + ไม่ใช่บรรทัดรอผลิต/รอแปลง
    // ใช้ร่วมกันทั้งปุ่มขึ้น/ลง (moveStockItem) และลาก-วาง (moveStockItemTo)
    isMovableStockItem(item) {
      return !!item && !!item.isConfirm && !item.invoice && !isPlaceholderItem(item)
    },

    // ย้ายลำดับสินค้าที่ยืนยันแล้วแต่ยังไม่ออก Invoice เท่านั้น (ลำดับสัมพัทธ์ของรายการที่ออก Invoice แล้วต้องไม่ขยับ)
    moveStockItem({ item, direction }) {
      if (!this.isMovableStockItem(item)) return

      const currentIndex = this.stockItems.findIndex((i) => i.lineKey === item.lineKey)
      if (currentIndex === -1) return

      let targetIndex = -1

      if (direction === 'up') {
        for (let i = currentIndex - 1; i >= 0; i--) {
          if (this.isMovableStockItem(this.stockItems[i])) {
            targetIndex = i
            break
          }
        }
      } else if (direction === 'down') {
        for (let i = currentIndex + 1; i < this.stockItems.length; i++) {
          if (this.isMovableStockItem(this.stockItems[i])) {
            targetIndex = i
            break
          }
        }
      }

      if (targetIndex === -1) return

      const targetLineKey = this.stockItems[targetIndex].lineKey
      const position = direction === 'up' ? 'before' : 'after'
      const result = moveMovableItem(this.stockItems, item.lineKey, targetLineKey, position, this.isMovableStockItem)

      if (result !== this.stockItems) {
        this.stockItems = result
        this.isOrderDirty = true
      }
    },

    // ลาก-วาง: ย้ายบรรทัดไปวางก่อน/หลังบรรทัดเป้าหมายที่ปล่อย (ตารางเป็นคนคำนวณ fromLineKey/toLineKey/position ให้)
    // ห้าม autosave — ผู้ใช้ต้องกด "บันทึกร่าง" เองเสมอ (ดู isOrderDirty)
    moveStockItemTo({ fromLineKey, toLineKey, position }) {
      const result = moveMovableItem(this.stockItems, fromLineKey, toLineKey, position, this.isMovableStockItem)

      if (result !== this.stockItems) {
        this.stockItems = result
        this.isOrderDirty = true
      }
    },

    async exportPDF() {
      if (this.stockItems.length === 0 && this.copyItems.length === 0) {
        warning(this.$t('view.sale.saleOrder.warn.noItemsForPDF'))
        return
      }

      this.isExportingPDF = true
      const pdfData = {
        soNumber: this.formSaleOrder.number,
        createDate: this.formSaleOrder.date,
        customerName: this.formSaleOrder.customerName,
        customerAddress: this.formSaleOrder.customerAddress,
        customerTel: this.formSaleOrder.customerPhone,
        customerEmail: this.formSaleOrder.customerEmail,
        remark: this.formSaleOrder.remark,
        salePerson: this.formSaleOrder.salePerson,
        saleSupport: this.formSaleOrder.saleSupport,
        specialDiscount: this.formSaleOrder.specialDiscount || 0,
        specialAddition: this.formSaleOrder.specialAddition || 0,
        freight: this.formSaleOrder.freight || 0,
        vatPercent: this.formSaleOrder.vatPercent || 0,
        items: this.stockItems,
        copyItems: this.copyItems
      }
      const pdfBuilder = new SaleOrderPdfBuilder(pdfData, {
        currencyUnit: this.formSaleOrder.currencyUnit || 'THB',
        currencyRate: Number(this.formSaleOrder.currencyRate) || 1,
        showCifLabel: this.pdfShowCifLabel,
        showDecimals: this.pdfShowDecimals
      })
      const pdf = await pdfBuilder.generatePDF()
      const soNumber = this.formSaleOrder.number || 'DRAFT'
      pdf.download(`SO_${soNumber}.pdf`)
      this.isExportingPDF = false
    },

    async previewPDF() {
      if (this.stockItems.length === 0 && this.copyItems.length === 0) {
        warning(this.$t('view.sale.saleOrder.warn.noItemsForPDF'))
        return
      }

      this.isPreviewingPDF = true
      const pdfData = {
        soNumber: this.formSaleOrder.number,
        createDate: this.formSaleOrder.date,
        customerName: this.formSaleOrder.customerName,
        customerAddress: this.formSaleOrder.customerAddress,
        customerTel: this.formSaleOrder.customerPhone,
        customerEmail: this.formSaleOrder.customerEmail,
        remark: this.formSaleOrder.remark,
        salePerson: this.formSaleOrder.salePerson,
        saleSupport: this.formSaleOrder.saleSupport,
        specialDiscount: this.formSaleOrder.specialDiscount || 0,
        specialAddition: this.formSaleOrder.specialAddition || 0,
        freight: this.formSaleOrder.freight || 0,
        vatPercent: this.formSaleOrder.vatPercent || 0,
        items: this.stockItems,
        copyItems: this.copyItems
      }
      const pdfBuilder = new SaleOrderPdfBuilder(pdfData, {
        currencyUnit: this.formSaleOrder.currencyUnit || 'THB',
        currencyRate: Number(this.formSaleOrder.currencyRate) || 1,
        showCifLabel: this.pdfShowCifLabel,
        showDecimals: this.pdfShowDecimals
      })
      const pdf = await pdfBuilder.generatePDF()
      pdf.open()
      this.isPreviewingPDF = false
    },

    async exportExcel() {
      if (this.stockItems.length === 0 && this.copyItems.length === 0) {
        warning(this.$t('view.sale.saleOrder.warn.noItemsForExcel'))
        return
      }

      this.isExportingExcel = true
      const data = {
        soNumber: this.formSaleOrder.number,
        createDate: this.formSaleOrder.date,
        customerName: this.formSaleOrder.customerName,
        customerAddress: this.formSaleOrder.customerAddress,
        customerTel: this.formSaleOrder.customerPhone,
        customerEmail: this.formSaleOrder.customerEmail,
        remark: this.formSaleOrder.remark,
        salePerson: this.formSaleOrder.salePerson,
        saleSupport: this.formSaleOrder.saleSupport,
        specialDiscount: this.formSaleOrder.specialDiscount || 0,
        specialAddition: this.formSaleOrder.specialAddition || 0,
        freight: this.formSaleOrder.freight || 0,
        vatPercent: this.formSaleOrder.vatPercent || 0,
        items: this.stockItems,
        copyItems: this.copyItems
      }
      const builder = new SaleOrderExcelBuilder(data, {
        currencyUnit: this.formSaleOrder.currencyUnit || 'THB',
        currencyRate: Number(this.formSaleOrder.currencyRate) || 1,
        showCifLabel: this.pdfShowCifLabel,
        showDecimals: this.pdfShowDecimals
      })
      await builder.prepare()
      await builder.downloadExcel('SO_' + (this.formSaleOrder.number || 'DRAFT') + '.xlsx')
      this.isExportingExcel = false
    },

    // ใบสรุปตามประเภทสินค้า — ชื่อประเภทต้องเป็นภาษาอังกฤษจาก master (productTypeName เป็นภาษาไทย)
    async loadProductTypeLabels() {
      try {
        await this.masterStore.fetchProductType()
      } catch {
        // ดึง master ไม่สำเร็จ — ออกเอกสารต่อได้โดยใช้ค่า fallback เดิม
        return {}
      }
      return buildProductTypeLabelMap(this.masterStore.productType)
    },

    // ตัวหารสกุลเงินของหน้านี้คือ currencyRate; ราคาใช้ appraisalPrice ตกไป price เหมือนตารางหน้าจอ
    // copyItems ที่ qty = 0 (เติมของครบแล้ว) ตัดออกเหมือน SaleOrderExcelBuilder
    buildSummaryOptions(productTypeLabels) {
      const items = [
        ...this.stockItems,
        ...this.copyItems.filter((item) => (Number(item.qty) || 0) > 0)
      ].map((item) => ({ ...item, appraisalPrice: this.getAppraisalPrice(item) }))
      return {
        items,
        customer: {
          name: this.formSaleOrder.customerName,
          address: this.formSaleOrder.customerAddress,
          phone: this.formSaleOrder.customerPhone,
          email: this.formSaleOrder.customerEmail
        },
        documentDate: this.formSaleOrder.date,
        documentTitle: this.$t('view.sale.saleOrder.summaryDocTitle'),
        documentNumber: this.formSaleOrder.number,
        currencyUnit: this.formSaleOrder.currencyUnit || 'THB',
        divisor: Number(this.formSaleOrder.currencyRate) || 1,
        productTypeLabels
      }
    },

    async exportSummaryExcel() {
      if (this.stockItems.length === 0 && this.copyItems.length === 0) {
        warning(this.$t('view.sale.saleOrder.warn.noItemsForExcel'))
        return
      }

      this.isExportingSummaryExcel = true
      const productTypeLabels = await this.loadProductTypeLabels()
      const builder = new SaleSummaryExcelBuilder(this.buildSummaryOptions(productTypeLabels))
      await builder.downloadExcel()
      this.isExportingSummaryExcel = false
      success(this.$t('view.sale.saleOrder.success.exportSummaryExcel'))
    },

    exportPhotoSheet() {
      this.showPhotoSheetModal = true
    },

    async onPhotoSheetConfirm(docNo, { perPage } = {}) {
      const copyLines = this.copyItems.filter((item) => (Number(item.qty) || 0) > 0)
      await generatePhotoSheetPdf({ docNo, items: [...this.stockItems, ...copyLines], perPage })
      success(this.$t('view.sale.saleOrder.success.photoSheet'))
    },

    async onDownloadImagesZip() {
      const copyLines = this.copyItems.filter((item) => (Number(item.qty) || 0) > 0)
      this.isDownloadingImagesZip = true
      try {
        const result = await downloadItemImagesZip({ docNo: this.formSaleOrder.number, items: [...this.stockItems, ...copyLines], nameBy: 'seq' })
        if (result.ok === 0) {
          warning(this.$t('view.sale.saleOrder.zipNoImages'))
          return
        }
        const message = this.$t('view.sale.saleOrder.zipSuccess', { ok: result.ok })
        if (result.failed === 0) {
          success(message)
          return
        }
        const { text, rest } = summarizeFailedCodes(result.failedCodes)
        let detail = this.$t('view.sale.saleOrder.zipFailedSuffix', { failed: result.failed, codes: text })
        if (rest > 0) detail += this.$t('view.sale.saleOrder.zipMoreCodes', { n: rest })
        warning(message + detail)
      } catch (e) {
        error(e?.message || String(e))
      } finally {
        this.isDownloadingImagesZip = false
      }
    },

    // T6: ฉบับภายใน — เอกสารเดียวกับที่ลูกค้าเห็น บวกคอลัมน์ "สถานะของ" ต่อบรรทัด (มีของ/ต้องผลิต/รอแปลง)
    // reuse SaleOrderPdfBuilder ตัวเดียวกับฉบับลูกค้า ต่างกันแค่ flag printMode
    async exportInternalPDF() {
      if (this.stockItems.length === 0 && this.copyItems.length === 0) {
        warning(this.$t('view.sale.saleOrder.warn.noItemsForPDF'))
        return
      }

      this.isExportingInternalPDF = true
      const pdfData = {
        soNumber: this.formSaleOrder.number,
        createDate: this.formSaleOrder.date,
        customerName: this.formSaleOrder.customerName,
        customerAddress: this.formSaleOrder.customerAddress,
        customerTel: this.formSaleOrder.customerPhone,
        customerEmail: this.formSaleOrder.customerEmail,
        remark: this.formSaleOrder.remark,
        salePerson: this.formSaleOrder.salePerson,
        saleSupport: this.formSaleOrder.saleSupport,
        specialDiscount: this.formSaleOrder.specialDiscount || 0,
        specialAddition: this.formSaleOrder.specialAddition || 0,
        freight: this.formSaleOrder.freight || 0,
        vatPercent: this.formSaleOrder.vatPercent || 0,
        items: this.stockItems,
        copyItems: this.copyItems,
        pendingConversions: this.pendingConversions
      }
      const pdfBuilder = new SaleOrderPdfBuilder(pdfData, {
        currencyUnit: this.formSaleOrder.currencyUnit || 'THB',
        currencyRate: Number(this.formSaleOrder.currencyRate) || 1,
        showCifLabel: this.pdfShowCifLabel,
        showDecimals: this.pdfShowDecimals,
        printMode: 'internal'
      })
      const pdf = await pdfBuilder.generatePDF()
      const soNumber = this.formSaleOrder.number || 'DRAFT'
      pdf.download(`SO_${soNumber}_INTERNAL.pdf`)
      this.isExportingInternalPDF = false
    },

    async confirmOrder() {
      if (this.hasValidationErrors) {
        error(this.$t('view.sale.saleOrder.error.fixBeforeConfirm'), this.$t('view.sale.saleOrder.error.cannotConfirmTitle'))
        return
      }

      await this.fetchSaveSaleOrder('ยืนยันแล้ว')
      success(this.$t('view.sale.saleOrder.success.soConfirmed'), this.$t('view.sale.saleOrder.success.soConfirmTitle'))
    },

    cancelOrder() {
      confirmSubmit(
        this.$t('view.sale.saleOrder.confirm.cancelCreate'),
        this.$t('view.sale.saleOrder.confirm.cancelTitle'),
        (result) => {
          if (result.isConfirm) {
            this.clearForm()
            success(this.$t('view.sale.saleOrder.success.cancelCreate'), this.$t('view.sale.saleOrder.success.cancelTitle'))
          }
        },
        {
          confirmText: this.$t('common.btn.confirm'),
          cancelText: this.$t('common.btn.back')
        },
        'question'
      )
    },

    clearForm() {
      this.formSaleOrder = {
        salesOrderId: null,
        quotationId: null,
        customerId: null,
        customerName: '',
        customerAddress: '',
        customerPhone: '',
        customerEmail: '',
        number: '',
        date: new Date(),
        expectedDeliveryDate: null,
        quotationNumber: '',
        depositRequired: false,
        priority: 'normal',
        totalAmount: 0,
        remark: '',
        salePerson: '',
        saleSupport: ''
      }
    },

    createProductionOrder() {},

    async reverseStockConfirm(item) {
      if (!item.isConfirm || item.invoice) {
        warning(this.$t('view.sale.saleOrder.warn.cannotCancelConfirm'), this.$t('view.sale.saleOrder.warn.cannotCancelTitle'))
        return
      }

      const stockNumber = item.stockNumberOrigin || item.stockNumber
      const productInfo = item.productNumber ? `(${item.productNumber})` : ''


      confirmSubmit(
        this.$t('view.sale.saleOrder.confirm.cancelConfirmItem', { stockNumber, productInfo }),
        this.$t('view.sale.saleOrder.confirm.cancelTitle'),
        async (result) => {
          if (result.isConfirmed) {
            await this.onReverseStockConfirm(item)
          }
        },
        {
          confirmText: this.$t('common.btn.confirm'),
          cancelText: this.$t('common.btn.cancel')
        },
        'warning'
      )
    },

    async onReverseStockConfirm(item) {
      // U4: กันกดยกเลิกยืนยันซ้ำระหว่างรอ API
      if (this.isUnconfirming) return
      this.isUnconfirming = true

      try {
        const stockItemsToUnconfirm = [
          {
            id: item.id,
            stockNumber: item.stockNumber
          }
        ]

        await this.saleOrderStore.unconfirmStockItems({
          soNumber: this.formSaleOrder.number,
          stockItems: stockItemsToUnconfirm
        })

        const stockNumber = item.stockNumberOrigin || item.stockNumber
        success(this.$t('view.sale.saleOrder.success.cancelConfirmTitle'), this.$t('view.sale.saleOrder.success.cancelConfirm', { stockNumber }))

        if (this.formSaleOrder.number) {
          // ต้องบันทึกร่างก่อนโหลดทับจาก server เสมอ กันลำดับที่เพิ่งจัด (และการแก้อื่นที่ยังไม่ save) หายเงียบๆ
          // ปลอดภัย: applyConfirmedMatch() รีเซ็ต isConfirm/invoice/invoiceItem เป็นค่าว่างก่อน merge จาก stockConfirm[]
          // ของ server ทุกครั้ง สถานะยืนยันเก่าที่ติดไปใน JSON จึงไม่ทำให้ข้อมูลเพี้ยน
          await this.fetchSaveSaleOrder()
          const response = await this.getSaleOrderData(this.formSaleOrder.number)

          if (response) {
            this.loadSaleOrderData(response)
          }
        }
      } finally {
        this.isUnconfirming = false
      }
    },

    // ============================================
    // NAVIGATION METHODS
    // ============================================

    createProductionOrderForSale() {
      const productionItems = this.selectedItems.filter((item) => item.itemType === 'Production')

      if (productionItems.length === 0) {
        error(this.$t('view.sale.saleOrder.error.noProductionItems'), this.$t('view.sale.saleOrder.error.cannotCreatePO'))
        return
      }

      this.$router.push({
        path: '/sale/production-order',
        query: {
          saleOrderId: this.formSaleOrder.salesOrderId || 'SO-DEMO',
          saleOrderNumber: this.formSaleOrder.number,
          customerName: this.formSaleOrder.customerName,
          items: JSON.stringify(productionItems)
        }
      })
    },

    createStockReservation() {
      const stockItems = this.selectedItems.filter((item) => item.itemType === 'Stock')

      if (stockItems.length === 0) {
        error(this.$t('view.sale.saleOrder.error.noStockToReserve'), this.$t('view.sale.saleOrder.error.cannotReserve'))
        return
      }

      this.$router.push({
        path: '/sale/stock-reservation',
        query: {
          saleOrderId: this.formSaleOrder.salesOrderId || 'SO-DEMO',
          saleOrderNumber: this.formSaleOrder.number,
          customerName: this.formSaleOrder.customerName,
          items: JSON.stringify(stockItems)
        }
      })
    },

    createDeliveryNote() {
      this.$router.push({
        path: '/sale/delivery-note',
        query: {
          saleOrderId: this.formSaleOrder.salesOrderId || 'SO-DEMO',
          saleOrderNumber: this.formSaleOrder.number,
          customerName: this.formSaleOrder.customerName,
          totalAmount: this.totalOrderAmount
        }
      })
    },

    createInvoice() {
      this.$router.push({
        path: '/sale/invoice',
        query: {
          saleOrderId: this.formSaleOrder.salesOrderId || 'SO-DEMO',
          saleOrderNumber: this.formSaleOrder.number,
          customerName: this.formSaleOrder.customerName,
          totalAmount: this.totalOrderAmount,
          depositRequired: this.formSaleOrder.depositRequired
        }
      })
    },

    viewProductionStatus() {
      this.$router.push({
        path: '/sale/production-order',
        query: {
          mode: 'view',
          saleOrderNumber: this.formSaleOrder.number
        }
      })
    },

    viewStockStatus() {
      this.$router.push({
        path: '/sale/stock-reservation',
        query: {
          mode: 'view',
          saleOrderNumber: this.formSaleOrder.number
        }
      })
    },

    viewPaymentStatus() {
      this.$router.push({
        path: '/sale/payment-dashboard',
        query: {
          saleOrderNumber: this.formSaleOrder.number
        }
      })
    },

    backToList() {
      this.$router.push({ path: '/sale-order-list' })
    },

    inactiveSaleOrder() {
      if (!this.hasSaleOrderNumber) {
        confirmSubmit(
          this.$t('view.sale.saleOrder.confirm.cancelCreate'),
          this.$t('view.sale.saleOrder.confirm.cancelTitle'),
          () => {
            this.clearForm()
            success(this.$t('view.sale.saleOrder.success.cancelCreate'))
          }
        )
        return
      }

      if (this.invoiceItemsCount > 0) {
        warning(
          this.$t('view.sale.saleOrder.warn.cannotDeleteSO'),
          this.$t('view.sale.saleOrder.warn.cannotDeleteTitle')
        )
        return
      }

      const msg = this.confirmedStockItemsCount > 0
        ? this.$t('view.sale.saleOrder.confirm.deleteWithConfirmed', { soNumber: this.formSaleOrder.number, count: this.confirmedStockItemsCount })
        : this.$t('view.sale.saleOrder.confirm.deleteSO', { soNumber: this.formSaleOrder.number })

      confirmSubmit(msg, this.$t('view.sale.saleOrder.confirm.deleteTitle'), async () => {
        await this.saleOrderStore.fetchInactive({ soNumber: this.formSaleOrder.number })
        success(this.$t('view.sale.saleOrder.success.deleteSO'))
        this.$router.push({ path: '/sale-order-list' })
      })
    },

    // ============================================
    // HELPER/UTILITY METHODS
    // ============================================

    formatCurrency(amount, currency = null) {
      const formattedAmount = formatDecimal(amount, 2)
      const displayCurrency = currency || this.formSaleOrder.currencyUnit || 'THB'
      return formattedAmount + ' ' + displayCurrency
    },

    formatPrice(price) {
      const numPrice = Number(price)
      return numPrice.toLocaleString('th-TH', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      })
    },

    getAppraisalPrice(item) {
      return item.appraisalPrice || item.price || 0
    },

    getDiscountedPrice(item) {
      const appraisalPrice = this.getAppraisalPrice(item)
      const discountPercent = item.discountPercent || 0
      return appraisalPrice * (1 - discountPercent / 100)
    },

    getConvertedPrice(item) {
      const shapedItem = { appraisalPrice: this.getAppraisalPrice(item), discountPercent: item.discountPercent }
      return convertedUnitPrice(shapedItem, this.formSaleOrder.currencyRate, this.formSaleOrder.currencyUnit)
    },

    getTotalConvertedPrice(item) {
      const shapedItem = {
        appraisalPrice: this.getAppraisalPrice(item),
        discountPercent: item.discountPercent,
        qty: item.qty
      }
      return lineAmount(shapedItem, this.formSaleOrder.currencyRate, this.formSaleOrder.currencyUnit)
    },

    recalculateAll() {
      this.$forceUpdate()
    },

    onBlurPrice(item, stockNumber, fieldName) {
      const realIndex = this.stockItems.findIndex((i) => i.lineKey === item.lineKey)
      if (realIndex === -1) return

      let newCal = {
        ...item,
        [fieldName]: item[fieldName] ? Number(item[fieldName]).toFixed(2) : 0,
        totalPrice: Number(item.price).toFixed(2)
      }
      this.stockItems[realIndex] = newCal
      this.recalculateAll()
    },

    onBlurFreight(freight) {
      this.formSaleOrder.freight = freight ? Number(freight).toFixed(2) : 0
    },

    onBlurQty(item, stockNumber, fieldName) {
      const realIndex = this.stockItems.findIndex((i) => i.lineKey === item.lineKey)
      if (realIndex === -1) return

      let newCal = {
        ...item,
        [fieldName]: item[fieldName] ? Number(item[fieldName]) : 0
      }
      this.stockItems[realIndex] = newCal
    },

    // T1: ตารางรวม (StockItemsTable) ยิง event เดียวกันนี้ทั้งบรรทัดสินค้าจริงและบรรทัดรอผลิต/รอแปลง —
    // ต้องหาใน stockItems ก่อน แล้วค่อย fallback ไป copyItems ตาม lineKey ที่ส่งมา
    onBlurDescription(item, stockNumber, fieldName) {
      const stockIndex = this.stockItems.findIndex((i) => i.lineKey === item.lineKey)
      if (stockIndex !== -1) {
        this.stockItems[stockIndex] = {
          ...item,
          [fieldName]: item[fieldName] ? item[fieldName] : ''
        }
        return
      }

      const copyIndex = this.copyItems.findIndex((i) => i.lineKey === item.lineKey)
      if (copyIndex !== -1) {
        this.copyItems[copyIndex] = {
          ...item,
          [fieldName]: item[fieldName] ? item[fieldName] : ''
        }
      }
    },

    onBlurCopyPrice(item, stockNumber, fieldName) {
      const realIndex = this.copyItems.findIndex((i) => i.lineKey === item.lineKey)
      if (realIndex === -1) return

      let newCal = {
        ...item,
        [fieldName]: item[fieldName] ? Number(item[fieldName]).toFixed(2) : 0,
        totalPrice: Number(item.price).toFixed(2)
      }
      this.copyItems[realIndex] = newCal
      this.recalculateAll()
    },

    onBlurCopyQty(item, stockNumber, fieldName) {
      const realIndex = this.copyItems.findIndex((i) => i.lineKey === item.lineKey)
      if (realIndex === -1) return

      let newCal = {
        ...item,
        [fieldName]: item[fieldName] ? Number(item[fieldName]) : 0
      }
      this.copyItems[realIndex] = newCal
    },

    onBlurCopyFreight(freight) {
      this.formSaleOrder.copyFreight = freight ? Number(freight).toFixed(2) : 0
    },

    // T1: ตารางรวมยิง blur-price/blur-qty เดียวกันทั้งบรรทัดสินค้าจริงและบรรทัดรอผลิต/รอแปลง — แยกปลายทางด้วย isPlaceholder
    onBlurPriceRouter(item, stockNumber, fieldName) {
      if (item.isPlaceholder) {
        this.onBlurCopyPrice(item, stockNumber, fieldName)
      } else {
        this.onBlurPrice(item, stockNumber, fieldName)
      }
    },

    onBlurQtyRouter(item, stockNumber, fieldName) {
      if (item.isPlaceholder) {
        this.onBlurCopyQty(item, stockNumber, fieldName)
      } else {
        this.onBlurQty(item, stockNumber, fieldName)
      }
    },

    // T2: บันทึกเลขที่ผลิตที่พนักงานพิมพ์บนบรรทัดรอผลิต/รอแปลง + ตรวจซ้ำ/เตือนถ้าเลขนี้มีอยู่จริงในคลัง (ไม่บล็อก)
    async onCopyStockNumberBlur(item) {
      const copyIndex = this.copyItems.findIndex((i) => i.lineKey === item.lineKey)
      if (copyIndex === -1) return

      const value = (item.stockNumber || '').trim() || null
      this.copyItems[copyIndex] = { ...this.copyItems[copyIndex], stockNumber: value }

      if (!value) return

      const duplicate = [...this.stockItems, ...this.copyItems].some(
        (i) => i.lineKey !== item.lineKey && isSameStockNumber(i.stockNumber, value)
      )
      if (duplicate) {
        warning(this.$t('view.sale.saleOrder.warn.productionNumberDuplicate', { code: value }))
        return
      }

      const list = await this.productStore.fetchStockAvailability([value])
      if (Array.isArray(list) && list.some((row) => isSameStockNumber(row.stockNumber, value))) {
        warning(this.$t('view.sale.saleOrder.warn.productionNumberMatchesStock'))
      }
    },

    getNetWeight(items) {
      return items
        .reduce((sum, item) => {
          if (!item.materials) return sum
          return (
            sum +
            item.materials.reduce((matSum, mat) => {
              return matSum + (mat.weight || 0)
            }, 0)
          )
        }, 0)
        .toFixed(2)
    },

    getGoldWeight(items) {
      const mode = getDocMaterialMode(items)
      return items
        .reduce((sum, item) => {
          if (!item.materials) return sum
          return (
            sum +
            item.materials
              .filter((m) => classifyMaterial(m, mode) === 'metal')
              .reduce((matSum, mat) => matSum + (mat.weight || 0), 0)
          )
        }, 0)
        .toFixed(2)
    },

    getDiamondWeight(items) {
      const mode = getDocMaterialMode(items)
      return items
        .reduce((sum, item) => {
          if (!item.materials) return sum
          return (
            sum +
            item.materials
              .filter((m) => classifyMaterial(m, mode) === 'second')
              .reduce((matSum, mat) => matSum + (mat.weight || 0), 0)
          )
        }, 0)
        .toFixed(2)
    },

    getGemWeight(items) {
      const mode = getDocMaterialMode(items)
      return items
        .reduce((sum, item) => {
          if (!item.materials) return sum
          return (
            sum +
            item.materials
              .filter((m) => classifyMaterial(m, mode) === 'gem')
              .reduce((matSum, mat) => matSum + (mat.weight || 0), 0)
          )
        }, 0)
        .toFixed(2)
    },

    getSumAppraisalPrice(items) {
      if (!items || !Array.isArray(items) || items.length === 0) return '0.00'

      const total = items.reduce((sum, item) => {
        const price = this.getAppraisalPrice(item)
        return sum + (Number(price) || 0)
      }, 0)

      return Number(total).toFixed(2)
    },

    getSumDiscountPrice(items) {
      if (!items || !Array.isArray(items) || items.length === 0) return '0.00'

      const total = items.reduce((sum, item) => {
        const price = this.getDiscountedPrice(item)
        return sum + (Number(price) || 0)
      }, 0)

      return Number(total).toFixed(2)
    },

    getSumConvertedPrice(items) {
      if (!items || !Array.isArray(items) || items.length === 0) {
        return '0.00'
      }

      const total = items.reduce((sum, item) => {
        const price = this.getConvertedPrice(item)
        return sum + (Number(price) || 0)
      }, 0)

      return Number(total).toFixed(2)
    },

    getSumQty(items) {
      if (!items || !Array.isArray(items) || items.length === 0) return 0

      return items.reduce((sum, item) => {
        return sum + (Number(item.qty) || 0)
      }, 0)
    },

    getSumTotalConvertedPrice(items) {
      if (!items || !Array.isArray(items) || items.length === 0) {
        return '0.00'
      }

      const total = items.reduce((sum, item) => {
        const price = this.getTotalConvertedPrice(item)
        return sum + (Number(price) || 0)
      }, 0)

      return Number(total).toFixed(2)
    },

    updateItemTotal(item) {
      item.lineTotal = item.isSelected ? (item.unitPrice || 0) * (item.quantity || 1) : 0
      this.updateSummary()
    },

    updateSummary() {
      this.formSaleOrder.totalAmount = this.totalOrderAmount
    },

    applyOverallDiscount() {
      if (this.overallDiscountPercent < 0 || this.overallDiscountPercent > 100) {
        warning(this.$t('view.sale.saleOrder.warn.discountRange'))
        return
      }

      this.stockItems.forEach((item) => {
        if (item.isConfirm || item.isInvoice) {
          return
        }

        const originalAppraisalPrice = item.appraisalPrice || item.price || 0
        const discountedPrice = originalAppraisalPrice * (1 - this.overallDiscountPercent / 100)
        item.discountPercent = this.overallDiscountPercent.toFixed(2)
        item.discountPrice = discountedPrice.toFixed(2)
      })

      this.recalculateAll()
    }
  }
}
</script>

<style lang="scss" scoped>
@import '@/assets/scss/custom-style/standard-form.scss';
@import '@/assets/scss/custom-style/standard-data-table.scss';

.action-btn-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border: 1px solid #dee2e6;
  border-radius: 6px;
  background: #fafafa;
}

.order-dirty-hint {
  display: inline-flex;
  align-items: center;
  font-size: var(--fs-sm);
  color: var(--base-font-color);
  background: var(--status-open-bg);
  padding: var(--sp-xs) var(--sp-sm);
  border-radius: var(--radius-md);
  gap: var(--sp-xs);
}

.order-dirty-icon {
  color: var(--base-warning);
}

/* Quotation table styles */
.input-bg {
  background-color: #b5dad4 !important;
}

/* Align cell content to top for all columns */
:deep(.p-column-body),
:deep(.p-cell-text) {
  vertical-align: top !important;
}

:deep(.p-column-body) {
  vertical-align: top !important;
  padding: 0.5rem 0.75rem;
}

.qty-container {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  margin-right: 5px;
}

.type-container {
  font-size: 13px;
  font-weight: bold;
  color: var(--base-font-color);
  padding: 5px;
}

.card-container {
  border: 1px solid #dddddd;
  border-radius: 5px;

  box-shadow: rgba(0, 0, 0, 0.24) 0px 3px 8px;
  background-color: #f7f7f7;
}

.card-header {
  background: var(--base-font-color);
  border-bottom: 1px solid #e9ecef;
  border-radius: 5px 5px 0px 0px;
  display: flex;
  justify-content: space-between;
  align-items: center;

  font-weight: 300;
  color: white;
}

.card-header-actions {
  display: flex;
  align-items: center;
}

.card-body {
  padding: 1rem;
}

.customer-info-display {
  background: #f8f9fa;
  border: 1px solid #e9ecef;
  border-radius: 4px;
  padding: 8px 12px;
  min-height: 38px;
}

.product-description {
  font-size: 0.9rem;
  line-height: 1.4;
}

.availability-info,
.production-info {
  .badge {
    padding: 0.25em 0.5em;
    font-size: 0.75em;
    border-radius: 0.25rem;
  }
}

.badge {
  padding: 0.25em 0.5em;
  font-size: 0.75em;
  border-radius: 0.25rem;
  font-weight: 600;

  &.badge-info {
    background-color: #17a2b8;
    color: white;
  }

  &.badge-warning {
    background-color: #ffc107;
    color: #212529;
  }

  &.badge-success {
    background-color: #28a745;
    color: white;
  }

  &.badge-danger {
    background-color: #dc3545;
    color: white;
  }
}

/* Disabled confirmed item styles */
.disabled-confirmed {
  opacity: 0.6;
  cursor: not-allowed;
}

/* Button disabled styles */
.btn.disabled,
.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* Custom disabled input styling */
input:disabled {
  cursor: not-allowed;
  opacity: 0.7;
}

/* Confirmed text styling */
.confirmed-text {
  display: block;
  padding: 8px 12px;
  background-color: #f8f9fa;
  border: 1px solid #dee2e6;
  border-radius: 4px;
  color: #495057;
  font-weight: 500;
  width: 100%;
  min-height: 38px;
  line-height: 1.5;
}

.confirmed-text.text-right {
  text-align: right;
}

.summary-section {
  background: #f8f9fa;
  padding: 1rem;
  border-radius: 6px;
  height: 100%;
  transition: all 0.3s ease;

  &:hover {
    background: #e9ecef;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  }

  h6 {
    color: #495057;
    margin-bottom: 0.75rem;
    border-bottom: 1px solid #dee2e6;
    padding-bottom: 0.5rem;
    display: flex;
    align-items: center;

    i {
      font-size: 1.1rem;
    }
  }
}

.summary-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.5rem;

  &:last-child {
    margin-bottom: 0;
  }

  &.border-top {
    border-top: 1px solid #dee2e6;
    padding-top: 0.5rem;
    margin-top: 0.5rem;
  }
}

.form-check-input {
  margin: 0;
}

.is-invalid {
  border-color: #dc3545;
}

.invalid-feedback {
  display: block;
  width: 100%;
  margin-top: 0.25rem;
  font-size: 0.875em;
  color: #dc3545;
}

.alert {
  padding: 1rem;
  margin-bottom: 1rem;
  border: 1px solid transparent;
  border-radius: 0.25rem;

  &.alert-warning {
    color: #856404;
    background-color: #fff3cd;
    border-color: #ffeaa7;
  }
}

.text-right {
  text-align: right;
}

.text-muted {
  color: #6c757d !important;
}

.font-weight-bold {
  font-weight: 600;
}

.text-primary {
  color: #007bff !important;
}

.text-success {
  color: #28a745 !important;
}

.text-warning {
  color: #ffc107 !important;
}

.text-danger {
  color: #dc3545 !important;
}

.text-info {
  color: #17a2b8 !important;
}

/* Customer Section Styles */
.customer-details-section {
  border: 1px solid #dee2e6;
  border-radius: 8px;
  padding: 1rem;
  background-color: #f8f9fa;
}

.customer-display-field {
  background-color: white;
  border: 1px solid #ced4da;
  border-radius: 4px;
  padding: 0.375rem 0.75rem;
  min-height: 38px;
  display: flex;
  align-items: center;
  color: #495057;
  font-weight: 500;
}

.customer-display-field:empty:before {
  content: '-';
  color: #6c757d;
  font-style: italic;
}

.title-text-lg {
  font-size: 1.1rem;
  font-weight: bold;
  color: var(--base-font-color);
}

.image-container {
  display: flex;
  justify-content: center;
  align-items: center;
}

/* Fix form layout issues */
.form-col-container {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
  align-items: start;
}

.form-col-sm-container {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 0.75rem;
  align-items: start;
}

/* Fix material cell layout */
.material-cell {
  display: flex;
  gap: 1px;
  align-items: flex-start;
  min-width: 0;
}
.material-typecode {
  flex: 5;
  text-align: left;
  margin-right: 0.5rem;
  min-width: 120px;
  word-break: break-word;
  white-space: normal;
  overflow-wrap: anywhere;
  vertical-align: top;
}
.material-typecode-gold {
  flex: 5;
  text-align: center;
  margin-right: 0.5rem;
  min-width: 0;
  word-break: break-word;
  white-space: normal;
  overflow-wrap: anywhere;
  vertical-align: top;
}
.material-weight {
  flex: 1;
  vertical-align: top;
}

/* DataTable cell alignment fixes */
:deep(.p-datatable-thead > tr > th) {
  text-align: center;
  vertical-align: middle;
  padding: 0.75rem 0.5rem;
  font-weight: 600;
}

:deep(.p-datatable-tbody > tr > td) {
  vertical-align: top;
  padding: 0.5rem;
}

:deep(.p-datatable-tfoot > tr > td) {
  vertical-align: middle;
  padding: 0.5rem;
  font-weight: 500;
}

/* Input field adjustments */
.qty-container input,
.form-control.bg-input {
  font-size: 0.875rem;
  padding: 0.375rem 0.5rem;
}

/* Button spacing */
.btn-action-container {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 0.25rem;
  flex-wrap: nowrap;
}

.btn-action-container .btn {
  padding: 0.25rem 0.5rem;
  font-size: 0.75rem;
  line-height: 1;
}

.d-flex {
  display: flex;
}

.align-items-center {
  align-items: center;
}

.mr-1 {
  margin-right: 0.25rem;
}

.mr-2 {
  margin-right: 0.5rem;
}

.mt-2 {
  margin-top: 0.5rem;
}

.mb-0 {
  margin-bottom: 0;
}

.demo-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 1rem;
}

.btn-action-container {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 0.25rem;
}

// Sales Flow Actions Styles
.sales-flow-actions {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 1.5rem;
  margin-top: 1rem;
}

.flow-section {
  background: #f8f9fa;
  border: 1px solid #e9ecef;
  border-radius: 8px;
  padding: 1.5rem;
  transition: all 0.3s ease;

  &:hover {
    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
    transform: translateY(-2px);
  }
}

.flow-section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.75rem;

  h6 {
    margin: 0;
    color: #495057;
    font-weight: 600;

    i {
      color: #6c757d;
    }
  }

  .badge {
    font-size: 0.75rem;
    padding: 0.25rem 0.5rem;

    &.badge-info {
      background-color: #17a2b8;
    }

    &.badge-success {
      background-color: #28a745;
    }

    &.badge-primary {
      background-color: #007bff;
    }

    &.badge-warning {
      background-color: #ffc107;
      color: #212529;
    }
  }
}

.flow-section p {
  color: #6c757d;
  font-size: 0.9rem;
  margin-bottom: 1rem;
  line-height: 1.4;
}

.flow-section .btn {
  font-size: 0.875rem;
  padding: 0.5rem 1rem;
  border-radius: 6px;

  &:not(:last-child) {
    margin-right: 0.5rem;
  }
}

// Responsive design for smaller screens
@media (max-width: 768px) {
  .sales-flow-actions {
    grid-template-columns: 1fr;
    gap: 1rem;
  }

  .flow-section {
    padding: 1rem;
  }

  .flow-section .btn {
    width: 100%;
    margin-right: 0;
    margin-bottom: 0.5rem;

    &:last-child {
      margin-bottom: 0;
    }
  }
}

.alert {
  padding: 1rem;
  margin-bottom: 1rem;
  border: 1px solid transparent;
  border-radius: 0.25rem;

  &.alert-info {
    color: #0c5460;
    background-color: #d1ecf1;
    border-color: #bee5eb;
  }
}

.btn-submit-container-custom {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  margin-top: 20px;
}

// Badge styles for confirmation status
.badge {
  font-size: 0.75rem;
  padding: 0.25rem 0.5rem;
  border-radius: 0.25rem;
  font-weight: 600;

  &.badge-success {
    background-color: #28a745;
    color: white;
  }

  &.badge-warning {
    background-color: #ffc107;
    color: #212529;
  }
}

:deep(.currency-ac) {
  width: 90px !important;
  max-width: 100%;
  .p-autocomplete-input {
    width: 100%;
    padding: 10px 12px;
    border: 1px solid #e0e0e0;
    border-radius: 8px;
    font-size: 0.9rem;
  }
}

.currency-group {
  display: flex;
  gap: 8px;
  align-items: flex-end;
  flex-wrap: wrap;
}

.cg-field {
  display: flex;
  flex-direction: column;
}

.cg-input {
  width: 80px;
}
</style>
