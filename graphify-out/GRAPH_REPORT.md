# Graph Report - steik  (2026-12-16)

## Corpus Check
- 300 files · ~81,290 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1000 nodes · 2407 edges · 57 communities (48 shown, 5 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 21 edges (avg confidence: 0.78)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a78890b4`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- cn
- teams/types.ts
- auth/actions.ts
- app/layout.tsx
- login.tsx
- ROUTES
- package.json
- devDependencies
- compilerOptions
- dependencies
- scripts
- parsePaginationParams
- postcss.config.mjs
- constants/index.ts
- bets-history.tsx
- extractor.js
- vitest
- Plan de importación de partidos y estadísticas de Flashscore
- react
- teams.ts
- leagues/actions.ts
- teams/actions.ts
- schema.mjs
- matches/actions.ts
- team-box.tsx
- scraper.mjs
- importer.mjs
- matches/actions.test.ts
- FormResult
- constants.mjs
- manifest.json
- @prisma/client
- teams/page.tsx
- ui/index.ts
- leagues.ts
- bottom-sheet-modal.tsx
- match-markets.tsx
- teams/components/index.ts
- date-picker.tsx
- scrape-cli.mjs
- popup.js
- zod
- register.tsx
- search-input.tsx
- date.mjs
- get-league-logo-url.ts
- generate-icons.mjs
- importIncidents
- page.test.tsx
- matches-date-tabs.tsx
- eslint.config.mjs
- content.js
- mcp.json

## God Nodes (most connected - your core abstractions)
1. `vitest` - 90 edges
2. `cn()` - 83 edges
3. `react` - 77 edges
4. `@testing-library/react` - 54 edges
5. `lucide-react` - 24 edges
6. `importFlashscoreMatch()` - 19 edges
7. `ROUTES` - 18 edges
8. `scripts` - 16 edges
9. `Team` - 16 edges
10. `compilerOptions` - 16 edges

## Surprising Connections (you probably didn't know these)
- `Bottom navigation tabs` --conceptually_related_to--> `TeamsPage()`  [INFERRED]
  docs/overview.md → src/app/(main)/teams/page.tsx
- `Data flow page -> actions -> Prisma / hook -> API route` --conceptually_related_to--> `getTeams()`  [INFERRED]
  AGENTS.md → src/lib/api/teams.ts
- `Installable mobile-first PWA` --references--> `Steik roadmap`  [INFERRED]
  README.md → TODO.md
- `Bets domain (planned)` --conceptually_related_to--> `Data flow page -> actions -> Prisma / hook -> API route`  [INFERRED]
  TODO.md → AGENTS.md
- `Bets domain (planned)` --conceptually_related_to--> `Vertical slice module pattern`  [INFERRED]
  TODO.md → AGENTS.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Steik MVP domain slices** — todo_bets_domain, todo_matches_domain, todo_dashboard_domain [INFERRED 0.75]

## Communities (57 total, 5 thin omitted)

### Community 0 - "cn"
Cohesion: 0.15
Nodes (14): Tab, Tabs(), TabsProps, Avatar(), AvatarProps, Badge(), BadgeProps, FavoriteButtonProps (+6 more)

### Community 1 - "teams/types.ts"
Cohesion: 0.20
Nodes (12): Co-located Vitest tests, League, TeamsHeader(), TeamsHeaderProps, defaultProps, TeamsLeaguePills(), TeamsLeaguePillsProps, leagues (+4 more)

### Community 2 - "auth/actions.ts"
Cohesion: 0.08
Nodes (35): Steik architecture (App Router + Prisma), JWT auth with Google OAuth, Data flow page -> actions -> Prisma / hook -> API route, Dark design system with lime accent, Vertical slice module pattern, CLAUDE.md includes AGENTS.md, Bottom navigation tabs, Steik tech stack (+27 more)

### Community 3 - "app/layout.tsx"
Cohesion: 0.08
Nodes (23): nextConfig, next, metadata, outfit, viewport, APP_DESCRIPTION, APP_NAME, MATCH_DATES_DAYS_AFTER (+15 more)

### Community 4 - "login.tsx"
Cohesion: 0.15
Nodes (13): completeGoogleLogin(), initialize(), login(), loginWithGoogle(), AuthInitializer(), Login(), LoginContent(), Register() (+5 more)

### Community 5 - "ROUTES"
Cohesion: 0.09
Nodes (18): zustand, BOTTOM_NAV_ITEMS, BottomNavItem, ROUTES, AppLayout(), Balance(), BalanceProps, BottomNav() (+10 more)

### Community 6 - "package.json"
Cohesion: 0.09
Nodes (21): name, private, version, clsx, eslint, eslint-config-next, @ianvs/prettier-plugin-sort-imports, prettier (+13 more)

### Community 7 - "devDependencies"
Cohesion: 0.08
Nodes (24): devDependencies, dotenv, eslint, eslint-config-next, eslint-config-prettier, @ianvs/prettier-plugin-sort-imports, jsdom, prettier (+16 more)

### Community 8 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 9 - "dependencies"
Cohesion: 0.11
Nodes (18): dependencies, bcryptjs, class-variance-authority, clsx, framer-motion, jose, lucide-react, next (+10 more)

### Community 10 - "scripts"
Cohesion: 0.12
Nodes (16): scripts, build, dev, flashscore:import, flashscore:scrape, lint, prisma:db:push, prisma:generate (+8 more)

### Community 11 - "parsePaginationParams"
Cohesion: 0.23
Nodes (8): parseNonNegativeInt(), parsePaginationParams(), parsePositiveInt(), ApiError, ApiResult, ApiSuccess, PaginatedResult, PaginationParams

### Community 15 - "constants/index.ts"
Cohesion: 0.08
Nodes (41): MatchDetailPage(), MatchDetailPageProps, UPCOMING_MATCHES, MatchesPage(), MyBetsPage(), TEAM_STATS, UPCOMING_MATCHES, PAGE_TITLES (+33 more)

### Community 16 - "bets-history.tsx"
Cohesion: 0.12
Nodes (23): BetDetailModal(), BetDetailModalProps, BetHistoryItem(), BetHistoryItemProps, BetStatusBadge(), BetStatusBadgeProps, STATUS_LABELS, STATUS_STYLES (+15 more)

### Community 17 - "extractor.js"
Cohesion: 0.11
Nodes (23): cleanMatchData(), discoverOddsPages(), extractIncidents(), extractLeague(), extractLineupPlayer(), extractLineups(), extractMatchBase(), extractMatchInfo() (+15 more)

### Community 18 - "vitest"
Cohesion: 0.06
Nodes (48): recharts, @testing-library/react, @testing-library/user-event, vitest, DashboardPage(), getFakeBetHistory(), CurrentFormCard(), CurrentFormCardProps (+40 more)

### Community 20 - "Plan de importación de partidos y estadísticas de Flashscore"
Cohesion: 0.07
Nodes (26): Alineaciones, Bookmaker, MatchOddsSnapshot y MatchOddsQuote, Campos que se añaden a los modelos existentes, Correspondencia de campos, Cuotas finales, Datos que captura la extensión, Estadísticas agregadas de equipos, Estadísticas de jugadores (+18 more)

### Community 21 - "react"
Cohesion: 0.11
Nodes (16): lucide-react, react, BackButton(), PageTitleProps, Checkbox, CheckboxProps, Dropdown(), DropdownOption (+8 more)

### Community 22 - "teams.ts"
Cohesion: 0.15
Nodes (14): @tanstack/react-query, getTeam(), getTeams(), LeagueRecord, mapTeam(), paginatedResponse, teamRecord, TEAM_QUERY_KEY() (+6 more)

### Community 23 - "leagues/actions.ts"
Cohesion: 0.16
Nodes (19): DELETE(), GET(), LeagueRouteContext, PATCH(), GET(), POST(), isPrismaError(), createLeague() (+11 more)

### Community 24 - "teams/actions.ts"
Cohesion: 0.16
Nodes (19): DELETE(), GET(), PATCH(), TeamRouteContext, GET(), POST(), createTeam(), deleteTeam() (+11 more)

### Community 25 - "schema.mjs"
Cohesion: 0.10
Nodes (19): FlashscoreMatchSchema, incidentSchema, isoDate, lineupSchema, matchInfoSchema, matchPeriodSchema, matchStatisticSchema, metricSchema (+11 more)

### Community 26 - "matches/actions.ts"
Cohesion: 0.12
Nodes (16): @prisma/adapter-pg, GET(), TeamMatchesRouteContext, db, getTeamMatches(), matchDetailsInclude, matchInclude, MatchWithDetails (+8 more)

### Community 27 - "team-box.tsx"
Cohesion: 0.17
Nodes (13): TeamRecord, TeamBox(), TeamBoxProps, team, TeamDetailCard(), TeamDetailCardProps, team, TeamList() (+5 more)

### Community 28 - "scraper.mjs"
Cohesion: 0.19
Nodes (15): assertCompleteCapture(), buildCapturePlan(), createBackgroundController(), runAutoExport(), completeData, waitForTabNavigation(), capturePageWhenReady(), captureRouteWithRetry() (+7 more)

### Community 29 - "importer.mjs"
Cohesion: 0.22
Nodes (15): getMatchData(), importFlashscoreMatch(), importLineups(), importOddsMarkets(), importPlayers(), importTeamStatistics(), normalizeMatchStatus(), normalizeOptions() (+7 more)

### Community 30 - "matches/actions.test.ts"
Cohesion: 0.17
Nodes (15): DELETE(), GET(), MatchRouteContext, PATCH(), GET(), POST(), createMatch(), deleteMatch() (+7 more)

### Community 31 - "FormResult"
Cohesion: 0.22
Nodes (10): FORM_RESULT_STYLES, FormBadge(), FormBadgeProps, RecentForm(), RecentFormProps, TeamFormBarsProps, FormResult, getMatchResult() (+2 more)

### Community 32 - "constants.mjs"
Cohesion: 0.26
Nodes (11): ALLOWED_MATCH_STATISTICS, COMPATIBLE_FLASHSCORE_SCHEMA_VERSIONS, FULL_TIME_PERIOD, MAIN_STATISTICS_SECTION, PERIOD_BY_SOURCE, SUPPORTED_FLASHSCORE_SCHEMA_VERSION, comparableValue(), flattenMatchStatistics() (+3 more)

### Community 33 - "manifest.json"
Cohesion: 0.15
Nodes (12): action, default_popup, default_title, background, service_worker, content_scripts, description, host_permissions (+4 more)

### Community 34 - "@prisma/client"
Cohesion: 0.22
Nodes (8): main(), seedCatalog(), catalog, dotenv, @prisma/client, main(), parseCliArguments(), DEFAULT_TIME_ZONE

### Community 35 - "teams/page.tsx"
Cohesion: 0.28
Nodes (7): TeamsPage(), useLeagues(), normalizeText(), TeamsTab, filterTeams(), FilterTeamsOptions, teams

### Community 36 - "ui/index.ts"
Cohesion: 0.22
Nodes (7): SliderProps, StatBox(), StatBoxProps, StatGrid(), StatGridProps, StatItem, stats

### Community 37 - "leagues.ts"
Cohesion: 0.26
Nodes (6): CATALOG_PAGE_SIZE, API_ROUTES, getLeagues(), leagues, LEAGUES_QUERY_KEY, queryClient

### Community 38 - "bottom-sheet-modal.tsx"
Cohesion: 0.24
Nodes (9): framer-motion, react-dom, BottomSheetModal(), BottomSheetModalProps, getServerSnapshot(), getSnapshot(), subscribe(), ProgressBar() (+1 more)

### Community 39 - "match-markets.tsx"
Cohesion: 0.27
Nodes (8): getMarkets(), Market, MarketOption, MatchMarkets(), MatchMarketsProps, MatchOdds, OddsButton(), OddsButtonProps

### Community 40 - "teams/components/index.ts"
Cohesion: 0.22
Nodes (6): RecommendedMarket(), RecommendedMarketProps, FORM_BAR_STYLES, TeamStatistics(), TeamStatisticsProps, TeamStat

### Community 41 - "date-picker.tsx"
Cohesion: 0.28
Nodes (7): class-variance-authority, DatePicker, DatePickerProps, datePickerVariants, Textarea, TextareaProps, textareaVariants

### Community 42 - "scrape-cli.mjs"
Cohesion: 0.46
Nodes (6): puppeteer-core, main(), parseScrapeCliArguments(), printProgress(), readUrls(), resolveChromePath()

### Community 43 - "popup.js"
Cohesion: 0.48
Nodes (6): extractButton, getSummaryMessage(), refreshStatus(), renderJob(), setStatus(), status

### Community 44 - "zod"
Cohesion: 0.29
Nodes (6): zod, CreateTeamInput, CreateTeamSchema, optionalNullableText, UpdateTeamInput, UpdateTeamSchema

### Community 45 - "register.tsx"
Cohesion: 0.38
Nodes (5): register(), RegisterContent(), Button, ButtonProps, buttonVariants

### Community 46 - "search-input.tsx"
Cohesion: 0.43
Nodes (5): SearchInput(), SearchInputProps, Input, InputProps, inputVariants

### Community 47 - "date.mjs"
Cohesion: 0.60
Nodes (4): getSeasonFromLocalDate(), getZonedParts(), toTimestamp(), zonedDateTimeToUtc()

### Community 49 - "generate-icons.mjs"
Cohesion: 0.40
Nodes (4): sharp, __dirname, jobs, OUT

### Community 50 - "importIncidents"
Cohesion: 0.83
Nodes (3): deduplicateIncidents(), importIncidents(), uniqueIncidentPlayers()

### Community 51 - "page.test.tsx"
Cohesion: 0.50
Nodes (3): TeamDetailPage(), mocks, team

### Community 52 - "matches-date-tabs.tsx"
Cohesion: 0.67
Nodes (3): MatchesDateTabs(), MatchesDateTabsProps, MatchDay

## Knowledge Gaps
- **273 isolated node(s):** `supabase`, `eslintConfig`, `completeData`, `manifest_version`, `name` (+268 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 314 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `teams/types.ts`, `app/layout.tsx`, `ROUTES`, `package.json`, `parsePaginationParams`, `constants/index.ts`, `bets-history.tsx`, `extractor.js`, `teams.ts`, `leagues/actions.ts`, `teams/actions.ts`, `schema.mjs`, `team-box.tsx`, `scraper.mjs`, `importer.mjs`, `matches/actions.test.ts`, `FormResult`, `constants.mjs`, `@prisma/client`, `teams/page.tsx`, `ui/index.ts`, `leagues.ts`, `scrape-cli.mjs`, `date.mjs`, `get-league-logo-url.ts`, `page.test.tsx`?**
  _High betweenness centrality (0.298) - this node is a cross-community bridge._
- **Why does `react` connect `react` to `cn`, `teams/types.ts`, `app/layout.tsx`, `login.tsx`, `ROUTES`, `package.json`, `constants/index.ts`, `bets-history.tsx`, `vitest`, `teams.ts`, `team-box.tsx`, `FormResult`, `teams/page.tsx`, `ui/index.ts`, `leagues.ts`, `bottom-sheet-modal.tsx`, `match-markets.tsx`, `teams/components/index.ts`, `date-picker.tsx`, `register.tsx`, `search-input.tsx`, `matches-date-tabs.tsx`?**
  _High betweenness centrality (0.176) - this node is a cross-community bridge._
- **Why does `@prisma/client` connect `@prisma/client` to `auth/actions.ts`, `package.json`, `scrape-cli.mjs`, `leagues/actions.ts`, `teams/actions.ts`, `matches/actions.ts`, `importer.mjs`?**
  _High betweenness centrality (0.060) - this node is a cross-community bridge._
- **What connects `supabase`, `eslintConfig`, `completeData` to the rest of the system?**
  _273 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `cn` be split into smaller, more focused modules?**
  _Cohesion score 0.1471861471861472 - nodes in this community are weakly interconnected._
- **Should `auth/actions.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07641196013289037 - nodes in this community are weakly interconnected._
- **Should `app/layout.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.08403361344537816 - nodes in this community are weakly interconnected._