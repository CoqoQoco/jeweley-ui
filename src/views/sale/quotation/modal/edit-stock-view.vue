<template>
  <div>
    <modal :showModal="isShowModal" @closeModal="closeModal" width="1300px">
      <template v-slot:content>
        <div class="title-text-lg-bg">
          <span><i class="bi bi-brush mr-2"></i></span>
          <span>{{ $t('view.sale.costStock.editTitle', { stockNumber: stock.stockNumberOrigin || stock.stockNumber || 'New' }) }}</span>
        </div>

        <form @submit.prevent="onSubmit" class="mt-2">
          <!-- image -->
          <div class="form-col-container">
            <div v-if="imageStage === 'SHOW'" class="image-container">
              <div class="filter-container-img">
                <!-- ส่วนแสดงรูป -->
                <div class="image-preview">
                  <img
                    v-if="stock.imageBase64"
                    :src="stock.imageBase64"
                    :width="150"
                    :height="150"
                    alt="Preview Image"
                    class="image-body"
                  />
                  <imagePreview
                    v-else-if="stock.imagePath"
                    :imageName="stock.imagePath"
                    :type="type"
                    :width="150"
                    :height="150"
                    :preview="true"
                    class="image-body"
                  />
                  <img
                    v-else
                    src="@/assets/no-image.png"
                    :width="150"
                    :height="150"
                    alt="Image"
                    class="image-body"
                  />
                </div>
                <!-- ปุ่มอัปโหลด/เปลี่ยนรูป -->
                <div class="image-controls mt-2">
                  <input
                    ref="fileInput"
                    type="file"
                    accept="image/*"
                    style="display: none"
                    @change="onFileChange"
                  />
                  <button
                    type="button"
                    class="btn btn-sm btn-main"
                    @click="$refs.fileInput.click()"
                  >
                    <span class="bi bi-upload"></span>
                    <span>{{ $t('view.sale.costStock.uploadImage') }}</span>
                  </button>
                  <!-- <button
                    v-if="stock.imagePath"
                    type="button"
                    class="btn btn-sm btn-secondary"
                    @click="removeImage"
                  >
                    <span class="bi bi-x"></span> ลบรูป
                  </button> -->
                  <button
                    type="button"
                    class="btn btn-sm btn-green ml-2"
                    @click="onSelectImage('SELECT')"
                  >
                    <span class="bi bi-images"></span>
                    <span>{{ $t('view.sale.costStock.selectFromGallery') }}</span>
                  </button>
                </div>
              </div>
            </div>
            <div v-if="imageStage === 'SELECT'" class="image-container">
              <div class="input-group input-group-sm">
                <div class="input-group input-group-inner">
                  <input
                    class="form-control"
                    :style="getBgColor(search)"
                    type="text"
                    autocomplete="off"
                    autocorrect="off"
                    autocapitalize="off"
                    spellcheck="false"
                    v-model="search"
                    :placeholder="$t('view.sale.costStock.placeholder.imageSearch')"
                    required
                  />
                  <div class="input-group-append">
                    <button
                      type="button"
                      class="btn btn-main btn-sm btn-input-group mt-1"
                      @click="onSearchImage"
                    >
                      <span class="bi bi-search"></span>
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <BaseDataTable
                  scrollHeight="200px"
                  :items="latestImage"
                  :totalRecords="latestImageTotalRecords"
                  :first="skip"
                  :columns="imageColumns"
                  :perPage="take"
                  :rowsPerPageOptions="[10, 20, 50]"
                  :selectionMode="true"
                  :itemsSelection="selectedItems"
                  :selectionType="selectionType"
                  @update:itemsSelection="updateSelection"
                  @page="handlePageChange"
                  @sort="handleSortChange"
                >
                  <!-- Image Column -->
                  <template #imageTemplate="{ data }">
                    <div>
                      <imagePreview
                        :imageName="data.path"
                        :path="data.path"
                        :type="type"
                        :width="30"
                        :height="30"
                        :preview="true"
                      />
                    </div>
                  </template>

                  <!-- Custom Footer/Paginator Buttons -->
                  <template #paginator-buttons>
                    <button
                      class="btn btn-sm btn-dark mr-2"
                      type="button"
                      @click="onSelectImage('SHOW')"
                    >
                      <span><i class="bi bi-x"></i></span>
                    </button>
                    <button
                      class="btn btn-sm btn-main"
                      type="button"
                      :disabled="!selectedItems.length > 0"
                      :title="$t('view.sale.costStock.updateBtn')"
                      @click="onSelect"
                    >
                      <span><i class="bi bi-pencil-square"></i></span>
                    </button>
                  </template>
                </BaseDataTable>
              </div>
            </div>
          </div>

          <div class="data-container mt-4">
            <div class="d-flex justify-content-between">
              <div class="vertical-center-container">
                <span class="title-text-lg bi bi-clipboard2-check-fill"></span>
                <span class="title-text-lg ml-2">{{ $t('view.sale.costStock.stockInfo') }}</span>
              </div>
              <div></div>
            </div>
            <div class="filter-container data-container pt-3 pb-4">
              <!-- productNumber -->
              <div class="form-col-sm-container">
                <div>
                  <span class="title-text">{{ $t('view.sale.costStock.productCode') }}</span>
                  <input
                    class="form-control form-control-sm"
                    type="text"
                    v-model="stock.productNumber"
                    required
                  />
                </div>
                <div></div>
              </div>
              <!-- description -->
              <div class="form-col-sm-container mt-2">
                <div>
                  <span class="title-text">{{ $t('view.sale.costStock.description') }}</span>
                  <input
                    class="form-control form-control-sm"
                    type="text"
                    v-model="stock.description"
                  />
                </div>
                <div></div>
              </div>
              <!-- ชื่อสินค้า — เฉพาะรายการรอผลิต/รอแปลง (งานแปลงต้องเปลี่ยนชื่อสินค้าจากของเดิม) -->
              <div class="form-col-sm-container mt-2" v-if="mode === 'copy'">
                <div>
                  <span class="title-text">{{ $t('view.sale.costStock.productNameEn') }}</span>
                  <input
                    class="form-control form-control-sm"
                    type="text"
                    v-model="stock.productNameEn"
                  />
                </div>
                <div>
                  <span class="title-text">{{ $t('view.sale.costStock.productNameTh') }}</span>
                  <input
                    class="form-control form-control-sm"
                    type="text"
                    v-model="stock.productNameTh"
                  />
                </div>
              </div>
            </div>
          </div>

          <div class="data-container mt-4">
            <div class="d-flex justify-content-between">
              <div class="vertical-center-container">
                <span class="title-text-lg bi bi-gem"></span>
                <span class="title-text-lg ml-2">{{ $t('view.sale.costStock.gemSection') }}</span>
              </div>
              <!-- Add button -->
              <div class="d-flex justify-content-center mt-2">
                <div type="button" class="pr-2 text-dark" @click="addMaterialItem(stock.materials)">
                  <span class="bi bi-plus-lg"></span>
                  <span></span>
                </div>
              </div>
            </div>

            <BaseDataTable :items="stock.materials" :columns="materialColumns" :paginator="false">
              <template #typeTemplate="{ data }">
                <div class="d-flex justify-content-center">
                  <DropdownGeneric
                    :modelValue="data.type"
                    :options="masterMaterialType"
                    optionLabel="description"
                    optionValue="value"
                    @update:modelValue="data.type = $event"
                  />
                </div>
              </template>
              <template #typeCodeTemplate="{ data }">
                <div class="">
                  <div v-if="data.type === 'Gold' || data.type === 'Silver'">
                    <DropdownGeneric
                      :modelValue="data.typeCode"
                      :options="masterGold"
                      optionLabel="description"
                      optionValue="code"
                      :placeholder="$t('view.sale.costStock.placeholder.selectGold')"
                      :showClear="data.typeCode ? true : false"
                      @update:modelValue="data.typeCode = $event"
                    />
                  </div>
                  <div v-else-if="data.type === 'Diamond'">
                    <DropdownGeneric
                      :modelValue="data.typeCode"
                      :options="masterDiamondGrade"
                      optionLabel="description"
                      optionValue="nameEn"
                      :placeholder="$t('view.sale.costStock.placeholder.selectDiamond')"
                      :showClear="data.typeCode ? true : false"
                      @update:modelValue="data.typeCode = $event"
                    />
                  </div>
                  <div v-else-if="data.type === 'Gem'">
                    <DropdownGeneric
                      :modelValue="data.typeCode"
                      :options="masterGem"
                      optionLabel="description"
                      optionValue="nameEn"
                      :placeholder="$t('view.sale.costStock.placeholder.selectGem')"
                      :showClear="data.typeCode ? true : false"
                      @update:modelValue="data.typeCode = $event"
                    />
                  </div>
                  <div v-else class="vertical-center-container text-center">
                    <span> {{ $t('view.sale.costStock.placeholder.selectTypeFirst') }}</span>
                  </div>
                </div>
              </template>
              <template #sizeTemplate="{ data }">
                <div v-if="data.type === 'Diamond' || data.type === 'Gem'">
                  <input
                    type="text"
                    v-model="data.size"
                    class="form-control"
                    :placeholder="$t('view.sale.costStock.materialSize')"
                  />
                </div>
                <div v-else class="text-center">—</div>
              </template>
              <template #regionTemplate="{ data }">
                <div v-if="data.type === 'Diamond' || data.type === 'Gem'">
                  <input
                    type="text"
                    v-model="data.region"
                    class="form-control"
                    :placeholder="$t('view.sale.costStock.materialRegion')"
                  />
                </div>
                <div v-else class="text-center">—</div>
              </template>
              <template #qtyTemplate="{ data }">
                <div class="d-flex justify-content-center">
                  <input
                    type="number"
                    v-model="data.qty"
                    class="form-control"
                    :placeholder="$t('common.field.quantity')"
                    min="0"
                  />
                  <input
                    type="text"
                    style="margin-left: 1px"
                    v-model="data.qtyUnit"
                    class="form-control"
                  />
                </div>
              </template>
              <template #weightTemplate="{ data }">
                <div class="d-flex justify-content-center">
                  <input
                    type="number"
                    v-model="data.weight"
                    class="form-control"
                    :placeholder="$t('common.field.weight')"
                    min="0"
                    step="0.01"
                  />
                  <input
                    type="text"
                    style="margin-left: 1px"
                    v-model="data.weightUnit"
                    class="form-control"
                  />
                </div>
              </template>
              <template #priceTemplate="{ data }">
                <div class="d-flex justify-content-center">
                  <input
                    type="number"
                    v-model="data.price"
                    class="form-control"
                    min="0"
                    step="0.01"
                  />
                </div>
              </template>
              <template #actionTemplate="{ index }">
                <div class="d-flex align-items-center mt-1">
                  <button
                    type="button"
                    class="btn btn-red btn-sm"
                    @click="removeMaterialItem(stock, index)"
                  >
                    <i class="bi bi-trash"></i>
                  </button>
                </div>
              </template>
            </BaseDataTable>
          </div>

          <!-- ประเมินราคาสินค้า (inline, ไม่ใช้ modal) -->
          <div class="data-container mt-4 pb-4">
            <div class="vertical-center-container mb-2">
              <span class="title-text-lg bi bi-calculator"></span>
              <span class="title-text-lg ml-2">{{ $t('view.sale.costStock.appraisalSection') }}</span>
            </div>
            <!-- ข้อความแจ้งเตือนว่ารายการที่แสดงเป็นราคาต่อชิ้น -->
            <div v-if="canViewMargin" class="mb-2" style="color: #888; font-size: 14px">
              {{ $t('view.sale.costStock.perItemNote') }}
            </div>
            <!-- แถบเตือนซิงก์เกรดเพชร: เกรดในตารางวัตถุดิบเปลี่ยนแต่ตารางประเมินราคายังไม่อัปเดตตาม -->
            <div v-if="showGradeSyncNotice" class="grade-sync-notice mb-3">
              <div class="d-flex align-items-center justify-content-between flex-wrap gap-2">
                <div class="grade-sync-notice-title">
                  <i class="bi bi-exclamation-triangle-fill mr-2"></i>
                  <span>{{ $t('view.sale.costStock.gradeSyncTitle') }} ({{ gradeSyncPlan.length }})</span>
                </div>
                <div class="d-flex align-items-center gap-2">
                  <button
                    v-if="gradeSyncSuggestions.length > 0"
                    type="button"
                    class="btn btn-sm btn-main"
                    @click="applyGradeSync"
                  >
                    {{ $t('view.sale.costStock.gradeSyncApply') }}
                  </button>
                  <button type="button" class="btn btn-sm btn-dark" @click="dismissGradeSync">
                    {{ $t('view.sale.costStock.gradeSyncDismiss') }}
                  </button>
                </div>
              </div>
              <ul class="grade-sync-list mb-0">
                <li v-for="row in gradeSyncPlan" :key="row.rowIndex">
                  <span v-if="row.suggested !== null">
                    {{
                      $t('view.sale.costStock.gradeSyncDetail', {
                        count: row.rowIndex + 1,
                        from: row.current,
                        to: row.suggested
                      })
                    }}
                  </span>
                  <span v-else>
                    {{ row.current }} — {{ $t('view.sale.costStock.gradeSyncManualHint') }}
                  </span>
                </li>
              </ul>
            </div>
            <DataTable
              :value="tranItems"
              rowGroupMode="subheader"
              groupRowsBy="nameGroup"
              stripedRows
              showGridlines
            >
              <ColumnGroup type="header">
                <Row>
                  <Column :header="$t('view.sale.costStock.jobDetail')" :colspan="3" />
                  <Column :header="$t('common.field.quantity')" />
                  <Column v-if="canViewMargin" :header="`${$t('view.sale.costStock.pricePerQty')} (${displayCurrency})`" />
                  <Column :header="$t('common.field.weight')" />
                  <Column v-if="canViewMargin" :header="`${$t('view.sale.costStock.pricePerWeight')} (${displayCurrency})`" />
                  <Column :header="$t('view.sale.costStock.applyGoldLoss')" />
                  <Column v-if="canViewMargin" :header="`${$t('view.sale.costStock.totalPrice')} (${displayCurrency})`" />
                </Row>
              </ColumnGroup>
              <Column field="nameGroup" />
              <Column field="index" style="width: 10px">
                <template #body="slotProps">
                  <span>{{ slotProps.index + 1 }}</span>
                </template>
              </Column>
              <Column field="action" style="width: 10px">
                <template #body="slotProps">
                  <button
                    class="btn btn-sm btn-red"
                    type="button"
                    :title="$t('common.btn.delete')"
                    @click="delTranItem(slotProps.index)"
                  >
                    <span class="bi bi-trash"></span>
                  </button>
                </template>
              </Column>
              <Column field="nameDescription">
                <template #body="slotProps">
                  <div v-if="slotProps.data.isAdd" class="d-flex align-items-center gap-1">
                    <AutoCompleteGeneric
                      v-model="slotProps.data.nameDescription"
                      :useStaticList="true"
                      :staticOptions="getDescriptionOptions(slotProps.data.nameGroup)"
                      optionLabel="name"
                      :forceSelection="false"
                      :dropdown="true"
                      :minLength="1"
                      customStyle="background-color: #b5dad4; width: 100%"
                      @item-select="onDescriptionSelect($event, slotProps.data)"
                    >
                      <template #option="{ option }">
                        <div class="flex align-options-center option-row">
                          <span>{{ option.name }}</span>
                          <span v-if="option.__fromHistory" class="history-badge">
                            {{ $t('view.sale.costStock.historyBadge') }}
                          </span>
                        </div>
                      </template>
                    </AutoCompleteGeneric>
                    <i
                      v-if="isGradeSyncManualRow(slotProps.index)"
                      class="bi bi-exclamation-triangle-fill grade-sync-manual-icon"
                      :title="$t('view.sale.costStock.gradeSyncManualHint')"
                    ></i>
                  </div>
                  <div v-else>
                    <span>{{ slotProps.data.nameDescription }}</span>
                    <span
                      v-if="canViewMargin && slotProps.data.nameGroup === 'Gold' && slotProps.data.priceReference"
                      class="ml-2 text-ref"
                    >
                      {{
                        $t('view.sale.costStock.priceReferenceLabel', { price: Number(slotProps.data.priceReference).toFixed(2) })
                      }}
                    </span>
                  </div>
                </template>
              </Column>
              <Column field="qty" style="width: 130px">
                <template #body="slotProps">
                  <input
                    style="background-color: #b5dad4"
                    v-model="slotProps.data.qty"
                    type="number"
                    class="form-control no-spinners text-right"
                    step="any"
                    min="0"
                    required
                    @blur="onBluePrice(slotProps.data, 'qty')"
                  />
                </template>
              </Column>
              <Column v-if="canViewMargin" field="qtyPrice" style="width: 110px">
                <template #body="slotProps">
                  <input
                    style="background-color: #b5dad4"
                    v-model="slotProps.data.qtyPrice"
                    type="number"
                    class="form-control text-right"
                    step="any"
                    min="0"
                    required
                    @blur="onBluePrice(slotProps.data, 'qtyPrice')"
                  />
                </template>
              </Column>
              <Column field="qtyWeight" style="width: 110px">
                <template #body="slotProps">
                  <input
                    style="background-color: #b5dad4"
                    v-model="slotProps.data.qtyWeight"
                    type="number"
                    class="form-control text-right"
                    step="any"
                    min="0"
                    required
                    @blur="onBluePrice(slotProps.data, 'qtyWeight')"
                  />
                </template>
              </Column>
              <Column v-if="canViewMargin" field="qtyWeightPrice" style="width: 110px">
                <template #body="slotProps">
                  <input
                    style="background-color: #b5dad4"
                    v-model="slotProps.data.qtyWeightPrice"
                    type="number"
                    class="form-control text-right"
                    step="any"
                    min="0"
                    required
                    @blur="onBluePrice(slotProps.data, 'qtyWeightPrice')"
                  />
                </template>
              </Column>
              <Column field="applyGoldLoss" style="width: 90px">
                <template #body="slotProps">
                  <CheckboxGeneric
                    v-if="slotProps.data.nameGroup === 'Gold'"
                    v-model="slotProps.data.applyGoldLoss"
                    :binary="true"
                    :disabled="isAlloyLike(slotProps.data.nameDescription)"
                    :title="isAlloyLike(slotProps.data.nameDescription) ? $t('view.sale.costStock.alloyGoldLossTooltip') : ''"
                  />
                  <span v-else class="apply-gold-loss-na">—</span>
                </template>
              </Column>
              <Column v-if="canViewMargin" field="totalPrice" style="width: 150px">
                <template #body="slotProps">
                  <input
                    v-model="slotProps.data.totalPrice"
                    class="form-control text-right"
                    min="0"
                    disabled
                  />
                </template>
              </Column>
              <template #groupheader="slotProps">
                <div class="flex align-items-center gap-2 type-container">
                  <span><i class="bi bi-clipboard2-check mr-2"></i></span>
                  <span>{{ getGroupName(slotProps.data.nameGroup) }}</span>
                </div>
              </template>
              <template v-if="canViewMargin" #groupfooter="slotProps">
                <div class="d-flex align-items-center justify-content-between gap-2 type-container">
                  <div>
                    <span><i class="bi bi-clipboard2-check-fill mr-2"></i></span>
                    <span>{{ $t('view.sale.costStock.costPrefix') }}</span>
                    <span>{{ getGroupName(slotProps.data.nameGroup) }}</span>
                  </div>
                  <div class="text-right mr-2">
                    {{ calculateGroupTotal(slotProps.data.nameGroup).toFixed(2) }}
                  </div>
                </div>
              </template>
              <ColumnGroup v-if="canViewMargin" type="footer">
                <Row>
                  <Column :colspan="8">
                    <template #footer>
                      <div class="text-right type-container">
                        <span>{{ $t('view.sale.costStock.totalCostAll') }}</span>
                      </div>
                    </template>
                  </Column>
                  <Column :colspan="1">
                    <template #footer>
                      <div class="text-right type-container">
                        <span>{{ caltotalPrice(tranItems) }}</span>
                      </div>
                    </template>
                  </Column>
                </Row>
              </ColumnGroup>
            </DataTable>
            <p v-if="hasLockedGoldLossRow" class="gold-loss-locked-note">
              {{ $t('view.sale.costStock.alloyGoldLossTooltip') }}
            </p>
            <!-- ต้นทุนต่อชิ้น -->
            <div v-if="canViewMargin" class="d-flex align-items-center mt-3">
              <span class="mr-2 type-container">{{ $t('view.sale.costStock.costPerPieceLabel') }} ({{ displayCurrency }}):</span>
              <span class="font-weight-bold mr-3 type-container">{{
                costPerPiece.toFixed(2)
              }}</span>
              <!-- <span class="mr-3 type-container"
                >(แผนผลิต {{ stock.planQty || stock.qty || 1 }} ชิ้น)</span
              > -->
              <input type="checkbox" id="useCostPerPiece" v-model="useCostPerPiece" class="mr-1" />
              <span for="useCostPerPiece">{{ $t('view.sale.costStock.useCostPerPiece') }}</span>
            </div>
            <div v-if="canViewMargin" class="mt-2">
              <CheckboxGeneric
                :modelValue="stock.stoneAsOptions !== false"
                :binary="true"
                :label="$t('view.sale.costStock.stoneAsOptions')"
                @update:modelValue="stock.stoneAsOptions = $event"
              />
            </div>
            <div v-if="canViewMargin" class="action-group-container mt-2">
              <div class="d-flex align-items-center gap-2">
                <DropdownGeneric
                  :modelValue="masterValue"
                  :options="masterType"
                  optionLabel="name"
                  optionValue="code"
                  :placeholder="$t('view.sale.costStock.placeholder.selectItem')"
                  class="mr-2"
                  @update:modelValue="masterValue = $event"
                />
                <button
                  type="button"
                  class="btn btn-sm btn-green mt-1 mr-2"
                  :title="$t('view.sale.costStock.addItem')"
                  @click="addTranItem"
                >
                  <span><i class="bi bi-plus"></i></span>
                </button>
              </div>
              <div></div>
            </div>
          </div>

          <div class="data-container mt-4 pb-4">
            <div class="d-flex justify-content-center">
              <button class="btn btn-sm btn-green" type="button" @click="onSave">
                <span class="bi bi-calendar-check mr-2"></span>
                <span>{{ $t('common.btn.save') }}</span>
              </button>
              <button class="btn btn-sm btn-outline-main ml-2" type="button" @click="closeModal">
                <span class="bi bi-x mr-2"></span>
                <span>{{ $t('common.btn.cancel') }}</span>
              </button>
            </div>
          </div>
        </form>
      </template>
    </modal>
  </div>
