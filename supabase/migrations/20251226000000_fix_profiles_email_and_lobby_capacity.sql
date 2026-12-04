-- Fix: (1) stop exposing profiles.email to anon/authenticated clients,
--      (2) enforce lobby capacity/status on join, (3) fix status reset bug.
-- NOT APPLIED. Review and test on a dev Supabase project first.

-- 1) profiles: keep rows publicly readable, but only non-sensitive columns.
--    (A column REVOKE has no effect while a table-level GRANT exists, so revoke the table-level grant first.)
REVOKE SELECT ON public.profiles FROM anon, authenticated;
GRANT SELECT (id, username, created_at) ON public.profiles TO anon, authenticated;
-- The existing "Users can view all profiles" policy (USING true) stays; it is now limited by column grants.
-- Note: clients must not use select('*') on profiles. The app only embeds `username`.

-- Users may edit only their username, not email/id/created_at.
REVOKE UPDATE ON public.profiles FROM anon, authenticated;
GRANT UPDATE (username) ON public.profiles TO authenticated;

-- 2) lobby_members: block joining lobbies that are not 'waiting' or are at capacity.
--    Trigger locks the lobby row so concurrent joins cannot exceed max_players.
CREATE OR REPLACE FUNCTION public.enforce_lobby_capacity()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  lobby_status TEXT;
  lobby_max INTEGER;
  member_count INTEGER;
BEGIN
  SELECT status, max_players INTO lobby_status, lobby_max
  FROM public.lobbies WHERE id = NEW.lobby_id FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Lobby not found';
  END IF;
  IF lobby_status <> 'waiting' THEN
    RAISE EXCEPTION 'Lobby is not open for joining (status: %)', lobby_status;
  END IF;

  SELECT COUNT(*) INTO member_count FROM public.lobby_members WHERE lobby_id = NEW.lobby_id;
  IF member_count >= lobby_max THEN
    RAISE EXCEPTION 'Lobby is full';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS before_lobby_member_insert ON public.lobby_members;
CREATE TRIGGER before_lobby_member_insert
  BEFORE INSERT ON public.lobby_members
  FOR EACH ROW EXECUTE FUNCTION public.enforce_lobby_capacity();

-- 3) status trigger: only move waiting->full and full->waiting; never touch 'in_progress'.
CREATE OR REPLACE FUNCTION public.update_lobby_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  member_count INTEGER;
  lobby_max_players INTEGER;
  target_lobby UUID;
BEGIN
  target_lobby := COALESCE(NEW.lobby_id, OLD.lobby_id);
  SELECT COUNT(*) INTO member_count FROM public.lobby_members WHERE lobby_id = target_lobby;
  SELECT max_players INTO lobby_max_players FROM public.lobbies WHERE id = target_lobby;

  IF member_count >= lobby_max_players THEN
    UPDATE public.lobbies SET status = 'full' WHERE id = target_lobby AND status = 'waiting';
  ELSE
    UPDATE public.lobbies SET status = 'waiting' WHERE id = target_lobby AND status = 'full';
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$;
