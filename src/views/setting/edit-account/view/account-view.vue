<template>
  <div class="app-container">
    <div class="account-card view-container">
      <form @submit.prevent="onSubmit">
        <!-- Header with Status -->
        <div class="card-header">
          <div class="page-title">
            <span class="icon-container">
              <i class="bi bi-person-lines-fill"></i>
            </span>
            <h2>{{ `เเก้ไขข้อมูลบัญชี : ${data.username}` }}</h2>
          </div>
          <div class="status-badge" :class="getStatusSeverity(data)">
            <i :class="getStatusIcon(data)"></i>
            {{ getStatusName(data) }}
          </div>
        </div>

        <!-- Account Information -->
        <div class="account-info-section">
          <div class="profile-header">
            <div class="avatar-container">
              <div class="avatar">
                <img
                  v-if="originalProfileImage"
                  :src="originalProfileImage"
                  alt="Profile"
                  class="avatar-image"
                />
                <i v-else class="bi bi-person-circle"></i>
              </div>
            </div>

            <!-- info -->
            <div class="user-info">
              <h3 class="fullname">{{ data.firstName }} {{ data.lastName }}</h3>
              <span class="username">@{{ data.username }}</span>
            </div>
          </div>

          <!-- name -->
          <div class="details-grid mt-2">
            <div class="detail-item">
              <div class="detail-label"><i class="bi bi-person"></i> ชื่อ</div>
              <div class="detail-value">{{ data.firstName }}</div>
            </div>

            <div class="detail-item">
              <div class="detail-label"><i class="bi bi-person-vcard"></i> นามสกุล</div>
              <div class="detail-value">{{ data.lastName }}</div>
            </div>
          </div>
        </div>

        <!-- Dates Section -->
        <div class="dates-section">
          <div class="date-card">
            <div class="date-label">
              <i class="bi bi-calendar-plus"></i>
              วันที่ลงทะเบียน
            </div>
            <div class="date-value">
              {{ formatDateTime(data.createdDate) }}
            </div>
          </div>

          <div class="date-card">
            <div class="date-label">
              <i class="bi bi-calendar-check"></i>
              วันที่เข้าสู่ระบบล่าสุด
            </div>
            <div class="date-value">
              {{ formatDateTime(data.lastLogin) }}
            </div>
          </div>
        </div>

        <div class="p-4">
          <BaseDataTable
            :items="roles"
            :totalRecords="roles.length"
            :columns="columns"
            :paginator="false"
          >
            <template #nameTemplate="{ data }">
              <div class="custom-col-role">
                <button
                  class="btn btn-sm btn-red mr-2"
                  type="button"
                  :disabled="isLocked"
                  @click="removeRole(data)"
                >
                  <span class="bi bi-trash"></span>
                </button>
                <DropdownGeneric
                  :modelValue="data.id"
                  :options="roleOptions(data)"
                  :disabled="isLocked"
                  optionLabel="name"
                  optionValue="id"
                  @update:modelValue="data.id = $event"
                />
              </div>
            </template>
            <template #descriptionTemplate="{ data }">
              <div>
                <span>{{ data.description }}</span>
              </div>
            </template>

            <template #footer>
              <div class="d-flex justify-content-start">
                <button class="btn btn-sm btn-main" type="button" :disabled="isLocked" @click="addRole">
                  <span class="bi bi-plus"></span>
                </button>
              </div>
            </template>
          </BaseDataTable>
          <p v-if="isLocked" id="account-locked-reason" class="account-locked-reason">
            {{ lockedReason }}
          </p>
        </div>

        <!-- action -->
        <div class="submit-container mr-4">
          <ResetPasswordAction
            v-if="data.canResetPassword === true"
            class="mr-auto ml-4"
            :userId="data.id"
            :username="data.username"
          />
          <button
            :class="['btn btn-sm', shouldShowRegister ? 'btn-outline-main' : 'btn-red']"
            type="button"
            @click="onCancel"
            :disabled="shouldShowRegister || isLocked"
            :aria-describedby="isLocked ? 'account-locked-reason' : null"
          >
            <span class="bi bi-x mr-2"></span>
            <span>{{ $t('setting.account.cancelAccount') }}</span>
          </button>
          <button
            class="btn btn-sm ml-2 btn-main"
            type="submit"
            :disabled="isLocked"
            :aria-describedby="isLocked ? 'account-locked-reason' : null"
          >
            <span class="bi bi-check mr-2"></span>
            <span>{{ shouldShowRegister ? $t('setting.account.register') : $t('setting.account.editAccount') }}</span>
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script>
import BaseDataTable from '@/components/prime-vue/DataTableWithPaging.vue'
import DropdownGeneric from '@/components/prime-vue/DropdownGeneric.vue'
import ResetPasswordAction from '../components/reset-password-action.vue'

