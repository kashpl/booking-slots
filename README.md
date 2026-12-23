# Booking slots

A small code sample: it finds the free start times for an appointment.

It is adapted from a live barbershop booking app (React, Hono, PostgreSQL). For this sample, names and messages were translated to English and the tests were written again. It contains no customer data.

I built the app with AI coding tools, including this part. I decide what the code must do, and I use tests to check the result.

## What it handles

- The service must finish before closing time
- A booking that ends at 14:00 does not block 14:00
- Cancelled bookings free their time
- Past times and minimum notice
- Impossible dates, such as 30 February, are rejected
- The result does not depend on the server's time zone

This function only decides what to show. In the app, a PostgreSQL constraint makes the final decision, so two people cannot book the same time at the same moment.

## Run the tests

No packages to install. Needs Node 24 or newer.

    npm test

## License

Copyright Jorge Gabriel. Shared for review only.
