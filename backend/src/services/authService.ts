import bcrypt from 'bcryptjs';
import { HttpError } from '../types';
import { signToken } from '../utils/jwt';
import {
  createUserRecord,
  findUserByEmailWithPassword,
  findUserConflictingRegister,
  findUserPublicById,
} from './userService';

export async function registerUser(params: {
  email: string;
  username: string;
  password: string;
  name?: string | null;
}) {
  const { email, username, password, name } = params;

  const existingUser = await findUserConflictingRegister(email, username);

  if (existingUser) {
    throw new HttpError(400, 'User already exists');
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await createUserRecord({
    email,
    username,
    password: hashedPassword,
    name,
  });

  const token = signToken({ userId: user.id });

  return {
    user: {
      id: user.id,
      email: user.email,
      username: user.username,
      name: user.name,
    },
    token,
  };
}

export async function loginUser(params: { email: string; password: string }) {
  const { email, password } = params;

  const user = await findUserByEmailWithPassword(email);

  if (!user) {
    throw new HttpError(401, 'Invalid credentials');
  }

  const isValidPassword = await bcrypt.compare(password, user.password);

  if (!isValidPassword) {
    throw new HttpError(401, 'Invalid credentials');
  }

  const token = signToken({ userId: user.id });

  return {
    user: {
      id: user.id,
      email: user.email,
      username: user.username,
      name: user.name,
    },
    token,
  };
}

export async function getMeUser(userId: string | undefined) {
  const user = await findUserPublicById(userId);

  if (!user) {
    throw new HttpError(404, 'User not found');
  }

  return { user };
}
