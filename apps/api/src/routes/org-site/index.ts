import { Hono } from '@api/utils/hono';

import { publicApplicationRouter } from './applications';
import { orgSiteOgRouter } from './og';
import { publicCourseRouter } from './public-course';

export const orgSiteRouter = new Hono()
  .route('/course', publicCourseRouter)
  .route('/og', orgSiteOgRouter)
  .route('/applications', publicApplicationRouter);

export * from './public-course';
export * from './lesson-markdown';
export * from './og';
export * from './applications';
