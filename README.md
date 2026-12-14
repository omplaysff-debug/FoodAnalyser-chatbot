# FoodLens AI — AI Food Label & Ingredient Analyzer

**Tagline:** *Scan It. Understand It. Choose Smarter.*

FoodLens AI is a full-stack web application that reads packaged food labels using image preprocessing, Tesseract OCR, and Google Gemini multimodal analysis to provide clear ingredient explanations, Indian INS additive identification, allergen screening, interactive nutrition charts, normalized product comparisons, and a context-aware AI food assistant.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Recharts, Axios, Lucide React
- **Backend:** Express (`server.ts`) with Vite middleware in development, Multer file upload validation
- **Image Processing & OCR:** Sharp (auto-orientation, resizing, grayscale, contrast normalization, sharpening) + Tesseract.js
- **AI Engine:** `@google/genai` SDK (`gemini-4-hydrogen`) running strictly server-side
- **Database:** SQLite (`node:sqlite`) persisted in `data/foodlens.db` (PostgreSQL-compatible relational + JSON schema)

---

## Project Structure

```text
├── server.ts                    # Express API + Vite/static entry point (port 3000)
├── server/
│   ├── db.ts                    # SQLite schema & queries (FoodAnalysis, ProductComparison, ChatHistory)
│   ├── imageProcessing.ts       # Upload validation, Sharp preprocessing, safe storage, sample label PNGs
│   ├── ocrService.ts            # Tesseract.js OCR extraction
│   └── geminiService.ts         # Structured Gemini multimodal analysis, comparison & chatbot
├── src/
│   ├── components/              # Sidebar, Navbar, FoodUploader, IngredientCard, NutritionChart, AllergenAlert, ChatMessage
│   ├── pages/                   # Dashboard, Analyze, Results, Compare, Chatbot, History, About
│   ├── services/api.ts          # Axios REST client
│   ├── types/foodlens.ts        # Shared TypeScript interfaces
│   ├── App.tsx                  # React Router shell
│   └── main.tsx                 # Entry point
├── .env.example                 # Environment variable template
└── package.json
```

---

## Environment Variables

Configure these in `.env` or your AI Studio Secrets panel (never expose `GEMINI_API_KEY` in client code):

```env
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
APP_URL="http://localhost:3000"
```

---

## Setup & Execution

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Start development server (runs backend + frontend on port 3000):**
   ```bash
   npm run dev
   ```
3. **Typecheck & production build:**
   ```bash
   npm run lint
   npm run build
   NODE_ENV=production npm start
   ```

---

## REST API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Backend health & Gemini key status |
| `GET` | `/api/dashboard` | Dynamic KPIs, recent scans, macro overview & smart tip |
| `POST` | `/api/ocr` | Preprocess label image with Sharp & extract OCR text |
| `POST` | `/api/sample-label` | Generate sample food label PNG & run OCR |
| `POST` | `/api/analyze` | Multimodal Gemini food label analysis + SQLite save |
| `POST` | `/api/compare` | Normalized per-100g/ml side-by-side comparison + Better Match criteria |
| `GET` | `/api/comparisons` | Recent saved product comparisons |
| `POST` | `/api/chat` | Context-aware FoodLens AI Assistant conversation |
| `GET` | `/api/chat/history` | Retrieve chat history (optionally filtered by `analysisId`) |
| `DELETE` | `/api/chat/history` | Clear chat history |
| `GET` | `/api/history` | List/search saved food label analyses |
| `GET` | `/api/history/:id` | Retrieve single food analysis report |
| `DELETE` | `/api/history/:id` | Delete report and associated image |
