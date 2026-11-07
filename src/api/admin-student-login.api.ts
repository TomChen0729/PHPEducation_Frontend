import { api } from '../boot/axios';

import type {
  StudentLoginSettingResponse,
  UpdateStudentLoginSettingRequest,
} from '../types/student-login-setting';

export const adminStudentLoginApi = {
  getSetting() {
    return api.get<StudentLoginSettingResponse>('/student-login');
  },

  updateSetting(data: UpdateStudentLoginSettingRequest) {
    return api.put<StudentLoginSettingResponse>('/student-login', data);
  },
};