import { useUserApiStore } from '@/stores/modules/api/user/user-store.js'
import { useAuthStore } from '@/stores/modules/authen/authen-store.js'
import { formatDate, formatDateTime } from '@/services/utils/dayjs.js'
import { confirmSubmit, success } from '@/services/alert/sweetAlerts.js'

export default {
  components: {
    BaseDataTable,
    DropdownGeneric,
    ResetPasswordAction
  },

  setup() {
    const userStore = useUserApiStore()
    const authStore = useAuthStore()
    return { userStore, authStore }
  },

  watch: {
    roles: {
      deep: true,
      handler(newRoles) {
        newRoles.forEach((role) => {
          const selectedRole = this.masterRoles.find((master) => master.id === role.id)
          if (selectedRole) {
            role.description = selectedRole.description
          }
        })
      }
    }
  },

  computed: {
    shouldShowRegister() {
      return this.data.isNew || !this.data.isActive
    },
    // API รุ่นเก่าไม่มี field นี้ = แก้ได้ตามเดิม
    isLocked() {
      return this.data.canManageAccount === false
    },
    // API ล็อกบัญชีตัวเองเสมอ (รวม Dev) จึงต้องบอกเหตุผลคนละแบบ
    lockedReason() {
      const isSelf = this.data.id != null && String(this.data.id) === String(this.authStore.user?.id)
      return this.$t(`setting.account.${isSelf ? 'selfLockedReason' : 'lockedReason'}`)
    }
  },

  data() {
    return {
      data: {},
      roles: [],
      masterRoles: [],

      originalProfileImage: null,

      columns: [
        {
          field: 'name',
          header: 'ตำเเหน่ง',
          sortable: false,
          width: '310px'
        },
        {
          field: 'description',
          header: 'รายละเอียด',
          sortable: false,
          minWidth: '50px'
        }
      ]
    }
  },

  methods: {
    // ---- APIs
    async fetchData(id) {
      const res = await this.userStore.fetchGetAccount({
        id: id
      })

      if (res) {
        this.data = { ...res }

        // init roles
        if (res.roles && res.roles.length > 0) {
          this.roles = res.roles.map((item) => {
            return {
              id: item.id,
              name: item.name,
              description: item.description
            }
          })
          //this.roles = [...res.roles]
        }

        if (res.image) {
          this.originalProfileImage = res.image
        }

        //init masterRoles by remove old rolse
        if (res.masterRoles && res.masterRoles.length > 0) {
          // this.masterRoles = res.masterRoles
          //   .filter((master) => !(res.roles || []).some((role) => role.rols === master.rols))
          //   .map(({ rols, description }) => ({ rols, description }))

          this.masterRoles = [...res.masterRoles]
        }
      }
    },

    // ---handle Page---
    getStatusSeverity(item) {
      if (item.isActive) {
        return 'box-status-success'
      }
      if (item.isNew) {
        return 'box-status-process'
      }
      return 'box-status-disable'
    },
    getStatusName(item) {
      if (item.isActive) {
        return 'ใช้งาน'
      }
      if (item.isNew) {
        return 'รออนุมัติ'
      }
      return 'ไม่ใช้งาน'
    },
    getStatusIcon(item) {
      if (!item) return 'bi bi-question-circle'
      if (item.isActive) {
        return 'bi bi-check-circle'
      }
      if (item.isNew) {
        return 'bi bi-hourglass-split'
      }
      return 'bi bi-dash-circle'
    },

    formatDateTime(date) {
      return date ? formatDateTime(date) : ''
    },
    formatDate(date) {
      return formatDate(date)
    },

    // เลือกได้เฉพาะตำแหน่งที่มอบได้ แต่ตำแหน่งที่ถืออยู่ต้องยังแสดงชื่อ
    roleOptions(role) {
      const options = this.masterRoles.filter((master) => master.canAssign !== false || master.id === role.id)
      if (role.id === null || options.some((option) => option.id === role.id)) return options
      return [...options, { id: role.id, name: role.name }]
    },

    addRole() {
      this.roles.push({
        id: null,
        name: null,
        description: null
      })
    },
    removeRole(role) {
      const index = this.roles.findIndex((r) => r === role)
      if (index > -1) {
        this.roles.splice(index, 1)
      }
    },
    async onSubmit() {
      if (this.isLocked) return
      const title = this.data.isNew ? this.$t('setting.account.register') : this.$t('setting.account.editAccount')
      confirmSubmit(`${this.data.username}`, title, async () => {
        const validRoles = this.roles
          .filter((role) => role.id !== null)
          .reduce((unique, role) => {
            if (!unique.some((r) => r.id === role.id)) {
              unique.push(role)
            }
            return unique
          }, [])

        const form = {
          ...this.data,
          roles: validRoles
        }
        const res = await this.userStore.fetchActiveAccount({ form })

        if (res) {
          success('', '')
          this.$router.go(-1)
        }
      })
    },
    async onCancel() {
      if (this.isLocked) return
      confirmSubmit(`${this.data.username}`, this.$t('setting.account.cancelAccount'), async () => {
        const form = {
          ...this.data,
          roles: []
        }
        const res = await this.userStore.fetchInactiveAccount({ form })

        if (res) {
          success('', '')
          this.$router.go(-1)
        }
      })
    }
  },

  created() {
    this.$nextTick(() => {
      this.fetchData(this.$route.params.id)
    })
  }
}
</script>

