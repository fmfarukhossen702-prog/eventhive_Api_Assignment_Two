# EventHive API — Assignment 2

EventHive হলো event তৈরি, খোঁজা এবং ticket booking পরিচালনার জন্য একটি REST API। এতে attendee ও organizer role, JWT authentication, event seat inventory এবং booking cancellation রয়েছে।

## প্রজেক্টের লিংক

- **GitHub:** https://github.com/fmfarukhossen702-prog/eventhive_Api_Assignment_Two
- **Live API:** `[Deploy করার পর এখানে URL বসান]`
- **JWT Authentication Flow:** [ভিডিও দেখুন](https://drive.google.com/file/d/1CiPNTB1B4Al0HDKQ_bzYhgvcvG1IstkH/view?usp=drive_link)
- **Role-Based Authorization:** [ভিডিও দেখুন](https://drive.google.com/file/d/1Fr9d4tbnFb8NduRbY6NwWmnS0WoonE5Y/view?usp=drive_link)

Deploy করার পর Live API placeholder-টির জায়গায় আসল public URL বসাও।

## ব্যবহৃত প্রযুক্তি

- Node.js 22.x বা 24.x
- TypeScript (strict mode)
- Express 5
- PostgreSQL ও `pg` connection pool
- bcrypt password hashing
- JWT authentication

## লোকাল সেটআপ

1. Repository clone করে project directory-তে যাও।
2. Dependency install করো:

   ```powershell
   npm install
   ```

3. `.env.example` কপি করে `.env` তৈরি করো:

   ```powershell
   Copy-Item .env.example .env
   ```

4. `.env`-এ নিজের PostgreSQL connection string, JWT secret, expiry এবং port বসাও:

   ```env
   DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DATABASE
   JWT_SECRET=replace-with-a-long-random-secret
   JWT_EXPIRES_IN=7d
   PORT=8000
   ```

   আসল `.env` বা credential কখনো GitHub-এ push কোরো না। `.gitignore`-এ `.env` বাদ দেওয়া আছে।

5. PostgreSQL চালু আছে নিশ্চিত করে development server চালাও:

   ```powershell
   npm run dev
   ```

   API-এর base URL হবে `http://localhost:8000` (অথবা `.env`-এর `PORT` অনুযায়ী)।

TypeScript যাচাই করতে:

```powershell
npx tsc --noEmit
```

Server চালুর সময় `src/config/db.ts` প্রয়োজনীয় table তৈরি করে। চাইলে একই database schema `schema.sql` থেকে একবারে চালানো যায়।

`psql` ইনস্টল করা থাকলে schema হাতে চালানোর command:

```powershell
$env:DATABASE_URL = "postgresql://USER:PASSWORD@HOST:5432/DATABASE"
psql $env:DATABASE_URL -f schema.sql
```

## Authentication

প্রথমে `/api/v1/auth/signup` দিয়ে account তৈরি করে `/api/v1/auth/login` দিয়ে token নাও। Protected endpoint-এ header দাও:

```http
Authorization: Bearer <JWT_TOKEN>
```

Raw token (`Authorization: <JWT_TOKEN>`) format-ও গ্রহণ করা হয়। `attendee`-রা event browse ও booking করতে পারে; `organizer` event তৈরি, update ও delete করতে পারে। Organizer নিজের event বুক করতে পারে না।

## API Endpoints

সব response-এর সাধারণ format:

```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```
Validation error-এর format:

```json
{
  "success": false,
  "message": "Validation failure",
  "errors": [
    { "field": "field_name", "message": "কী সমস্যা হয়েছে" }
  ]
}
```

### 1. User Registration

`POST /api/v1/auth/signup` — Public

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

`role` বাদ দিলে `attendee` হবে। অনুমোদিত role: `attendee`, `organizer`।

- **201:** `User registered successfully`; `data`-তে `id`, `name`, `email`, `role`, `created_at`, `updated_at` থাকে।
- **400:** validation failure
- **409:** email আগেই নিবন্ধিত

সফল response:

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```

### 2. User Login

`POST /api/v1/auth/login` — Public

```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

- **200:** `Login successful`; `data`-তে `{ "token": "...", "user": { "id", "name", "email", "role" } }`
- **400:** validation failure
- **401:** email বা password ভুল হলে একই error message

সফল response:

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "<JWT_TOKEN>",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}
```

### 3. Create Event

`POST /api/v1/events` — শুধু organizer; JWT প্রয়োজন

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Enterprise TypeScript patterns.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500
}
```

`organizer_id` token থেকে নেওয়া হয় এবং `available_seats` শুরুতে `total_seats`-এর সমান হয়।

- **201:** `Event created successfully`; `data`-তে event fields, `organizer_id`, `available_seats`, timestamps থাকে।
- **400:** validation failure
- **401:** token অনুপস্থিত বা invalid
- **403:** caller organizer নয়

সফল response:

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Enterprise TypeScript patterns.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

### 4. Get All Events

`GET /api/v1/events` — Public

ঐচ্ছিক search: `GET /api/v1/events?search=TypeScript`

`search` title ও description-এ case-insensitive partial match করে। ফলাফল `created_at` অনুযায়ী newest first। কোনো ফল না থাকলে `data: []`।

- **200:** `Events retrieved successfully`; `data` event-এর array

সফল response-এর `data`-তে event array থাকে:

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Enterprise TypeScript patterns.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  ]
}
```

### 5. Get Single Event

`GET /api/v1/events/:id` — Public

- **200:** `Event retrieved successfully`; `data`-তে event fields এবং `organizer: { id, name, email }`
- **400:** invalid ID
- **404:** event পাওয়া যায়নি

সফল response:

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Enterprise TypeScript patterns.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com"
    },
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

### 6. Update Event

`PATCH /api/v1/events/:id` — event-এর মালিক organizer; JWT প্রয়োজন

নিচের field-গুলোর অন্তত একটি পাঠাতে হবে:

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

অনুমোদিত field: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`। শুধু পাঠানো field বদলায়। `total_seats` বদলালে `available_seats = নতুন total_seats - confirmed tickets sold`; sold ticket-এর চেয়ে কম capacity গ্রহণযোগ্য নয়। Price বদলালে আগের booking-এর `total_price` বদলায় না।

