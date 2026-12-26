<template>
  <div class="app-container">
    <pageTitle
      :title="$t('view.setting.barcodePrinter.pageTitle')"
      :description="$t('view.setting.barcodePrinter.pageDescription')"
      :isShowBtnClose="false"
    />

    <!-- ส่วนเครื่องพิมพ์ฉลากวัตถุดิบ (พลอย) -->
    <SectionCardGeneric
      class="mt-4"
      :title="$t('view.setting.barcodePrinter.materialSectionTitle')"
      :description="$t('view.setting.barcodePrinter.materialSectionDescription')"
      icon="bi-gem"
      headerStyle="filled"
    >
      <div class="form-row">
        <FormFieldGeneric :label="$t('view.setting.barcodePrinter.materialModeLabel')">
          <RadioGroupGeneric
            v-model="form.materialMode"
            :options="materialModeOptions"
            optionLabel="label"
            optionValue="value"
          />
          <small class="field-hint">
            {{
              isMaterialLocalMode
                ? $t('view.setting.barcodePrinter.materialModeLocalHint')
                : $t('view.setting.barcodePrinter.materialModeQueueHint')
            }}
          </small>
        </FormFieldGeneric>
      </div>

      <div v-if="isMaterialLocalMode" class="form-row">
        <FormFieldGeneric :label="$t('view.setting.barcodePrinter.materialPrinterLabel')">
          <div class="printer-select-row">
            <AutoCompleteGeneric
              :modelValue="form.materialPrinterName"
              :staticOptions="materialPrinterOptions"
              :useStaticList="true"
              optionLabel="label"
              :placeholder="$t('common.printer.selectPlaceholder')"
              :forceSelection="false"
              :dropdown="true"
              class="printer-ac"
              @update:modelValue="onMaterialPrinterChange"
            />
            <ButtonGeneric
              variant="outline"
              icon="bi-arrow-clockwise"
              :label="$t('common.printer.reload')"
              @click="loadMaterialPrinters"
            />
            <ButtonGeneric
              variant="outline"
              icon="bi-x-lg"
              :title="$t('common.printer.clear')"
              @click="form.materialPrinterName = ''"
            />
          </div>
          <small v-if="materialPrinterOptions.length === 0" class="field-hint">
            {{ $t('common.printer.manualHint') }}
          </small>
        </FormFieldGeneric>
      </div>
    </SectionCardGeneric>

    <!-- ส่วน ก: ตั้งค่า -->
    <SectionCardGeneric
      class="mt-4"
      :title="$t('view.setting.barcodePrinter.configSectionTitle')"
      :description="$t('view.setting.barcodePrinter.configSectionDescription')"
      icon="bi-printer"
      headerStyle="filled"
    >
      <div class="form-row">
        <FormFieldGeneric :label="$t('view.setting.barcodePrinter.profileLabel')">
          <RadioGroupGeneric
            v-model="form.profile"
            :options="profileOptions"
            optionLabel="label"
            optionValue="value"
          />
        </FormFieldGeneric>
      </div>

      <div class="form-row">
        <FormFieldGeneric :label="$t('view.setting.barcodePrinter.printerNameLabel')">
          <div class="printer-select-row">
            <AutoCompleteGeneric
              :modelValue="form.printerName"
              :staticOptions="printerOptions"
              :useStaticList="true"
              optionLabel="label"
              :placeholder="$t('common.printer.selectPlaceholder')"
              :forceSelection="false"
              :dropdown="true"
              :disabled="isLegacyProfile"
              class="printer-ac"
              @update:modelValue="onPrinterChange"
            />
            <ButtonGeneric
              variant="outline"
              icon="bi-arrow-clockwise"
              :label="$t('common.printer.reload')"
              :disabled="isLegacyProfile"
              @click="loadPrinters"
            />
            <ButtonGeneric
              variant="outline"
              icon="bi-x-lg"
              :title="$t('common.printer.clear')"
              :disabled="isLegacyProfile"
              @click="onClearPrinter"
            />
          </div>
          <small v-if="isLegacyProfile" class="field-hint">
            {{ $t('view.setting.barcodePrinter.legacyFieldsHint') }}
          </small>
          <small v-else-if="printerOptions.length === 0" class="field-hint">
            {{ $t('common.printer.manualHint') }}
          </small>
        </FormFieldGeneric>
      </div>

      <div class="form-row two-col">
        <FormFieldGeneric :label="$t('view.setting.barcodePrinter.dpiLabel')">
          <RadioGroupGeneric
            v-model="form.dpi"
            :options="dpiOptions"
            optionLabel="label"
            optionValue="value"
            :inline="true"
            :disabled="isLegacyProfile"
            :disabledReason="$t('view.setting.barcodePrinter.dpiLockedHint')"
          />
          <small v-if="!isLegacyProfile" class="field-hint">{{ $t('view.setting.barcodePrinter.dpiHint') }}</small>
        </FormFieldGeneric>
        <FormFieldGeneric :label="$t('view.setting.barcodePrinter.copyDelayLabel')">
          <InputTextGeneric type="number" step="50" :min="0" v-model.number="form.copyDelayMs" :disabled="isLegacyProfile" />
          <small class="field-hint">{{ $t('view.setting.barcodePrinter.copyDelayHint') }}</small>
        </FormFieldGeneric>
      </div>

      <div class="form-row" v-if="!isLegacyProfile">
        <CheckboxGeneric
          :modelValue="form.rotate180"
          :label="$t('view.setting.barcodePrinter.rotate180Label')"
          @update:modelValue="onRotate180Change"
        />
        <small class="field-hint">{{ $t('view.setting.barcodePrinter.rotate180Hint') }}</small>
      </div>
    </SectionCardGeneric>

    <!-- ส่วน ข: สถานะ bridge -->
    <SectionCardGeneric
      class="mt-4"
      :title="$t('view.setting.barcodePrinter.statusSectionTitle')"
      :description="$t('view.setting.barcodePrinter.statusSectionDescription')"
      icon="bi-hdd-network"
      headerStyle="filled"
    >
      <div class="status-box" :class="`status-box--${statusVariant}`">
        <i class="bi" :class="statusIcon"></i>
        <div class="status-box-body">
          <div class="status-box-title">{{ statusTitle }}</div>

          <div v-if="bridgeCheck.profile === 'legacy'" class="status-box-detail">
            {{
              bridgeCheck.status === 'success'
                ? $t('view.setting.barcodePrinter.status.legacyReadyDetail')
                : $t('view.setting.barcodePrinter.status.legacyServiceErrorDetail')
            }}
          </div>

          <template v-else>
            <div v-if="bridgeCheck.status === 'success'" class="status-box-detail">
              {{ $t('view.setting.barcodePrinter.status.readyDetail', { count: bridgeCheck.printers.length }) }}
            </div>

            <div v-else-if="bridgeCheck.status === 'no-printer'" class="status-box-detail">
              {{ $t('view.setting.barcodePrinter.status.noPrinterDetail') }}
            </div>

            <ul v-else-if="isUnreachable" class="status-box-list">
              <li>{{ $t('common.printer.statusUnreachableStep1') }}</li>
              <li>
                {{ $t('common.printer.statusUnreachableStep2Prefix') }}
                <a :href="printerHealthUrl" target="_blank" rel="noopener">{{ printerHealthUrl }}</a>
                {{ $t('common.printer.statusUnreachableStep2Suffix') }}
              </li>
              <li>{{ $t('common.printer.statusUnreachableStep3') }}</li>
            </ul>
          </template>
        </div>
      </div>
    </SectionCardGeneric>

    <!-- ส่วน ค: พิมพ์ฉลากทดสอบ -->
    <SectionCardGeneric
      class="mt-4"
      :title="$t('view.setting.barcodePrinter.testSectionTitle')"
      :description="$t('view.setting.barcodePrinter.testSectionDescription')"
      icon="bi-upc-scan"
      headerStyle="filled"
    >
      <div class="form-row two-col">
        <FormFieldGeneric :label="$t('view.setting.barcodePrinter.test.stockNumberLabel')">
          <InputTextGeneric v-model.trim="testForm.stockNumber" />
        </FormFieldGeneric>
        <FormFieldGeneric :label="$t('view.setting.barcodePrinter.test.printCountLabel')">
          <InputTextGeneric type="number" :min="1" v-model.number="testForm.printCount" />
        </FormFieldGeneric>
      </div>
      <ButtonGeneric
        variant="green"
        icon="bi-printer"
        :label="$t('common.btn.print')"
        :disabled="isTestPrintDisabled"
        @click="onPrintTest"
      />
    </SectionCardGeneric>

    <!-- ส่วน ง: ปุ่มท้ายหน้า -->
    <div class="action-bar">
      <div></div>
      <div>
        <ButtonGeneric variant="main" icon="bi-save" :label="$t('common.btn.save')" @click="onSave" />
        <ButtonGeneric variant="outline" :label="$t('common.btn.reset')" class="ml-2" @click="onResetDefault" />
      </div>
    </div>
  </div>