<style lang="scss" scoped>
@import '@/assets/scss/custom-style/standard-form.scss';

.app-container {
  padding: 20px;
  display: flex;
  justify-content: center;
}

.account-card {
  width: 100%;
  max-width: 900px;
  background: var(--color-card-bg);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-md);
  overflow: hidden;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 24px;
  background: linear-gradient(to right, var(--base-font-color), var(--base-font-sub-color));
  color: white;

  .page-title {
    display: flex;
    align-items: center;
    gap: 12px;

    .icon-container {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.2);

      i {
        font-size: 20px;
      }
    }

    h2 {
      margin: 0;
      font-size: 22px;
      font-weight: 600;
    }
  }
}

.status-badge {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 15px;
  border-radius: 20px;
  font-size: 14px;
  font-weight: 500;

  i {
    font-size: 16px;
  }

  &.status-success {
    background-color: var(--base-green);
  }

  &.status-process {
    color: rgba(2, 2, 2, 0.753);
    background-color: var(--base-warning);
  }

  &.status-disable {
    color: var(--base-red);
  }
}

.account-info-section {
  padding: 24px;

  .profile-header {
    display: flex;
    align-items: center;
    gap: 20px;
    margin-bottom: 24px;

    .avatar-container {
      display: flex;
      justify-content: center;
      align-items: center;
      position: relative;

      .avatar {
        width: 100px;
        height: 100px;
        border-radius: 50%;
        background-color: var(--base-sub-color);
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        position: relative;
        overflow: hidden;
        //cursor: pointer;
        box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
        border: 3px solid #fff;

        i {
          font-size: 42px;
        }

        .avatar-image {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .avatar-overlay {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background-color: rgba(0, 0, 0, 0.5);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          opacity: 0;
          transition: opacity 0.3s;
          color: white;

          i {
            font-size: 24px;
            margin-bottom: 4px;
          }

          span {
            font-size: 12px;
            font-weight: 500;
          }
        }

        &:hover .avatar-overlay {
          opacity: 1;
        }
      }

      .avatar-options {
        position: absolute;
        top: 110%;
        left: 50%;
        transform: translateX(-50%);
        background-color: white;
        border-radius: 8px;
        box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
        padding: 8px 0;
        z-index: 10;
        width: 150px;

        .option,
        .option-cancel {
          display: flex;
          align-items: center;
          padding: 8px 16px;
          cursor: pointer;

          i {
            margin-right: 8px;
            font-size: 14px;
          }

          span {
            font-size: 14px;
          }

          &:hover {
            background-color: #f5f5f5;
          }
        }

        .option-cancel {
          border-top: 1px solid #eee;
          margin-top: 6px;
          padding-top: 8px;
          color: #777;
        }
      }

      .file-input {
        display: none;
      }
    }

    .user-info {
      h3 {
        margin: 0 0 5px 0;
        font-size: 22px;
        font-weight: 500;
        color: #333;
      }
      .fullname {
        color: var(--base-font-color);
      }

      .username {
        color: #6c757d;
        font-size: 15px;
      }
    }
  }
}
.details-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 10px;

  .detail-item {
    background-color: var(--base-color);
    border-radius: 8px;
    padding: 16px;
    transition:
      transform 0.2s,
      box-shadow 0.2s;

    &:hover {
      box-shadow: 0 4px 10px rgba(0, 0, 0, 0.05);
    }

    .detail-label {
      color: #6c757d;
      font-size: 14px;
      margin-bottom: 8px;
      display: flex;
      align-items: center;
      gap: 8px;

      i {
        color: var(--base-font-color);
      }
    }

    .detail-value {
      font-size: 16px;
      font-weight: 500;
      color: #212529;
    }
  }
}

