COMPOSE := docker compose

.PHONY: dev down e2e bootstrap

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
