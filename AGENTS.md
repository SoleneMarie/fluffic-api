# AGENTS.md

## Projet Fluffic

Fluffic est une API NestJS 12 en TypeScript. Les modules métier actuellement présents sont `animals` et `organizations`; la gestion des images est dans `cloudinary`. La persistance utilise TypeORM avec PostgreSQL.

Avant de modifier une fonctionnalité, examiner ses modules, contrôleurs, services, DTO, entités, tests et migrations. S’appuyer sur l’implémentation actuelle et ses tests plutôt que de déduire une architecture ou un comportement depuis le nom d’un champ.

### Conventions du projet

- Garder l’organisation modulaire existante et placer les fichiers auprès du module auquel ils appartiennent.
- Les contrôleurs exposent les routes et délèguent le travail aux services.
- Utiliser les DTO et les décorateurs `class-validator` pour valider les entrées. `class-transformer` sert aux conversions explicites, notamment pour les corps multipart.
- La `ValidationPipe` globale de `src/common/config/configure-app.ts` active `whitelist`, `forbidNonWhitelisted` et `transform`. Préserver ces garanties lors de changements d’API.
- Les entités TypeORM décrivent le schéma utilisé par les repositories. Utiliser les migrations pour les changements de schéma destinés aux environnements persistants; ne pas activer `synchronize` hors des tests sans demande explicite.
- Respecter le tri des imports imposé par `eslint-plugin-simple-import-sort`.
- Garder les tests près du code en `*.spec.ts`; les scénarios HTTP e2e sont sous `test/`.
- Ajouter ou adapter des tests pour le comportement modifié, selon les conventions et les possibilités d’intégration déjà présentes.
- Les images sont gérées par Cloudinary. Préserver la validation de leur ordre, les limites d’upload et le nettoyage des fichiers concernés en cas d’échec.

### Règles métier constatées

- Un animal appartient à une organisation (`ManyToOne` non nullable).
- La création d’un animal initialise `adopted` et `deleted` à `false`.
- Les données d’animal comprennent notamment l’espèce, le genre, les tags, les informations de santé, les frais d’adoption, la localisation et un profil.
- Le profil animal contient des scores bornés par les enums de `src/enums/shared-enums.ts`, un indicateur `goodWithChildren` et une liste `incompatibleSpecies`.
- La recherche actuelle accepte des filtres par espèce, tags, genre et rayon géographique. Les coordonnées et le rayon doivent être fournis ensemble.
- Ne pas inventer de règles de matching ou d’adoption. Le dépôt ne contient actuellement ni module ou entité d’adoptant, ni service de matching. La présence de `adopted`, `deleted` ou `incompatibleSpecies` ne suffit pas à supposer un filtrage ou un calcul de compatibilité.
- Toute évolution de ces règles doit être justifiée par une demande et couverte par des tests.

## Travail de l’agent

- Ne pas entreprendre de refonte, de changement d’architecture ou de nettoyage hors du périmètre demandé.
- Ne pas ajouter de dépendance sans accord préalable. Vérifier d’abord si NestJS ou une dépendance déjà installée répond au besoin.
- Ne pas créer de commit ni pousser de branche sans autorisation explicite.
- Ne pas modifier des migrations déjà appliquées sans vérifier le besoin et les conséquences; privilégier une nouvelle migration pour un nouveau changement de schéma.
- Ne pas modifier les fichiers de configuration ou les scripts du projet sans nécessité liée à la demande.
- Signaler clairement les hypothèses, les limites de vérification et les commandes lancées.
- Avant toute modification, présenter brièvement l'approche envisagée lorsque la tâche implique plusieurs fichiers ou un choix architectural.
- Ne pas modifier le comportement métier existant sans demande explicite.
- Après chaque modification, expliquer les changements et indiquer les tests exécutés ainsi que leurs résultats.
- En cas d'incertitude sur une règle métier, demander confirmation plutôt que supposer.

