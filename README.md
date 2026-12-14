# AI Studio

An authenticated AI workspace for document-grounded RAG chat, image generation, and AI-assisted image editing. Documents and images are stored privately in Cloudflare R2; metadata and conversations are stored in MongoDB.

## Requirements

- Node.js 20.9 or newer
- MongoDB
- Cloudflare R2 bucket and S3-compatible access credentials
- Pinecone index configured for integrated embeddings and full-text search
- OpenRouter API key with an image-capable model and chat model enabled

## Setup

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env.local` and fill in the required service credentials.
3. Start the development server: `npm run dev`
4. Configure the first administrator once, then sign in and create other accounts from the admin panel.

## Environment variables

- `MONGODB_URI`: MongoDB connection string.
- `JWT_SECRET`: random secret containing at least 32 bytes.
- `OPENROUTER_API_KEY`: OpenRouter key used for RAG and image generation/editing.
- `OPENROUTER_CHAT_MODEL`: chat model available to the key, e.g. `openai/gpt-4o-mini`.
- `OPENROUTER_IMAGE_MODEL`: optional default image model; users can select from OpenRouter's live image model list.
- `OPENROUTER_EMBEDDING_MODEL` and `OPENROUTER_EMBEDDING_DIMENSIONS`: optional if the app uses OpenRouter embeddings.
- `PINECONE_API_KEY` and `PINECONE_INDEX`: integrated embedding index name and API key.
- `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`: private Cloudflare R2 bucket credentials.
- `MAX_DOCUMENT_UPLOAD_MB`, `MAX_IMAGE_UPLOAD_MB`, `MAX_OCR_PAGES`, `OCR_LANGUAGES`: optional limits and OCR settings.

OpenRouter image generation is a metered provider service. The image editor supports local brightness/contrast/saturation adjustments and prompt-based image-to-image editing. Generated and edited images are stored as new private assets.

## Core tools

- **RAG Chat**: ask questions across indexed PDFs, DOCX and text files, narrow search to a document, and inspect cited passages. Chat history is private per user.
- **Social Post Studio**: enter a campaign brief and a custom tone, select Instagram feed/story, Facebook or LinkedIn, and preview a sample design direction. The app drafts copy, generates a background, and composes legible poster text into a downloadable PNG.
- **Image Generator / Editor**: create images from prompts, apply browser-based adjustments, and send natural-language image edits to a compatible model. All generated and edited assets are saved in the private image library.
- **Workspace search**: search document names, image prompts, and saved chat titles/content from the header search box. Press `/` or `Ctrl/⌘ + K` to focus it.
- **Administration**: public signup is disabled. Bootstrap the first administrator with `ADMIN_EMAIL` and (for a new account) `ADMIN_PASSWORD` in `.env.local`, then run `npm run admin:bootstrap`. Admins can create standard user accounts from **Users** in the workspace menu.

Social-post generation uses both the configured chat and image services and may incur provider charges.

## Public deployment and security

- Deploy behind HTTPS. Production responses include HSTS and application security headers; session cookies are `HttpOnly`, `Secure` in production, and `SameSite=Lax`.
- Set secrets only in the hosting provider's encrypted environment settings. Never commit `.env.local`, API keys, database URLs, or bootstrap passwords. Rotate any secret that may have been exposed.
- Keep the R2 bucket private, limit database network access to the app, and use credentials scoped to this app and its required resources.
- Public self-registration is disabled. Create the first administrator once using the bootstrap instructions above; all subsequent accounts are created by admins.
- API rate limits are stored in MongoDB and expire automatically. They protect sign-in attempts, document processing/uploads, RAG requests, and paid image/poster generation. Keep the MongoDB app user limited to read/write on the app database (including the rate-limit collection and its TTL index).
- Uploaded documents may be processed by the configured OCR, vector search, and AI providers. Tell users which providers receive their data and publish your own privacy/retention terms before opening the service to the public.
- `npm audit` currently reports no known dependency vulnerabilities. Re-run it regularly and before each production release.
## Commands

- `npm run dev`: development server
- `npm run build`: production build
- `npm run start`: production server
- `npm run lint`: ESLint
