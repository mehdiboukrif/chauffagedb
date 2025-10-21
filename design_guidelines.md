# Design Guidelines: French Heating Equipment Comparison Platform

## Design Approach
**Reference-Based with Trust-First Principles**
Inspired by: Booking.com (comparison UI), Trustpilot (community reviews), HomeAdvisor (professional services)
Strategy: Combine warm, inviting aesthetics with professional comparison interfaces that build trust through community-contributed data.

## Color Palette

**Primary (Warm Comfort):**
- Primary Orange: 25 85% 55% (vibrant heating glow)
- Deep Brown: 25 40% 30% (professional grounding)
- Terracotta: 15 60% 50% (secondary warmth)

**Neutrals (Clean Background):**
- Light Cream: 35 20% 96% (soft background)
- Warm Gray: 30 8% 50% (text, dividers)
- Deep Charcoal: 25 15% 15% (headings, key text)

**Accents:**
- Success Green: 140 45% 45% (verified prices, savings)
- Alert Red: 0 70% 55% (important notices)

**Dark Mode:**
- Background: 25 20% 12%
- Surface: 25 15% 18%
- Inverted warm tones with reduced saturation

## Typography

**Font Stack:**
- Headings: 'Inter' (600-700 weight) - modern, professional
- Body: 'Inter' (400-500 weight) - excellent readability
- Data/Numbers: 'Inter' (500-600 weight) - clarity in comparisons

**Scale:**
- Hero: text-5xl to text-6xl (bold)
- Section Headers: text-3xl to text-4xl
- Card Titles: text-xl to text-2xl
- Body: text-base to text-lg
- Metadata/Labels: text-sm

## Layout System

**Spacing Primitives:** 
Tailwind units of 2, 4, 6, 8, 12, 16 for consistent rhythm

**Container Strategy:**
- Max-width: 7xl for full sections
- Content areas: 6xl for comparison tables
- Reading content: 4xl for article-style content

**Grid Patterns:**
- Equipment Cards: grid-cols-1 md:grid-cols-2 lg:grid-cols-3
- Comparison View: 2-column split (specs vs. details)
- Price Reports: Masonry-style cards showing community data

## Component Library

**Navigation:**
- Sticky header with warm gradient backdrop
- Clear CTA for "Submit Price Report" in primary orange
- Category dropdowns with icons (radiators, heat pumps, boilers)
- Search with autocomplete and filters

**Hero Section:**
Large, atmospheric image showing modern warm home interior with heating element visible
- Overlay: Semi-transparent dark gradient (bottom to top)
- Headline: Bold promise about finding best heating value
- Dual CTAs: "Compare Equipment" (primary) + "Submit Prices" (outline with blur background)
- Trust indicators: "15,000+ community price reports" badge

**Equipment Comparison Cards:**
- White background with subtle warm shadow
- Top: Equipment image (square aspect ratio)
- Badge system: "Community Verified" (green), "Best Value" (orange)
- Key specs in icon + number format
- Price range with community data count
- CTA: "View Details" (ghost button)
- Hover: Subtle lift with deeper shadow

**Price Report Submission Form:**
- Multi-step card interface
- Progress indicator with orange fill
- Field groups with warm border-left accent (4px)
- Upload receipt option with drag-drop zone
- Validation states using green/red accents
- Thank you state with community impact stats

**Comparison Table:**
- Sticky header with equipment images
- Alternating row backgrounds (cream vs. white)
- Expandable rows for detailed specs
- Price column highlighted with orange tint
- "Add to Compare" floating action button

**Community Data Visualization:**
- Price range charts with orange gradient fills
- Regional pricing maps (France departments)
- Timeline showing price trends
- User contribution statistics dashboard

**Trust Elements:**
- Verified badge system (checkmarks in green circles)
- User reputation scores next to submissions
- Photo verification indicators
- Moderator-approved stamps

**Footer:**
- Four-column layout: About, Equipment Types, Resources, Community
- Newsletter signup with warm input styling
- Social proof: "Join 50k+ French homeowners"
- Regional selector (French departments)
- Professional partnerships logos

## Images

**Hero Image:**
Yes - Full-width, high-quality photograph
Description: Modern French living room with visible radiator or underfloor heating indicators, warm ambient lighting, cozy atmosphere. Shot should emphasize comfort and warmth. Overlay with gradient for text readability.

**Equipment Category Images:**
Place in: Category navigation cards
Description: Clean product shots of heating equipment on white/cream background - modern radiators, heat pumps, boilers, thermostats

**Community Section:**
Place in: Trust/social proof section
Description: Authentic photos of French homes, diverse homeowners, installation scenarios (optional overlay with subtle warm filter)

