# HotSpots Beauty Booking

A beauty service booking application built with Next.js and TypeScript. Customers can browse available services, view service details, select a provider, choose an available date and time, and complete a booking.

## Technologies Used

| Area | Technology |
|---|---|
| Framework | Next.js (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS |
| UI Components | Reusable custom components |
| API Requests | Fetch API |
| Data Fetching | TanStack Query |
| Validation | Zod |
| Icons | Lucide React |

## Getting Started

Install the dependencies:

```bash
npm install
```

Create your environment file:

```bash
cp .env.example .env.local
```

Start the development server:

```bash
npm run dev
```

The application will be available at [http://localhost:3000](http://localhost:3000).

To check for TypeScript errors:

```bash
npm run typecheck
```

## Application Flow

1. **Home:** Explore popular services and available categories.
2. **Services:** Browse services, search, filter by category or price, and sort results.
3. **Service Details:** View service information, provider details, available dates and time slots.
4. **Booking:** Enter an email address and select an available time.
5. **Confirmation:** View the result of the booking request.

Search, filters and pagination are reflected in the URL, making it easier to revisit or share a particular view.

## Technical Decisions

- **Data validation:** Zod is used to validate API responses and form inputs before they are used in the application.
- **Data fetching:** TanStack Query manages API requests, caching, loading states, error handling and retries.
- **Booking flow:** TanStack Query mutations handle booking requests. Idempotency keys are used to prevent duplicate bookings when a request is retried.
- **Error handling:** The application handles failed requests and provides clear feedback. If a booking result is uncertain, the customer is informed rather than being shown a misleading confirmation.
- **Slot availability:** When a booking conflict occurs, available slots are refreshed so the customer can select another time.
- **Date and time handling:** Selected dates and available times are combined and converted using the provider's time zone before submitting a booking.
- **Accessibility:** The interface includes labelled controls, keyboard navigation for the calendar, visible focus states and screen-reader announcements.
