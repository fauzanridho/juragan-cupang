-- Beta 1.3: Payout Mutiara otomatis untuk Penjual di Pasar Live PvP

ALTER TABLE public.live_market_listings
  ADD COLUMN IF NOT EXISTS seller_claimed BOOLEAN NOT NULL DEFAULT false;

-- Klaim atomik seluruh Mutiara dari listing yang sudah laku (potong pajak 10% hangus)
CREATE OR REPLACE FUNCTION public.claim_live_market_payouts()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row RECORD;
  v_count INT := 0;
  v_net_total INT := 0;
  v_tax_total INT := 0;
  v_tax INT;
  v_net INT;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Harus login terlebih dahulu.');
  END IF;

  FOR v_row IN
    SELECT id, price_pearls
    FROM public.live_market_listings
    WHERE seller_id = auth.uid()
      AND status = 'sold'
      AND seller_claimed = false
    FOR UPDATE
  LOOP
    v_tax := FLOOR(v_row.price_pearls * 0.10)::INT;
    v_net := GREATEST(1, v_row.price_pearls - v_tax);
    v_count := v_count + 1;
    v_tax_total := v_tax_total + v_tax;
    v_net_total := v_net_total + v_net;

    UPDATE public.live_market_listings
    SET seller_claimed = true
    WHERE id = v_row.id;
  END LOOP;

  RETURN jsonb_build_object(
    'ok', true,
    'count', v_count,
    'net_pearls', v_net_total,
    'tax_pearls', v_tax_total
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.claim_live_market_payouts() TO authenticated;
