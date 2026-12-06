import users from '../fixtures/users.json';
import messages from '../fixtures/messages.json';

/**
 * Decision table for the Sauce Demo login form.
 *
 * Conditions, in the order the app evaluates them (confirmed by exploratory testing):
 *   C1 username provided?   C2 password provided?   C3 credentials match a user?   C4 account locked?
 * "-" means "does not matter": the outcome is decided by an earlier condition.
 *
 * | Rule | C1 | C2 | C3 | C4 | Outcome                 |
 * |------|----|----|----|----|-------------------------|
 * | R1   | N  | N  | -  | -  | "Username is required"  |
 * | R2   | N  | Y  | -  | -  | "Username is required"  |
 * | R3   | Y  | N  | -  | -  | "Password is required"  |
 * | R4   | Y  | Y  | N  | N  | "do not match" error    |
 * | R5   | Y  | Y  | N  | Y  | "do not match" error    |  <- a locked user with a wrong password is not told it is locked
 * | R6   | Y  | Y  | Y  | Y  | "locked out" error      |
 * | R7   | Y  | Y  | Y  | N  | logged in (inventory)   |
 *
 * Each row below is one test case. Several rows can exercise the same rule with different
 * data (equivalence partitions), e.g. R7 with every active account, or R4 with a username
 * that differs only in case or by a leading space.
 */
export type LoginOutcome =
  | { result: 'success' }
  | { result: 'error'; message: string };

export interface LoginCase {
  rule: 'R1' | 'R2' | 'R3' | 'R4' | 'R5' | 'R6' | 'R7';
  description: string;
  username: string;
  password: string;
  expected: LoginOutcome;
  /** Also part of the @smoke suite */
  smoke?: boolean;
}

const m = messages.login;

export const loginDecisionTable: LoginCase[] = [
  { rule: 'R1', description: 'both fields empty', username: '', password: '',
    expected: { result: 'error', message: m.usernameRequired } },
  { rule: 'R2', description: 'username empty, password given', username: '', password: users.standard.password,
    expected: { result: 'error', message: m.usernameRequired } },
  { rule: 'R3', description: 'username given, password empty', username: users.standard.username, password: '',
    expected: { result: 'error', message: m.passwordRequired } },

  { rule: 'R4', description: 'unknown username', username: users.unknownUser.username, password: users.unknownUser.password,
    expected: { result: 'error', message: m.invalidCredentials } },
  { rule: 'R4', description: 'known username, wrong password', username: users.wrongPassword.username,
    password: users.wrongPassword.password, expected: { result: 'error', message: m.invalidCredentials }, smoke: true },
  { rule: 'R4', description: 'username in upper case (usernames are case-sensitive)', username: users.standard.username.toUpperCase(),
    password: users.standard.password, expected: { result: 'error', message: m.invalidCredentials } },
  { rule: 'R4', description: 'username with a leading space (input is not trimmed)', username: ` ${users.standard.username}`,
    password: users.standard.password, expected: { result: 'error', message: m.invalidCredentials } },

  { rule: 'R5', description: 'locked-out user with a wrong password', username: users.lockedOut.username, password: 'wrong_password',
    expected: { result: 'error', message: m.invalidCredentials } },
  { rule: 'R6', description: 'locked-out user with the right password', username: users.lockedOut.username,
    password: users.lockedOut.password, expected: { result: 'error', message: m.lockedOut } },

  { rule: 'R7', description: 'standard_user', username: users.standard.username, password: users.standard.password,
    expected: { result: 'success' }, smoke: true },
  { rule: 'R7', description: 'problem_user (account with UI bugs)', username: users.problem.username, password: users.problem.password,
    expected: { result: 'success' } },
  { rule: 'R7', description: 'error_user (account with failing actions)', username: users.error.username, password: users.error.password,
    expected: { result: 'success' } },
  { rule: 'R7', description: 'visual_user (account with visual bugs)', username: users.visual.username, password: users.visual.password,
    expected: { result: 'success' } },
];