</template>

<script>
// External dependencies
import { defineAsyncComponent } from 'vue'
import { zebraPrinterApi } from '@/stores/modules/api/printer/zebra-store.js'
import { PRINT_BRIDGE_BASE_URL, getPrinterList } from '@/services/api/printer-config-service.js'
import {
  getMaterialLabelPrinterName,
  setMaterialLabelPrinterName,
  getMaterialLabelPrintMode,
  setMaterialLabelPrintMode,
  MATERIAL_LABEL_MODES,
  getBarcodePrinterName,
  setBarcodePrinterName,
  getBarcodeDpi,
  setBarcodeDpi,
  getCopyDelayMs,
  setCopyDelayMs,
  getBarcodeProfile,
  setBarcodeProfile,
  getBarcodeRotate180,
  setBarcodeRotate180,
  DEFAULT_BARCODE_DPI,
  DEFAULT_COPY_DELAY_MS,
  PRINTER_PROFILES
} from '@/services/api/barcode-printer-config.js'
import { success, error } from '@/services/alert/sweetAlerts.js'

// Local components
import SectionCardGeneric from '@/components/generic/SectionCardGeneric.vue'
import FormFieldGeneric from '@/components/generic/FormFieldGeneric.vue'
import InputTextGeneric from '@/components/generic/InputTextGeneric.vue'
import ButtonGeneric from '@/components/generic/ButtonGeneric.vue'
import AutoCompleteGeneric from '@/components/prime-vue/AutoCompleteGeneric.vue'
import RadioGroupGeneric from '@/components/prime-vue/RadioGroupGeneric.vue'
import CheckboxGeneric from '@/components/prime-vue/CheckboxGeneric.vue'