**Background Patterns:**
Place in: Section dividers
Description: Subtle geometric patterns suggesting warmth waves or thermal radiation (very low opacity, decorative only)

## Interaction Patterns

**Micro-interactions:**
- Equipment cards: Scale on hover (transform: scale(1.02))
- Price submission: Checkmark animation on successful submission
- Comparison selection: Smooth fade-in to comparison bar
- Filter application: Instant results with subtle fade transition

**Scrolling:**
- Parallax on hero image (minimal, professional)
- Sticky comparison bar when scrolling equipment list
- Progress indicator for multi-section comparison pages

**Responsive Behavior:**
- Mobile: Single column with collapsible filters
- Tablet: 2-column grids, side drawer for filters
- Desktop: Full 3-column layouts with persistent filter sidebar

## Responsive Design Patterns

### Mobile-First Approach
All components are designed mobile-first using Tailwind's responsive breakpoints:
- **sm:** 640px (small tablets)
- **md:** 768px (tablets)
- **lg:** 1024px (small desktops)
- **xl:** 1280px (large desktops)

### Touch Targets
All interactive elements on mobile meet accessibility standards:
- **Minimum height:** 44px (h-11 in Tailwind) for buttons and inputs
- **Icon buttons:** Larger tap areas with p-2 padding on mobile
- **Touch-friendly spacing:** Increased gaps between interactive elements on small screens

### Component Patterns

**Header Navigation:**
- Mobile: Hamburger menu with Sheet drawer from right
- Desktop: Full horizontal navigation
- Breakpoint: Hidden navigation at md (768px)

**Filter Sidebar:**
- Mobile: Hidden by default, opens via floating button (bottom-right)
- Mobile: Sheet drawer from left with full-screen overlay
- Desktop: Persistent sidebar (w-80) on the left side
- Breakpoint: Hidden at md (768px), visible at md+

**Equipment Cards:**
- Mobile: Single column, reduced padding (p-4), smaller text
- Tablet: 2 columns at lg
- Desktop: 3 columns at xl
- Card padding: p-4 sm:p-6
- Grid gaps: gap-3 sm:gap-4 md:gap-6

**Comparison Panel:**
- Mobile: Floating badge (bottom-right, above filter button)
- Mobile: Bottom sheet on tap showing comparison details
- Desktop: Fixed panel (bottom-right, w-80) with full details
- Mobile z-index: bottom-20 to avoid overlapping filter button

**Equipment Detail Page:**
- Mobile: Single column layout, stacked sections
- Mobile: Flexible header buttons (flex-1 on mobile)
- Tablet/Desktop: 2/3 main + 1/3 sidebar layout at lg
- Form inputs: h-11 for better touch interaction
- Responsive price display: text-xl sm:text-2xl for scalability

### Layout Grids
**Equipment Grid Pattern:**
```
grid-cols-1 lg:grid-cols-2 xl:grid-cols-3
gap-3 sm:gap-4 md:gap-6
```

**Technical Specifications:**
```
grid-cols-1 sm:grid-cols-2
gap-4 sm:gap-6
```

### Typography Scaling
- Mobile headings: Reduced by 1 size (text-2xl → text-xl)
- Body text: Consistent across breakpoints
- Numbers/prices: Slight reduction on mobile for better fit

### Spacing System
- Container padding: px-3 sm:px-4 lg:px-8
- Section padding: py-4 sm:py-8
- Card spacing: space-y-4 sm:space-y-6
- Mobile bottom margin: mb-20 to account for floating buttons

### Floating Action Buttons
- Filter button: Fixed bottom-4 right-4, z-40, h-14 w-14 rounded-full
- Comparison badge: Fixed bottom-20 right-4, z-40 (above filter)
- Mobile-only: hidden md:hidden pattern

### Sheet/Drawer Behavior
- Filter drawer: Slides from left, w-[320px]
- Comparison drawer: Slides from bottom, h-[400px]
- Mobile navigation: Slides from right, full-width
- All sheets include proper overflow-y-auto for scrolling

## Page-Specific Layouts

**Homepage:**
Hero → Trust badges → Featured comparisons (3-col) → How it works (2-col asymmetric) → Community stats dashboard → Recent price reports (masonry) → Newsletter CTA → Footer

**Comparison Page:**
Breadcrumbs → Equipment selector → Sticky comparison table → Detailed specs accordion → Community price data → Similar alternatives → Footer

**Submit Price Page:**
Hero statement → Multi-step form (centered, max-w-2xl) → Impact visualization → Community guidelines → Footer

**Equipment Detail:**
Image gallery → Key specs grid → Community price range chart → Regional pricing map → Submit price CTA → Related equipment → Footer

This creates a distinctive, warm, trustworthy platform that encourages community participation while maintaining professional credibility for both consumers and heating professionals.