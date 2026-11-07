export interface StudentLoginSettingResponse {
  student_login_enabled: boolean;
  message?: string;
}

export interface UpdateStudentLoginSettingRequest {
  enabled: boolean;
}
