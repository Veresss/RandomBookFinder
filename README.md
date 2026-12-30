# Folio

Cross-platform Expo (Web, iOS, Android) app that draws random books from the [Open Library API](https://openlibrary.org/developers/api) based on count, book type, length, genre, publication era, language, and audience, with an offline fallback catalog and local reading shelf.

## Run

```bash
npm install
npm run web      # Web app
npm start        # Expo Go (iOS / Android)
```

## Verify

```bash
npm run typecheck
npm test
npx expo export --platform web
```
