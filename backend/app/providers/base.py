from typing import Any, Dict, List, Protocol


class ProviderTrack(Dict[str, Any]):
    pass


class MusicProvider(Protocol):
    id: str
    name: str
    license: str

    async def search(self, query: str, limit: int = 12) -> List[Dict[str, Any]]:
        ...
