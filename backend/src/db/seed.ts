import { TaskPriority, TaskStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma';

async function main() {
  // Create users
  const hashedPassword = await bcrypt.hash('password123', 10);
  
  const user1 = await prisma.user.upsert({
    where: { id: 'user1' },
    update: {},
    create: {
      id: 'user1',
      email: 'john@example.com',
      username: 'johndoe',
      password: hashedPassword,
      name: 'John Doe',
    },
  });

  const user2 = await prisma.user.upsert({
    where: { id: 'user2' },
    update: {},
    create: {
      id: 'user2',
      email: 'jane@example.com',
      username: 'janedoe',
      password: hashedPassword,
      name: 'Jane Doe',
    },
  });

  const user3 = await prisma.user.upsert({
    where: { id: 'user3' },
    update: {},
    create: {
      id: 'user3',
      email: 'bob@example.com',
      username: 'bobsmith',
      password: hashedPassword,
      name: 'Bob Smith',
    },
  });

  // Create tags
  const tag1 = await prisma.tag.create({
    data: {
      name: 'Frontend',
      color: '#3B82F6',
    },
  });

  const tag2 = await prisma.tag.create({
    data: {
      name: 'Backend',
      color: '#10B981',
    },
  });

  const tag3 = await prisma.tag.create({
    data: {
      name: 'Urgent',
      color: '#EF4444',
    },
  });

  const tag4 = await prisma.tag.create({
    data: {
      name: 'Bug',
      color: '#F59E0B',
    },
  });

  // Create tasks
  const task1 = await prisma.task.create({
    data: {
      title: 'Implement user authentication',
      description: 'Add login and registration functionality',
      status: TaskStatus.IN_PROGRESS,
      priority: TaskPriority.HIGH,
      userId: user1.id,
      tags: {
        create: [
          { tagId: tag2.id },
          { tagId: tag3.id },
        ],
      },
    },
  });

  const task2 = await prisma.task.create({
    data: {
      title: 'Design dashboard UI',
      description: 'Create responsive dashboard layout with Tailwind CSS',
      status: TaskStatus.TODO,
      priority: TaskPriority.MEDIUM,
      userId: user1.id,
      tags: {
        create: [
          { tagId: tag1.id },
        ],
      },
    },
  });

  const task3 = await prisma.task.create({
    data: {
      title: 'Fix login bug',
      description: 'Users cannot log in with special characters in password',
      status: TaskStatus.TODO,
      priority: TaskPriority.HIGH,
      userId: user2.id,
      tags: {
        create: [
          { tagId: tag2.id },
          { tagId: tag4.id },
        ],
      },
    },
  });

  const task4 = await prisma.task.create({
    data: {
      title: 'Setup CI/CD pipeline',
      description: 'Configure GitHub Actions for automated testing and deployment',
      status: TaskStatus.IN_PROGRESS,
      priority: TaskPriority.MEDIUM,
      userId: user1.id,
      tags: {
        create: [
          { tagId: tag2.id },
        ],
      },
    },
  });

  const task5 = await prisma.task.create({
    data: {
      title: 'Implement task filtering',
      description: 'Add filter by status, priority, and assignee',
      status: TaskStatus.DONE,
      priority: TaskPriority.LOW,
      userId: user2.id,
    },
  });

  // Create task assignments
  await prisma.taskAssignment.create({
    data: {
      taskId: task1.id,
      userId: user2.id,
    },
  });

  await prisma.taskAssignment.create({
    data: {
      taskId: task1.id,
      userId: user3.id,
    },
  });

  await prisma.taskAssignment.create({
    data: {
      taskId: task3.id,
      userId: user1.id,
    },
  });

  // Create comments
  const comment1 = await prisma.comment.create({
    data: {
      content: 'Started working on JWT implementation',
      taskId: task1.id,
      userId: user1.id,
    },
  });

  const comment2 = await prisma.comment.create({
    data: {
      content: 'Need to add refresh token functionality',
      taskId: task1.id,
      userId: user2.id,
    },
  });

  const comment3 = await prisma.comment.create({
    data: {
      content: 'This is a critical bug, needs immediate attention',
      taskId: task3.id,
      userId: user2.id,
    },
  });

  const comment4 = await prisma.comment.create({
    data: {
      content: 'Fixed the issue with password encoding',
      taskId: task3.id,
      userId: user1.id,
    },
  });

  // Task templates (saved patterns — visible under Template library in the UI)
  await prisma.taskTemplate.createMany({
    data: [
      {
        title: 'New hire — first week checklist',
        description:
          'Accounts, repo access, intro meetings. Duplicate in the app to create real tasks.',
        status: TaskStatus.TODO,
        priority: TaskPriority.MEDIUM,
        category: 'HR',
        userId: user1.id,
      },
      {
        title: 'Bug report template',
        description: 'Repro steps, expected vs actual, environment.',
        status: TaskStatus.TODO,
        priority: TaskPriority.HIGH,
        category: 'Engineering',
        userId: user2.id,
      },
      {
        title: 'Weekly status update',
        description: 'Shipped, blocked, next week.',
        status: TaskStatus.IN_PROGRESS,
        priority: TaskPriority.LOW,
        category: 'Meeting',
        userId: user1.id,
      },
    ],
  });

  // Activity log samples (mirrors what the API records; good for testing GET /api/activity & the dashboard feed)
  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 60 * 60 * 1000);

  await prisma.activityLog.createMany({
    data: [
      {
        action: 'CREATED',
        entityType: 'TASK',
        entityId: task1.id,
        taskId: task1.id,
        userId: user1.id,
        createdAt: hoursAgo(72),
        metadata: { source: 'seed' },
      },
      {
        action: 'CREATED',
        entityType: 'ASSIGNMENT',
        entityId: task1.id,
        taskId: task1.id,
        userId: user1.id,
        createdAt: hoursAgo(71),
        metadata: { assigneeIds: [user2.id, user3.id] },
      },
      {
        action: 'UPDATED',
        entityType: 'TASK',
        entityId: task1.id,
        taskId: task1.id,
        userId: user2.id,
        createdAt: hoursAgo(48),
        metadata: {
          changes: [
            { field: 'status', from: TaskStatus.TODO, to: TaskStatus.IN_PROGRESS },
          ],
        },
      },
      {
        action: 'CREATED',
        entityType: 'COMMENT',
        entityId: comment1.id,
        taskId: task1.id,
        userId: user1.id,
        createdAt: hoursAgo(36),
      },
      {
        action: 'CREATED',
        entityType: 'COMMENT',
        entityId: comment2.id,
        taskId: task1.id,
        userId: user2.id,
        createdAt: hoursAgo(30),
      },
      {
        action: 'CREATED',
        entityType: 'TASK',
        entityId: task5.id,
        taskId: task5.id,
        userId: user2.id,
        createdAt: hoursAgo(12),
        metadata: { source: 'seed' },
      },
      {
        action: 'UPDATED',
        entityType: 'ASSIGNMENT',
        entityId: task3.id,
        taskId: task3.id,
        userId: user1.id,
        createdAt: hoursAgo(8),
        metadata: { from: [], to: [user1.id] },
      },
      {
        action: 'CREATED',
        entityType: 'COMMENT',
        entityId: comment4.id,
        taskId: task3.id,
        userId: user1.id,
        createdAt: hoursAgo(4),
      },
    ],
  });

  console.log('Seed data created successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