const pageTitle = defineAsyncComponent(() => import('@/components/custom/page-title.vue'))

export default {
  name: 'BarcodePrinterSettingView',

  components: {
    pageTitle,
    SectionCardGeneric,
    FormFieldGeneric,
    InputTextGeneric,
    ButtonGeneric,
    AutoCompleteGeneric,
    RadioGroupGeneric,
    CheckboxGeneric
  },

  setup() {
    const zebraPrinter = zebraPrinterApi()
    return { zebraPrinter }
  },

  data() {
    return {
      form: {
        profile: getBarcodeProfile(),
        printerName: getBarcodePrinterName(),
        materialPrinterName: getMaterialLabelPrinterName(),
        materialMode: getMaterialLabelPrintMode(),
        dpi: getBarcodeDpi(),
        copyDelayMs: getCopyDelayMs(),
        rotate180: getBarcodeRotate180()
      },
      printerOptions: [],
      materialPrinterOptions: [],
      bridgeCheck: { status: 'no-printer', printerName: '', printers: [], detail: null },
      testForm: {
        stockNumber: 'TEST-0001',
        printCount: 1
      }
    }
  },

  computed: {
    profileOptions() {
      return [
        { value: PRINTER_PROFILES.LEGACY, label: this.$t('view.setting.barcodePrinter.profileLegacyLabel') },
        { value: PRINTER_PROFILES.GT800, label: this.$t('view.setting.barcodePrinter.profileGt800Label') }
      ]
    },

    materialModeOptions() {
      return [
        { value: MATERIAL_LABEL_MODES.QUEUE, label: this.$t('view.setting.barcodePrinter.materialModeQueue') },
        { value: MATERIAL_LABEL_MODES.LOCAL, label: this.$t('view.setting.barcodePrinter.materialModeLocal') }
      ]
    },

    isMaterialLocalMode() {
      return this.form.materialMode === MATERIAL_LABEL_MODES.LOCAL
    },

    isLegacyProfile() {
      return this.form.profile === PRINTER_PROFILES.LEGACY
    },

    dpiOptions() {
      return [
        { value: 203, label: this.$t('view.setting.barcodePrinter.dpiOption203') },
        { value: 300, label: this.$t('view.setting.barcodePrinter.dpiOption300') }
      ]
    },

    printerHealthUrl() {
      return `${PRINT_BRIDGE_BASE_URL}/health`
    },

    statusVariant() {
      if (this.bridgeCheck.profile === 'legacy') {
        return this.bridgeCheck.status === 'success' ? 'green' : 'red'
      }
      if (this.bridgeCheck.status === 'success') return 'green'
      if (['bridge-error', 'printer-offline', 'printer-paused', 'printer-error'].includes(this.bridgeCheck.status)) return 'red'
      return 'warning'
    },

    statusIcon() {
      switch (this.statusVariant) {
        case 'green':
          return 'bi-check-circle-fill'
        case 'red':
          return 'bi-x-circle-fill'
        default:
          return 'bi-exclamation-triangle-fill'
      }
    },

    bridgeErrorBucket() {
      return this.bridgeCheck.detail?.bridgeStatus || 'unreachable'
    },

    isUnreachable() {
      return this.bridgeCheck.status === 'bridge-error' && this.bridgeErrorBucket === 'unreachable'
    },

    statusTitle() {
      if (this.bridgeCheck.profile === 'legacy') {
        return this.bridgeCheck.status === 'success'
          ? this.$t('view.setting.barcodePrinter.status.readyTitle')
          : this.$t('common.printer.legacyServiceError')
      }

      switch (this.bridgeCheck.status) {
        case 'success':
          return this.$t('view.setting.barcodePrinter.status.readyTitle')
        case 'no-printer':
          return this.$t('common.printer.noPrinterSet')
        case 'printer-not-found':
          return this.$t('common.printer.savedNotFound', { name: this.bridgeCheck.printerName })
        case 'printer-offline':
          return this.$t('common.printer.statusOffline', { name: this.bridgeCheck.printerName })
        case 'printer-paused':
          return this.$t('common.printer.statusPaused', { name: this.bridgeCheck.printerName })
        case 'printer-error':
          return this.$t('common.printer.statusError', { name: this.bridgeCheck.printerName })
        case 'bridge-error':
          if (this.bridgeErrorBucket === 'blocked') return this.$t('common.printer.statusBlocked')
          if (this.bridgeErrorBucket === 'empty') return this.$t('common.printer.statusEmpty')
          return this.$t('common.printer.statusUnreachableTitle')
        default:
          return ''
      }
    },

    isTestPrintDisabled() {
      return this.bridgeCheck.status !== 'success'
    }
  },

  watch: {
    'form.profile'() {
      this.checkBridgeStatus()
    }
  },

  mounted() {
    this.checkBridgeStatus()
    this.loadMaterialPrinters()
  },

  methods: {
    async loadMaterialPrinters() {
      this.materialPrinterOptions = await getPrinterList()
    },

    onMaterialPrinterChange(value) {
      this.form.materialPrinterName = typeof value === 'object' && value !== null ? value.name : value
    },

    async checkBridgeStatus() {
      this.bridgeCheck = await this.zebraPrinter.fetchBarcodePrinterStatus(this.form.profile)
      this.printerOptions = this.bridgeCheck.printers || []
    },

    async loadPrinters() {
      await this.checkBridgeStatus()
    },

    onPrinterChange(value) {
      this.form.printerName = typeof value === 'object' && value !== null ? value.name : value
    },

    onClearPrinter() {
      this.form.printerName = ''
    },

    onRotate180Change(value) {
      this.form.rotate180 = value
    },

    async onSave() {
      setBarcodeProfile(this.form.profile)
      setBarcodePrinterName(this.form.printerName)
      setMaterialLabelPrinterName(this.form.materialPrinterName)
      setMaterialLabelPrintMode(this.form.materialMode)
      setBarcodeDpi(this.form.dpi)
      setCopyDelayMs(this.form.copyDelayMs)
      setBarcodeRotate180(this.form.rotate180)
      success(this.$t('view.setting.barcodePrinter.saveSuccess'))
      await this.checkBridgeStatus()
    },

    onResetDefault() {
      this.form = {
        profile: PRINTER_PROFILES.LEGACY,
        printerName: '',
        materialPrinterName: '',
        materialMode: MATERIAL_LABEL_MODES.QUEUE,
        dpi: DEFAULT_BARCODE_DPI,
        copyDelayMs: DEFAULT_COPY_DELAY_MS,
        rotate180: false
      }
      success(this.$t('view.setting.barcodePrinter.resetSuccess'))
    },

    buildTestFormValue() {
      return {
        stockNumber: this.testForm.stockNumber,
        madeIn: 'MADE IN THAILAND',
        gold: '3.50 g',
        size: '54',
        goldType: '18K',
        barcodeType: 'original',
        print: Math.max(1, Number(this.testForm.printCount) || 1)
      }
    },

    async onPrintTest() {
      const formValue = this.buildTestFormValue()
      const res = await this.zebraPrinter.fetchZebraPrint({ formValue, skipLoading: true })
      if (res?.status === 'success') {
        success(res.message || this.$t('view.setting.barcodePrinter.test.printSuccess'))
      } else {
        error(res?.message || this.$t('common.printer.printFailedTitle'), this.$t('common.printer.printFailedTitle'))
      }
    }
  }
}
</script>

