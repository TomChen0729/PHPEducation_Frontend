<template>
  <q-layout view="hHh lpR fFf">
    <q-page-container>
      <q-page class="login-page flex flex-center">
        <q-card class="reset-password-card q-pa-lg">
          <template v-if="resetCompleted">
            <q-card-section class="text-center">
              <q-icon name="check_circle" color="positive" size="64px" />

              <div class="text-h5 text-weight-bold q-mt-md">密碼重設完成</div>

              <div class="text-body2 text-grey-7 q-mt-sm">
                原密碼已失效，請使用剛設定的新密碼重新登入。
              </div>
            </q-card-section>

            <q-card-section>
              <q-btn
                unelevated
                color="blue-grey-7"
                class="full-width"
                size="lg"
                label="前往登入"
                @click="goToLogin"
              />
            </q-card-section>
          </template>

          <template v-else>
            <q-card-section class="text-center">
              <div class="text-h4 text-weight-bold">忘記／重設密碼</div>

              <div class="text-body2 text-grey-7 q-mt-xs">
                先寄送驗證碼到信箱，再於下方輸入驗證碼與新密碼
              </div>
            </q-card-section>

            <q-card-section>
              <q-banner rounded class="reset-password-card__expiry-banner">
                <template #avatar>
                  <q-icon name="schedule" color="orange-9" />
                </template>

                <div class="text-weight-medium">驗證碼自寄出起 15 分鐘內有效</div>
                <div class="text-body2 q-mt-xs">
                  驗證碼只能使用一次。若已超過 15 分鐘、已使用過，或再次申請，請重新寄送驗證碼。
                </div>
              </q-banner>
            </q-card-section>

            <q-card-section>
              <q-form ref="formRef" class="q-gutter-y-md" @submit="handleResetPassword">
                <div>
                  <div class="text-subtitle2 text-weight-medium q-mb-sm">身分</div>

                  <q-btn-toggle
                    v-model="resetType"
                    spread
                    no-caps
                    unelevated
                    toggle-color="blue-grey-7"
                    color="grey-2"
                    text-color="blue-grey-8"
                    :options="resetTypeOptions"
                    :disable="busy"
                    @update:model-value="handleRoleChange"
                  />
                </div>

                <div class="reset-password-card__account-row">
                  <q-input
                    v-model="account"
                    class="col"
                    outlined
                    :label="resetType === 'student' ? '學生學號或綁定信箱' : '教師帳號'"
                    lazy-rules="ondemand"
                    :disable="busy"
                    :error="!!resetPasswordFieldErrors.account || !!forgotPasswordErrorMessage"
                    :error-message="
                      resetPasswordFieldErrors.account || forgotPasswordErrorMessage
                    "
                    :rules="[
                      (value) =>
                        !!String(value ?? '').trim() ||
                        (resetType === 'student' ? '請輸入學號或綁定信箱' : '請輸入教師帳號'),
                    ]"
                    @update:model-value="clearAccountErrors"
                  >
                    <template #prepend>
                      <q-icon :name="resetType === 'student' ? 'school' : 'person'" />
                    </template>
                  </q-input>

                  <q-btn
                    unelevated
                    no-caps
                    color="blue-grey-7"
                    icon="mail"
                    label="寄送驗證碼"
                    class="reset-password-card__send-otp"
                    :loading="forgotPasswordLoading"
                    :disable="busy"
                    @click="handleSendOtp"
                  />
                </div>

                <div class="text-caption text-grey-7">
                  <template v-if="resetType === 'student'">
                    可輸入學號（例如：1411131000，不需要加 s）或帳號綁定的信箱。
                  </template>
                  <template v-else>請輸入教師登入時使用的帳號。</template>
                  若信箱已有驗證碼，可直接填寫下方欄位。
                </div>

                <q-input
                  v-model="otp"
                  outlined
                  label="信箱驗證碼（6 碼）"
                  inputmode="numeric"
                  maxlength="6"
                  autocomplete="one-time-code"
                  lazy-rules="ondemand"
                  :disable="busy"
                  :error="!!resetPasswordFieldErrors.otp"
                  :error-message="resetPasswordFieldErrors.otp"
                  :rules="[
                    (value) => !!String(value ?? '').trim() || '請輸入驗證碼',
                    (value) => /^\d{6}$/.test(String(value ?? '').trim()) || '驗證碼須為 6 位數字',
                  ]"
                  @update:model-value="onOtpInput"
                >
                  <template #prepend>
                    <q-icon name="pin" />
                  </template>
                </q-input>

                <q-input
                  v-model="newPassword"
                  outlined
                  label="新密碼"
                  :type="showNewPassword ? 'text' : 'password'"
                  autocomplete="new-password"
                  lazy-rules="ondemand"
                  :disable="busy"
                  :error="!!resetPasswordFieldErrors.new_password"
                  :error-message="resetPasswordFieldErrors.new_password"
                  :rules="[
                    (value) => !!String(value ?? '') || '請輸入新密碼',
                    (value) => String(value ?? '').length >= 6 || '新密碼至少 6 碼',
                  ]"
                  @update:model-value="clearResetPasswordError('new_password')"
                >
                  <template #prepend>
                    <q-icon name="lock" />
                  </template>

                  <template #append>
                    <q-icon
                      :name="showNewPassword ? 'visibility_off' : 'visibility'"
                      class="cursor-pointer"
                      @click="showNewPassword = !showNewPassword"
                    />
                  </template>
                </q-input>

                <q-input
                  v-model="newPasswordConfirmation"
                  outlined
                  label="再次輸入新密碼"
                  :type="showConfirmation ? 'text' : 'password'"
                  autocomplete="new-password"
                  lazy-rules="ondemand"
                  :disable="busy"
                  :error="!!resetPasswordFieldErrors.new_password_confirmation"
                  :error-message="resetPasswordFieldErrors.new_password_confirmation"
                  :rules="[
                    (value) => !!String(value ?? '') || '請再次輸入新密碼',
                    (value) => value === newPassword || '兩次輸入的新密碼不一致',
                  ]"
                  @update:model-value="clearResetPasswordError('new_password_confirmation')"
                >
                  <template #prepend>
                    <q-icon name="lock_reset" />
                  </template>

                  <template #append>
                    <q-icon
                      :name="showConfirmation ? 'visibility_off' : 'visibility'"
                      class="cursor-pointer"
                      @click="showConfirmation = !showConfirmation"
                    />
                  </template>
                </q-input>

                <q-banner
                  v-if="resetPasswordErrorMessage"
                  rounded
                  class="bg-red-1 text-negative"
                >
                  <template #avatar>
                    <q-icon name="error_outline" color="negative" />
                  </template>

                  {{ resetPasswordErrorMessage }}
                </q-banner>

                <div class="reset-password-card__actions">
                  <q-btn
                    flat
                    no-caps
                    label="回登入頁"
                    :disable="busy"
                    @click="goToLogin"
                  />

                  <q-btn
                    type="submit"
                    unelevated
                    no-caps
                    color="blue-grey-7"
                    icon="lock_reset"
                    label="設定新密碼"
                    :loading="resetPasswordLoading"
                    :disable="forgotPasswordLoading"
                  />
                </div>
              </q-form>
            </q-card-section>
          </template>
        </q-card>
      </q-page>
    </q-page-container>
  </q-layout>
