import { api } from '../boot/axios';

import type {
  StudentLearningProgressResponse,
} from '../types/student-learning';

export const studentLearningApi = {
  getProgress(courseId: number) {
    return api.get<StudentLearningProgressResponse>(
      `/student/courses/${courseId}/learning-progress`,
    );
  },
};
