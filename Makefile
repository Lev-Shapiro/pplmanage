# Usage:
#   make dev     # Next + Nest watch        (api :4242, client :3000)
#   make test    # bring up the e2e/test stack detached (idempotent: reuses a running one)
#   make e2e     # ensure the test stack is up, then run the Playwright suite against it
#   make infra   # postgres + redis only
#   make down    # stop everything

COMPOSE := docker compose

.PHONY: gen-envs dev test e2e infra down userAccounts claude-app worktree worktree-rm worktree-prune

# Regenerate env files from the dev variable set (runs once per make invocation).
gen-envs:
	python3 config/build-envs.py dev
	bash config/save-envs.sh dev

dev: gen-envs
	$(COMPOSE) --profile dev up --build

test: gen-envs
	@client_running=$$($(COMPOSE) ps --status=running --services 2>/dev/null | grep -c -x -e client-test); \
	api_running=$$($(COMPOSE) ps --status=running --services 2>/dev/null | grep -c -x -e api-test); \
	if [ "$$client_running" -ge 1 ] && [ "$$api_running" -ge 1 ]; then \
		echo "Test stack already running — reusing it (run 'make down' to reset)."; \
	else \
		$(COMPOSE) --profile test up -d --build --wait; \
	fi

e2e: test
	$(COMPOSE) --profile test --profile e2e run --rm e2e

infra: gen-envs
	$(COMPOSE) --profile infra up -d

down:
	$(COMPOSE) --profile dev --profile test --profile e2e --profile infra down

#   make claude-app shared-up           # bring up the shared postgres-test + redis (once)
#   make claude-app start               # auto-pick the lowest free slot, build+start, print URL+slot
#   make claude-app stop   SLOT=0       # remove slot 0 app containers (DB stays up)
#   make claude-app restart-client SLOT=0
#   make claude-app restart-server SLOT=0
#
# Port bands (SLOT 0..99, no overlaps): client host 3000+SLOT, client bridge
# 3100+SLOT (preview opens this), api host 4242+SLOT, api bridge 4400+SLOT.
SLOT ?= 0
SLOT_PROJECT := wordlearningapp
SLOT_FILE     = .claude/slots/slot-$(SLOT).yml
# Both files merged so postgres-test/redis (base) and api-test-N/client-test-N
# (slot) are all in scope. We use --no-deps on the app services to avoid also
# starting the base api-test/client-test that client-test-N inherits via extends.
SLOT_COMPOSE  = $(COMPOSE) -p $(SLOT_PROJECT) --profile test -f docker-compose.yml -f $(SLOT_FILE)
CLIENT_PORT  := $(shell expr 3000 + $(SLOT))
CLIENT_BRIDGE := $(shell expr 3100 + $(SLOT))
API_PORT     := $(shell expr 4242 + $(SLOT))
SLOT_ENV      = CLIENT_PORT=$(CLIENT_PORT) API_PORT=$(API_PORT)
CLAUDE_APP_CMD := $(filter-out claude-app,$(MAKECMDGOALS))
claude-app:
ifeq ($(CLAUDE_APP_CMD),shared-up)
	@$(MAKE) gen-envs
	@echo "Bringing up shared postgres-test + redis (project $(SLOT_PROJECT))…"
	@$(COMPOSE) -p $(SLOT_PROJECT) --profile test up -d --wait postgres-test redis
else ifeq ($(CLAUDE_APP_CMD),start)
ifeq ($(origin SLOT),file)
	@slot=$$(.claude/scripts/pick-slot.sh) && \
	  echo "Auto-selected free slot $$slot (no SLOT= given)…" && \
	  $(MAKE) --no-print-directory claude-app start SLOT=$$slot
else
	@$(MAKE) gen-envs
	@echo "Ensuring shared postgres-test + redis are healthy (project $(SLOT_PROJECT))…"
	@$(COMPOSE) -p $(SLOT_PROJECT) --profile test up -d --wait postgres-test redis
	@.claude/scripts/gen-slot.sh $(SLOT) >/dev/null
	@echo "Starting slot $(SLOT) API (client :$(CLIENT_PORT), api :$(API_PORT))…"
	@$(SLOT_ENV) $(SLOT_COMPOSE) up -d --build --wait --no-deps api-test-$(SLOT)
	@echo "Starting slot $(SLOT) client…"
	@$(SLOT_ENV) $(SLOT_COMPOSE) up -d --build --wait --no-deps client-test-$(SLOT)
	@.claude/scripts/gen-launch.sh $(SLOT)
	@echo "App URL (preview client bridge): http://localhost:$(CLIENT_BRIDGE)"
endif
else ifeq ($(CLAUDE_APP_CMD),stop)
	@.claude/scripts/gen-slot.sh $(SLOT) >/dev/null
	@$(SLOT_ENV) $(SLOT_COMPOSE) rm -sf api-test-$(SLOT) client-test-$(SLOT)
else ifeq ($(CLAUDE_APP_CMD),restart-client)
	@$(SLOT_ENV) $(SLOT_COMPOSE) restart client-test-$(SLOT)
else ifeq ($(CLAUDE_APP_CMD),restart-server)
	@$(SLOT_ENV) $(SLOT_COMPOSE) restart api-test-$(SLOT)
else
	@echo "Usage: make claude-app <shared-up|start|stop|restart-client|restart-server> [SLOT=n]"; exit 1
endif

# Per-session worktree front door. `make worktree NEW=<name> [BASE=development]` creates
# .claude/worktrees/<name> on feat/<name>, symlinks node_modules, prints the path.
worktree:
	@.claude/scripts/worktree.sh create $(NEW) $(BASE)

# Tear down one worktree: stop its slot, remove the worktree + branch (if merged;
# FORCE=1 forces a dirty/unmerged removal). `make worktree-rm NAME=<name> [FORCE=1]`
worktree-rm:
	@.claude/scripts/worktree.sh rm $(NAME) $(if $(FORCE),--force,)

# Report removable worktrees + orphaned slot containers/volumes. Dry-run by default;
# APPLY=1 to remove. `make worktree-prune [APPLY=1]`
worktree-prune:
	@.claude/scripts/worktree.sh prune $(if $(APPLY),--apply,)

# Account-pool front door for the account-manager agent. Forwards every word
# after `userAccounts` to user-accounts.ts inside an api container. All slots
# share one postgres-test, so the account pool is global and any running
# api-test-* container can run these ops — slot is irrelevant. We auto-pick the
# first running one; the account email is the unique identifier. A SLOT= is
# accepted but ignored. Requires at least one slot up (`make claude-app start`).
#   make userAccounts list    not_admin not_pro he
#   make userAccounts create  admin not_pro en
#   make userAccounts lease    student-pool-...@dopus.test
#   make userAccounts release  student-pool-...@dopus.test
userAccounts:
	@svc=$$(docker ps --filter "label=com.docker.compose.project=$(SLOT_PROJECT)" --format '{{.Label "com.docker.compose.service"}}' | grep -m1 '^api-test-') ; \
	  if [ -z "$$svc" ]; then echo "userAccounts: no running api-test-* container in project $(SLOT_PROJECT) — run 'make claude-app start' first" >&2; exit 1; fi ; \
	  $(COMPOSE) -p $(SLOT_PROJECT) exec -T $$svc npx tsx /app/automation/account/user-accounts.ts $(filter-out $@,$(MAKECMDGOALS))

# Absorb the trailing positional words (list/create/onboarded/<email>/…) as
# no-op goals so make doesn't error "No rule to make target". Real targets
# (dev/test/e2e/…) keep priority over this pattern rule, so it only swallows
# the userAccounts arguments.
%:
	@:
