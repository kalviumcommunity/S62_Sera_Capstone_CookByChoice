# CookByChoice: Low-Level Design (LLD)

> **Source note:** The repo layout (`Client/`, `backend/`) and the MERN stack are **[Confirmed]**. File names, schemas, endpoints, and algorithms below are a **proposed design [Assumed]** and should be aligned with the real code. Update names where they differ.

---

## 1. Repository Structure

```
S62_Sera_Capstone_CookByChoice/
├── Client/                     # React frontend
│   ├── public/
│   └── src/
│       ├── components/
│       │   ├── IngredientInput.jsx
│       │   ├── IngredientChips.jsx
│       │   ├── DietFilter.jsx
│       │   ├── RecipeCard.jsx
│       │   ├── RecipeList.jsx
│       │   ├── RecipeDetail.jsx
│       │   ├── Navbar.jsx
│       │   └── Loader.jsx
│       ├── pages/
│       │   ├── Home.jsx
│       │   ├── Results.jsx
│       │   ├── RecipePage.jsx
│       │   ├── Login.jsx
│       │   ├── Register.jsx
│       │   └── Favorites.jsx
│       ├── context/            # AuthContext, SearchContext
│       ├── services/api.js     # axios instance + API calls
│       ├── hooks/              # useDebounce, useAuth
│       ├── App.jsx
│       └── main.jsx
├── backend/
│   ├── config/db.js
│   ├── models/{User,Recipe}.js
│   ├── controllers/{auth,recipe,favorite}Controller.js
│   ├── routes/{auth,recipe,favorite}Routes.js
│   ├── middleware/{auth,validate,errorHandler}.js
│   ├── services/{matchService,normalizeService}.js
│   ├── utils/{asyncHandler,ApiError}.js
│   ├── seed/recipes.json
│   └── server.js
├── Readme.md
├── package.json
└── package-lock.json
```

## 2. Database Design (MongoDB + Mongoose)

### 2.1 `User` Model

```js
const userSchema = new Schema({
  name:  { type: String, required: true, trim: true, maxlength: 60 },
  email: { type: String, required: true, unique: true, lowercase: true, index: true },
  passwordHash: { type: String, required: true, select: false },
  dietaryPreferences: {
    type: [String],
    enum: ['vegetarian','vegan','gluten-free','dairy-free','nut-free','egg-free'],
    default: []
  },
  favorites: [{ type: Schema.Types.ObjectId, ref: 'Recipe' }]
}, { timestamps: true });
```

### 2.2 `Recipe` Model

```js
const recipeSchema = new Schema({
  title:        { type: String, required: true, index: 'text' },
  description:  String,
  imageUrl:     String,
  cuisine:      { type: String, index: true },
  cookTimeMins: Number,
  servings:     Number,
  difficulty:   { type: String, enum: ['easy','medium','hard'] },
  dietTags:     { type: [String], index: true },
  ingredients: [{
    name:     { type: String, required: true },   // normalised, lowercase
    quantity: String,
    optional: { type: Boolean, default: false }
  }],
  ingredientNames: { type: [String], index: true }, // denormalised for fast matching
  steps: [{ order: Number, text: String }]
}, { timestamps: true });
```

**Indexes:** `ingredientNames` (multikey), `dietTags` (multikey), `title` (text), `cuisine`.

## 3. REST API Specification

Base URL: `/api`. All responses are JSON.

### 3.1 Auth **[Assumed]**

| Method | Path | Auth | Body | Success |
|---|---|---|---|---|
| POST | `/auth/register` | No | `{name,email,password}` | `201 {token,user}` |
| POST | `/auth/login` | No | `{email,password}` | `200 {token,user}` |
| GET | `/auth/me` | Yes | none | `200 {user}` |
| PATCH | `/auth/preferences` | Yes | `{dietaryPreferences:[]}` | `200 {user}` |

### 3.2 Recipes

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/recipes/search` | No | Ingredient-based search |
| GET | `/recipes/:id` | No | Recipe detail |
| GET | `/recipes?cuisine=&maxTime=&page=&limit=` | No | Browse/filter |

**`POST /recipes/search` request**
```json
{
  "ingredients": ["tomato", "onion", "paneer"],
  "filters": { "diet": ["vegetarian"], "maxTime": 45, "cuisine": "indian" },
  "page": 1,
  "limit": 12
}
```

**Response**
```json
{
  "page": 1,
  "total": 37,
  "results": [
    {
      "_id": "665f...",
      "title": "Paneer Butter Masala",
      "imageUrl": "https://...",
      "cookTimeMins": 35,
      "matchScore": 0.83,
      "matchedIngredients": ["tomato","onion","paneer"],
      "missingIngredients": ["butter","cream"]
    }
  ]
}
```

### 3.3 Favourites **[Assumed]**

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/favorites` | Yes | List saved recipes |
| POST | `/favorites/:recipeId` | Yes | Add favourite (idempotent) |
| DELETE | `/favorites/:recipeId` | Yes | Remove favourite |

