-- Create profiles table for user data
CREATE TABLE public.profiles (
  id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT NOT NULL,
  username TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- RLS policies for profiles
CREATE POLICY "Users can view all profiles" ON public.profiles
  FOR SELECT USING (true);

CREATE POLICY "Users can update their own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Create lobbies table
CREATE TABLE public.lobbies (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  creator_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  game_mode TEXT NOT NULL CHECK (game_mode IN ('5v5 Competitive', 'Wingman', 'Surf', 'Retake')),
  map TEXT NOT NULL,
  max_players INTEGER NOT NULL CHECK (max_players >= 2 AND max_players <= 20),
  description TEXT,
  status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'full', 'in_progress')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on lobbies
ALTER TABLE public.lobbies ENABLE ROW LEVEL SECURITY;

-- RLS policies for lobbies
CREATE POLICY "Anyone can view lobbies" ON public.lobbies
  FOR SELECT USING (true);

CREATE POLICY "Authenticated users can create lobbies" ON public.lobbies
  FOR INSERT WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "Creators can update their own lobbies" ON public.lobbies
  FOR UPDATE USING (auth.uid() = creator_id);

CREATE POLICY "Creators can delete their own lobbies" ON public.lobbies
  FOR DELETE USING (auth.uid() = creator_id);

-- Create lobby_members table
CREATE TABLE public.lobby_members (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  lobby_id UUID NOT NULL REFERENCES public.lobbies(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  joined_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(lobby_id, user_id)
);

-- Enable RLS on lobby_members
ALTER TABLE public.lobby_members ENABLE ROW LEVEL SECURITY;

-- RLS policies for lobby_members
CREATE POLICY "Anyone can view lobby members" ON public.lobby_members
  FOR SELECT USING (true);

CREATE POLICY "Authenticated users can join lobbies" ON public.lobby_members
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can leave lobbies" ON public.lobby_members
  FOR DELETE USING (auth.uid() = user_id);

-- Function to handle new user creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, username)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'username', split_part(NEW.email, '@', 1))
  );
  RETURN NEW;
END;
$$;

-- Trigger to create profile on user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to update lobby status when full
CREATE OR REPLACE FUNCTION public.update_lobby_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  member_count INTEGER;
  lobby_max_players INTEGER;
BEGIN
  IF TG_OP = 'INSERT' THEN
    SELECT COUNT(*) INTO member_count FROM public.lobby_members WHERE lobby_id = NEW.lobby_id;
    SELECT max_players INTO lobby_max_players FROM public.lobbies WHERE id = NEW.lobby_id;
    
    IF member_count >= lobby_max_players THEN
      UPDATE public.lobbies SET status = 'full' WHERE id = NEW.lobby_id;
    END IF;
  ELSIF TG_OP = 'DELETE' THEN
    SELECT COUNT(*) INTO member_count FROM public.lobby_members WHERE lobby_id = OLD.lobby_id;
    SELECT max_players INTO lobby_max_players FROM public.lobbies WHERE id = OLD.lobby_id;
    
    IF member_count < lobby_max_players THEN
      UPDATE public.lobbies SET status = 'waiting' WHERE id = OLD.lobby_id;
    END IF;
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$;

-- Trigger to update lobby status
CREATE TRIGGER on_lobby_member_change
  AFTER INSERT OR DELETE ON public.lobby_members
  FOR EACH ROW EXECUTE FUNCTION public.update_lobby_status();

-- Enable realtime for lobbies and lobby_members
ALTER PUBLICATION supabase_realtime ADD TABLE public.lobbies;
ALTER PUBLICATION supabase_realtime ADD TABLE public.lobby_members;