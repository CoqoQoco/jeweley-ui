<template>
  <div class="filter-container-searchBar">
    <form @submit.prevent="onSearch">
      <div>
        <div>
          <pageTitle
            title="Sale Order"
            :description="$t('view.sale.saleOrder.pageDescription')"
            :isShowBtnClose="false"
            :isShowRightSlot="true"
          >
            <template #rightSlot>
              <ButtonGeneric
                class="mr-2"
                variant="outline"
                icon="bi-journal-text"
                :label="$t('view.sale.saleFlowManual.button')"
                @click="isShowManual = true"
              />
              <button
                class="btn btn-sm btn-green mr-2"
                type="button"
                @click="onSearchQuotation"
                :title="$t('view.sale.saleOrder.searchQuotation')"
              >
                <span><i class="bi bi-file-earmark-text"></i></span>
                <span class="ml-2">{{ $t('view.sale.saleOrder.searchQuotation') }}</span>
              </button>
            </template>
          </pageTitle>
        </div>


      </div>
    </form>

    <SaleFlowManualView
      :isShow="isShowManual"
      initialSection="order"
      @closeModal="isShowManual = false"
    />

    <!-- Quotation Search Modal -->
    <QuotationSearchModal
      :isShow="isShowQuotationModal"
      @closeModal="closeQuotationModal"
      @select="onQuotationSelected"
    />
  </div>
</template>

<script>
import pageTitle from '@/components/custom/page-title.vue'
import QuotationSearchModal from '../modal/quotation-search-modal.vue'
import ButtonGeneric from '@/components/generic/ButtonGeneric.vue'
import SaleFlowManualView from '../../manual/sale-flow-manual-view.vue'

export default {
  name: 'SaleOrderSearchView',

  components: {
    pageTitle,
    QuotationSearchModal,
    ButtonGeneric,
    SaleFlowManualView
  },

  emits: ['convertQuotation', 'clear', 'update:quotation'],

  props: {
    modelForm: {
      type: Object,
      default: () => ({})
    },
    quotation: {
      type: Object,
      default: () => ({})
    }
  },

  watch: {
    modelForm: {
      handler(val) {
        this.form = { ...val }
      },
      deep: true
    },
    quotation: {
      handler(val) {
        this.formQuotation = { ...val }
      },
      deep: true
    }
  },

  data() {
    return {
      form: { ...this.modelForm },
      formQuotation: { ...this.quotation },
      isShowQuotationModal: false,
      isShowManual: false
    }
  },

  methods: {
    onConvertQuotation() {
      if (this.formQuotation.Number) {
        this.$emit('convertQuotation', this.formQuotation)
      }
    },

    onSearchQuotation() {
      this.isShowQuotationModal = true
    },

    closeQuotationModal() {
      this.isShowQuotationModal = false
    },

    onQuotationSelected(quotation) {
      this.formQuotation.Number = quotation.number
      this.$emit('convertQuotation', this.formQuotation)
      this.closeQuotationModal()
    },

    onClear() {
      this.formQuotation.Number = null
      this.$emit('clear')
    }
  }
}
</script>

<style lang="scss" scoped>
@import '@/assets/scss/custom-style/standard-search-bar';
@import '@/assets/scss/custom-style/standard-form.scss';
</style>
