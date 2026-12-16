# CookByChoice: Product Requirements Document (PRD)

> **Source note:** Items marked **[Confirmed]** come from the repository README. Items marked **[Assumed]** are reasonable inferences for a MERN recipe app and should be reconciled with the actual code before submission.

---

## 1. Overview

**Product name:** CookByChoice
**Type:** Full-stack web application (MERN: MongoDB, Express.js, React, Node.js) **[Confirmed]**
**Frontend:** https://cookbychoice-web.netlify.app/ **[Confirmed]**
**Backend API:** https://s62-sera-capstone-cookbychoice.onrender.com **[Confirmed]**

CookByChoice is a recipe discovery application that lets users find recipes based on the ingredients they already have at home. Instead of browsing multiple recipe sources, users enter their available ingredients and get real-time recipe suggestions, filtered by their preferences and dietary restrictions. **[Confirmed]**

## 2. Problem Statement

Many people struggle to decide what to cook with the ingredients they currently have. This leads to food waste, unnecessary grocery trips, repetitive meals, and decision fatigue. CookByChoice simplifies this by suggesting recipes from entered ingredients, user preferences, and dietary restrictions. **[Confirmed]**

## 3. Goals and Non-Goals

### Goals
1. Reduce the time from "what's in my kitchen?" to "I know what to cook" to under one minute.
2. Provide relevant recipe suggestions from a user-supplied ingredient list.
3. Respect dietary restrictions and preferences in every result.
4. Reduce food waste by making use of what users already own.
5. Offer a clean, responsive, easy-to-use interface.

### Non-Goals (v1)
- Grocery delivery or e-commerce integration.
- Meal planning calendars and nutrition tracking.
- Native mobile apps (the web app should be mobile-responsive instead).
- User-generated recipe moderation at scale.

## 4. Target Users and Personas

| Persona | Description | Key Need |
|---|---|---|
| **Busy Professional** | Comes home tired, limited time | Fast ideas from what's in the fridge |
| **Student / Beginner Cook** | Small pantry, low skill | Simple recipes, clear steps |
| **Diet-Conscious User** | Vegetarian, vegan, allergies, etc. | Safe, filtered results |
| **Budget-Conscious Household** | Wants to avoid waste | Use existing ingredients before buying more |

## 5. User Stories

| ID | As a... | I want to... | So that... | Priority |
|---|---|---|---|---|
| US-01 | user | enter ingredients I have | I get matching recipes | P0 |
| US-02 | user | see recipe suggestions in real time | I don't wait or navigate multiple pages | P0 |
| US-03 | user | open a recipe's details (ingredients, steps) | I can cook it | P0 |
| US-04 | user | set dietary restrictions/preferences | results exclude unsuitable recipes | P0 |
| US-05 | user | see which ingredients I'm missing | I can decide if the recipe is feasible | P1 |
| US-06 | user | create an account and log in **[Assumed]** | my preferences persist | P1 |
| US-07 | user | save favourite recipes **[Assumed]** | I can find them later | P1 |
| US-08 | user | filter by cuisine, cook time, difficulty **[Assumed]** | I narrow down choices | P2 |
| US-09 | user | use the app on my phone | I can browse while in the kitchen | P1 |
| US-10 | admin **[Assumed]** | manage recipe data | content stays accurate | P2 |

## 6. Functional Requirements

### 6.1 Ingredient Input
- FR-1: Users can add ingredients via a text input with autocomplete suggestions.
- FR-2: Users can remove individual ingredients and clear the list.
- FR-3: Input is normalised (case-insensitive, trimmed, singular/plural handled).

### 6.2 Recipe Suggestion
- FR-4: The system returns recipes ranked by match score (share of recipe ingredients the user has).
- FR-5: Results update in near real time when the ingredient list changes.
- FR-6: Each result shows title, image, matched/missing ingredient counts, and cook time.
- FR-7: Empty states are handled with helpful guidance.

### 6.3 Preferences and Dietary Filters
- FR-8: Users can select dietary restrictions (e.g., vegetarian, vegan, gluten-free, nut-free).
- FR-9: Filters are applied before ranking; excluded recipes never appear.
- FR-10: Preferences can be saved to a user profile **[Assumed]**.

### 6.4 Recipe Details
- FR-11: A detail view shows full ingredient list (with quantities), step-by-step instructions, servings, and time.
- FR-12: Missing ingredients are visually highlighted.

### 6.5 Accounts and Favourites **[Assumed]**
- FR-13: Registration and login with secure password handling and token-based sessions.
- FR-14: Authenticated users can save/unsave recipes and view their list.

## 7. Non-Functional Requirements

| Category | Requirement |
|---|---|
| **Performance** | Suggestions return in under 2 seconds (p95), excluding cold start |
| **Availability** | Best-effort on free-tier hosting; handle Render cold starts with a loading indicator |
| **Security** | Hashed passwords, JWT auth, input validation, CORS restricted to the frontend origin, secrets in environment variables |
| **Usability** | Responsive layout; WCAG-minded contrast and keyboard navigation |
| **Scalability** | Stateless API; indexed MongoDB queries; pagination of results |
| **Maintainability** | Separate `Client` and `backend` packages, consistent linting, documented API |
| **Compatibility** | Latest Chrome, Firefox, Safari, Edge; mobile browsers |

## 8. Success Metrics

| Metric | Target |
|---|---|
| Time to first recipe suggestion | < 60 seconds from landing |
| Search-to-detail click-through rate | > 40% |
| Returning users (30-day) | > 20% |
| API p95 latency | < 2 s |
| Critical bugs at release | 0 |

## 9. Assumptions, Dependencies, and Constraints

- **Stack:** MERN, with the frontend on Netlify and the backend on Render. **[Confirmed]**
- **Recipe data source:** either a seeded MongoDB collection or a third-party recipe API. **[Assumed; verify in code]**
- Free-tier hosting means cold starts and limited resources.
- Capstone timeline limits scope to the P0/P1 features.

## 10. Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Third-party API rate limits or downtime | Suggestions fail | Cache responses; fall back to local dataset |
| Free-tier cold starts | Slow first load | Loading state; optional keep-alive ping |
| Inaccurate dietary tagging | Safety concern for allergies | Display disclaimer; verify tags in data |
| Ingredient name mismatches | Poor matches | Normalisation and synonym mapping |
| Scope creep | Missed deadline | Lock P0/P1 scope; defer P2 |

## 11. Release Plan

| Phase | Scope |
|---|---|
| **MVP** | Ingredient input, suggestions, recipe detail, dietary filters |
| **v1.1** | Auth, favourites, saved preferences |
| **v1.2** | Cuisine/time filters, missing-ingredient view, shopping list |
| **Future** | Meal planning, AI substitutions, pantry tracking |

## 12. Open Questions

1. What is the recipe data source (own DB vs. external API)?
2. Is authentication implemented in the current build?
3. Which dietary restrictions must be supported at launch?
4. Are ingredient quantities considered in matching, or only names?