<style lang="scss" scoped>
@import '@/assets/scss/mixin.scss';
@import '@/assets/scss/responsive-style/web';

.app-container {
  padding: var(--sp-lg);
}

.form-row {
  margin-bottom: var(--sp-lg);

  &.two-col {
    @include form-row-grid(2);
  }

  &:last-child {
    margin-bottom: 0;
  }
}

.field-hint {
  display: block;
  margin-top: var(--sp-xs);
  font-size: var(--fs-sm);
  color: var(--base-sub-color);
}

.printer-select-row {
  display: flex;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: var(--sp-sm);

  .printer-ac {
    flex: 1 1 200px;
    min-width: 200px;
  }
}

.status-box {
  display: flex;
  align-items: flex-start;
  gap: var(--sp-md);
  padding: var(--sp-md) var(--sp-lg);
  border-radius: var(--radius-md);
  border: 1px solid var(--color-border);
  background: var(--color-card-bg);

  > .bi {
    font-size: var(--fs-xl);
    line-height: 1;
    margin-top: 2px;
    flex-shrink: 0;
  }

  &--green {
    > .bi {
      color: var(--base-green);
    }

    .status-box-title {
      color: var(--base-green);
    }
  }

  &--warning {
    > .bi {
      color: var(--base-warning);
    }

    .status-box-title {
      color: var(--base-warning);
    }
  }

  &--red {
    > .bi {
      color: var(--base-red);
    }

    .status-box-title {
      color: var(--base-red);
    }
  }
}

.status-box-title {
  font-weight: 700;
  color: var(--base-font-color);
}

.status-box-detail {
  margin-top: var(--sp-xs);
  font-size: var(--fs-sm);
  color: var(--base-sub-color);
}

.status-box-list {
  margin: var(--sp-xs) 0 0;
  padding-left: var(--sp-lg);
  font-size: var(--fs-sm);
  color: var(--base-sub-color);

  a {
    color: var(--base-green);
  }
}

.action-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-top: 1px solid var(--color-border);
  padding-top: var(--sp-lg);
  margin-top: var(--sp-lg);
}
</style>
