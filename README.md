# Smart Building

Aplikacja webowa do monitorowania i sterowania budynkiem z 10 pomieszczeniami: światło, rolety,
ogrzewanie, klimatyzacja i okna. Stan urządzeń pochodzi
z [Smart Building Simulator API](https://voxellab.pl/SmartBuilding/).

## Funkcje

- **Panel pomieszczeń**: temperatura, wilgotność i stan urządzeń, odświeżane co 10 sekund.
- **Alerty** z podaną przyczyną:
  - alarm, gdy ogrzewanie i klimatyzacja działają jednocześnie,
  - ostrzeżenie, gdy okno jest otwarte na ponad 20% przy włączonym ogrzewaniu lub klimatyzacji,
  - ostrzeżenie, gdy w pokoju jest powyżej 27°C lub poniżej 17°C.
- **Konta i uprawnienia**: administrator widzi wszystko, a zwykły użytkownik tylko przydzielone
  pokoje i steruje w nich tylko wskazanymi urządzeniami.
- **Ustawienia** (administrator): nazwa budynku oraz nazwy, opisy i piętra pomieszczeń.
- Jasny i ciemny motyw, układ dopasowany do telefonu.

## Technologie

| Folder | Co zawiera |
|---|---|
| `client/` | interfejs: React 19, Vite, React Router, CSS Modules |
| `server/` | REST API: Node.js, Express 5, logowanie JWT |

Serwer pośredniczy między interfejsem a API budynku i pilnuje uprawnień. Sam zapisuje tylko
ustawienia aplikacji: konta, nazwę budynku i dane pomieszczeń.

## Uruchomienie lokalne

Potrzebujesz [Node.js](https://nodejs.org/) w wersji 22.13 lub nowszej, Gita i dostępu do internetu.

### 1. Pobierz kod

```bash
git clone https://github.com/ricciu/smart_building.git
cd smart_building
```

### 2. Skonfiguruj i uruchom serwer

```bash
cd server
npm install
cp .env.example .env
```

W wierszu poleceń Windows (cmd) zamiast `cp` użyj `copy`.

Uzupełnij w pliku `server/.env` dwie wartości:

- `JWT_SECRET`: długi losowy tekst. Wygenerujesz go poleceniem:

  ```bash
  node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
  ```

- `BUILDING_ID`: własny identyfikator budynku, np. `moj-budynek-4821`. Jeśli taki budynek jeszcze
  nie istnieje, serwer utworzy go przy starcie.

Uruchom serwer:

```bash
npm run dev
```

Serwer działa, gdy w terminalu pojawi się `Serwer działa na http://localhost:3001`.

### 3. Uruchom interfejs

W drugim terminalu, w głównym folderze projektu:

```bash
cd client
npm install
npm run dev
```

### 4. Zaloguj się

Otwórz <http://localhost:5173>. Przy `DEMO_ACCOUNTS=true` (tak jest w `.env.example`) działają konta:

| Login | Hasło | Dostęp |
|---|---|---|
| `admin` | `admin123` | wszystkie pokoje, użytkownicy i ustawienia |
| `dziecko` | `dziecko123` | pokój 5 (światło, rolety), pokój 1 (tylko podgląd) |
| `gosc` | `gosc123` | pokój 8 (ogrzewanie, światło) |

Te hasła są jawne, więc używaj ich tylko lokalnie.

## Zmienne środowiskowe serwera

| Zmienna | Wymagana | Opis |
|---|---|---|
| `JWT_SECRET` | tak | klucz podpisujący sesje logowania |
| `BUILDING_API_URL` | tak | adres API budynku; gotowa wartość jest w `.env.example` |
| `BUILDING_ID` | tak | identyfikator budynku w API |
| `ADMIN_PASSWORD` | gdy brak kont demo | hasło konta `admin`, min. 8 znaków |
| `DEMO_ACCOUNTS` | nie | `true` włącza konta demo, tylko lokalnie |
| `PORT` | nie | port serwera, domyślnie `3001` |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | nie | baza Redis (Upstash) na ustawienia, potrzebna na Vercelu |

Po zmianie `.env` uruchom serwer ponownie. Pliku `.env` nie dodawaj do repozytorium.

Lokalnie ustawienia zapisują się w `server/storage/state.json`. Usunięcie tego pliku i ponowne
uruchomienie serwera przywraca konta i nazwy domyślne.

## Przydatne polecenia

| Folder | Polecenie | Działanie |
|---|---|---|
| `server/` | `npm run dev` | serwer z automatycznym restartem po zmianie kodu |
| `client/` | `npm run dev` | interfejs w trybie deweloperskim |
| `client/` | `npm run build` | wersja produkcyjna w `client/dist` |
| `client/` | `npm run lint` | sprawdzenie kodu ESLintem |

## Wdrożenie na Vercelu

`vercel.json` wdraża interfejs i serwer jako jeden projekt, pod wspólnym adresem.

1. Na vercel.com wybierz **Add New → Project** i zaimportuj repozytorium. **Root Directory** zostaw
   jako główny katalog.
2. Dodaj zmienne `JWT_SECRET` (inny niż lokalnie), `ADMIN_PASSWORD`, `BUILDING_API_URL`
   i `BUILDING_ID`. Nie dodawaj `DEMO_ACCOUNTS`.
3. W zakładce **Storage** utwórz bazę **Upstash for Redis** i podłącz ją do projektu. Zmienne
   `KV_REST_API_URL` i `KV_REST_API_TOKEN` dodadzą się same. Bez bazy aplikacja działa, ale nie
   zapisuje kont, nazw ani opisów.
4. Po dodaniu zmiennych lub bazy zrób **Redeploy**.

`ADMIN_PASSWORD` działa do pierwszej zmiany kont. Potem hasło zmienia się w aplikacji.

## Rozwiązywanie problemów

| Objaw | Co zrobić |
|---|---|
| „Serwer nie jest skonfigurowany, brakuje: …” | Uzupełnij wymienione zmienne w `server/.env` i uruchom serwer ponownie. |
| „Brak połączenia z serwerem” | Sprawdź, czy serwer działa na porcie 3001, a interfejs na 5173. Lokalnie te porty są wpisane w kodzie (`client/src/api/client.js`, `server/index.js`). |
| „API budynku jest niedostępne” | Sprawdź internet oraz `BUILDING_API_URL` i `BUILDING_ID`. |
| Hasło z `.env` lub konta demo nie działa | Konta są już zapisane w `server/storage/state.json`. Użyj zmienionego hasła albo usuń ten plik. |