- **200:** `Event updated successfully`; `data`-তে updated event
- **400:** validation failure, empty body, বা sold ticket-এর চেয়ে কম capacity
- **401:** token অনুপস্থিত বা invalid
- **403:** event-এর মালিক নন
- **404:** event পাওয়া যায়নি

সফল response:

```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Masterclass",
    "description": "Enterprise TypeScript patterns.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 60,
    "available_seats": 60,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T11:00:00.000Z"
  }
}
```

### 7. Delete Event

`DELETE /api/v1/events/:id` — event-এর মালিক organizer; JWT প্রয়োজন

Confirmed booking থাকলে event delete করা যাবে না। Confirmed booking না থাকলে event ও তার cancelled booking delete হয়।

- **200:** `Event deleted successfully`; `data: null`
- **400:** confirmed booking থাকায় delete নিষিদ্ধ
- **401:** token অনুপস্থিত বা invalid
- **403:** event-এর মালিক নন
- **404:** event পাওয়া যায়নি

সফল response:

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

### 8. Book Event Tickets

`POST /api/v1/bookings` — attendee বা organizer; JWT প্রয়োজন

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

Event-এর মালিক organizer নিজের event বুক করতে পারে না। Event-এর তারিখ পার হয়ে গেলে বা পর্যাপ্ত seat না থাকলে booking প্রত্যাখ্যান হয়। Booking সফল হলে `total_price` গণনা হয় এবং `available_seats` কমে।

- **201:** `Tickets booked successfully`; `data`-তে booking fields (`id`, `event_id`, `attendee_id`, `tickets_booked`, `total_price`, `status`, timestamps)
- **400:** validation failure, event পার হয়ে যাওয়া বা seat অপর্যাপ্ত
- **401:** token অনুপস্থিত বা invalid
- **403:** নিজের event বুক করার চেষ্টা
- **404:** event পাওয়া যায়নি

সফল response:

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```

### 9. Get User Bookings

`GET /api/v1/bookings` — যেকোনো authenticated user; JWT প্রয়োজন

শুধু token-এর user-এর booking-গুলো newest first আসে। প্রতিটি booking-এ nested `event` object-এর fields: `id`, `title`, `date`, `location`। কোনো booking না থাকলে `data: []`।

- **200:** `Bookings retrieved successfully`
- **401:** token অনুপস্থিত বা invalid

সফল response:

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```

### 10. Cancel Booking

`PATCH /api/v1/bookings/:id/cancel` — booking-এর মালিক authenticated user; JWT প্রয়োজন

Body লাগে না। Booking বাতিল হলে `status` হয় `cancelled` এবং ticket-গুলো event-এর available seat-এ ফেরত যোগ হয়।

- **200:** `Booking cancelled successfully`; `data`-তে updated booking
- **400:** invalid ID বা event শুরু/পার হয়ে গেছে
- **401:** token অনুপস্থিত বা invalid
- **403:** booking অন্য user-এর
- **404:** booking পাওয়া যায়নি
- **409:** booking আগে থেকেই cancelled

সফল response:

```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "cancelled",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T12:00:00.000Z"
  }
}
```
