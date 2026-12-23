-- Beta 1.2: Social Visit Showcase, Shop Likes, Shop Level & Juragan Titles

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS title TEXT,
  ADD COLUMN IF NOT EXISTS shop_level INT NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS likes_count INT NOT NULL DEFAULT 0;

-- Read-only safe showcase RPC so players can visit another juragan's rack
CREATE OR REPLACE FUNCTION public.get_player_showcase(target_user_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile RECORD;
  v_state JSONB;
BEGIN
  SELECT id, username, title, shop_level, likes_count, trophies, collection_count, unlocked_slots
  INTO v_profile
  FROM public.profiles
  WHERE id = target_user_id;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT state_json INTO v_state
  FROM public.player_saves
  WHERE user_id = target_user_id;

  RETURN jsonb_build_object(
    'id', v_profile.id,
    'username', v_profile.username,
    'title', v_profile.title,
    'shop_level', v_profile.shop_level,
    'likes_count', v_profile.likes_count,
    'trophies', v_profile.trophies,
    'collection_count', v_profile.collection_count,
    'unlocked_slots', v_profile.unlocked_slots,
    'rack_theme', COALESCE(v_state->>'rackTheme', 'teak'),
    'jars', COALESCE(v_state->'jars', '[]'::jsonb)
  );
END;
$$;

-- Increment shop likes when another player visits & helps feed
CREATE OR REPLACE FUNCTION public.like_player_shop(target_user_id UUID)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_likes INT;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;
  IF auth.uid() = target_user_id THEN
    RAISE EXCEPTION 'Tidak bisa menyukai toko sendiri';
  END IF;

  UPDATE public.profiles
  SET likes_count = likes_count + 1
  WHERE id = target_user_id
  RETURNING likes_count INTO v_likes;

  RETURN COALESCE(v_likes, 0);
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_player_showcase(UUID) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.like_player_shop(UUID) TO authenticated;
