# Wyciek klucza

Po każdej zmianie w `deploy/.env`: `docker compose up -d --wait`.

| Klucz | Co zrobić | Skutek |
|---|---|---|
| `JWT_SIGNING_KEY` | nowa wartość | apki odświeżą token same |
| `SECRET_KEY` | nowa wartość | wylogowanie z panelu admina |
| Klucz Apple `.p8` | unieważnij w Apple Developer, utwórz nowy, zmień `APPLE_KEY_ID` i `APPLE_PRIVATE_KEY_BASE64` | logowanie przerwane do wdrożenia |
| `APPLE_TOKEN_ENCRYPTION_KEYS` | nowy klucz na początku listy, stary po przecinku | stare tokeny nadal czytelne; pełna ochrona dopiero po ponownym logowaniu użytkowników |
| `POSTGRES_PASSWORD` | `ALTER USER forma PASSWORD '…'`, potem `.env` | baza nie jest wystawiona na zewnątrz |
| Klucz prywatny `age` | nowa para, nowy odbiorca, usuń stare kopie | stare kopie trzeba uznać za ujawnione |
| Sekret w repozytorium | **najpierw unieważnij**, potem czyść historię | repozytorium jest publiczne, więc uznaj go za skopiowany |

Wyciek danych osobowych: 72 godziny na zgłoszenie do UODO (RODO art. 33). Skonsultuj z prawnikiem.
