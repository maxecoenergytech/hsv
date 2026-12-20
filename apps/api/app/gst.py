def calculate_room_gst_paise(rate_paise: int) -> dict[str, int]:
    """India GST tariff slabs in integer paise."""
    if rate_paise <= 100_000:
        return {"gst_bps": 0, "gst_paise": 0}
    if rate_paise <= 750_000:
        return {"gst_bps": 1200, "gst_paise": round((rate_paise * 1200) / 10000)}
    return {"gst_bps": 1800, "gst_paise": round((rate_paise * 1800) / 10000)}


def calculate_restaurant_gst_paise(amount_paise: int, gst_percent: int = 5) -> int:
    return round((amount_paise * gst_percent) / 100)
