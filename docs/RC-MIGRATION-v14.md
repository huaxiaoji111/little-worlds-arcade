# Release candidate migration notes

- Progress remains under `little-worlds-v1` and is migrated through `ArcadeProgress.init` plus the layered world initializers.
- Unknown or malformed storage is treated as an empty safe record by `ArcadeCore.safeStore` and the initializer chain.
- Backup restore validates the payload before applying it. A failed restore leaves the current record unchanged.
- The release keeps exactly three player-facing difficulty labels: 简单、标准、专家.
- Leaving an unfinished run does not write a completion record. Pausing preserves the active run in memory until resume or explicit exit.
