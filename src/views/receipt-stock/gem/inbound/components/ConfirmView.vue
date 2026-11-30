<template>
  <div>
    <modal :showModal="isShowModal" @closeModal="closeModal" width="600px">
      <template v-slot:content>
        <div class="title-text-lg-bg">
          <span class="mr-2"><i class="bi bi-house-add-fill"></i></span>
          <span>{{ $t('view.receiptStock.gem.inbound.confirmTitle') }}</span>
        </div>
        <form @submit.prevent="onSubmit">
          <!-- type && request date -->
          <div class="form-col-container">
            <div>
              <div>
                <span class="title-text">{{ $t('view.receiptStock.gem.inbound.selectType') }}</span>
                <span class="txt-required"> *</span>
              </div>
              <DropdownGeneric
                :modelValue="form.type"
                :options="masterType"
                optionLabel="description"
                optionValue="id"
                :class="val.isType === true ? `p-invalid` : ``"
                :showClear="form.type ? true : false"
                @update:modelValue="form.type = $event"
              />
            </div>
            <div>
              <div>
                <span class="title-text">{{ $t('view.receiptStock.gem.inbound.receiveDate') }}</span>
                <span class="txt-required"> *</span>
              </div>
              <CalendarGeneric
                class="w-100"
                :class="val.isRequestDate === true ? `p-invalid` : ``"
                v-model="form.requestDate"
                dateFormat="dd/mm/yy"
                :showTime="true"
                hourFormat="24"
                :showIcon="true"
                :showButtonBar="true"
              />
            </div>
          </div>

          <!-- operator by -->
          <div class="form-col-container mt-1">
            <div>
              <div>
                <span class="title-text">{{ $t('view.receiptStock.gem.inbound.operator') }}</span>
                <span class="txt-required"> *</span>
              </div>
              <InputTextGeneric
                v-model="form.operator"
                autocomplete="new-password"
                required
              />
            </div>
          </div>

          <!-- supplier name -->
          <div class="form-col-container mt-1">
            <div>
              <div>
                <span class="title-text">{{ $t('view.receiptStock.gem.inbound.supplierName') }}</span>
              </div>
              <InputTextGeneric
                v-model="form.supplierName"
                :disabled="form.type !== 1"
              />
            </div>
          </div>

          <!-- po or job -->
          <div class="form-col-container mt-1">
            <div>
              <div>
                <span class="title-text">{{ $t('view.receiptStock.gem.inbound.invoiceRef') }}</span>
              </div>
              <InputTextGeneric
                v-model="form.poOrJob"
                :disabled="form.type !== 1 && form.type !== 3"
              />
            </div>
          </div>

          <!-- plan link preview -->
          <div v-if="preview && preview.plan && !preview.planIssue" class="plan-link-box mt-2" data-testid="plan-link-box">
            <div class="plan-link-title">
              {{ $t('view.receiptStock.gem.inbound.planLink.title', { job: planName }) }}
            </div>
            <template v-if="linkRows.length">
              <ul class="plan-link-list">
                <li v-for="item in linkRows" :key="item.itemNo">
                  <span class="plan-link-code">{{ item.code }}</span>
                  {{ fmt3(item.receiveQty) }} / {{ fmt3(item.receiveWeight) }}
                  <span class="plan-link-sub">
                    {{
                      item.result === 'LINK_FULL'
                        ? $t('view.receiptStock.gem.inbound.planLink.wholeRow')
                        : $t('view.receiptStock.gem.inbound.planLink.remain', {
                            qty: fmt3(item.remainQty),
                            weight: fmt3(item.remainWeight)
                          })
                    }}
                  </span>
                </li>
              </ul>
              <CheckboxGeneric
                v-model="linkPlan"
                :label="$t('view.receiptStock.gem.inbound.planLink.checkbox')"
              />
            </template>
            <div v-for="item in skipRows" :key="'skip-' + item.code" class="plan-link-hint">
              {{ item.code }}: {{ $t('view.receiptStock.gem.inbound.planLink.' + resultKey(item)) }}
            </div>
          </div>
          <div v-if="issueText" class="plan-link-box plan-link-issue mt-2" data-testid="plan-link-issue">
            <i class="bi bi-info-circle"></i>
            <span>{{ issueText }}</span>
          </div>

          <!-- remark -->
          <div class="form-col-container mt-1">
            <div>
              <div>
                <span class="title-text">{{ $t('common.field.remark') }}</span>
              </div>
              <InputTextGeneric
                v-model="form.remark"
                autocomplete="off"
              />
            </div>
          </div>

          <!-- pass to confirm -->
          <div class="form-col-container mt-3">
            <div>
              <div>
                <span class="title-text">{{ $t('view.receiptStock.gem.confirmPass') }}</span>
                <span class="txt-required"> *</span>
              </div>
              <input
                type="password"
                class="form-control"
                :style="[form.pass ? 'background-color: #b5dad4' : 'background-color:#dad4b5']"
                v-model="form.pass"
                autocomplete="new-password"
                data-lpignore="true"
                data-1p-ignore
              />
            </div>
          </div>

          <!-- btn -->
          <div class="form-col-container mt-2">
            <div class="d-flex justify-content-end">
              <button class="btn btn-outline-main" type="button" @click="closeModal">
                <span>{{ $t('common.btn.cancel') }}</span>
              </button>
              <button class="btn btn-main ml-2" type="submit" :disabled="previewPending">
                <span>{{ $t('common.btn.confirm') }}</span>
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
import { success } from '@/services/alert/sweetAlerts.js'
import { formatISOString } from '@/services/utils/dayjs'
import api from '@/axios/axios-helper.js'

