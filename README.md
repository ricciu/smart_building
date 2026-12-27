# Smart Building

Panel do monitorowania i sterowania budynkiem z 10 pomieszczeniami (światło, rolety, ogrzewanie,
klimatyzacja, okna), oparty na [Smart Building Simulator API](https://voxellab.pl/SmartBuilding/).

- `client/`: React 19 + Vite
- `server/`: Express 5; logowanie, role i uprawnienia, których API budynku nie zapewnia

## Uruchomienie lokalne

```bash
cd server
npm install
cp .env.example .env   # uzupełnij JWT_SECRET i BUILDING_ID
npm run dev            # http://localhost:3001

cd client              # w drugim terminalu
npm install
npm run dev            # http://localhost:5173
```

`DEMO_ACCOUNTS=true` włącza konta demo z `server/data/users.js`. Ustawienia zapisują się
w `server/storage/state.json`.

## Wdrożenie na Vercelu

`vercel.json` wdraża klienta i serwer jako jeden projekt, pod wspólnym adresem.

1. Na vercel.com wybierz **Add New → Project** i zaimportuj repozytorium. **Root Directory** zostaw
   jako główny katalog.
2. Dodaj zmienne środowiskowe:

   | Zmienna | Wartość |
   |---|---|
   | `JWT_SECRET` | nowy, długi losowy tekst (inny niż lokalnie) |
   | `ADMIN_PASSWORD` | hasło konta `admin`, min. 8 znaków |
   | `BUILDING_API_URL` | `https://voxellab.pl/SmartBuilding/api.php` |
   | `BUILDING_ID` | identyfikator budynku |

   Nie dodawaj `DEMO_ACCOUNTS`: hasła kont demo są jawne w repozytorium.
3. W zakładce **Storage** utwórz bazę **Upstash for Redis** i podłącz ją do projektu. Zmienne
   `KV_REST_API_URL` i `KV_REST_API_TOKEN` dodadzą się same. Bez niej aplikacja działa, ale nie
   zapisze nazw, opisów ani kont.
4. Po dodaniu zmiennych lub bazy zrób **Redeploy**.

Jeśli brakuje zmiennej, ekran logowania pokaże której. `ADMIN_PASSWORD` działa do pierwszej zmiany
kont; potem hasło zmienia się w aplikacji.
