# Baza niedostępna albo uszkodzona

Telefony działają dalej: dane są lokalne, a outbox czeka. Nie ma powodu się spieszyć kosztem danych.

1. `cd /opt/forma/deploy && docker compose ps && docker compose logs --tail 100 db && df -h`
2. Brak miejsca: `docker system prune` (bez `--volumes`!). Padł kontener: `docker compose up -d --wait db`.
3. Dane uszkodzone → odtworzenie do **nowej** bazy (skrypt nigdy nie nadpisuje istniejącej):
   1. `docker compose stop api`
   2. `rclone copy <BACKUP_REMOTE>/<plik> .`, wgraj na chwilę klucz prywatny `age`.
   3. `./restore.sh <plik> <klucz> forma_restored`, potem usuń klucz z serwera. Skrypt najpierw zapisuje listę usuniętych kont z obecnej bazy do `deleted-accounts.csv` (same skróty identyfikatorów Apple i daty). Jeśli obecnej bazy nie da się odczytać, odtwórz najnowszą kopię do `forma_list`, wyciągnij z niej listę (`docker compose exec -T db psql -U forma -d forma_list -Atc "\copy (SELECT apple_sub_hash, extract(epoch FROM deleted_at) FROM accounts_deletedaccount) TO STDOUT WITH CSV" > deleted-accounts.csv`) i usuń `forma_list`.
   4. Zamień nazwy: `docker compose exec db psql -U forma -d postgres -c 'ALTER DATABASE forma RENAME TO forma_broken' -c 'ALTER DATABASE forma_restored RENAME TO forma'`
   5. `docker compose run --rm migrate`
   6. **Obowiązkowo (RODO):** `docker compose run --rm -T api python manage.py forget_deleted_accounts < deleted-accounts.csv`, potem `rm deleted-accounts.csv`. Usuwa ponownie konta skasowane po wykonaniu kopii; Apple dostaje unieważnienie przy nocnym `retry_apple_revocations`.
   7. **Obowiązkowo przed wpuszczeniem ruchu:** `docker compose run --rm api python manage.py start_new_sync_epoch`. Bez tego telefony mogą nie zauważyć, że serwer stracił zmiany.
   8. `docker compose up -d --wait`
4. Konto usunięte w ostatnich godzinach przed awarią, gdy obecnej bazy nie da się odczytać, nie trafi na listę (najnowsza kopia go nie zna). Jedyny ślad to prośba osoby; usuń wtedy konto ręcznie w panelu admina.
5. `forma_broken` usuń dopiero, gdy wszystko działa.

## Comiesięczny test
Kroki 3.2–3.3 do bazy `forma_test`, porównanie liczby wierszy z `forma`, usunięcie `forma_test`. Wynik do docs/16.
