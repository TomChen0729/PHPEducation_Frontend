import { computed, ref } from 'vue';

import axios from 'axios';

import { adminStudentLoginApi } from '../api/admin-student-login.api';

export function useStudentLoginSetting() {
  const enabled = ref<boolean | null>(null);
  const loading = ref(false);
  const updating = ref(false);
  const errorMessage = ref('');

  const loaded = computed(() => enabled.value !== null);

  async function loadSetting(): Promise<boolean> {
    loading.value = true;
    errorMessage.value = '';

    try {
      const response = await adminStudentLoginApi.getSetting();
      enabled.value = response.data.student_login_enabled;
      return true;
    } catch (error: unknown) {
      errorMessage.value = getApiErrorMessage(error, '取得學生登入設定失敗');
      return false;
    } finally {
      loading.value = false;
    }
  }

  async function updateSetting(nextEnabled: boolean): Promise<string | null> {
    updating.value = true;
    errorMessage.value = '';

    try {
      const response = await adminStudentLoginApi.updateSetting({
        enabled: nextEnabled,
      });

      enabled.value = response.data.student_login_enabled;
      return response.data.message ?? (nextEnabled ? '已開放學生登入' : '已關閉學生登入');
    } catch (error: unknown) {
      errorMessage.value = getApiErrorMessage(error, '更新學生登入設定失敗');
      return null;
    } finally {
      updating.value = false;
    }
  }

  function clearErrorMessage() {
    errorMessage.value = '';
  }

  return {
    enabled,
    loaded,
    loading,
    updating,
    errorMessage,
    loadSetting,
    updateSetting,
    clearErrorMessage,
  };
}

function getApiErrorMessage(error: unknown, fallback: string): string {
  if (!axios.isAxiosError(error)) {
    return fallback;
  }

  const data = error.response?.data as
    | {
        message?: string;
        errors?: Record<string, string[] | string>;
      }
    | undefined;

  if (data?.message) {
    return data.message;
  }

  if (data?.errors) {
    const first = Object.values(data.errors)[0];

    if (Array.isArray(first) && first[0]) {
      return first[0];
    }

    if (typeof first === 'string') {
      return first;
    }
  }

  return fallback;
}
