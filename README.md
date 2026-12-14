# AI Studio

> A secure, full-stack AI workspace for document-grounded chat, image generation, image editing, and social media content creation.

AI Studio combines retrieval-augmented generation (RAG), private file storage, vector search, authentication, and administration tools in one workspace. Documents and generated assets are stored privately, while conversations and metadata are managed through MongoDB.

## Requirements

- Node.js **20.9 or newer**
- MongoDB database
- Cloudflare R2 bucket with S3-compatible credentials
- Pinecone index configured for the application's embedding and search workflow
- OpenRouter API key with chat, embedding, and image model access

## Technology Stack

- **Framework:** Next.js 16, React 19, TypeScript
- **UI:** Tailwind CSS, Base UI, Lucide React
- **Database:** MongoDB with Mongoose
- **AI services:** OpenRouter
- **Vector search:** Pinecone
- **File storage:** Cloudflare R2 through the S3-compatible API
- **Document processing:** PDF.js, Mammoth, Tesseract.js, and `@napi-rs/canvas`
- **Validation and security:** Zod, JWT, bcryptjs, and MongoDB-backed rate limiting

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env.local
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env.local
```

Never commit `.env.local` or real credentials to source control.

### 3. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Create the first administrator

Set `ADMIN_EMAIL`, `ADMIN_NAME`, and `ADMIN_PASSWORD` in `.env.local`, then run:

```bash
npm run admin:bootstrap
```

For a new administrator account, the password must contain at least 12 characters and no more than 72 UTF-8 bytes. The bootstrap command is intended for the first administrator only.

## Environment Variables

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | MongoDB connection string. |
| `JWT_SECRET` | Random session secret of at least 32 bytes. |
| `ADMIN_EMAIL` | Email for the first administrator bootstrap. |
| `ADMIN_NAME` | Display name for the first administrator. |
| `ADMIN_PASSWORD` | Bootstrap password for a new administrator. |
| `OPENROUTER_API_KEY` | API key for chat, embeddings, and image generation. |
| `OPENROUTER_CHAT_MODEL` | Default chat model. |
| `OPENROUTER_IMAGE_MODEL` | Default image generation model. |
| `OPENROUTER_EMBEDDING_MODEL` | Embedding model for document indexing. |
| `OPENROUTER_EMBEDDING_DIMENSIONS` | Embedding vector dimensions. |
| `PINECONE_API_KEY` | Pinecone API key. |
| `PINECONE_INDEX` | Pinecone index name. |
| `R2_ACCOUNT_ID` | Cloudflare account ID. |
| `R2_ACCESS_KEY_ID` | Cloudflare R2 access key. |
| `R2_SECRET_ACCESS_KEY` | Cloudflare R2 secret key. |
| `R2_BUCKET_NAME` | Private R2 bucket name. |
| `MAX_DOCUMENT_UPLOAD_MB` | Optional document upload limit. |
| `MAX_IMAGE_UPLOAD_MB` | Optional image upload limit. |
| `MAX_OCR_PAGES` | Optional OCR page limit. |
| `OCR_LANGUAGES` | Optional Tesseract OCR language configuration. |

The complete variable template is available in `.env.example`.

OpenRouter image generation is a metered provider service. The image editor supports local brightness/contrast/saturation adjustments and prompt-based image-to-image editing. Generated and edited images are stored as new private assets.

## Features

- **RAG Chat**: ask questions across indexed PDFs, DOCX and text files, narrow search to a document, and inspect cited passages. Chat history is private per user.
- **Social Post Studio**: enter a campaign brief and a custom tone, select Instagram feed/story, Facebook or LinkedIn, and preview a sample design direction. The app drafts copy, generates a background, and composes legible poster text into a downloadable PNG.
- **Image Generator / Editor**: create images from prompts, apply browser-based adjustments, and send natural-language image edits to a compatible model. All generated and edited assets are saved in the private image library.
- **Workspace search**: search document names, image prompts, and saved chat titles/content from the header search box. Press `/` or `Ctrl/⌘ + K` to focus it.
- **Administration**: public signup is disabled. Bootstrap the first administrator with `ADMIN_EMAIL` and (for a new account) `ADMIN_PASSWORD` in `.env.local`, then run `npm run admin:bootstrap`. Admins can create standard user accounts from **Users** in the workspace menu.

Social-post generation uses both the configured chat and image services and may incur provider charges.

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server. |
| `npm run build` | Create an optimized production build. |
| `npm run start` | Start the production server. |
| `npm run lint` | Run ESLint checks. |
| `npm run admin:bootstrap` | Create or promote the first administrator. |

## Project Structure

```text
app/          Next.js routes, pages, layouts, and API handlers
components/   Reusable UI and feature components
hooks/        Client-side data and interaction hooks
lib/          Authentication, AI, RAG, storage, database, and utility logic
models/       Mongoose data models
schemas/      Zod validation schemas
scripts/      Administrative and maintenance scripts
types/        Shared TypeScript types
utils/        Formatting and application helpers
```

## Deployment and Security

- Deploy behind HTTPS. Production responses include HSTS and application security headers; session cookies are `HttpOnly`, `Secure` in production, and `SameSite=Lax`.
- Set secrets only in the hosting provider's encrypted environment settings. Never commit `.env.local`, API keys, database URLs, or bootstrap passwords. Rotate any secret that may have been exposed.
- Keep the R2 bucket private, limit database network access to the app, and use credentials scoped to this app and its required resources.
- Public self-registration is disabled. Create the first administrator once using the bootstrap instructions above; all subsequent accounts are created by admins.
- API rate limits are stored in MongoDB and expire automatically. They protect sign-in attempts, document processing/uploads, RAG requests, and paid image/poster generation. Keep the MongoDB app user limited to read/write on the app database (including the rate-limit collection and its TTL index).
- Uploaded documents may be processed by the configured OCR, vector search, and AI providers. Tell users which providers receive their data and publish your own privacy/retention terms before opening the service to the public.
- Run `npm audit` regularly and before production releases.
