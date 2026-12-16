# CookByChoice: High-Level Design (HLD)

> **Source note:** The MERN stack and the Netlify/Render deployment are **[Confirmed]** from the README. Internal module boundaries, the recipe data source, and authentication are **[Assumed]** and should be checked against the `Client/` and `backend/` code.

---

## 1. Purpose

This document describes the overall architecture of CookByChoice: its components, how they interact, the data flow, deployment topology, and the cross-cutting concerns (security, performance, scalability).

## 2. Architecture Overview

CookByChoice is a three-tier web application following a client-server model:

1. **Presentation tier:** React single-page application (`Client/`), hosted on Netlify.
2. **Application tier:** Node.js + Express REST API (`backend/`), hosted on Render.
3. **Data tier:** MongoDB (likely MongoDB Atlas) for persistent storage. An optional external recipe API may supplement it. **[Assumed]**

### 2.1 System Context Diagram

```mermaid
flowchart LR
    U[User / Browser] -->|HTTPS| FE[React SPA<br/>Netlify]
    FE -->|REST / JSON| API[Express API<br/>Render]
    API -->|Mongoose| DB[(MongoDB)]
    API -.->|optional| EXT[External Recipe API]
```

### 2.2 Component Diagram

```mermaid
flowchart TB
    subgraph Client [Client: React]
        UI[Pages and Components]
        ST[State Management]
        SVC[API Service Layer<br/>axios/fetch]
        UI --> ST --> SVC
    end

    subgraph Server [Backend: Node + Express]
        RT[Routes]
        MW[Middleware<br/>CORS, auth, validation, errors]
        CT[Controllers]
        SV[Services<br/>matching and ranking]
        MD[Models<br/>Mongoose]
        RT --> MW --> CT --> SV --> MD
    end

    SVC -->|HTTPS| RT
    MD --> DB[(MongoDB)]
    SV -.-> EXT[External Recipe API]
```

## 3. Major Components

| Component | Responsibility | Technology |
|---|---|---|
| **React SPA** | UI, ingredient input, results display, routing, client state | React, React Router, CSS framework |
| **API Service Layer** | Centralised HTTP calls, token attachment, error handling | axios / fetch |
| **Express API** | REST endpoints, validation, business logic | Node.js, Express |
| **Matching Service** | Normalises ingredients, filters by diet, ranks recipes | Node.js module |
| **Auth Module** **[Assumed]** | Register/login, JWT issuance and verification | bcrypt, jsonwebtoken |
| **Database** | Stores users, recipes, favourites | MongoDB + Mongoose |
| **Hosting/CI** | Static hosting, API hosting, auto-deploy from GitHub | Netlify, Render |

## 4. Key Data Flows

### 4.1 Ingredient-Based Recipe Search

```mermaid
sequenceDiagram
    participant U as User
    participant C as React Client
    participant A as Express API
    participant S as Matching Service
    participant D as MongoDB

    U->>C: Enter ingredients and select diet filters
    C->>A: POST /api/recipes/search {ingredients, filters}
    A->>A: Validate and normalise input
    A->>S: findMatches(ingredients, filters)
    S->>D: Query recipes (diet filter + ingredient match)
    D-->>S: Candidate recipes
    S->>S: Compute match score, sort, paginate
    S-->>A: Ranked results
    A-->>C: 200 OK + JSON
    C-->>U: Render recipe cards
```

### 4.2 Authentication and Favourites **[Assumed]**

```mermaid
sequenceDiagram
    participant U as User
    participant C as Client
    participant A as API
    participant D as DB
    U->>C: Submit login form
    C->>A: POST /api/auth/login
    A->>D: Find user, compare bcrypt hash
    D-->>A: User record
    A-->>C: JWT
    C->>A: POST /api/favorites/:recipeId (Bearer JWT)
    A->>A: Verify JWT
    A->>D: Add favourite
    A-->>C: 200 OK
```

## 5. Data Architecture (Conceptual)

