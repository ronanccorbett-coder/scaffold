/**
 * Turns database errors into messages for people. The database functions
 * (supabase/migrations/*_content.sql) raise SQLSTATE codes on purpose:
 *   40001: someone else changed it first   42501: missing role or authenticator code
 *   P0002: not found                       22023: a rule was broken (message explains)
 */
export type ActionResult<T = void> =
  | ({ ok: true } & (T extends void ? object : { value: T }))
  | {
      ok: false;
      kind: 'conflict' | 'forbidden' | 'not_found' | 'invalid' | 'error';
      message: string;
    };

type DbError = { code?: string; message?: string } | null | undefined;

export function fromDbError(error: DbError): Extract<ActionResult, { ok: false }> {
  const message = error?.message ?? '';
  switch (error?.code) {
    case '40001':
      return { ok: false, kind: 'conflict', message };
    case '42501':
      return {
        ok: false,
        kind: 'forbidden',
        message: message.startsWith('You need')
          ? message
          : "You don't have permission to do that. Log out and in again, entering your authenticator code.",
      };
    case 'P0002':
      return { ok: false, kind: 'not_found', message };
    case '22023':
      return { ok: false, kind: 'invalid', message };
    default:
      return {
        ok: false,
        kind: 'error',
        message: 'Something went wrong and nothing was saved. Check your connection and try again.',
      };
  }
}
