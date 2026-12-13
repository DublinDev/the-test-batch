/**
 * Seeded accounts. These exist in every sandbox and their passwords are published on purpose:
 * this is a demo site, nothing here is real, and nobody should ever type a real password into it.
 */
import type { User } from '../shared/types';

export interface SeededAccount extends User {
  password: string;
  locked: boolean;
}

export const SEEDED_ACCOUNTS: SeededAccount[] = [
  {
    id: 'user-customer',
    email: 'customer@thetestbatch.com',
    name: 'Casey Customer',
    role: 'customer',
    password: 'Croissant-123',
    locked: false,
  },
  {
    id: 'user-admin',
    email: 'admin@thetestbatch.com',
    name: 'Ada Admin',
    role: 'admin',
    password: 'Sourdough-123',
    locked: false,
  },
  {
    id: 'user-locked',
    email: 'locked@thetestbatch.com',
    name: 'Lou Lockedout',
    role: 'customer',
    password: 'Brioche-123',
    locked: true,
  },
];

export const publicUser = ({ id, email, name, role }: SeededAccount): User => ({ id, email, name, role });
