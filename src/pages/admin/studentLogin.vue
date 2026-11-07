<template>
  <q-page class="student-login-setting-page">
    <q-btn
      flat
      no-caps
      color="deep-purple"
      icon="arrow_back"
      label="返回資料總覽"
      to="/admin"
      class="student-login-setting-page__back"
    />

    <header class="student-login-setting-page__header">
      <h3 class="student-login-setting-page__title">登入權限</h3>
    </header>

    <StudentLoginControlCard />
  </q-page>
</template>

<script setup lang="ts">
import StudentLoginControlCard from '../../components/admin/user-management/StudentLoginControlCard.vue';

definePage({
  meta: {
    requiresAuth: true,
    roles: ['admin'],
  },
});
</script>