### 3.4 Error Format

```json
{ "success": false, "message": "Validation failed", "errors": [{ "field": "email", "msg": "Invalid email" }] }
```

| Code | Meaning |
|---|---|
| 400 | Validation error |
| 401 | Missing/invalid token |
| 404 | Resource not found |
| 409 | Duplicate (e.g., email exists) |
| 429 | Rate limit exceeded |
| 500 | Unexpected server error |

## 4. Backend Module Design

### 4.1 `server.js` bootstrap

```js
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json({ limit: '100kb' }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 300 }));
app.use('/api/auth', authRoutes);
app.use('/api/recipes', recipeRoutes);
app.use('/api/favorites', favoriteRoutes);
app.get('/api/health', (_, res) => res.json({ status: 'ok' }));
app.use(errorHandler);
```

### 4.2 Middleware

| Middleware | Role |
|---|---|
| `auth.js` | Reads `Authorization: Bearer <jwt>`, verifies, attaches `req.user` |
| `validate.js` | Runs schema validation (Joi/express-validator), returns 400 on failure |
| `errorHandler.js` | Maps `ApiError` and unknown errors to the standard error format |

### 4.3 `normalizeService`

```
normalize(input):
  s = input.trim().toLowerCase()
  s = remove punctuation and quantities ("2 cups of" -> "")
  s = singularize(s)               // tomatoes -> tomato
  s = synonymMap[s] ?? s           // capsicum -> bell pepper
  return s
```

### 4.4 `matchService`: Matching and Ranking Algorithm

```
search(userIngredients, filters, page, limit):
  U = set(normalize(i) for i in userIngredients)

  query = { ingredientNames: { $in: [...U] } }
  if filters.diet:    query.dietTags = { $all: filters.diet }
  if filters.cuisine: query.cuisine = filters.cuisine
  if filters.maxTime: query.cookTimeMins = { $lte: filters.maxTime }

  candidates = Recipe.find(query).lean()

  for r in candidates:
    required = r.ingredients.filter(i => !i.optional).map(i => i.name)
    matched  = required ∩ U
    missing  = required − U
    r.matchScore = |matched| / |required|

  sort by matchScore DESC, |missing| ASC, cookTimeMins ASC
  return paginate(candidates, page, limit)
```

**Complexity:** O(N·k) for N candidates with k ingredients each. Candidate count is bounded by indexed filters and pagination. For larger datasets, move scoring into a MongoDB aggregation pipeline.

**Optional enhancement:** treat pantry staples (salt, water, oil) as always available.

### 4.5 Auth Controller (pseudocode)

```
register(req):
  if User.exists(email) -> 409
  hash = bcrypt.hash(password, 10)
  user = User.create({name, email, passwordHash: hash})
  token = jwt.sign({id: user._id}, JWT_SECRET, {expiresIn: '7d'})
  return 201 {token, user}

login(req):
  user = User.findOne({email}).select('+passwordHash')
  if !user or !bcrypt.compare(password, user.passwordHash) -> 401
  return 200 {token, user}
```

## 5. Frontend Design

### 5.1 Routing

| Route | Page | Access |
|---|---|---|
| `/` | Home (ingredient input) | Public |
| `/results` | Results list | Public |
| `/recipe/:id` | Recipe detail | Public |
| `/login`, `/register` | Auth forms | Public |
| `/favorites` | Saved recipes | Protected |

### 5.2 Component Hierarchy

```mermaid
flowchart TD
    App --> Navbar
    App --> Routes
    Routes --> Home
    Routes --> Results
    Routes --> RecipePage
    Routes --> Favorites
    Home --> IngredientInput
    Home --> IngredientChips
    Home --> DietFilter
    Results --> RecipeList
    RecipeList --> RecipeCard
    RecipePage --> RecipeDetail
```

### 5.3 State Management

| State | Location | Notes |
|---|---|---|
| `ingredients[]`, `filters` | `SearchContext` | Shared by Home and Results |
| `user`, `token` | `AuthContext` | Token persisted in `localStorage` |
| `results`, `loading`, `error` | Local component state or custom hook | Re-fetched on input change |

