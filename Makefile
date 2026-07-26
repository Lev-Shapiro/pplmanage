COMPOSE := docker compose

.PHONY: dev down e2e

dev:
	$(COMPOSE) --profile dev up --build

down:
	$(COMPOSE) --profile dev down

e2e:
	$(COMPOSE) --profile dev up -d --build --wait
	@status=0; \
	(cd e2e && npx playwright test) || status=$$?; \
	$(COMPOSE) --profile dev down; \
	exit $$status