import DropdownGeneric from '@/components/prime-vue/DropdownGeneric.vue'
import CalendarGeneric from '@/components/prime-vue/CalendarGeneric.vue'
import InputTextGeneric from '@/components/generic/InputTextGeneric.vue'
import CheckboxGeneric from '@/components/prime-vue/CheckboxGeneric.vue'
import {
  canPreview,
  buildPreviewRequest,
  linkableItems,
  skippedItems,
  buildExpectedLinks,
  buildLinkFields,
  planIssueKey,
  resultKey,
  planLabel
} from '../inbound-plan-link-helpers.js'

const modal = defineAsyncComponent(() => import('@/components/modal/modal-view.vue'))

const interfaceIsVal = {
  isType: false,
  isRequestDate: false
}

export default {
  components: {
    modal,
    DropdownGeneric,
    CalendarGeneric,
    InputTextGeneric,
    CheckboxGeneric
  },
  props: {
    isShow: {
      type: Boolean,
      required: true,
      default: false
    },
    modelForm: {
      type: Object,
      required: true
    }
  },
  data() {
    return {
      isShowModal: this.isShow,
      form: null,
      val: { ...interfaceIsVal },
      preview: null,
      linkPlan: false,
      previewSeq: 0,
      previewTimer: null,
      previewPending: false,
      masterType: [
        { id: 1, description: 'พลอยใหม่' },
        { id: 2, description: 'พลอยนอกสต๊อก' },
        { id: 3, description: 'พลอยคืน' }
      ]
    }
  },
  watch: {
    isShow: {
      handler(val) {
        this.isShowModal = val
        if (val) this.schedulePreview()
        else this.resetPreview()
      },
      immediate: true
    },
    modelForm: {
      handler(val) {
        this.form = { ...val }
      },
      immediate: true,
      deep: true
    },
    'form.type'() {
      if (this.form.type) {
        this.val.isType = false
      }
      this.schedulePreview()
    },
    'form.poOrJob'() {
      this.schedulePreview()
    },
    'form.requestDate'() {
      if (this.form.requestDate) {
        this.val.isRequestDate = false
      }
    }
  },
  computed: {
    planName() {
      return planLabel(this.preview && this.preview.plan)
    },
    linkRows() {
      return linkableItems(this.preview)
    },
    skipRows() {
      return skippedItems(this.preview)
    },
    issueText() {
      const key = planIssueKey(this.preview)
      return key ? this.$t('view.receiptStock.gem.inbound.planLink.' + key) : ''
    }
  },
  methods: {
    resultKey,
    fmt3(val) {
      return Number(val || 0).toFixed(3)
    },

    resetPreview() {
      clearTimeout(this.previewTimer)
      this.previewSeq++
      this.previewPending = false
      this.preview = null
      this.linkPlan = false
    },

    schedulePreview() {
      this.resetPreview()
      if (!this.isShowModal || !this.form || !canPreview(this.form)) return
      this.previewPending = true
      this.previewTimer = setTimeout(() => this.fetchPreview(), 400)
    },

    async fetchPreview() {
      const seq = ++this.previewSeq
      const res = await api.jewelry
        .post('ReceiptAndIssueStockGem/PreviewInboundPlanLink', buildPreviewRequest(this.form), {
          skipLoading: true,
          skipError: true
        })
        .catch(() => null)
      if (seq !== this.previewSeq) return
      this.previewPending = false
      this.preview = res || null
    },

    closeModal() {
      this.onClear()
      this.$emit('closeModal')
    },

    onSubmit() {
      if (!this.form.type) {
        this.val.isType = true
        return
      }
      if (!this.form.requestDate) {
        this.val.isRequestDate = true
        return
      }

      this.submit()
    },

    async submit() {
      const params = {
        type: this.form.type,
        operatorBy: this.form.operator,
        subplierName: this.form.supplierName,
        jobNoOrPO: this.form.poOrJob,
        remark: this.form.remark,
        pass: this.form.pass,
        requestDate: formatISOString(this.form.requestDate),
        ...buildLinkFields(this.linkPlan, this.preview),
        gems: this.form.gems.map((gem) => {
          return {
            code: gem.code,
            receiveQty: gem.receiveQty,
            receiveQtyWeight: gem.receiveQtyWeight,
            supplierCost: gem.supplierCost,
            remark: gem.remark
          }
        })
      }

      const res = await api.jewelry.post('ReceiptAndIssueStockGem/InboundGem', params)
      if (res) {
        const linkedCount = params.linkPlan ? buildExpectedLinks(this.preview).length : 0
        const linkedMsg = linkedCount
          ? `<br/>${this.$t('view.receiptStock.gem.inbound.planLink.linkedMsg', { count: linkedCount })}<br/><br/><strong>${this.$t('view.receiptStock.gem.inbound.planLink.repriceWarn')}</strong>`
          : ''
        success(`${this.$t('view.receiptStock.gem.inbound.successMsg')}: ${res}${linkedMsg}`, '', () => {
          this.onClear()
          this.$emit('closeModal', 'confirm')
        })
      }
    },

    onClear() {
      this.val = { ...interfaceIsVal }
      this.resetPreview()
    }
  }
}
</script>

<style lang="scss" scoped>
@import '@/assets/scss/custom-style/standard-form.scss';

.plan-link-box {
  padding: var(--sp-md) var(--sp-lg);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-highlight-bg);
}

.plan-link-issue {
  display: flex;
  align-items: center;
  gap: var(--sp-sm);
  font-size: var(--fs-base);
}

.plan-link-title {
  font-weight: 600;
  margin-bottom: var(--sp-xs);
}

.plan-link-list {
  margin: 0 0 var(--sp-sm);
  padding-left: var(--sp-lg);
}

.plan-link-code {
  font-weight: 600;
  margin-right: var(--sp-xs);
}

.plan-link-sub,
.plan-link-hint {
  color: var(--base-sub-color);
  font-size: var(--fs-sm);
}
</style>
