import cors from 'cors';
import express from 'express';
import { errorHandler } from './middleware/errorHandler';
import activityRoutes from './routes/activity';
import authRoutes from './routes/auth';
import commentRoutes from './routes/comments';
import taskRoutes from './routes/tasks';
import templateRoutes from './routes/templates';
import userRoutes from './routes/users';

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.use('/api/auth', authRoutes);
  app.use('/api/tasks', taskRoutes);
  app.use('/api/comments', commentRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/activity', activityRoutes);
  app.use('/api/templates', templateRoutes);

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use(errorHandler);

  return app;
}
