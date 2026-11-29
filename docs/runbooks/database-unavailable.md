# Baza niedostępna albo uszkodzona

Telefony działają dalej: dane są lokalne, a outbox czeka. Nie ma powodu się spieszyć kosztem danych.

1. `cd /opt/forma/deploy && docker compose ps && docker compose logs --tail 100 db && df -h`
2. Brak miejsca: `docker system prune` (bez `--volumes`!). Padł kontener: `docker compose up -d --wait db`.
3. Dane uszkodzone → odtworzenie do **nowej** bazy (skrypt nigdy nie nadpisuje istniejącej):
   1. `docker compose stop api`
   2. `rclone copy <BACKUP_REMOTE>/<plik> .`, wgraj na chwilę klucz prywatny `age`.
   3. `./restore.sh <plik> <klucz> forma_restored`, potem usuń klucz z serwera.
   4. Zamień nazwy: `docker compose exec db psql -U forma -d postgres -c 'ALTER DATABASE forma RENAME TO forma_broken' -c 'ALTER DATABASE forma_restored RENAME TO forma'`
   5. `docker compose run --rm migrate`
   6. **Obowiązkowo przed wpuszczeniem ruchu:** `docker compose run --rm api python manage.py start_new_sync_epoch`. Bez tego telefony mogą nie zauważyć, że serwer stracił zmiany.
   7. `docker compose up -d --wait`
4. Konta usunięte po wykonaniu kopii wróciły. Usuń je ponownie.
5. `forma_broken` usuń dopiero, gdy wszystko działa.

## Comiesięczny test
Kroki 3.2–3.3 do bazy `forma_test`, porównanie liczby wierszy z `forma`, usunięcie `forma_test`. Wynik do docs/16.
