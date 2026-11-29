# Masowe błędy synchronizacji

Każda odpowiedź ma `X-Request-ID`; to samo pole jest w logach. Logi nie zawierają treści.

1. `docker compose logs api --since 1h | grep '"level": "ERROR"'` i Sentry.
2. Po kodzie odpowiedzi:
   - **401**: wygasły albo unieważnione tokeny; sprawdź, czy nie zmienił się `JWT_SIGNING_KEY`.
   - **410 `server_restored`**: normalne po odtworzeniu kopii. Bez odtworzenia: błąd.
   - **410 `cursor_expired`**: normalne po ponad 30 dniach offline. Masowo: sprawdź `purge_deleted`.
   - **413**: klient wysyła za duże paczki.
   - **429**: pętla w kliencie.
   - **500**: wycofaj wersję (`git checkout <poprzednia>` i `./deploy.sh`). Migracje są zgodne wstecz, więc nie wymagają cofania.
3. Odrzucenia pojedynczych rekordów (`invalid_payload`) przychodzą z kodem 200. Najczęstsza przyczyna: nowa apka wysyła pole, którego serwer nie zna. Serwer wdraża się zawsze **przed** apką.
