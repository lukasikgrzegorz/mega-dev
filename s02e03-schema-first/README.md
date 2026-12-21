# Schema First

Serwer MCP do wyzwania MEGA.dev S02E03. Uruchamia się na Node.js za interfejsem
loopback. Publiczne połączenie wymaga osobnego tunelu HTTPS lub reverse proxy.

## Konfiguracja

| Zmienna | Znaczenie |
|---|---|
| `MCP_PORT` | Port lokalny, domyślnie `8765`. |
| `MCP_ORIGIN` | Publiczny origin HTTPS bez ścieżki. Lokalnie domyślnie `http://127.0.0.1:8765`. |
| `MCP_OWNER_SECRET` | Losowe hasło właściciela, co najmniej 24 znaki. |
| `MCP_REDIRECT_ORIGINS` | Dozwolone originy HTTPS przekierowań OAuth, oddzielone przecinkami. Domyślnie `https://hq.mega.dev`. |
| `MCP_DATA_DIR` | Katalog notatek i przesłanych plików, domyślnie `.data`. |
| `MCP_MODEL_DIR` | Katalog pamięci podręcznej Whisper, domyślnie `.data/models`. |

Zmienne można umieścić w lokalnym pliku `.env`. Serwer uruchamia się przez
`npm start`. Punkt MCP to `/mcp`, a opis dostępu i danych znajduje się pod
`/plan`. Po restarcie klient potrzebuje nowej zgody OAuth.

Do testów kursu używaj katalogu danych przeznaczonego dla tego wyzwania.
Zgoda OAuth daje klientowi dostęp do wyszukiwania notatek w tym katalogu.
Każdy, kto ma link zwrócony przez `upload`, może pobrać wskazany plik.
Transkrypcja używa lokalnego modelu Whisper z domyślnym językiem angielskim. Pierwsze wywołanie pobiera model,
jeśli brakuje go w pamięci podręcznej.
