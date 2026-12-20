from datetime import datetime
from zoneinfo import ZoneInfo

IST = ZoneInfo("Asia/Kolkata")


class SyncEngine:
    """
    Proper Synchronization Engine:
    - Unique client-generated `transaction_id` prevents duplicate bills/orders on retries.
    - Append-only `change_log` records every accepted or conflict-rejected mutation.
    - Version-based conflict resolution (`incoming.version < current_version` -> CONFLICT_REJECTED).
    - Explicit `ACK` payload returned to the client so IndexedDB can mark the item synced.
    """

    def __init__(self) -> None:
        self.change_log: list[dict] = []
        self.acked_tx_ids: dict[str, dict] = {}
        self.entity_versions: dict[str, int] = {}
        self.conflicts_resolved: int = 0

    def process_transaction(
        self,
        transaction_id: str,
        entity_type: str,
        entity_id: str,
        version: int,
        payload: dict,
    ) -> dict:
        # 1. Duplicate prevention: return existing ACK if transaction_id was already processed
        if transaction_id in self.acked_tx_ids:
            return {
                "ack": True,
                "duplicate": True,
                "status": "ALREADY_ACKED",
                "transaction_id": transaction_id,
                "acked_at": self.acked_tx_ids[transaction_id]["acked_at"],
            }

        # 2. Conflict resolution: reject stale writes if server already has a newer version
        current_ver = self.entity_versions.get(entity_id, 0)
        if version < current_ver:
            self.conflicts_resolved += 1
            entry = {
                "transaction_id": transaction_id,
                "entity_type": entity_type,
                "entity_id": entity_id,
                "version": version,
                "server_version": current_ver,
                "status": "CONFLICT_REJECTED",
                "acked_at": datetime.now(IST).isoformat(),
            }
            self.change_log.insert(0, entry)
            self.acked_tx_ids[transaction_id] = entry
            return {"ack": True, "duplicate": False, "conflict": True, **entry}

        # 3. Apply & record in ChangeLog
        self.entity_versions[entity_id] = version
        entry = {
            "transaction_id": transaction_id,
            "entity_type": entity_type,
            "entity_id": entity_id,
            "version": version,
            "payload": payload,
            "status": "ACKED",
            "acked_at": datetime.now(IST).isoformat(),
        }
        self.change_log.insert(0, entry)
        self.acked_tx_ids[transaction_id] = entry
        return {"ack": True, "duplicate": False, "conflict": False, **entry}

    def status(self) -> dict:
        return {
            "acked_count": len(self.acked_tx_ids),
            "changelog_count": len(self.change_log),
            "conflicts_resolved": self.conflicts_resolved,
        }


sync_engine = SyncEngine()
