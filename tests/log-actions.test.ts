import { describe, it } from 'vitest';

describe('submitLog server action', () => {
  it.todo('submitLog rejects unauthenticated requests');
  it.todo('submitLog inserts with onConflictDoNothing');
});

describe('editLog server action', () => {
  it.todo('editLog verifies ownership before update');
});

describe('deleteLog server action', () => {
  it.todo('deleteLog verifies ownership before delete');
});