</template>

<script>
import { defineAsyncComponent } from 'vue'
const modal = defineAsyncComponent(() => import('@/components/modal/modal-view.vue'))
const imagePreview = defineAsyncComponent(() => import('@/components/prime-vue/ImagePreview.vue'))
const BaseDataTable = defineAsyncComponent(() =>
  import('@/components/prime-vue/DataTableWithPaging.vue')
)

import DropdownGeneric from '@/components/prime-vue/DropdownGeneric.vue'
import AutoCompleteGeneric from '@/components/prime-vue/AutoCompleteGeneric.vue'
import CheckboxGeneric from '@/components/prime-vue/CheckboxGeneric.vue'
// eslint-disable-next-line no-restricted-imports
import DataTable from 'primevue/datatable'
// eslint-disable-next-line no-restricted-imports
import Column from 'primevue/column'
// eslint-disable-next-line no-restricted-imports
import ColumnGroup from 'primevue/columngroup'
// eslint-disable-next-line no-restricted-imports
import Row from 'primevue/row'

import { stockProductImageApiStor } from '@/stores/modules/api/stock/image-api.js'
import { usrStockProductApiStore } from '@/stores/modules/api/stock/product-api.js'
import { useMasterApiStore } from '@/stores/modules/api/master-store.js'
import { warning, success, confirmSubmit } from '@/services/alert/sweetAlerts.js'
import { compressOptimalImage, compressCopyItemImage } from '@/services/helper/file/compress-image.js'
import { getAzureBlobAsBase64 } from '@/config/azure-storage-config.js'
import { getTermHistory } from '@/services/helper/breakdown-term-history-store.js'
import { isAlloyDescription } from '@/services/helper/breakdown-alloy-detect.js'
import { getBreakdownTermOptions } from '@/services/helper/breakdown-item-presets.js'
import { buildGradeSyncPlan } from '@/services/helper/quotation/diamond-grade-sync.js'
import { hasMarginAccess } from '@/services/permission/margin-access.js'
import { resolveGoldTypeWord } from '@/services/helper/barcode/gold-type-name.js'

