# Community Fest Site — Project Rules

## Tech Stack

- **React 18** with Vite for fast development and optimized production builds
- **TypeScript** for type-safe development across all source files
- **React Router v6** for client-side routing; routes live in `src/App.tsx`
- **Tailwind CSS v3** for styling; custom maroon/saffron theme extended in `tailwind.config.js`
- **shadcn/ui + Radix UI** for accessible, prebuilt UI components (Dialog, DropdownMenu, etc.)
- **lucide-react** for consistent iconography throughout the app
- **framer-motion** for smooth page transitions and micro-interactions
- **Vite server layer** (future) for API routes, webhooks, and server-side operations

## Library Usage Rules

### Styling & UI
- **Always use Tailwind CSS** for all styling needs — no inline styles unless absolutely necessary
- **Use shadcn/ui components** for common patterns (modals, dropdowns, forms, cards, etc.) — import from `@/components/ui/`
- **Never style with arbitrary values** when Tailwind utilities exist; prefer composable classes
- **Use the custom maroon/saffron color palette** defined in Tailwind config for theming consistency

### Icons & Assets
- **Use lucide-react** for all icons — do not use emoji, SVGs inline, or other icon libraries
- **Icon sizing**: use `size` prop (e.g., `<Icon size={16} />`) rather than CSS classes

### Animations & Motion
- **Use framer-motion** for page transitions, entrance animations, and interactive feedback
- **Keep animations subtle** — avoid excessive motion that impacts performance or accessibility
- **Use `AnimatePresence`** for mount/unmount transitions on route changes

### Routing
- **All routes defined in `src/App.tsx`** — do not create separate route files
- **Use `<Link>` from react-router-dom** for internal navigation — never `<a>` tags
- **Lazy load page components** with `React.lazy()` and `<Suspense>` for code splitting

### State Management
- **Use React Context** for global state (auth, content) — see existing `src/context/` patterns
- **Use local `useState`/`useReducer`** for component-level state
- **No external state libraries** (Redux, Zustand) unless complexity warrants it

### File Organization
- **Pages**: `src/pages/` — route-level components
- **Components**: `src/components/` — reusable UI components; subfolders for feature-specific components
- **Context**: `src/context/` — React Context providers
- **Utils**: `src/utils/` — pure utility functions
- **Config/Data**: `src/config.js` or `src/data/` — constants and default content

### TypeScript
- **Use `.tsx`/`.ts` extensions** for all new files
- **Define prop interfaces** for all reusable components
- **Avoid `any` types** — use proper type annotations or `unknown` with type guards

### No External Dependencies For
- Form handling — use controlled React state with shadcn/ui Form components
- Date handling — use native `Intl` APIs or a lightweight date utility if needed
- HTTP requests — use native `fetch` for simple cases; add axios only if interceptors are needed
