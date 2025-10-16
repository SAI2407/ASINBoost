SalesDuo Backend

Setup

1. Copy `.env.example` to `.env` and fill in your MySQL and Gemini API values.
2. Install dependencies: `npm install`.
3. Start dev server: `npm run dev` (requires nodemon) or `npm start`.

Database

Run the SQL in `schema.sql` or let Sequelize create tables automatically.

AI Prompts

The AI prompt used tries to get a JSON response containing: title, bullets (array), description, keywords (array). The reasoning is to make parsing deterministic and to force the model to provide structured output for storage.