export default {
  components: {
    modal,
    imagePreview,
    BaseDataTable,
    DropdownGeneric,
    AutoCompleteGeneric,
    CheckboxGeneric,
    DataTable,
    Column,
    ColumnGroup,
    Row
  },

  setup() {
    const stockProductImageStore = stockProductImageApiStor()
    const productStore = usrStockProductApiStore()
    const masterStore = useMasterApiStore()
    return { stockProductImageStore, productStore, masterStore }
  },

  props: {
    isShow: {
      type: Boolean,
      required: true,
      default: false
    },
    modelStock: {
      type: Object,
      required: true,
      default: () => {}
    },
    uploadMode: {
      type: Boolean,
      default: false
    },
    currencyUnit: {
      type: String,
      default: ''
    },
    currencyRate: {
      type: Number,
      default: null
    },
    // 'stock' = แก้สินค้าจริง (มี stockNumber) — 'copy' = แก้บรรทัด "รอผลิต/รอแปลง" (ไม่มี stockNumber จริง)
    // copy mode ต้องไม่มีทางเรียก fetchUpdateStockProduct (เขียนทับสินค้าจริง) เด็ดขาด
    mode: {
      type: String,
      default: 'stock',
      validator: (value) => ['stock', 'copy'].includes(value)
    },
    // markup ของฟอร์มที่เรียกใช้ modal นี้ (ใบเสนอราคา/ใบสั่งขาย) — ใช้กับ "ใช้ต้นทุนต่อชิ้นเป็นราคาประเมิน"
    // ไม่ระบุ = fallback ไป $parent.customer.markup (พฤติกรรมเดิมของหน้าใบเสนอราคา)
    markup: {
      type: Number,
      default: null
    }
  },

  computed: {
    hasLockedGoldLossRow() {
      return this.tranItems.some((item) => item.nameGroup === 'Gold' && this.isAlloyLike(item.nameDescription))
    },

    canViewMargin() {
      return hasMarginAccess()
    },
    masterGold() {
      return this.masterStore.gold
    },
    masterGem() {
      return this.masterStore.gem
    },
    masterDiamondGrade() {
      return this.masterStore.diamondGrade
    },
    costPerPiece() {
      // tranItems เป็นราคาต่อชิ้นอยู่แล้ว ไม่ต้องหารซ้ำ (หน่วยที่แสดง — แปลงกลับเป็นบาทตอน onSave เท่านั้น)
      return Number(this.caltotalPrice(this.tranItems))
    },
    // เงื่อนไขเดียวกับ hasCurrencyConversion ใน appraisal-items-table.vue — ให้ modal นี้กับหน้าตีราคาตัดสินใจตรงกัน
    hasValidCurrencyRate() {
      const rate = Number(this.currencyRate)
      return !!(this.currencyUnit && rate > 0 && rate !== 1)
    },
    // rate ที่ใช้แปลงหน่วยจริง — เป็น 1 เมื่อไม่ได้ใช้สกุลเงินต่างประเทศ (กันหารด้วย 0)
    conversionRate() {
      return this.hasValidCurrencyRate ? Number(this.currencyRate) : 1
    },
    displayCurrency() {
      return this.hasValidCurrencyRate ? this.currencyUnit : 'THB'
    },
    masterMaterialType() {
      return [
        { value: 'Gold', description: this.$t('view.sale.costStock.materialGold') },
        { value: 'Silver', description: this.$t('view.sale.costStock.materialSilver') },
        { value: 'Diamond', description: this.$t('view.sale.costStock.materialDiamond') },
        { value: 'Gem', description: this.$t('view.sale.costStock.materialGem') }
      ]
    },
    masterType() {
      return [
        { code: 'Gold', name: this.$t('view.sale.costStock.group.gold') },
        { code: 'Gem', name: this.$t('view.sale.costStock.group.material') },
        { code: 'Worker', name: this.$t('view.sale.costStock.group.worker') },
        { code: 'Embed', name: this.$t('view.sale.costStock.group.embed') },
        { code: 'ETC', name: this.$t('view.sale.costStock.group.etc') }
      ]
    },
    imageColumns() {
      return [
        { field: 'image', header: '', width: '50px', sortable: false, align: 'center' },
        { field: 'name', header: this.$t('common.field.name'), sortable: false, minWidth: '150px' },
        { field: 'createDate', header: this.$t('view.sale.costStock.createDate'), sortable: false, format: 'datetime', minWidth: '150px' }
      ]
    },
    materialColumns() {
      const cols = [
        { field: 'type', header: this.$t('common.field.type'), sortable: false, width: '100px' },
        { field: 'typeCode', header: this.$t('common.field.code'), sortable: false, minWidth: '100px' },
        { field: 'size', header: this.$t('view.sale.costStock.materialSize'), sortable: false, width: '100px' },
        { field: 'region', header: this.$t('view.sale.costStock.materialRegion'), sortable: false, width: '80px' },
        { field: 'qty', header: this.$t('common.field.quantity'), sortable: false, width: '200px' },
        { field: 'weight', header: this.$t('common.field.weight'), sortable: false, width: '200px' },
        { field: 'price', header: this.$t('common.field.price'), sortable: false, width: '100px' },
        { field: 'action', header: '', sortable: false, width: '50px' }
      ]

      if (this.canViewMargin) return cols
      return cols.filter((c) => c.field !== 'price')
    },
    // แผนซิงก์เกรดเพชรจากตารางวัตถุดิบ (stock.materials) ไปตารางประเมินราคา (tranItems) — ดู diamond-grade-sync.js
    gradeSyncPlan() {
      return buildGradeSyncPlan({
        materials: this.stock.materials || [],
        originalGrades: this.originalDiamondGrades,
        tranItems: this.tranItems
      })
    },
    gradeSyncSuggestions() {
      return this.gradeSyncPlan.filter((row) => row.suggested !== null)
    },
    gradeSyncManualRows() {
      return this.gradeSyncPlan.filter((row) => row.mode === 'manual')
    },
    showGradeSyncNotice() {
      return !this.gradeSyncDismissed && this.gradeSyncPlan.length > 0
    }
  },

  watch: {
    isShow: {
      handler(val) {
        this.isShowModal = val
      },
      immediate: true
    },
    modelStock: {
      handler(val) {
        if (!val) return
        // กันไม่ให้ watcher ของ conversionRate rebase ซ้ำระหว่างกำลัง load ข้อมูลชุดใหม่
        this.suppressRateRebase = true
        this.stock = { ...val }
        const rate = this.conversionRate

        // เก็บ snapshot เกรดเพชรตอนเปิดโมดัล ไว้เทียบกับเกรดปัจจุบันตอนผู้ใช้แก้ (ดู diamond-grade-sync.js)
        this.originalDiamondGrades = (this.stock.materials || []).reduce((acc, mat, index) => {
          if (mat.type === 'Diamond') acc.push({ index, typeCode: mat.typeCode })
          return acc
        }, [])
        this.gradeSyncDismissed = false

        // ใช้ข้อมูล priceTransactions เสมอถ้ามี — เก็บเป็นบาทใน DB เสมอ แปลงเป็น "หน่วยที่แสดง" ครั้งเดียวตรงนี้
        if (this.stock.priceTransactions && this.stock.priceTransactions.length > 0) {
          this.tranItems = this.stock.priceTransactions.map((item) => {
            const nameGroup = item.nameGroup || (item.type === 'Diamond' ? 'Gem' : item.type) || 'ETC'
            const qty = Number(item.qty) || 0
            const qtyWeight = Number(item.qtyWeight) || 0
            const qtyPrice = this.toDisplay(item.qtyPrice, rate)
            const qtyWeightPrice = this.toDisplay(item.qtyWeightPrice, rate)
            return {
              nameGroup,
              nameDescription:
                item.nameDescription || item.typeCode || item.description || item.type || '',
              qty,
              qtyPrice,
              qtyWeight,
              qtyWeightPrice,
              totalPrice: this.round2(qty * qtyPrice + qtyWeight * qtyWeightPrice).toFixed(2),
              // pass-through เท่านั้น (ไม่มี UI แก้ตรงๆ นอกจาก checkbox ในตาราง) — fallback ตามกติกาเดียวกับหน้าตีราคา
              applyGoldLoss: typeof item.applyGoldLoss === 'boolean' ? item.applyGoldLoss : nameGroup === 'Gold',
              isAdd: true
            }
          })
        } else if (this.stock.materials && this.stock.materials.length > 0) {
          this.tranItems = this.stock.materials.map((mat) => {
            const nameGroup = mat.type === 'Diamond' ? 'Gem' : mat.type
            const qty = mat.qty || 0
            const qtyPrice = this.toDisplay(mat.price || 0, rate)
            return {
              nameGroup,
              nameDescription: mat.typeCode || mat.description || mat.type || '',
              qty,
              qtyPrice,
              qtyWeight: mat.weight || 0,
              qtyWeightPrice: 0,
              totalPrice: this.round2(qty * qtyPrice).toFixed(2),
              applyGoldLoss: nameGroup === 'Gold',
              isAdd: true
            }
          })
        } else {
          this.tranItems = []
        }

        this.$nextTick(() => {
          this.suppressRateRebase = false
        })
      },
      immediate: true
    },

    // ผู้ใช้เปลี่ยน currencyUnit/currencyRate ของใบเสนอราคากลางคัน (ไม่ใช่ตอน load stock ใหม่) — rebase ค่าที่แสดง
    // จาก rate เดิมกลับเป็นบาทแล้วแปลงไป rate ใหม่ ให้ค่าที่เก็บจริง (บาท) ไม่เพี้ยน
    conversionRate(newRate, oldRate) {
      if (this.suppressRateRebase) return
      this.rebaseCurrencyValues(oldRate, newRate)
    },

    // alloy-ish (Aolly/Aloy/Alloy) ต้องไม่คิด Gold Loss ซ้ำ — บังคับปิด flag ทันทีที่คำอธิบายตรงเงื่อนไข
    // ไม่ว่าจะแก้จากแถวที่มีอยู่แล้วหรือพิมพ์คำอธิบายใหม่
    tranItems: {
      deep: true,
      handler(items) {
        items.forEach((item) => {
          if (item.nameGroup === 'Gold' && item.applyGoldLoss && isAlloyDescription(item.nameDescription)) {
            item.applyGoldLoss = false
          }
        })
      }
    }
  },

  data() {
    return {
      isShowModal: false,
      type: 'STOCK-PRODUCT',
      imageStage: 'SHOW',

      stock: {},
      search: null,

      tableHeight: '800px',
      take: 10,
      skip: 0,
      sort: [],

      latestImage: [],
      latestImageTotalRecords: 0,
      selectedItems: [],
      selectionType: 'single',

      tranItems: [],
      masterValue: 'ETC',
      groupOrderRunning: {
        Gold: 1,
        Worker: 2,
        Embed: 3,
        Gem: 4,
        ETC: 5
      },
      useCostPerPiece: false,
      suppressRateRebase: false,
      termHistory: {},
      originalDiamondGrades: [],
      gradeSyncDismissed: false
    }
  },
  async mounted() {
    const [termHistory] = await Promise.all([
      getTermHistory(),
      this.masterStore.fetchGold(),
      this.masterStore.fetchGem(),
      this.masterStore.fetchDiamondGrade()
    ])
    this.termHistory = termHistory
  },

  methods: {
    onClear() {
      this.stock = {}
      this.imageStage = 'SHOW'
      ;(this.search = null), (this.selectedItems = [])
      this.latestImage = []
      this.skip = 0
    },
    closeModal() {
      this.$emit('closeModal', { action: 'cancel' })
      this.onClear()
    },
    onSave() {
      // tranItems เก็บเป็น "หน่วยที่แสดง" (อาจเป็นสกุลต่างประเทศ) — แปลงกลับเป็นบาทที่จุดนี้จุดเดียวก่อนออกจาก component
      const rate = this.conversionRate
      this.stock.priceTransactions = this.tranItems.map((item) => {
        const qty = Number(item.qty) || 0
        const qtyWeight = Number(item.qtyWeight) || 0
        const qtyPrice = this.toThb(item.qtyPrice, rate)
        const qtyWeightPrice = this.toThb(item.qtyWeightPrice, rate)
        return {
          ...item,
          qtyPrice,
          qtyWeightPrice,
          totalPrice: this.round2(qty * qtyPrice + qtyWeight * qtyWeightPrice).toFixed(2)
        }
      })
      // ถ้าเลือกใช้ต้นทุนต่อชิ้นเป็นราคาพิเศษ
      if (this.useCostPerPiece) {
        // costPerPiece เป็นหน่วยที่แสดง — แปลงเป็นบาทก่อนคูณ markup (appraisalPrice ต้องเป็นบาทเสมอ)
        // markup prop มาก่อนเสมอ (ใบสั่งขายไม่มี $parent.customer) — fallback $parent.customer.markup ไว้เพื่อ backward compat กับใบเสนอราคา
        const markup = this.markup ?? this.$parent?.customer?.markup ?? 1
        this.stock.appraisalPrice = Number((this.toThb(this.costPerPiece, rate) * markup).toFixed(2))
      }
      // ส่งข้อมูลกลับ parent - ใช้ deep copy เพื่อป้องกัน reference issues
      this.$emit('closeModal', { action: 'save', data: JSON.parse(JSON.stringify(this.stock)) })
      this.onClear()
    },
    getBgColor(data) {
      if (data) {
        return 'background-color: #b5dad4'
      } else {
        return 'background-color: #dad4b5'
      }
    },
    isRequiredSizeField(data) {
      return ['G', 'B', 'R'].includes(data)
    },

    removeMaterialItem(item, index) {
      item.materials.splice(index, 1)
    },
    addMaterialItem(data) {
      data.push({
        type: '',
        qty: 1,
        qtyUnit: 'pc',
        weight: null,
        weightUnit: 'ct.',
        description: '',
        size: '',
        region: ''
      })
    },

    handlePageChange(e) {
      this.skip = e.first
      this.take = e.rows
      this.fetchLatestImage()
    },
    handleSortChange(e) {
      this.skip = e.first
      this.take = e.rows
      this.sort = e.multiSortMeta.map((item) => ({
        field: item.field,
        dir: item.order === 1 ? 'asc' : 'desc'
      }))
      this.fetchLatestImage()
    },
    onSearchImage() {
      this.skip = 0
      this.fetchLatestImage()
    },
    async fetchLatestImage() {
      this.selectedItems = []
      const res = await this.stockProductImageStore.fetchListImage({
        take: this.take,
        skip: this.skip,
        sort: [{ field: 'createDate', dir: 'desc' }],
        search: {
          name: this.search,
          year: null
        },
        skipLoading: true
      })

      if (res) {
        this.latestImageTotalRecords = res.total
        this.latestImage = res.data.map((item) => {
          return {
            id: item.id,
            name: item.name,
            year: item.year,
            remark: item.remark,
            path: item.namePath,
            createDate: item.createDate
          }
        })
      }
    },
    updateSelection(newSelection) {
      this.selectedItems = newSelection
    },
    onSelectImage(stage) {
      this.imageStage = stage
      this.fetchLatestImage()
    },
    async onSelect() {
      const selected = this.selectedItems[0]
      const blobPath = selected.namePath  // "Stock/NAME.PNG"
      this.stock.imagePath = blobPath
      this.stock.name = selected.name
      // fetch base64 เพื่อเก็บใน quotation JSON
      this.stock.imageBase64 = await getAzureBlobAsBase64(blobPath)
      this.imageStage = 'SHOW'
    },

    onSubmit() {
      // copy mode (บรรทัด "รอผลิต/รอแปลง") ไม่มี stockNumber จริง — ต้องไม่เรียก fetchConfirm (เขียนทับสินค้าจริง)
      // เด็ดขาด แม้จะเข้าทางนี้ผ่านการกด Enter ในฟอร์ม ให้ตกไปที่ onSave (client-side, ส่งกลับ parent) แทน
      if (this.mode === 'copy') {
        this.onSave()
        return
      }
      confirmSubmit('', this.$t('view.sale.costStock.confirm.save'), async () => {
        this.fetchConfirm()
      })
    },
    async fetchConfirm() {
      //set type barcode
      if (this.stock.materials && this.stock.materials.length > 0) {
        this.stock.materials.forEach((item) => {
          item.typeBarcode = this.getBarcode(item)
        })
      }

      const response = await this.productStore.fetchUpdateStockProduct({
        formValue: this.stock
      })

      if (response) {
        this.$emit('closeModal', 'fetch')
        this.onClear()
      }
    },
    getBarcode(item) {
      let display = ''

      if (item.type === 'Diamond') {
        display = `${item.qty ?? ''}${item.type ?? ''}${item.weight ?? ''}${
          item.weightUnit ? ` ${item.weightUnit}` : ''
        }${item.typeCode ? `, ${item.typeCode}` : ''}`
      }

      if (item.type === 'Gold' || item.type === 'Silver') {
        display = `${item.weight ?? ``}${item.weightUnit ? ` ${item.weightUnit}` : ``}${
          resolveGoldTypeWord(item.type, item.typeCode) ? ` ${resolveGoldTypeWord(item.type, item.typeCode)}` : ``
        }`
      }

      if (item.type === 'Gem') {
        display = `${item.qty ?? ''}${item.typeCode ?? ''}${item.weight ?? ''}${
          item.weightUnit ? ` ${item.weightUnit}` : ``
        }`
      }

      return display
    },

    onBluePrice(item, fieldName) {
      // คำนวณราคารวมใหม่เมื่อเปลี่ยนค่า (ใช้ค่าต่อชิ้น ไม่ต้องหาร planQty ซ้ำ)
      item[fieldName] = item[fieldName] ? Number(item[fieldName]) : 0
      item.totalPrice = (
        (Number(item.qty) || 0) * (Number(item.qtyPrice) || 0) +
        (Number(item.qtyWeight) || 0) * (Number(item.qtyWeightPrice) || 0)
      ).toFixed(2)
    },
    delTranItem(index) {
      this.tranItems.splice(index, 1)
    },
    addTranItem() {
      const nameGroup = this.masterValue ?? 'ETC'
      this.tranItems.push({
        nameGroup,
        nameDescription: '',
        qty: 0,
        qtyPrice: 0,
        qtyWeight: 0,
        qtyWeightPrice: 0,
        totalPrice: '0.00',
        applyGoldLoss: nameGroup === 'Gold',
        isAdd: true
      })
      this.tranItems = this.tranItems.sort(
        (a, b) => this.groupOrderRunning[a.nameGroup] - this.groupOrderRunning[b.nameGroup]
      )
    },
    // ปัดเลขเป็นทศนิยม 2 ตำแหน่งแบบ standard (ใช้ก่อนแปลงหน่วยเงินทุกจุด กันสะสม floating point error)
    round2(num) {
      const n = Number(num)
      if (!Number.isFinite(n)) return 0
      return Math.round((n + Number.EPSILON) * 100) / 100
    },
    // บาท (DB) -> หน่วยที่แสดง (rate=1 เมื่อไม่ได้ใช้สกุลเงินต่างประเทศ)
    toDisplay(thbValue, rate) {
      return this.round2((Number(thbValue) || 0) / (Number(rate) || 1))
    },
    // หน่วยที่แสดง -> บาท (DB)
    toThb(displayValue, rate) {
      return this.round2((Number(displayValue) || 0) * (Number(rate) || 1))
    },
    // rebase ค่าที่แสดงทั้งหมดจาก rate เดิม (oldRate) ไป rate ใหม่ (newRate) โดยอิงบาทเป็นค่ากลาง
    // เรียกเฉพาะตอน conversionRate เปลี่ยนจริง (ไม่ใช่ทุก keystroke) กันตัวเลขเพี้ยนสะสม
    rebaseCurrencyValues(oldRate, newRate) {
      const from = Number(oldRate) || 1
      const to = Number(newRate) || 1
      if (from === to || !this.tranItems.length) return
      this.tranItems = this.tranItems.map((item) => {
        const qtyPriceThb = this.toThb(item.qtyPrice, from)
        const qtyWeightPriceThb = this.toThb(item.qtyWeightPrice, from)
        const qtyPrice = this.toDisplay(qtyPriceThb, to)
        const qtyWeightPrice = this.toDisplay(qtyWeightPriceThb, to)
        const qty = Number(item.qty) || 0
        const qtyWeight = Number(item.qtyWeight) || 0
        return {
          ...item,
          qtyPrice,
          qtyWeightPrice,
          totalPrice: this.round2(qty * qtyPrice + qtyWeight * qtyWeightPrice).toFixed(2)
        }
      })
    },
    // alloy-ish (Alloy/Aolly/Aloy) — ใช้คุม disabled + tooltip ของ checkbox คิด Gold Loss ในตาราง
    isAlloyLike(description) {
      return isAlloyDescription(description)
    },
    // อัปเดต nameDescription ของแถวที่มี suggestion ทุกแถวตาม gradeSyncPlan
    // ไม่ rebase originalDiamondGrades — gradeSyncPlan เป็น computed คำนวณใหม่จาก tranItems ปัจจุบันอยู่แล้ว
    // แถว exact/coded ที่ถูกเขียนทับแล้วจะไม่ match เงื่อนไขเดิมอีก จึงหลุดจาก plan เอง
    // ส่วนแถว manual ต้องค้างเตือนไว้จนกว่าผู้ใช้จะแก้เอง — ห้าม reset snapshot ทำให้มันหายไปก่อน
    applyGradeSync() {
      this.gradeSyncSuggestions.forEach((row) => {
        this.tranItems[row.rowIndex].nameDescription = row.suggested
      })
      success(this.$t('view.sale.costStock.gradeSyncDone'))
    },
    dismissGradeSync() {
      this.gradeSyncDismissed = true
    },
    isGradeSyncManualRow(index) {
      return this.gradeSyncManualRows.some((row) => row.rowIndex === index)
    },
    // preset (คำคงที่ที่ต้องพิมพ์ลง PDF ลูกค้า) + คำที่เคยพิมพ์ (term history) ต่อ nameGroup — กันผู้ใช้พิมพ์ผิดซ้ำ เช่น "Aolly"
    getDescriptionOptions(nameGroup) {
      return getBreakdownTermOptions(nameGroup, this.termHistory)
    },
    // AutoCompleteGeneric ส่ง event.value เป็น "object ที่เลือกทั้งก้อน" ({code,name}) เสมอเมื่อมี optionLabel
    // (ไม่ใช่ string) — v-model เพียวๆ จะเขียน object ทับ nameDescription ตรงนี้ต้อง coerce กลับเป็น string
    // เท่านั้น กันหลุด object เข้าไปใน priceTransactions ที่บันทึกจริง (และกัน isAlloyDescription เจอ object)
    onDescriptionSelect(event, rowData) {
      const selected = event?.value
      rowData.nameDescription = (selected && typeof selected === 'object'
        ? selected.name ?? selected.code
        : selected) ?? ''
    },
    getGroupName(id) {
      const map = {
        Gold: this.$t('view.sale.costStock.group.gold'),
        Gem: this.$t('view.sale.costStock.group.material'),
        Worker: this.$t('view.sale.costStock.group.worker'),
        Embed: this.$t('view.sale.costStock.group.embed'),
        ETC: this.$t('view.sale.costStock.group.etc')
      }
      return map[id] || id
    },
    caltotalPrice(data) {
      let total = 0
      data.forEach((item) => {
        total += Number(item.totalPrice)
      })
      return total.toFixed(2)
    },
    calculateGroupTotal(groupName) {
      return this.tranItems
        .filter((item) => item.nameGroup === groupName)
        .reduce((total, item) => total + Number(item.totalPrice), 0)
    },
    async onFileChange(e) {
      const file = e.target.files[0]
      if (!file) return
      if (!file.type.match(/image.*/)) {
        warning(this.$t('view.sale.costStock.error.imageTypeOnly'))
        return
      }
      // copy mode: บีบอัดเล็กกว่า (สูงสุด 800px, ~150KB) เพราะเก็บเป็น imageBase64 ตรงๆ ใน JSON เอกสาร
      const compressedFile = this.mode === 'copy'
        ? await compressCopyItemImage(file)
        : await compressOptimalImage(file)

      if (this.mode !== 'copy' && this.uploadMode && this.stock.stockNumber) {
        const form = new FormData()
        form.append('StockNumber', this.stock.stockNumber)
        form.append('Image', compressedFile)
        const res = await this.stockProductImageStore.fetchReplaceStockImage({ form })
        if (res && res.imageName) {
          this.stock.imagePath = res.imageName
          const reader = new FileReader()
          reader.onload = (ev) => {
            this.stock.imageBase64 = ev.target.result
          }
          reader.readAsDataURL(compressedFile)
          success(this.$t('view.sale.costStock.success.uploadImage'))
        }
        return
      }

      const reader = new FileReader()
      reader.onload = (ev) => {
        this.stock.imageBase64 = ev.target.result
      }
      reader.readAsDataURL(compressedFile)
    },
    removeImage() {
      this.stock.imagePath = ''
    }
  }
}
</script>

