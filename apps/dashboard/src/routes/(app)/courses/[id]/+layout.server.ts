import type { GetCourseSuccess } from '$features/course/utils/types';
import { classroomio, getApiHeaders } from '$lib/utils/services/api';
import { classifyCourseLoadFailure } from '$lib/utils/services/api/load-failure';
import { safeServerApi } from '$lib/utils/services/api/server';
import { error } from '@sveltejs/kit';
import { resolveOrgTheme } from '$lib/utils/functions/org-theme';

export const load = async ({ params, cookies, locals }) => {
  const courseId = params.id || '';
  if (!courseId) {
    throw error(404, 'Course not found');
  }

  const result = await safeServerApi<GetCourseSuccess>(() =>
    classroomio.course[':courseId'].$get(
      {
        param: { courseId },
        query: {}
      },
      getApiHeaders(cookies)
    )
  );

  if (!result.ok) {
    const loadFailure = classifyCourseLoadFailure(result.status);
    if (loadFailure) {
      return {
        courseId,
        course: null,
        loadFailure
      };
    }

    if (result.status === 403 || result.status === 404) {
      throw error(404, 'Course not found');
    }

    throw error(500, result.message);
  }

  const course = result.body.data;
  const courseOrg =
    course && typeof course === 'object' && 'org' in course
      ? (course.org as { siteName?: string | null; theme?: string | null } | null)
      : null;
  if (courseOrg) {
    locals.orgTheme = resolveOrgTheme(courseOrg.siteName, courseOrg.theme);
  }

  return {
    courseId,
    course,
    loadFailure: null
  };
};
