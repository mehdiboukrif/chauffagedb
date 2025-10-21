# Overview

ChauffageDB is a comprehensive heating equipment database and comparison platform built for the French market. The application provides a searchable catalog of heating equipment including boilers, heat pumps, and wood-burning systems, with detailed technical specifications, pricing information, and certification data. Users can filter equipment by brand, type, efficiency ratings, power output, and other criteria, save favorites, and compare multiple units side-by-side.

# User Preferences

Preferred communication style: Simple, everyday language.

# Recent Changes

## Responsive Design Implementation (October 21, 2025)
Completed comprehensive mobile, tablet, and desktop responsive interface optimization:

### Components Updated
- **Header**: Mobile hamburger menu with Sheet drawer navigation, full nav visible on desktop (md+)
- **FilterSidebar**: Hidden on mobile with floating filter button (bottom-4 right-4), Sheet drawer from left; persistent aside on desktop
- **EquipmentCard**: Responsive layout with touch-friendly buttons (min 44px height), flexible grid display
- **ComparisonPanel**: Floating badge + bottom Sheet on mobile, fixed card on desktop

### Pages Updated
- **Home**: Responsive grid (1 col mobile, 2 col lg, 3 col xl), mobile filter button, adaptive spacing
- **Equipment Detail**: Single column mobile, 2/3 + 1/3 desktop layout, responsive forms
- **Favorites**: New page created with same responsive patterns, integrated into navigation
- **Admin**: Mobile-optimized header (icon-only logout on mobile), responsive forms, touch-friendly buttons (h-11), adaptive spacing (p-3 sm:p-6), scaled typography

### Design System
- Mobile-first approach using Tailwind breakpoints: sm (640px), md (768px), lg (1024px), xl (1280px)
- Touch targets: Minimum 44px height for all interactive elements
- Responsive spacing pattern: px-3 sm:px-4 lg:px-8
- Typography scaling: Reduced sizes on mobile (text-base sm:text-lg for titles)
- Floating action buttons positioned to avoid overlap

### Bug Fixes
- Created missing /favorites route and page
- Fixed FilterSidebar duplication on tablet/desktop by conditional rendering based on isMobile hook
- Fixed admin page blank screen issue caused by missing Download icon import

### Future Improvements (Architect Recommendations)
- Add aria-labels to icon-only controls for better screen-reader accessibility
- Improve query consistency in Favorites page (use default fetcher)
- Add automated tests for FilterSidebar single-instance assertion

# System Architecture

## Frontend Architecture
The client-side application is built with React 18 and TypeScript, using Vite as the build tool and development server. The UI leverages shadcn/ui components built on top of Radix UI primitives for consistent, accessible design patterns. Styling is handled through Tailwind CSS with custom CSS variables for theming and a warm, professional color palette suitable for the heating industry.

State management follows React best practices with hooks for local state and TanStack Query for server state management and caching. The application uses Wouter for lightweight client-side routing, providing navigation between the equipment catalog, individual equipment details, comparison views, and favorites.

The component architecture is modular with reusable UI components in `/components/ui/`, business logic components in `/components/`, and page-level components in `/pages/`. Custom hooks in `/hooks/` handle cross-cutting concerns like favorites management, comparison state, and mobile responsiveness.

## Backend Architecture
The server is built with Express.js and TypeScript, following a layered architecture pattern. The main server file sets up middleware for JSON parsing, request logging, and error handling. Routes are organized in a separate module that defines RESTful endpoints for equipment, brands, equipment types, and user favorites.

The storage layer abstracts database operations through an interface-based design, making it easy to swap implementations or add caching layers. The current implementation uses raw SQL queries through Drizzle ORM for type-safe database operations.

Data validation is handled using Zod schemas for both request parameters and database operations, ensuring type safety throughout the application stack.

## Database Design
The PostgreSQL database schema centers around equipment catalog management with the following core entities:

- **Equipment**: Contains technical specifications (ETAS efficiency, power ranges, COP/SEER ratings), pricing information, installation requirements, and certification data
- **Brands**: Manufacturer information with website URLs and optional logo storage
- **Equipment Types**: Categorized heating system types (boilers, heat pumps, wood systems) with UI color coding
- **Users**: Basic user accounts with role-based access (user vs professional)
- **User Favorites**: Many-to-many relationship for saved equipment
- **Comparisons**: Persistent comparison lists for users

The schema uses UUIDs for primary keys and includes proper foreign key relationships. Decimal types are used for precise numerical data like efficiency ratings and pricing.

## Data Import and Integration
The application includes a Google Sheets integration service for bulk equipment data import. This allows administrators to maintain equipment catalogs in spreadsheets and import them directly into the database. The import service includes data validation, error reporting, and preview functionality.

## Filtering and Search
Advanced filtering capabilities allow users to search by text, filter by multiple criteria (brand, type, efficiency ranges, power output, price), and sort results. The filtering system uses query parameters for deep linking and maintains state across navigation.

The comparison system allows users to select up to 4 equipment items for side-by-side comparison, with state persisted in localStorage and synchronized across browser sessions.

# External Dependencies

## Core Runtime Dependencies
- **@neondatabase/serverless**: PostgreSQL database driver optimized for serverless environments
- **drizzle-orm**: Type-safe ORM for database operations with PostgreSQL dialect
- **express**: Web application framework for the Node.js backend
- **@tanstack/react-query**: Server state management and caching for React

## UI and Design System
- **@radix-ui/***: Comprehensive set of accessible UI primitives (dialogs, dropdowns, forms, navigation)
- **tailwindcss**: Utility-first CSS framework for styling
- **class-variance-authority**: Type-safe variant API for component styling
- **lucide-react**: Modern icon library

## Development and Build Tools
- **vite**: Fast build tool and development server
- **typescript**: Static type checking
- **@vitejs/plugin-react**: React integration for Vite
- **@replit/vite-plugin-runtime-error-modal**: Development error overlay
- **@replit/vite-plugin-cartographer**: Replit-specific development tooling

## Form and Data Handling
- **react-hook-form**: Performant form library with minimal re-renders
- **@hookform/resolvers**: Validation resolvers for form integration
- **zod**: Schema validation and type inference
- **date-fns**: Date manipulation and formatting utilities

## Optional Integrations
- **googleapis**: Google Sheets API integration for data import (requires API key configuration)
- **wouter**: Lightweight client-side routing
- **cmdk**: Command palette component for enhanced UX