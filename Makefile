COMPOSE := docker compose

.PHONY: dev down e2e bootstrap worktree worktree-rm worktree-prune app-up app-restart app-down app-e2e app-url app-status

bootstrap:
	$(COMPOSE) --profile dev up -d --wait postgres
	cd server && npx prisma generate
	cd server && npx prisma migrate deploy
	cd server && npm run db:seed
	cd server && npm run export:openapi
	cd client && npm run generate:api

dev: bootstrap
	$(COMPOSE) --profile dev up --build

down:
	$(COMPOSE) --profile dev down

e2e: bootstrap
	$(COMPOSE) --profile dev up -d --build --wait
	@status=0; \
	(cd e2e && npx playwright test) || status=$$?; \
	$(COMPOSE) --profile dev down; \
	exit $$status

# Per-session worktrees for parallel Claude sessions. `make worktree NEW=<name>
# [BASE=main]` creates .claude/worktrees/<name> on feat/<name>, provisions
# node_modules + generated artifacts, prints the path.
worktree:
	@.claude/scripts/worktree.sh create $(NEW) $(BASE)

worktree-rm:
	@.claude/scripts/worktree.sh rm $(NAME) $(if $(FORCE),--force,)

worktree-prune:
	@.claude/scripts/worktree.sh prune $(if $(APPLY),--apply,)

# Isolated production app stack for the CURRENT checkout (main or a worktree):
# own compose project, postgres, images and ports (client 3100+SLOT, api
# 4300+SLOT). `make app-up` auto-picks a free slot; app-restart rebuilds after
# code changes; app-down keeps data; worktree-rm destroys everything.
app-up:
	@.claude/scripts/app.sh up $(SLOT)

app-restart:
	@.claude/scripts/app.sh restart $(SLOT)

app-down:
	@.claude/scripts/app.sh down

app-e2e:
	@.claude/scripts/app.sh e2e

app-url:
	@.claude/scripts/app.sh url

app-status:
	@.claude/scripts/app.sh status
