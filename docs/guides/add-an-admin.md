# Add an admin (author, reviewer or publisher)

**What this is:** how to give someone access to the lesson editor (admin panel), and what each role can do.
**Where it lives:** the admin panel is at https://admin-scaffold.vercel.app (currently connected to **staging**). Roles live in Supabase → Table Editor → `admin_roles`. Reviewer names live in `admin_profiles`.
**Who needs it:** the owner.

## The roles

| Role          | Can                                                                                                       |
| ------------- | --------------------------------------------------------------------------------------------------------- |
| **author**    | Create and edit units, and send them for review.                                                          |
| **reviewer**  | Approve a unit or request changes. Needs a name and qualification on file. Can't approve their own edits. |
| **publisher** | Choose which approved units are in the app, publish and roll back, and change remote settings.            |

One person can have several roles. The owner will usually be author and publisher, and the Chartered Accountant will be reviewer.

## Steps

1. **They log in once.** They go to the admin panel, click **Continue with Google**, and see "You don't have access yet". This creates their account.
2. **Find their user ID.** Supabase → **Authentication → Users** → search their email → copy the **User UID**.
3. **Give them roles.** Supabase → **SQL Editor** → **New query**. Paste this, replace the ID, delete the roles they shouldn't have, and click **Run**:
   ```sql
   insert into public.admin_roles (user_id, role) values
     ('PASTE-USER-ID-HERE', 'author'),
     ('PASTE-USER-ID-HERE', 'reviewer'),
     ('PASTE-USER-ID-HERE', 'publisher');
   ```
4. **Reviewers only: add their name and qualification**, as they should appear on approval records:
   ```sql
   insert into public.admin_profiles (user_id, display_name, qualification) values
     ('PASTE-USER-ID-HERE', 'Their Name', 'Chartered Accountant (CA ANZ)');
   ```
5. **They log in again.** The first time with a role, they're asked to **set up an authenticator app**: they scan a QR code and type the 6-digit code. From then on, every login asks for a fresh code.

## Removing someone

Supabase → Table Editor → `admin_roles` → delete their rows. Their access stops at their next page load. Their past edits and approvals stay in the history.

## If they lose their phone (authenticator)

Supabase → **Authentication → Users** → their account → **Multi-factor authentication**: remove the factor. They'll be asked to set up a new authenticator at their next login.

## Why the two-step login matters

The database itself refuses admin actions from a login that hasn't entered an authenticator code. So even a stolen Google login can't read drafts or publish lessons.