```mermaid
erDiagram
    USER ||--o{ FAVORITE : saves
    RECIPE ||--o{ FAVORITE : "saved as"
    USER {
        ObjectId _id
        string name
        string email
        string passwordHash
        array dietaryPreferences
    }
    RECIPE {
        ObjectId _id
        string title
        array ingredients
        array steps
        array dietTags
        string cuisine
        int cookTimeMins
        string imageUrl
    }
    FAVORITE {
        ObjectId userId
        ObjectId recipeId
        date createdAt
    }
```

Detailed schemas are in `LLD.md`.

## 6. API Surface (Summary)

| Area | Endpoints |
|---|---|
| Auth **[Assumed]** | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` |
| Recipes | `POST /api/recipes/search`, `GET /api/recipes/:id`, `GET /api/recipes` |
| Favourites **[Assumed]** | `GET /api/favorites`, `POST /api/favorites/:recipeId`, `DELETE /api/favorites/:recipeId` |
| Health | `GET /api/health` |

## 7. Deployment Architecture

```mermaid
flowchart LR
    DEV[Developer] -->|git push| GH[GitHub: main]
    GH -->|webhook| NL[Netlify Build<br/>Client/]
    GH -->|webhook| RN[Render Build<br/>backend/]
    NL --> CDN[Netlify CDN<br/>cookbychoice-web.netlify.app]
    RN --> SRV[Render Web Service<br/>s62-sera-capstone-cookbychoice.onrender.com]
    SRV --> ATLAS[(MongoDB Atlas)]
```

- **Frontend:** built from `Client/`, served via CDN.
- **Backend:** Node service on Render, configured through environment variables (`MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, `PORT`).
- **Environments:** local development and production. Staging is optional.

## 8. Cross-Cutting Concerns

### 8.1 Security
- Passwords hashed with bcrypt; JWT with expiry **[Assumed]**.
- CORS restricted to the Netlify origin.
- Request validation and sanitisation (e.g., express-validator/Joi) to prevent injection.
- Secrets only via environment variables; never committed.
- HTTPS enforced by both hosts.
- Rate limiting on auth and search endpoints.

### 8.2 Performance
- MongoDB indexes on `ingredients`, `dietTags`, and `title`.
- Pagination on result lists.
- Debounced search input on the client.
- Optional caching of popular searches.
- Handle Render free-tier cold starts with a loading UI.

### 8.3 Scalability
- Stateless API enables horizontal scaling behind a load balancer.
- DB scaling through Atlas tiers and read replicas if needed.

### 8.4 Reliability and Observability
- Centralised error-handling middleware with consistent error JSON.
- Structured logging (e.g., morgan/winston).
- `/api/health` endpoint for uptime monitoring.

### 8.5 Maintainability
- Clear separation: routes, controllers, services, models.
- Environment-based configuration.
- Linting/formatting and basic automated tests (Jest, Supertest, React Testing Library).

## 9. Technology Choices and Rationale

| Choice | Rationale |
|---|---|
| React | Component reuse, large ecosystem, fast interactive UI |
| Express/Node | Lightweight REST, single language across stack |
| MongoDB | Flexible documents suit recipes with variable ingredient and step arrays |
| Netlify / Render | Free-tier friendly, CI/CD from GitHub |

## 10. Risks and Trade-offs

| Concern | Trade-off |
|---|---|
| Document DB vs. relational | Flexible schema and fast iteration, but weaker joins; fine for this domain |
| Ingredient matching in-DB vs. in-app | In-DB is faster at scale; in-app is simpler to build and tune |
| Free-tier hosting | Zero cost, but cold starts and resource limits |
| External API dependency (if used) | Rich data, but rate limits and availability risk; mitigate with caching |

## 11. Future Enhancements

- Ingredient substitution suggestions.
- Pantry persistence and expiry reminders.
- Shopping list generation for missing ingredients.
- Personalised recommendations from favourites.
- Image-based ingredient recognition.