.dates-section {
  padding: 0 24px 24px;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 20px;

  .date-card {
    background-color: #f8f9fa;
    border-radius: 8px;
    padding: 16px;
    border-left: 4px solid var(--base-font-color);

    .date-label {
      color: #6c757d;
      font-size: 14px;
      margin-bottom: 8px;
      display: flex;
      align-items: center;
      gap: 8px;

      i {
        color: var(--base-font-color);
      }
    }

    .date-value {
      font-size: 16px;
      font-weight: 500;
      color: #212529;
    }
  }
}

.roles-section {
  padding: var(--sp-2xl);

  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);

  box-shadow: var(--shadow-sm);
  background-color: #f7f7f7;
  overflow: auto;

  .section-title {
    font-size: 18px;
    margin-bottom: 16px;
    display: flex;
    align-items: center;
    gap: 10px;
    color: var(--base-font-color);

    i {
      font-size: 20px;
    }
  }
}

.custom-submit-container {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 20px 24px;
  background-color: #f8f9fa;
}

.btn-action {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.custom-data-table {
  :deep(.p-datatable-wrapper) {
    border-radius: var(--radius-md);
    overflow: hidden;
    box-shadow: var(--shadow-sm);
  }

  :deep(.p-datatable-header) {
    background-color: #f8f9fa;
    border: none;
  }

  :deep(.p-datatable-thead > tr > th) {
    background-color: #f8f9fa;
    color: var(--base-font-color);
    font-weight: 600;
    padding: 14px 16px;
  }

  :deep(.p-datatable-tbody > tr > td) {
    padding: 14px 16px;
    border-bottom: 1px solid #f0f0f0;
  }

  :deep(.p-datatable-tbody > tr:last-child > td) {
    border-bottom: none;
  }
}

.account-locked-reason {
  margin: var(--sp-sm) 0 0;
  font-size: var(--fs-base);
  color: var(--base-sub-color);
}

.custom-col-role {
  width: 250px;
}
</style>