<style lang="scss" scoped>
@import '@/assets/scss/custom-style/standard-form.scss';

.custom-input {
  margin-top: 5px !important;
}
input {
  margin-top: 5px !important;
}
:deep(.p-autocomplete .p-component) {
  margin-top: 0px !important;
}

.type-container {
  font-size: var(--fs-sm);
  font-weight: bold;
  color: var(--base-font-color);
  padding: var(--sp-xs);
}
.action-group-container {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.text-ref {
  color: gray;
  font-size: small;
}

.option-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-sm);
  width: 100%;
}

.history-badge {
  padding: var(--sp-xs) var(--sp-sm);
  border-radius: var(--radius-sm);
  font-size: var(--fs-sm);
  background: var(--color-highlight-bg);
  color: var(--base-font-color);
  white-space: nowrap;
}

.apply-gold-loss-na {
  display: block;
  text-align: center;
  color: var(--color-border);
}

.grade-sync-notice {
  background: var(--status-open-bg);
  border: 1px solid var(--base-warning);
  border-radius: var(--radius-md);
  padding: var(--sp-md) var(--sp-lg);
  font-size: var(--fs-sm);
  color: var(--base-font-color);
}

.grade-sync-notice-title {
  font-weight: bold;

  i {
    color: var(--base-warning);
  }
}