### 5.4 Key Component Contracts

| Component | Props | Behaviour |
|---|---|---|
| `IngredientInput` | `onAdd(name)` | Trims text, ignores duplicates, adds on Enter or comma |
| `IngredientChips` | `items`, `onRemove(name)` | Renders removable chips |
| `DietFilter` | `selected`, `onChange` | Multi-select checkboxes |
| `RecipeCard` | `recipe` | Shows image, title, match %, missing count; links to detail |
| `RecipeDetail` | `recipe`, `userIngredients` | Highlights owned vs. missing ingredients |

### 5.4.1 API Service

```js
const api = axios.create({ baseURL: import.meta.env.VITE_API_URL });
api.interceptors.request.use(cfg => {
  const t = localStorage.getItem('token');
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});
export const searchRecipes = (payload) => api.post('/recipes/search', payload);
export const getRecipe     = (id)      => api.get(`/recipes/${id}`);
```

### 5.5 UX Details

- 400 ms debounce on search triggers.
- Skeleton/loader during fetch, plus a "waking up server" message for cold starts.
- Empty state: "No matches. Try removing a filter or adding more ingredients."
- Responsive grid: 1 column on mobile, 2 on tablet, 3 to 4 on desktop.

## 6. Sequence: Search Request (Detailed)

```mermaid
sequenceDiagram
    participant UI as IngredientInput
    participant Ctx as SearchContext
    participant API as api.js
    participant R as recipeRoutes
    participant V as validate
    participant C as recipeController
    participant M as matchService
    participant DB as MongoDB

    UI->>Ctx: addIngredient("tomato")
    Ctx->>API: searchRecipes(payload) [debounced]
    API->>R: POST /api/recipes/search
    R->>V: validate body
    V->>C: search()
    C->>M: search(ingredients, filters)
    M->>DB: Recipe.find(query).lean()
    DB-->>M: docs
    M-->>C: ranked and paginated
    C-->>API: 200 JSON
    API-->>Ctx: results
    Ctx-->>UI: re-render RecipeList
```

## 7. Configuration

| Variable | Where | Purpose |
|---|---|---|
| `PORT` | backend | Server port |
| `MONGO_URI` | backend | MongoDB connection string |
| `JWT_SECRET` | backend | Token signing key |
| `CLIENT_URL` | backend | Allowed CORS origin |
| `VITE_API_URL` (or `REACT_APP_API_URL`) | Client | API base URL |

## 8. Validation Rules

| Field | Rule |
|---|---|
| `email` | Valid format, unique |
| `password` | Minimum 8 characters |
| `ingredients[]` | 1 to 30 items, each 2 to 40 characters |
| `filters.diet[]` | Must be in the allowed enum |
| `limit` | 1 to 50, default 12 |

## 9. Testing Strategy

| Level | Tools | Targets |
|---|---|---|
| Unit | Jest | `normalizeService`, `matchService` scoring |
| API | Jest + Supertest | Auth flows, search endpoint, error codes |
| Component | React Testing Library | IngredientInput, RecipeCard, DietFilter |
| Manual/E2E | Postman, browser | Full search-to-detail flow, cold-start behaviour |

**Key test cases**
- Duplicate or differently-cased ingredients collapse to one.
- A recipe whose ingredients are all matched has a score of 1.0.
- A vegan filter never returns recipes without the `vegan` tag.
- An invalid token returns 401.
- An empty ingredient list returns 400.

## 10. Error Handling and Logging

- All async handlers wrapped with `asyncHandler` to forward errors to `errorHandler`.
- Operational errors use `ApiError(status, message)`; unexpected errors return a generic 500 and are logged with stack traces.
- Request logging with `morgan` in development and structured logs in production.

## 11. Security Checklist

- [ ] Passwords hashed with bcrypt (cost 10 or higher)
- [ ] JWT secret stored in environment, token expiry set
- [ ] CORS limited to the production frontend origin
- [ ] Input validated and sanitised (including NoSQL operator injection, e.g. `express-mongo-sanitize`)
- [ ] `helmet` enabled
- [ ] Rate limiting on auth and search
- [ ] No secrets committed to the repo (`.env` in `.gitignore`)

## 12. Open Items to Reconcile with the Code

1. Actual file and folder names in `Client/` and `backend/`.
2. Recipe source: seeded DB or external API (changes `matchService` and the schema).
3. Whether auth and favourites are implemented.
4. Bundler (Vite vs. Create React App) and the matching env-var prefix.
5. Final list of supported dietary tags.