</template>

<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
import { useRouter } from 'vue-router';

import { useAuth } from '../composables/useAuth';

import type { ForgotPasswordRole } from '../types/auth';
import type { QForm } from 'quasar';

const router = useRouter();
const route = router.currentRoute.value;

const formRef = ref<QForm | null>(null);

const initialType =
  route.query.type === 'teacher' || route.query.type === 'student'
    ? route.query.type
    : 'student';

const initialAccount = typeof route.query.account === 'string' ? route.query.account : '';

const resetType = ref<ForgotPasswordRole>(initialType);
const account = ref(initialAccount);
const otp = ref('');
const newPassword = ref('');
const newPasswordConfirmation = ref('');

const showNewPassword = ref(false);
const showConfirmation = ref(false);
const resetCompleted = ref(false);

const resetTypeOptions: Array<{ label: string; value: ForgotPasswordRole }> = [
  { label: '學生', value: 'student' },
  { label: '教師', value: 'teacher' },
];

const {
  forgotPassword,
  forgotPasswordLoading,
  forgotPasswordErrorMessage,
  clearForgotPasswordError,
  resetPassword,
  resetPasswordLoading,
  resetPasswordErrorMessage,
  resetPasswordFieldErrors,
  clearResetPasswordError,
} = useAuth();

const busy = computed(() => forgotPasswordLoading.value || resetPasswordLoading.value);

function clearAccountErrors() {
  clearForgotPasswordError();
  clearResetPasswordError('account');
}

async function handleRoleChange() {
  clearAccountErrors();
  await nextTick();
  formRef.value?.resetValidation();
}

function onOtpInput(value: string | number | null) {
  otp.value = String(value ?? '')
    .replace(/\D/g, '')
    .slice(0, 6);
  clearResetPasswordError('otp');
}

async function handleSendOtp() {
  clearForgotPasswordError();
  clearResetPasswordError();

  const trimmed = account.value.trim();

  if (!trimmed) {
    await formRef.value?.validate();
    return;
  }

  await forgotPassword(resetType.value, trimmed);
}

async function handleResetPassword() {
  const valid = await formRef.value?.validate();

  if (valid === false) {
    return;
  }

  const success = await resetPassword({
    type: resetType.value,
    account: account.value.trim(),
    otp: otp.value.trim(),
    new_password: newPassword.value,
    new_password_confirmation: newPasswordConfirmation.value,
  });

  if (success) {
    resetCompleted.value = true;
    otp.value = '';
    newPassword.value = '';
    newPasswordConfirmation.value = '';
  }
}

async function goToLogin() {
  clearForgotPasswordError();
  clearResetPasswordError();

  await router.replace('/login');
}
</script>
