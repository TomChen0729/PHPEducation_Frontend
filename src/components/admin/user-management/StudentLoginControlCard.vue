<template>
  <q-card flat bordered class="student-login-control-card">
    <q-card-section>
      <div class="student-login-control-card__title">學生登入權限</div>
      <div class="student-login-control-card__description">
        控制學生目前是否可以登入 PHPEducation；教師與管理員不受影響。
      </div>

      <q-banner
        v-if="errorMessage"
        rounded
        class="bg-red-1 text-negative student-login-control-card__error"
      >
        <template #avatar>
          <q-icon name="error_outline" color="negative" />
        </template>
        {{ errorMessage }}
      </q-banner>

      <div v-if="loading && !loaded" class="student-login-control-card__loading">
        <q-spinner color="deep-purple" size="24px" />
        <span>讀取設定中...</span>
      </div>

      <div v-else class="student-login-control-card__switch-row">
        <div>
          <div class="student-login-control-card__switch-title">
            {{ selectedEnabled ? '開放學生登入' : '關閉學生登入' }}
          </div>
          <div class="student-login-control-card__switch-description">
            {{ selectedEnabled ? '學生目前可以正常登入系統。' : '學生目前無法登入系統。' }}
          </div>
        </div>

        <div class="student-login-control-card__toggle-wrap">
          <q-spinner v-if="updating" color="deep-purple" size="20px" />
          <q-toggle
            v-model="selectedEnabled"
            color="deep-purple"
            keep-color
            :disable="updating"
            size="52px"
            @update:model-value="handleChange"
          />
        </div>
      </div>
    </q-card-section>
  </q-card>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';

import { Notify } from 'quasar';

import { useStudentLoginSetting } from '../../../composables/useStudentLoginSetting';

const { enabled, loaded, loading, updating, errorMessage, loadSetting, updateSetting } =
  useStudentLoginSetting();

const selectedEnabled = ref(false);

watch(
  enabled,
  (value) => {
    if (value !== null) {
      selectedEnabled.value = value;
    }
  },
  { immediate: true },
);

onMounted(async () => {
  await loadSetting();
});

async function handleChange(value: boolean) {
  if (value === enabled.value || updating.value) {
    return;
  }

  const previousValue = enabled.value ?? !value;
  const message = await updateSetting(value);

  if (!message) {
    selectedEnabled.value = previousValue;
    return;
  }

  Notify.create({
    type: value ? 'positive' : 'warning',
    message,
    position: 'top',
    timeout: 2200,
  });
}
</script>
