# KrishiHaat API

REST API for KrishiHaat, a farm-to-home harvest pre-order platform.

- **Live API:** https://krishihaat-server-three.vercel.app
- **Client repository:** https://github.com/hasib50/krishihaat-client

## Features
- Feature-based modules with Express and Mongoose
- JWT verification with buyer, operator and admin middlewares
- Batch search, filter, sort and pagination
- Stripe payment with no overselling
- Gemini AI assistant and description writer

## npm packages
`express`, `mongoose`, `cors`, `helmet`, `dotenv`, `jose`, `stripe`, `@google/genai`, `express-rate-limit`

## Run locally
Create `.env` with `MONGODB_URI`, `CLIENT_URL`, `STRIPE_SECRET_KEY` and `GEMINI_API_KEY`, then:

```bash
npm install
npm run seed   # deletes existing crops, batches, orders and payments
npm run dev
```
