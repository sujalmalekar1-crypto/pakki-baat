# Pakki Baat frontend

React + Vite frontend for the Pakki Baat P0 conversation and employment-summary workflow.

## Run with the backend

1. Copy `.env.example` to `.env.local` in `frontend`.
2. In one terminal, start FastAPI from the `backend` folder:

   ```sh
   uvicorn app.main:app --reload --port 8000
   ```

3. In another terminal, install the frontend packages if needed and start Vite:

   ```sh
   npm install
   npm run dev
   ```

Vite forwards `/api` requests to FastAPI. Real mode creates a conversation, sends text and WAV recordings, and reads the employment summary from the P0 API. The backend uses Google Cloud Speech-to-Text and Translation. Voice statements are transcribed and translated automatically; the speaker can play or download the local recording before sending it. If Google credentials are missing, the app still starts and shows a clear message when a provider-backed feature is used.

## Demo mode

Set `VITE_API_MODE=mock` in `.env.local` to use the built-in sample conversation without a running backend. Restart Vite after changing environment values.

## Development identity notice

The current backend expects `X-Dev-Participant-Id` with `dev_worker` or `dev_contractor`. These are development-only identifiers, not sign-in credentials or production authentication. The frontend uses them to simulate passing the device between the two people. Do not use this identity method for a public or production deployment.

The P0 API returns an employment summary. Agreement clarification and independent confirmation are not connected in real mode because those workflows are outside the current backend contract.