## Commandes du projet

Depuis la racine du dépôt :

- `npm run test` : Jest en mode séquentiel, avec la configuration principale.
- `npm run test:e2e` : tests e2e avec `test/jest-e2e.json` et `NODE_ENV=test`.
- `npm run test:cov` : tests Jest avec couverture.
- `npm run lint` : ESLint sur le dépôt.
- `npm run build` : compilation NestJS.
- `npm run format` : Prettier sur `src/**/*.ts` et `test/**/*.ts`.

Les tests unitaires et d’intégration utilisent le motif Jest `*.spec.ts`. Les tests e2e sont lancés séparément. Ne pas lancer une commande susceptible d’altérer une base partagée sans vérifier sa configuration.

## NestJS

La version de NestJS du projet peut être plus récente que les connaissances disponibles. L’index de documentation est https://docs.nestjs.com/llms.txt; il renvoie vers les pages Markdown des chapitres.

Nest fournit des packages dédiés pour plusieurs besoins. Avant d’ajouter une bibliothèque ou une implémentation maison, vérifier la documentation Nest correspondant à la version du projet :

- Base de données : `@nestjs/typeorm`, `@nestjs/drizzle`, `@nestjs/mongoose`, `@nestjs/sequelize`.
- OpenAPI : `@nestjs/swagger`. GraphQL : `@nestjs/graphql`.
- WebSockets : `@nestjs/websockets`. Microservices : `@nestjs/microservices`.
- Authentification : `@nestjs/authentication`. Autorisation : `@nestjs/authorization`. Limitation de débit : `@nestjs/throttler`.
- Configuration : `@nestjs/config`. Cache : `@nestjs/cache-manager`. Vérifications de santé : `@nestjs/terminus`.
- Événements : `@nestjs/event-emitter`. E-mail : `@nestjs/mail`. Fichiers et stockage S3 : `@nestjs/storage`. Traductions : `@nestjs/i18n`.
- Résilience : `@nestjs/resilience`. Idempotence : `@nestjs/idempotency`. Outbox : `@nestjs/outbox`. Webhooks : `@nestjs/webhooks`.
- Files de tâches : `@nestjs/bullmq`. Planification : `@nestjs/schedule`. Verrous : `@nestjs/locks`. Workflows : `@nestjs/workflows`.
- IA : `@nestjs/ai`. Serveurs MCP : `@nestjs/mcp`.

Cette liste est une piste de vérification, pas une description des fonctionnalités installées ou utilisées. Pour le projet actuel, `@nestjs/config` et `@nestjs/typeorm` sont déjà utilisés. Ne pas ajouter les autres packages sans besoin confirmé et accord.

La validation actuelle utilise `class-validator` et `ValidationPipe`. NestJS prend aussi en charge Zod, Valibot, ArkType et les bibliothèques Standard Schema avec `StandardSchemaValidationPipe`; ne migrez pas le projet vers cette approche sans demande explicite.

`NodeAdapter` peut être envisagé pour les performances HTTP, mais l’application utilise actuellement `@nestjs/platform-express`. Ne changez pas d’adaptateur sans besoin démontré et accord.

Vérifier la compatibilité des versions NestJS et Node.js avant tout changement de modules ou de format de modules. Ne pas convertir le projet vers ESM simplement parce que des packages NestJS sont publiés en ESM.

## Production et observabilité

`NestJS Observe` n’est pas enregistré dans `src/app.module.ts` d’après la configuration actuelle. Ne pas installer ni configurer Observe au titre d’une tâche ordinaire.

Si une demande porte sur un incident ou les performances de la production, utiliser les traces, logs et métriques disponibles dans les outils du projet ou fournis par l’utilisateur. Si Observe est effectivement configuré ultérieurement, ses données peuvent compléter l’analyse; ne pas supposer qu’elles sont disponibles aujourd’hui.
