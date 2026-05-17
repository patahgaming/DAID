.PHONY: setup up down clean reset-db help

# ── First-time setup ─────────────────────────────────────────────────────────
setup:
	@echo "══ DAID First-Time Setup ══"
	@if [ -d data/srd-5e-2024/.git ]; then \
		echo "✓ SRD already cloned — pulling latest..."; \
		cd data/srd-5e-2024 && git pull --depth 1; \
	else \
		echo "→ Cloning 5e-2024-SRD..."; \
		git clone --depth 1 https://github.com/sycarion/5e-2024-SRD.git data/srd-5e-2024; \
	fi
	@echo "✓ SRD ready"
	@echo "→ Run 'make up' to start all services"

# ── Docker Compose ───────────────────────────────────────────────────────────
up:
	docker compose up -d

down:
	docker compose down

# ── Reset / Clean ────────────────────────────────────────────────────────────
reset-db:
	docker compose down -v mysql
	@echo "✓ MySQL data removed — next 'make up' will re-seed"

clean:
	docker compose down -v
	rm -rf mysql_data qdrant_data
	@echo "✓ All data volumes removed"

# ── Help ─────────────────────────────────────────────────────────────────────
help:
	@echo "make setup     → First-time: clone SRD submodule"
	@echo "make up        → Start all services (auto-seeds DB)"
	@echo "make down      → Stop all services"
	@echo "make reset-db  → Remove MySQL volume (re-seed on next up)"
	@echo "make clean     → Remove ALL data volumes"