.grade-sync-list {
  margin-top: var(--sp-sm);
  padding-left: var(--sp-xl);

  li {
    margin-bottom: var(--sp-xs);
  }
}

.grade-sync-manual-icon {
  color: var(--base-warning);
  cursor: help;
}

.form-col-fix-2-container {
  display: grid;
  //gap: 10px;
  padding: 0px;
  grid-template-columns: 4fr 2fr; /* แก้จาก repeat(auto-fit) เป็นการกำหนด 2 คอลัมน์แบบตายตัว */
}

.image-container {
  padding: 0px 100px;
}

.data-container {
  padding: 0px 20px;
}

.gem-container {
  padding: 0px 10px;
}

.filter-container-img {
  display: flex;
  justify-content: center;
  flex-direction: column;
  align-items: center;
  padding: 1.5rem;
  border: 2px dashed var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-highlight-bg);
  transition: all 0.3s ease;
  height: 299px;

  &:hover {
    border-color: #adb5bd;
  }

  .image-preview {
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: var(--radius-sm);
  }

  .image-controls {
    display: flex;
    gap: 0.5rem;
    align-items: center;
  }

  .btn {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    padding: 0.375rem 0.75rem;
    font-size: 0.875rem;
    cursor: pointer;
    transition: all 0.2s;

    &:hover {
      transform: translateY(-1px);
    }
  }
}

.image-body {
  //height: 100px;
  //width: 100px;
  border: 1px solid var(--base-color);
}

.btn-input-group {
  height: 35px;
  padding: 6px 12px;
  margin-top: 5px !important;
}

.gold-loss-locked-note {
  margin: var(--sp-sm) 0 0;
  font-size: var(--fs-base);
  color: var(--base-sub-color);
}
</style>
