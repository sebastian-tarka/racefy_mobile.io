# Branche — co czeka na weryfikację przed mergem do `main`

**Zasada aktualizacji:** plik edytujemy **na `main`**, przy mergu — wtedy nie ma
konfliktów między branchami. Po mergu wpis znika z sekcji „W toku" i ląduje
w „Historia" z datą. Nowy branch → nowy wpis w „W toku" od razu przy odgałęzieniu,
nie po fakcie. Checkbox odhaczamy dopiero po sprawdzeniu **na urządzeniu**, nie po
zielonym `tsc`.

Rzeczy prywatne/robocze (surowe analizy, prompty do backendu) zostają w `.notes/`,
które jest w `.gitignore`. Tu trafia tylko to, co ma widzieć każdy, kto klonuje repo.

Stan na: **2027-01-01**

---

## W toku — NIE mergować, dopóki nie odhaczone

### `feat/live-pusher` — Pusher w transmisjach na żywo i czacie (2026-12-23)

Razem z gałęzią API `feat/racefy-pusher`. Domyślnie wyłączone; bez kluczy aplikacja odpytuje.
Nie sprawdzone z prawdziwym Pusherem ani na urządzeniu.

- [ ] osobna aplikacja Pusher dla Racefy, klucze w `.env` stage’a, `BROADCAST_CONNECTION=pusher`
- [ ] czat na dwóch kontach: nowa wiadomość pojawia się od razu; po trybie samolotowym wraca
- [ ] Admin → Realtime → Pusher: kibic widzi pozycję i wiadomości; po wyłączeniu wraca odpytywanie
- [ ] polityka prywatności wymienia Pushera (przed produkcją)

### `feat/redesign` — nowy wygląd ekran po ekranie (w trakcie)

Plan: `RacefyApp/docs/REDESIGN_PLAN.md`. Zrobione kroki 0 (ikony sportu), 1 (dolne menu), 2 (Start), 3 (karta aktywności) i 4 (szczegóły aktywności).

- [ ] nowe ikony sportu na emulatorze (feed, nagrywanie, GPX; lista wydarzeń obejrzana)
- [ ] Start: prawdziwa transmisja w pasie „teraz trenuje”, wylogowany, iOS; sekcje
      wydarzeń, wyników i podsumowania tygodnia (na emulatorze tylko z danymi zmyślonymi),
      ostatniej aktywności i motywacji (wcale)
- [ ] karta aktywności: prawdziwy bieg i jazda z trasą i zdjęciami (na emulatorze tylko
      przykładowe posty), iOS
- [ ] szczegóły aktywności: prawdziwa własna aktywność z trasą, tętno i ponad 10 odcinków
      z prawdziwych danych (na emulatorze tylko podstawione), prawdziwe konto darmowe, pole
      komentarza nad pełną klawiaturą (emulator ma pływającą), iOS
- [ ] dolne menu: nagrywanie, pauza i siłowy (pierścień, glify), redukcja ruchu, jasny motyw, iOS

### `feat/type-scale` → `feat/barlow` → `feat/scroll-fade` (zmergowane 2026-12-23)

Kolejne gałęzie jedna na drugiej: merge `feat/scroll-fade` wnosi wszystkie trzy.
Większa skala tekstu, krój Barlow (nowy natywny build, `expo-font`), rozmycie
na końcach poziomych list, podpisy wykresu trendu. Na emulatorze (Android, EN,
ciemny motyw) oglądane tylko Home, Feed i Profil.

- [ ] PL i ES oraz powiększona czcionka systemowa: ucięte lub złamane napisy
- [ ] iOS: Barlow i jego grubości (tylko z nowego builda)
- [ ] nagrywanie aktywności, sesja siłowa, formularze, ustawienia
- [ ] rozmycie: jasny motyw i listy poza profilem

## Na `main`, ale niezweryfikowane runtime

Nie blokuje mergów, ale blokuje **release**. Te rzeczy przeszły tsc/eslint/jest
i nigdy nie zostały obejrzane na urządzeniu.

### `feat/new-logo` — nowy znak Racefy w ikonach i splashu (zmergowane 2026-12-28)

Ikony, ekran startowy, ikona powiadomień i zapasowe logo w kodzie. Logo z API jest już na
produkcji. W paczce iOS 1.39.1 (64) sprawdzone pliki: ikona i splash są nowe; build wysłany
do TestFlight 2026-12-28. Na emulatorze (Android): ikona w kole i splash.

- [ ] Android, telefon: ikona squircle, ikona powiadomienia na pasku
- [ ] iPhone: ikona i splash z builda TestFlight

### `fix(audio-coach)`, `fix(strength)` — wartości trenera i koniec przerwy w tle (`claude/project-thread-090uaz`, przed mergem)

Wymaga nowego builda natywnego (`SCHEDULE_EXACT_ALARM`). Testy jednostkowe są, na urządzeniu nie otwierane.

Trener, Android, build release, bieg co najmniej 3 km:

- [ ] ekran włączony cały czas: każdy kilometr raz, tempo zgodne ze szczegółami aktywności (±3 s)
- [ ] ekran wygaszony cały czas: to samo
- [ ] gaszenie i budzenie ekranu w okolicach pełnego kilometra: bez powtórek i spóźnionych komunikatów
- [ ] pauza 2 min w środku kilometra: tempo bez czasu pauzy
- [ ] interwał 0,5 km: „pół kilometra”, „półtora kilometra”
- [ ] iOS: 2 km z blokowaniem ekranu, bez regresji

Przerwa w treningu siłowym, Android 14+, świeża instalacja, dźwięk powiadomień włączony:

- [ ] przerwa 90 s, aplikacja schowana: sygnał w ciągu ok. 2 s od końca; to samo przy zablokowanym ekranie i muzyce
- [ ] „+30 s” dwa razy i schowanie: jeden sygnał, o właściwej porze
- [ ] pominięcie przerwy albo zakończenie treningu i schowanie: brak sygnału
- [ ] ekran otwarty: tylko „go”, bez powiadomienia; powrót po czasie: bez spóźnionego „go”
- [ ] odmowa w oknie o baterii: trening działa, prośba nie wraca
- [ ] iOS: przerwa z zablokowanym ekranem, bez regresji

### `feat(audio-coach)` — tempo głosu AI i głosy według planu (PR #6, zmergowane 2027-01-01)

Razem z API v1.3.200 (głos Google Chirp 3: HD, PR #8 w `racefy_api.io`). Testy jednostkowe są,
na urządzeniu nie otwierane. Sam głos z serwera działa też na starszych wersjach aplikacji.

- [ ] Android: Głos AI w ustawieniach trenera — Plus widzi 3 głosy, Pro 6; „Podgląd” gra wybranym i każdy brzmi inaczej
- [ ] szybkość mowy 0,8 i 1,3: podgląd głosem AI wyraźnie zwalnia i przyspiesza
- [ ] bieg po polsku z wygaszonym ekranem: komunikaty co kilometr są wyraźne
- [ ] linia zużycia pokazuje liczbę znaków większą od zera po kilku komunikatach

### `fix(audio-coach)` — głos AI przy wygaszonym ekranie (PR #5, zmergowane 2026-12-28)

- [ ] Android: zablokowany ekran, komunikat po kilometrze słychać głosem AI, bez sieci głosem systemowym
- [ ] iOS: w tle muzyka przycisza się na czas komunikatu i wraca

### `feat/manage-subscription` — usuwanie konta i zarządzanie subskrypcją (zmergowane 2026-12-27)

Pod App Review iOS. Testy jednostkowe są, na urządzeniu nie otwierane.

- [ ] iOS: konto założone przez Apple usuwa się bez hasła (przycisk, potwierdzenie, ekran logowania)
- [ ] konto z hasłem nadal go wymaga
- [ ] przy usuwaniu konta widać informację o subskrypcji; „Zarządzaj subskrypcją” otwiera listę w App Store
- [ ] ten sam link na ekranie planów

### `fix/route-picker-strings` — napisy w wyborze trasy (zmergowane 2026-12-23)

Na emulatorze (Android, PL): wybór trasy porównawczej.

- [ ] tytuł biblioteki tras w trybie wyboru

### `fix/audit-regressions` — poprawki po audycie UI (zmergowane 2026-12-23)

Na emulatorze (Android, PL i EN, czcionka 1.0 i 1.3): filtry wydarzeń i nagród, rozmycie
w Nagrodach, dolne menu, kafelki sportów, pasek eventu, strefa czasowa.

- [ ] ikony sportów w feedzie i szczegółach po polsku (na emulatorze widziana tylko lista wydarzeń)
- [ ] skala 1.3: łamane nazwy i ucięte rangi odznak na profilu (nienaprawione)
- [ ] iOS

### `fix/translations` — tłumaczenia i polskie formy liczby mnogiej (zmergowane 2026-12-23)

Na emulatorze (Android, PL): licznik nagród („6 nagród”), cele na profilu („4 aktywne”),
nazwy sportów w profilu treningowym i w podziale na sporty na profilu.

- [ ] podpis „Autor: …” (lista tras w pobliżu była pusta)
- [ ] karta tygodniowa w profilu treningowym po polsku
- [ ] ES i iOS

### `feat/strength-card-interior` — wnętrze karty siłowej w feedzie (zmergowane 2026-12-23)

Na emulatorze (Android, ciemny motyw, EN): serie w jednym rzędzie, licznik pominiętych ćwiczeń, bez ramki w ramce.

- [ ] pasek statystyk bez własnego tła (feed i szczegóły posta) — nieoglądane
- [ ] jasny motyw, PL i iOS; ciężar typu „102.5×12” czytelny przy 5 seriach

### `fix/feed-card-frame` — ramka i układ kart w feedzie (zmergowane 2026-12-23)

Na emulatorze (Android, ciemny motyw): karty tekstowe, siłowe i wydarzenie bez okładki.

- [ ] jasny motyw i iOS: ramka kart, linia typu po lewej
- [ ] karty ze zdjęciami, mapą, okładką wydarzenia, wyzwaniem i sponsorowane: krawędzie treści

### `fix/next-button-location-spinner` — przycisk „Next” w siłowym, mapa bez zgody na lokalizację (zmergowane 2026-12-23)

Na emulatorze (Android): obrys przycisku przy zaczętym ćwiczeniu, komunikat po odmowie lokalizacji, brak okien przy
wyłączonej lokalizacji. Emulator nie zwraca pozycji, więc powrotu mapy po nadaniu zgody nie dało się sprawdzić.

- [ ] telefon: odmowa → „Open settings” → nadanie zgody → mapa pojawia się sama
- [ ] po ostatniej serii przycisk „Next” jest zielony; jasny motyw i iOS

### `feat/sport-watermark` — znak wodny sportu w szczegółach aktywności (zmergowane 2026-12-23)

Na emulatorze: siłownia i bieg w ciemnym motywie.

- [ ] jasny motyw i iOS: znak wodny czytelny, nie przeszkadza w tytule

### `fix/strength-summary` — podsumowanie treningu siłowego (zmergowane 2026-12-23)

Para z `fix/workout-day-label` w API (tytuł aktywności, na produkcji od v1.3.188). Niesprawdzone na urządzeniu.

- [ ] przyciski na „Workout saved” nie wchodzą pod pasek systemowy
- [ ] nowa sesja z planu → tytuł bez „Day 2 · Day 2”

### `fix/location-prompt-loop` — prośba o lokalizację w pętli (zmergowane 2026-12-23)

Na emulatorze: po odrzuceniu pytanie nie wraca. Powrót z ustawień i tłumaczenia okien tylko w testach.

- [ ] iOS i telefon: odmowa lokalizacji na ekranie nagrywania → jedno pytanie, bez pętli
- [ ] nadanie uprawnienia w ustawieniach i powrót → mapa pokazuje pozycję

### `fix/offline-ux` — komunikaty i pasek przy braku sieci (zmergowane 2026-12-23)

Na emulatorze: pasek offline pojawia się i znika. Tłumaczony komunikat błędu tylko w testach.

- [ ] bez sieci: zapis na wydarzenie → komunikat po polsku zamiast „Network request failed”
- [ ] zapis i rezygnacja → bez okna „Success”, karta pokazuje nowy stan
- [ ] iOS: pasek offline nie blokuje przycisku wstecz

### `fix/onboarding-ux` — pierwsze uruchomienie i rejestracja (zmergowane 2026-12-23)

Na emulatorze z czystymi danymi: rejestracja, zajęty e-mail, anulowanie Google, zgody, „Sign In”.

- [ ] iOS: ikony paska stanu i przycisk wstecz na logowaniu/rejestracji (jasny motyw)
- [ ] anulowanie logowania Google i Apple → brak okna z błędem
- [ ] rejestracja na fizycznym telefonie: kiedy pojawia się pytanie o powiadomienia
      (emulator o nie nie pyta) i czy nie przykrywa zgód

### `fix/ux-next` — Start z widoku tygodnia, język kart Home, przyciski repostu (zmergowane 2026-12-23)

Na emulatorze: „Start” przy długim biegu → bieg + 17 km. Zmiana języka na Home tylko w testach.

- [ ] zmiana języka w ustawieniach → karty Home od razu w nowym języku
- [ ] po nagraniu sesji jej „Start” znika z widoku tygodnia

### `fix/ux-small` — pola dotyku, ucięte napisy, status GPS, zaproszenie (zmergowane 2026-12-23)

Obejrzane na emulatorze (Android, ciemny motyw, EN).

- [ ] telefon: karty w Aktualnościach nie są za wysokie po powiększeniu przycisków
- [ ] po polsku: „Trasa porównawcza” i nazwy sportów bez ucięć
- [ ] iOS: status GPS przed pierwszą pozycją

### `fix/push-per-device` — wylogowanie usuwa tylko ten telefon (zmergowane 2026-12-23)

Para do API `feat/multi-device-push` (tabela `user_devices`, migracja). Najpierw deploy API; aplikacja działa też ze starym API (pole jest ignorowane).

- [ ] dwa telefony na jednym koncie → powiadomienie dochodzi na oba
- [ ] wylogowanie na jednym → drugi dalej dostaje
- [ ] wylogowanie i logowanie na inne konto → nie przychodzą powiadomienia poprzedniego
- [ ] po zmianie hasła telefon, na którym ją zmieniono, dalej dostaje powiadomienia (bez restartu); drugi przestaje

### `feat/start-from-plan` — „Start” z planu na dziś ustawia sport i cel (zmergowane 2026-12-23)

Na emulatorze (Android): po zimnym starcie i przy drugim wejściu bieg + cel 9 km.

- [ ] telefon: „Start” na karcie planu → sport i cel z sesji
- [ ] po nagraniu aktywność przypina się do sesji, a karta pokazuje następną
- [ ] przypięte wydarzenie nie jest nadpisywane przez plan

### `fix/ux-audit` — poprawki z przeglądu UX (zmergowane 2026-12-23)

Sprawdzone częściowo na emulatorze (Android). Para w API: `fix/goal-notification-units`
(kwoty w powiadomieniach o celach), na `main` API, na produkcji od v1.3.188 (2026-12-23).

- [ ] ciemny i jasny motyw: Wydarzenia (Utwórz, filtry), arkusz odznaki, bieżący tydzień planu
- [ ] powiadomienia: przewinięcie do kolejnej strony bez duplikatów, licznik zgodny z serwerem
- [ ] zmiana języka bez restartu: nazwy sportów (ekran nagrywania)
- [ ] siatka informacji o wydarzeniu po polsku („Średniozaawansowany” bez łamania w środku)
- [ ] ekran nagrywania na iOS: tekst „Pobieranie lokalizacji” widoczny, mapa bez skali

### `fix/android-link-paths` — App Links tylko dla obsługiwanych ścieżek (zmergowane 2026-12-23)

Ma wejść do wydania na Androida ok. 2026-12-30, razem z `feat/event-invitation-screen` (ścieżka zaproszenia). `APP_LINKS_ANDROID_SHA256` w API ustawić dopiero po wydaniu. Zmiana natywna — potrzebny nowy build.

- [ ] Po ustawieniu odcisku: `/messages/<id>` i reset hasła otwierają aplikację
- [ ] Weryfikacja e-maila, zapisy na zawody i `/download/android` zostają w przeglądarce

### `feat/race-screen` — ekran zawodów po tapnięciu w powiadomienie (zmergowane 2026-12-23)

- [ ] Push o zmianie w zawodach i pozycja na liście otwierają właściwą edycję
- [ ] „Zapisz się” i „Strona zawodów” otwierają przeglądarkę; „Interesuje mnie” zapisuje się i zdejmuje
- [ ] Odwołana edycja: informacja i brak przycisków zapisu
- [ ] Motyw jasny i ciemny czytelne

### `feat/event-invitation-screen` — ekran zaproszenia na wydarzenie niepubliczne (zmergowane 2026-12-23)

Test: **uczestnik** (nie organizator) zaprasza na wydarzenie niepubliczne kogoś, kto go nie widzi.

- [ ] Push i lista powiadomień otwierają ekran; „Poproś o dołączenie” i „Odrzuć” działają
- [ ] Po akceptacji przez organizatora „Otwórz wydarzenie” prowadzi na event
- [ ] Link `/event-invitations/{id}` z e-maila otwiera ekran (także apka ubita) — **zablokowane**: `racefy.io/.well-known/apple-app-site-association` i `assetlinks.json` zwracają 404 (2026-12-23)
- [ ] Motyw jasny i ciemny czytelne

### `fix/notification-tap-routes` — tapnięcie w powiadomienie prowadzi na ekran (zmergowane 2026-12-23)

W API gałąź o tej samej nazwie (ustawienia domyślne `activity_report_ready`, link wzmianki w komentarzu pod aktywnością).

- [ ] Tapnięcie w push (apka w tle i ubita) i na liście: drużyna, odpowiedź na zgłoszenie, koniec okresu próbnego (Paywall), przypomnienie o treningu, nagroda (ekran Nagrody)
- [ ] Wyścigi, moderacja i zaproszenie wymagające akceptacji organizatora otwierają listę powiadomień bez błędu
- [ ] Po wdrożeniu API: push o gotowym raporcie AI przychodzi i otwiera raport

### `refactor/components-structure` — `src/components` pogrupowane w katalogi domenowe (zmergowane 2026-12-18, tag `pre-components-structure` = main sprzed merge)

Czysto strukturalny refaktor: 143 pliki `git mv` do `ui/ layout/ feed/ comments/ media/ map/ live/ activity/ event/ profile/ settings/ rewards/ notifications/ system/ premium/ training/`, importy przez barrel (wyjątki w `docs/UI_PATTERNS.md`), testy obok kodu. tsc/lint/knip/jest zielone.

Sprawdzone na emulatorze (2026-12-18; nie telefon, więc nie liczy się jako weryfikacja release'u):
- [x] Start apki, logowanie, Home, Feed, lista i szczegóły eventu, profil, ekran nagrywania renderują się, w logu Metro brak „Unable to resolve" i cykli importów
- [ ] Mapa na żywo (MapboxLiveMap), nagrywanie z mapą, planer trasy, `LeafletMap` → lazy `MapboxRouteMap` — emulator nie dał fixa GPS, sprawdzić na telefonie
- [ ] Ekrany treningu (`training/`) i insights otwierają się bez błędu (importy się rozwiązują, ekranów nie otwierano)

### `fix/purchase-errors` — błąd zakupu widoczny, synchronizacja planu po zakupie, błędy w logach produkcyjnych (zmergowane 2026-12-17)

Zakup w TestFlight (build 53) kończył się po cichu, a produkcja zapisywała tylko kategorie `gps` i `activity`.

- [ ] Nieudany zakup pokazuje komunikat z przyczyną
- [ ] Udany zakup w sandboxie zmienia plan na profilu
- [ ] Ustawienia → logi: po błędzie da się je wysłać i wpis jest na serwerze

### `refactor/simplify-cleanup` — porządki: duplikaty, martwy kod, drobna wydajność (zmergowane 2026-12-16, tag `pre-simplify-cleanup` = main sprzed merge)

Bez zmian w GPS i synchronizacji. Usunięta nieużywana zależność natywna `react-native-purchases-ui`,
więc potrzebny nowy build natywny. `tsc`, eslint (75), knip, jest (953) zielone.

- [ ] Nowy build natywny startuje, paywall otwiera się i pokazuje ceny
- [ ] Wideo i obrazy w feedzie nadal ładują się / odtwarzają przy przewijaniu, także po powrocie z tła
- [ ] Home z wydarzeniem live: po powrocie z tła dane się odświeżają
- [ ] Tapnięcie w push (apka w tle i ubita) prowadzi na właściwy ekran
- [ ] Ekran nagrywania z mapą: tempo bieżące i średnie wyświetlają się jak dotąd
- [ ] Daty (szkice, plan treningów, maintenance) w języku aplikacji
- [ ] Zimny start zalogowanego (online i offline) oraz przywrócenie sesji impersonacji
- [ ] Ranking: zmiana okresu i zakresu przeładowuje listę
- [ ] Wyszukiwanie drużyn działa jak dotąd
- [ ] Przełączenie motywu jasny/ciemny przemalowuje nawigację

### Sign in with Apple — przycisk „Kontynuuj z Apple" na Login/Register (na `main` 2026-12-13, bez osobnego brancha)

Wymóg App Store 4.8 przy logowaniu Google. `expo-apple-authentication`, `usesAppleSignIn`, `POST /auth/apple`
(backend: `APPLE_CLIENT_ID_IOS=com.racefy.app` musi być ustawione na serwerze). Capability włączona w portalu
Apple dla `com.racefy.app`; wariant staging (`com.racefy.app.staging`) dostanie ją przy pierwszym buildzie.

- [ ] Prawdziwy iPhone, build produkcyjny: przycisk Apple widoczny na Login i Register (iOS), znika na Androidzie
- [ ] Pierwsze logowanie nowym kontem Apple: konto powstaje, imię z Apple trafia do profilu, pojawiają się zgody
- [ ] Logowanie z „Ukryj mój e-mail" (relay `privaterelay.appleid.com`) działa
- [ ] Drugie logowanie tym samym Apple ID wchodzi na to samo konto (Apple nie podaje wtedy imienia)
- [ ] Anulowanie okna Apple nie pokazuje błędu

### `fix/offline-cold-start` — start apki bez sieci nie wylogowuje (zmergowane 2026-11-23, tag `pre-offline-cold-start` = main sprzed merge)

Przy zimnym starcie `initAuth` kasował token przy **każdym** błędzie `GET /user` — także przy braku sieci,
timeoucie czy 5xx — i użytkownik lądował na ekranie gościa, a po powrocie sieci musiał logować się od nowa
(znalezione na emulatorze 2026-11-23). Teraz błąd sieci/serwera zostawia token, apka pokazuje ostatni znany
profil (cache w AsyncStorage, czyszczony przy wylogowaniu jak reszta danych konta) i po powrocie sieci sama
ponawia weryfikację (z odstępem). 401 obsługuje jak dotąd `base.ts`. `tsc`, eslint, knip, jest (949) zielone.
- [x] Zimny start w trybie samolotowym: zalogowany, Home z danymi z cache, bez ekranu gościa (emulator, 2026-11-23)
- [x] Po włączeniu sieci: profil i preferencje odświeżają się bez ponownego logowania (emulator — sesja weryfikuje się ~5 s po powrocie sieci; treść Home zostaje z cache do odświeżenia, osobna sprawa)
- [x] Token unieważniony na serwerze (wylogowanie z innego urządzenia / usunięty token) → start online kończy się ekranem logowania (emulator, tokeny usunięte w bazie)
- [ ] Wylogowanie → zimny start offline: ekran gościa (cache profilu usunięty) — przez 401 sprawdzone (ta sama `teardownLocalSession`, klucz znika z RKStorage), przyciskiem „Wyloguj” jeszcze nie

### `feat/strength-free-session` — trening siłowy dowolny, bez planu (zmergowane 2026-11-23, tag `pre-strength-free-session` = main sprzed merge)

Start treningu siłowego bez planu: pusta sesja, ćwiczenia dodawane w trakcie, nazwa nadawana przez API przy
zakończeniu z dwóch najczęściej trenowanych partii („Trening siłowy · Klatka, Ramiona”). Start z arkusza Start
(Home + przytrzymanie FAB) i z listy planów („Trening dowolny”). Ekran sesji: pusty stan, „Dodaj ćwiczenie”
(biblioteka, szybka nowa nazwa albo pełny formularz z partią mięśni → powrót do sesji), „+ seria” także dla
ćwiczeń ad hoc, „Odrzuć trening” (DELETE) zamiast „Pomiń”, „Zakończ” bez zaliczonej serii proponuje odrzucenie.
i18n pl/en/es. `tsc`, eslint, knip, jest (944) zielone.
**API na produkcji od v1.3.100 (2026-11-22; prod 1.3.104) — merge już nie czeka na backend.**
- [x] Arkusz Start → „Trening siłowy” otwiera pustą sesję (emulator Android, lokalne API)
- [x] Ćwiczenie z biblioteki: seria z ostatnim ciężarem i przerwą 90 s; „+ seria” dla ćwiczenia ad hoc (emulator)
- [x] „Nowe ćwiczenie” → formularz z nazwą z wyszukiwarki → zapis wraca do sesji i dodaje ćwiczenie (emulator)
- [x] Zakończenie → aktywność; „Odrzuć trening” usuwa sesję; drugi start przy otwartej sesji → „Wznowić?” (emulator)
- [x] Nazwa po zakończeniu z partii mięśni („Trening siłowy · Plecy”) widoczna w podsumowaniu i w feedzie (emulator, 2026-11-23)
- [x] Lista planów: „Trening dowolny” w menu „+” i w pustym stanie (emulator, 2026-11-23)
- [x] Offline w trakcie: odhaczanie serii kolejkuje się, dodanie ćwiczenia pokazuje komunikat o sieci (emulator, 2026-11-23; komunikat poprawiony w 14cf093)
- [ ] Telefon fizyczny / iOS

Dodatkowo na tej samej gałęzi (2026-11-22):
- **Arkusz „Zakończ trening”** — podsumowanie (serie, objętość, czas), RPE w dwóch rzędach po 5 z opisem poziomu
  („7 · Ciężko”), widoczność jako trzy kafle z ikonami, przycisk zapisu przypięty na dole.
- **Podsumowanie po treningu** — mozaika serii, objętość, postęp i ćwiczenia z `strength_session`
  (te same komponenty co feed); podtytuł = tytuł aktywności (nazwa treningu dowolnego z API).
- **Okno „Nieopublikowane aktywności”** (Home) — karuzela, jedna wersja robocza na stronę: mapa trasy, sport, data,
  dystans / czas / tempo, wybór widoczności (domyślnie bardziej restrykcyjna z posta i aktywności; publikacja ustawia
  ją na aktywności i poście), „Opublikuj wszystkie” z potwierdzeniem. `/posts/drafts` nie zwraca trasy ani sportu —
  apka dociąga `GET /activities/{id}` dla oglądanej i następnej strony (do poprawy w API: eager load w `drafts()`).
- [x] Arkusz zakończenia: układ, wybór RPE z opisem, widoczność (emulator)
- [x] Podsumowanie: mozaika, objętość, postęp, ćwiczenia, nazwa „Strength training · Back” (emulator)
- [x] Okno wersji roboczych: mapa, statystyki, przewijanie „2 z 5”, zmiana widoczności (emulator)
- [x] Wersje robocze: publikacja pojedyncza i „Opublikuj wszystkie” — post i aktywność dostają wybraną widoczność (emulator + baza, 2026-11-23)
- [x] Wersje robocze bez GPS (trening siłowy, ręczna aktywność) — karta bez mapy wygląda dobrze (emulator, trening siłowy, 2026-11-23)

### `feat/visibility-badge` — znacznik widoczności aktywności i postów (zmergowane 2026-11-10, tag `pre-visibility-badge` = main sprzed merge)

Odpowiednik `VisibilityBadge` z SPA (API v1.3.95): wszyscy = globus (zielony), obserwujący = ludzie (niebieski),
tylko ja = kłódka (bursztynowy). Widzi go tylko autor. `ActivityCard` (lista na profilu) miała dwustanową ikonę
z `is_private` — aktywność „dla obserwujących” dostawała globus jak publiczna; teraz `visibility` i tylko dla
`is_owner`. Też nagłówek szczegółów aktywności (obok dyscypliny) i nagłówek posta w feedzie (zamiast szarej
pigułki). Nowe klucze `visibility.*` (en/pl/es). `tsc`, eslint, jest (942) zielone.
- [ ] Profil → aktywności: ikona przy własnych aktywnościach, trzy kolory czytelne w jasnym i ciemnym motywie
- [ ] Cudzy profil: brak ikony
- [ ] Szczegóły własnej aktywności: znacznik z etykietą obok dyscypliny, nie łamie wiersza
- [x] Feed: znacznik przy własnym poście (emulator, 2026-11-23)

### `feat/commentary-mentions` — @nick uczestnika w komentarzu AI otwiera profil (zmergowane 2026-11-10, tag `pre-commentary-mentions` = main sprzed merge)

API v1.3.88 (na produkcji) zwraca przy komentarzu wydarzenia `mentions: [{id, username, name}]` — uczestników
tego wydarzenia wspomnianych przez `@handle`. `CommentaryMentionText` zamienia dokładnie te `@nick` (bez względu na
wielkość liter) w klikalny tekst → `UserProfile`; inne `@słowa` zostają tekstem. Używany w `CommentaryItem`
(lista komentarzy) i w `LiveEventCard` (karta na ekranie głównym — `mentions` w `/home` od API main 507adb4,
**jeszcze nie na produkcji**; bez nich karta pokazuje zwykły tekst jak dotąd). `tsc`, eslint i jest (942) zielone.
- [ ] Komentarze wydarzenia: `@nick` w treści wyróżniony kolorem, tap → profil uczestnika
- [ ] Komentarz bez wzmianek wygląda jak wcześniej (tytuł, treść, zawijanie)
- [ ] Ekran główny: karta wydarzenia na żywo — tap w `@nick` → profil, tap w resztę karty → wydarzenie (po wdrożeniu API)

### `fix/i18n-es-gaps` — 158 brakujących tłumaczeń hiszpańskich (zmergowane 2026-11-09, tag `pre-i18n-es-gaps` = main sprzed merge)

`es.json` nie miał kluczy ekranów wydarzenia na żywo (`eventLive`), wyniku (`eventResult`, w tym powody niezaliczenia),
karty wyniku (`resultShare`), tablicy drużyny (`teamBoard`), strefy czasowej i części treningu — po hiszpańsku
pokazywał się angielski (fallback). Test kluczy sprawdzał tylko en i pl; teraz także es. `tsc` i jest zielone.
**Nie oglądane na urządzeniu.**
- [ ] ES: ekran wydarzenia na żywo i karta „Twoje miejsce” — teksty bez obcięć na małym telefonie
- [ ] ES: karta wyniku i arkusz „Compartir resultado”
- [ ] ES: ustawienia → strefa czasowa

### `fix/comment-count-thread` — licznik komentarzy po usunięciu komentarza z odpowiedziami (API 2026-11-09; zmergowane 2026-11-09, tag `pre-comment-count-thread` = main sprzed merge)

Odpowiednik zmiany w API (`racefy_api.io`, v1.3.78, commit b5b87757): `DELETE /comments/{id}` usuwa komentarz razem
z odpowiedziami i zmniejsza `comments_count` o cały wątek, a nie o 1. `CommentSection` zmniejszał lokalny licznik o 1,
więc po usunięciu komentarza z odpowiedziami licznik pod postem był zawyżony do odświeżenia. Teraz spada o
1 + liczbę widocznych odpowiedzi (głębsze zagnieżdżenia app nie pokazuje). API już jest na produkcji — merge nie
zależy od wydania backendu.
- `tsc` i eslint (zmieniony plik) zielone; testów komponentu brak. **Nie uruchamiane na urządzeniu.**
- [ ] usunięcie komentarza bez odpowiedzi: licznik spada o 1
- [ ] usunięcie komentarza z 2 odpowiedziami: licznik spada o 3 i zgadza się z licznikiem po odświeżeniu posta
- [ ] usunięcie samej odpowiedzi: licznik spada o 1

### `feat/privacy-settings` — widoczność tętna i zgoda na publiczne posty o kamieniach milowych (API D6/D4, 2026-11-05; zmergowane 2026-11-09, tag `pre-privacy-settings` = main sprzed merge)

Odpowiednik zmian w API (audyt bezpieczeństwa 2026-11-04, D6 i D4; na produkcji od v1.3.58): `privacy.heart_rate_visibility`
(`only_me` domyślnie / `followers` / `everyone`, goście nigdy) i `privacy.milestone_posts` (domyślnie wyłączone).
Zakres: dwa ustawienia w „Prywatność i bezpieczeństwo”, typy preferencji, domyślne `show_start_finish_points: false`
zgodne z API, tłumaczenia en/pl/es. API już jest na produkcji — merge od niego nie zależy.
Wypchnięta na origin 2026-11-09 (wcześniej tylko lokalnie). **Nie uruchamiane na urządzeniu.**
- [ ] zmiana widoczności tętna zapisuje się i wraca po ponownym otwarciu ustawień
- [ ] inny użytkownik (obserwujący / nie) widzi albo nie widzi tętna zgodnie z ustawieniem
- [ ] przełącznik postów o kamieniach milowych zapisuje się

### `feat/event-manual-activities` — przełącznik „licz aktywności bez śladu GPS” i powody niezaliczenia (API I2, 2026-11-05; zmergowane 2026-11-09, tag `pre-event-manual-activities` = main sprzed merge)

Odpowiednik zmian w API (audyt I2, `events.allow_manual_activities`, `EventResultEligibility`; na produkcji od v1.3.59).
Zakres: przełącznik w formularzu wydarzenia (domyślnie wyłączony), karta wyniku mówi, czemu aktywność się nie liczy
(`outside_window`, `no_gps`, `implausible`) zamiast „aktywność wciąż otwarta”, typy `EventDnfReason`, test payloadu formularza.
Tłumaczenia: en/pl pełne; **es** ma tylko teksty przełącznika — sekcji z powodami niezaliczenia nie ma w `es.json`
także na `main` (już przed tą gałęzią), więc po hiszpańsku pokazuje się angielski (fallback). Wypchnięta na origin 2026-11-09.
**Nie uruchamiane na urządzeniu.**
- [ ] nowe wydarzenie: przełącznik domyślnie wyłączony, zapisuje się i wraca przy edycji
- [ ] aktywność bez GPS w wydarzeniu bez przełącznika: karta wyniku pokazuje „brak śladu GPS”
- [ ] aktywność rozpoczęta poza terminem: „poza terminem”

### `fix/account-credentials` — zmiana e-maila z aktualnym hasłem, konto Google ustawia hasło przez link (API A5, 2026-11-05; zmergowane 2026-11-09, tag `pre-account-credentials` = main sprzed merge)

_API A5 jest na produkcji od v1.3.56 — warunek „najpierw API na serwer” spełniony._

Odpowiednik zmiany w API (`racefy_api.io`, gałąź `fix/p1-part2-access`, audyt bezpieczeństwa API 2026-11-04, A5):
`PUT /profile` ze zmienionym adresem wymaga `current_password`, `PUT /profile/password` nie ustawi hasła kontu bez hasła,
obie zmiany wylogowują pozostałe urządzenia. **Mergować nie wcześniej, niż API z A5 trafi na serwer, z którym gada build** —
starsza aplikacja na nowym API dostaje przy zmianie e-maila 422 z błędem pola, którego nie ma na ekranie
(alert się nie pokaże, zapis po cichu nie przejdzie). Zakres:
- **Edycja profilu:** po zmianie adresu pojawia się pole „Aktualne hasło” z podpowiedzią; błąd serwera ląduje pod tym polem.
- **Konto tylko-Google** (`user.has_password === false`): zmiana e-maila zatrzymana z podpowiedzią; w „Zmień hasło” zamiast
  formularza przycisk „Wyślij mi link” (`POST /forgot-password` na adres konta).
- `tsc`: zielony poza dwoma testami hooków, które na `main` nie zgadzają się z bieżącym `node_modules` (niezwiązane);
  eslint (zmienione pliki), knip i test kluczy tłumaczeń zielone. **Nie uruchamiane na urządzeniu.**
- [ ] konto z hasłem: zmiana samego imienia/nazwy zapisuje się bez pytania o hasło
- [ ] konto z hasłem: zmiana e-maila → pole hasła; złe hasło → błąd pod polem, adres bez zmian; dobre hasło → zapis, mail weryfikacyjny na nowy adres, powiadomienie na stary
- [ ] drugie urządzenie zalogowane na to samo konto: po zmianie e-maila lub hasła ląduje na ekranie logowania przy następnym zapytaniu; urządzenie, które zmieniało, zostaje zalogowane
- [ ] konto tylko-Google: w „Zmień hasło” przycisk „Wyślij mi link”, mail dochodzi, po ustawieniu hasła (i odświeżeniu profilu) formularz hasła i zmiana e-maila działają
- [ ] konto tylko-Google: próba zmiany e-maila pokazuje podpowiedź i nie wysyła zapytania
- [ ] PL/EN/ES: nowe teksty bez obcięć na małym telefonie

### `fix/security-phase-1` — sesja i konta na jednym urządzeniu (Faza 1 audytu bezpieczeństwa 2026-11-05; zmergowane 2026-11-05, tag `pre-security-phase-1` = main sprzed merge)

Raport: `.notes/AUDYT_BEZPIECZENSTWA_2026-11-05.md` (H1–H3, M2–M5, M9, L4, L7). Zakres:
- **Jeden `teardownSession()`** dla wylogowania i 401: czyści token admina i impersonacji (dotąd po wylogowaniu w trakcie
  impersonacji następny start przywracał admina), wszystkie tokeny SecureStore, cache i stan użytkownika w AsyncStorage
  (home, workout, trener audio, bufory GPS, zapisane logi), zatrzymuje GPS w tle; serwerowy `/logout` w `try/catch`,
  więc wylogowanie offline dochodzi do końca. 401 podczas impersonacji → powrót do admina, a gdy się nie uda → pełny teardown.
- **Klucz sesji impersonacji** w AsyncStorage bez tokena i bez obiektu użytkownika (tylko `session_id`, `expires_at`, id).
- **Kolejka offline tylko własna**: lista „Niewysłane”, licznik, eksport GPX i „Odrzuć” pokazują wpisy zalogowanego
  użytkownika (plus stare wpisy bez właściciela); auto-sync pomija wpisy bez właściciela (dotąd `null` przepuszczał),
  ręczne „Wyślij” nadal możliwe; migracja starej kolejki przenosi tylko wpisy z pasującym właścicielem.
- **`android.allowBackup: false`** — baza GPS/HR i AsyncStorage nie trafiają już do backupu Google (wymaga builda natywnego).
- [ ] admin: impersonacja → wyloguj → zabij aplikację → start: ekran logowania, nie admin; ponowne logowanie admina działa
- [ ] admin: impersonacja → serwerowe wygaśnięcie/401 (np. `stop` z SPA) → aplikacja wraca do konta admina bez wylogowania
- [ ] wylogowanie w trybie samolotowym kończy się ekranem logowania; po włączeniu sieci logowanie innym kontem nie pokazuje cache poprzedniego (Home, odznaki rang, sesja siłowa)
- [ ] dwa konta na jednym telefonie: aktywność zapisana offline przez A nie jest widoczna w „Niewysłane” u B (lista, baner, eksport, odrzuć); po zalogowaniu A wysyła się sama
- [ ] nagranie offline → wylogowanie → logowanie tym samym kontem: wpis dalej w kolejce i dostarczony
- [ ] Android: `adb shell dumpsys backup` / `bmgr` — aplikacja nie bierze udziału w backupie (`allowBackup=false` w manifeście)
- [ ] Settings → Developer → logi: po wylogowaniu lista pusta; EN/PL bez zmian (brak nowych kluczy)
- [ ] wygaśnięcie impersonacji przy otwartym Home (wiele równoległych zapytań) → powrót do admina, bez wylogowania (401 liczy się tylko dla tokena nadal będącego w użyciu)
- [ ] błędne hasło na ekranie logowania nie czyści logów ani cache Home gościa
- [ ] wpis bez właściciela w „Niewysłane”: nie wysyła się sam po zalogowaniu ani po powrocie sieci; „Wyślij” na tym wpisie działa
- [ ] 401 w trakcie nagrywania (np. unieważnienie tokena z SPA) → ekran logowania, GPS w tle zatrzymany — **nagranie jest kasowane** (sesja nie ma właściciela; decyzja do potwierdzenia, zob. raport → „Stan wdrożenia”)

### `fix/update-link` — ekran wymuszonej aktualizacji otwiera link z serwera (zmergowane 2026-11-05, tag `pre-update-link` = main sprzed merge)

Cel aktualizacji to `update_url` z `/config/app` (Admin → Wersja aplikacji): sklep, a dopóki aplikacji nie ma
w sklepach — TestFlight, APK albo strona builda. Ekran zakładał sklep i potrafił odmówić otwarcia linku. Zakres:
- **Bez bramki `Linking.canOpenURL`** na ekranie wymuszonej aktualizacji (odpowiada „nie” na wszystko, czego nie deklaruje
  manifest — m.in. `itms-services://` dla instalacji ad hoc na iOS — choć samo otwarcie działa).
- **Link widoczny i do skopiowania** na ekranie; bez linku: komunikat + „Sprawdź ponownie” (ponowne pobranie konfiguracji).
- Komunikaty bez słowa „sklep” (PL/EN/ES). Nowy `utils/externalLinks` (`openUpdateUrl`, `openExternalUrl`), opis w `UI_PATTERNS.md`.
- **Nie naprawia już zainstalowanych buildów** — te mają stary ekran; dla nich liczy się tylko to, jaki link ustawi admin.
- [ ] Android, build poniżej `minimum_version`: „Aktualizuj” otwiera link z panelu (strona builda / APK) w przeglądarce i da się pobrać oraz zainstalować nową wersję
- [ ] iOS: „Aktualizuj” otwiera TestFlight (`https://testflight.apple.com/join/…`); link `.ipa` z panelu nie nadaje się do instalacji — zmienić w panelu
- [ ] „Kopiuj link” kopiuje adres, przycisk zmienia się na „Link skopiowany”; link na ekranie mieści się na małym telefonie
- [ ] pusty link w panelu: komunikat o braku linku, „Sprawdź ponownie” po uzupełnieniu linku pokazuje „Aktualizuj”; po obniżeniu minimum ekran znika
- [ ] baner miękkiej aktualizacji: „Aktualizuj” otwiera ten sam link
- [ ] PL/EN/ES: teksty ekranu bez obcięć

### `fix/security-phase-2` — wejście z zewnątrz: deep linki, linki zewnętrzne, TLS (Faza 2 audytu bezpieczeństwa 2026-11-05; zmergowane 2026-11-05, tag `pre-security-phase-2` = main sprzed merge)

Zmergowane po `fix/update-link` (wspólny `utils/externalLinks`). Raport: `.notes/AUDYT_BEZPIECZENSTWA_2026-11-05.md` (M1, L1, L2, L3). Zakres:
- **Deep linki (M1):** `navigation/linkingGuards` czyści stan zbudowany z linku — `Chat` dostaje tylko `conversationId` będące
  dodatnią liczbą całkowitą, parametry z query stringa są odrzucane, link bez poprawnego id otwiera listę rozmów
  (dotąd `racefy://messages/..%2F..%2Fprofile` szło do API jako `/conversations/../../profile` z tokenem użytkownika);
  `ChatScreen` sprawdza id drugi raz przed zapytaniami.
- **Linki zewnętrzne (L1):** CTA sponsora, link afiliacyjny nagrody, załączniki czatu i zgłoszeń, wideo ćwiczeń idą przez
  `openExternalUrl` — tylko www (`http` podnoszone do `https` w release), bez `tel:`, `sms:`, `intent:`, cudzych schematów.
- **Transport (L2, L3):** Reverb w release zawsze po `wss`; build release nie startuje z bazowym URL API innym niż `https://`.
- [ ] `adb shell am start -a android.intent.action.VIEW -d "racefy://messages/..%2F..%2Fprofile"` (zalogowany) → lista rozmów, w logach API brak zapytania spoza `/conversations`
- [ ] `racefy://messages/<id>` i `https://racefy.io/messages/<id>` nadal otwierają rozmowę; push o nowej wiadomości też
- [ ] link resetu hasła z e-maila nadal otwiera ekran resetu z tokenem
- [ ] wideo ćwiczenia (YouTube) otwiera się z biblioteki ćwiczeń, szczegółów treningu i sesji; link wpisany jako `http://` też
- [ ] załącznik (PDF) w czacie i w zgłoszeniu otwiera się; CTA posta sponsorowanego i „Zobacz nagrodę” w evencie otwierają stronę
- [ ] ekran na żywo: pozycja i wiadomości przychodzą przez WebSocket (staging i produkcja), bez przejścia na polling
- [ ] build staging i produkcyjny startują normalnie (strażnik `https://` nie blokuje poprawnej konfiguracji)

### `fix/security-phase-3` — media i płatności: EXIF ze zdjęć, klucz RevenueCat, tożsamość zakupu (Faza 3 audytu bezpieczeństwa 2026-11-05; zmergowane 2026-11-05, tag `pre-security-phase-3` = main sprzed merge)

Raport: `.notes/AUDYT_BEZPIECZENSTWA_2026-11-05.md` (M6, M7, L10); część serwerowa
(sandbox w webhooku, `billing_id` zamiast `users.id` — M8, EXIF w oryginałach, metadane wideo) w
`.notes/PROMPT_API_BEZPIECZENSTWO_FAZA_3.md`. Zakres:
- **Zdjęcia bez EXIF (M6):** `utils/imageMetadata` — każdy obraz wybrany do wysłania jest kodowany od nowa (pozycja,
  urządzenie i data znikają). `pickImages` zwraca wyłącznie takie kopie (komentarze, avatar/okładka, zdjęcia aktywności,
  czat); to samo w `MediaPicker` (posty — galeria i aparat), avatarze drużyny, załącznikach zgłoszeń, nakładce na zdjęcie.
  Obraz, którego nie da się przekodować, jest pomijany z komunikatem. PNG zostaje PNG. **Wideo idzie bez zmian.**
- **Klucz RevenueCat (M7):** build release dla produkcji konfiguruje SDK tylko kluczem `appl_…` / `goog_…` swojej platformy;
  inny klucz wyłącza zakupy. Staging może używać Test Store (`test_…`).
- **Tożsamość zakupu (L10):** przed zakupem, przywróceniem i natywnym paywallem SDK musi być zalogowane jako bieżący
  użytkownik (ponawia `logIn`, inaczej odmawia); zakupy zablokowane podczas impersonacji.
- [ ] zdjęcie z galerii zrobione z włączoną lokalizacją → post / zdjęcie aktywności / komentarz / avatar: pobrany z serwera plik nie ma tagów GPS (`exiftool`), obraz nie jest obrócony
- [ ] zdjęcie pionowe i poziome z aparatu w poście: właściwa orientacja; jakość nie odbiega wyraźnie od poprzedniej
- [ ] avatar drużyny z przezroczystym PNG: tło nie robi się czarne
- [ ] czat: zdjęcie nadal zmniejszane do 2048 px i wysyłane; 5 zdjęć naraz nie wywraca aplikacji (pamięć)
- [ ] zgłoszenie (feedback) z 3 zrzutami ekranu wysyła się; nakładka na własne zdjęcie w udostępnianiu aktywności działa
- [ ] post z wideo + zdjęciami: wideo przechodzi bez zmian, zdjęcia bez EXIF
- [ ] Paywall na buildzie produkcyjnym: oferta się ładuje (klucz sklepu przyjęty), zakup w sandboxie przechodzi na właściwe konto
- [ ] Paywall zaraz po zalogowaniu (zanim RevenueCat skończy logowanie w tle): zakup trafia na zalogowanego użytkownika, nie na anonimowe id
- [ ] admin w trakcie impersonacji: „Kup”, „Przywróć zakupy” i natywny paywall pokazują komunikat o blokadzie, nic się nie otwiera
- [ ] PL/EN/ES: nowe komunikaty (zdjęcie nieprzygotowane, blokada zakupów, niepotwierdzone konto)

### `fix/security-phase-4` — higiena: zależności, logi, tokeny, pliki tymczasowe, uprawnienia, CI (Faza 4 audytu bezpieczeństwa 2026-11-05; zmergowane 2026-11-05, tag `pre-security-phase-4` = main sprzed merge) — **wymaga builda natywnego**

**Wymaga builda natywnego** (zmiana manifestu Androida, `expo` 54.0.38). Po scaleniu wszystkich pięciu gałęzi audytu
tsc / eslint / knip / jest zielone (108 zestawów, 939 testów). Raport: `.notes/AUDYT_BEZPIECZENSTWA_2026-11-05.md` (L4–L6, L8, L9, L12, zależności). Zakres:
- **Zależności:** `npm audit fix` bez `--force` (92 paczki, m.in. `@react-navigation/core` 7.14 → 7.24); produkcyjne
  1 critical / 15 high → 0 / 3. Reszta czeka na nowszy Expo SDK.
- **Logi:** `services/logSanitizer` — tokeny Sanctum, e-maile i sekrety z URL-i wycinane z treści; współrzędne w buildach
  release zaokrąglane do ~1 km (w dev dokładne); konsola dostaje wpis po redakcji.
- **Tokeny:** odczyt tylko z SecureStore, gdy działa; migracja starych kluczy nie kasuje tokena po nieudanym zapisie.
- **Pliki tymczasowe:** GPX, obraz do udostępnienia i nakładka na zdjęcie usuwane także po błędzie/anulowaniu
  (`utils/shareFiles`, minutę po zamknięciu arkusza) + sprzątanie resztek przy starcie.
- **Android:** `SYSTEM_ALERT_WINDOW` usunięte z builda release. **CI:** akcje przypięte do commitów, `contents: read`.
  **deploy.sh** nie wypisuje wartości sekretów.
- [ ] nawigacja po podbiciu `@react-navigation`: zakładki, powrót gestem, modal logowania, deep link `racefy://` do eventu / aktywności / profilu, link z powiadomienia push
- [ ] logowanie → zabicie aplikacji → start: sesja zostaje (odczyt tokena tylko z SecureStore); to samo na iOS
- [ ] aktywność nagrywana w tle z zablokowanym ekranem: punkty nadal synchronizują się z serwerem (klient zadań w tle czyta token)
- [ ] aktualizacja ze starszego builda (zainstalowanie tej wersji na wierzch): użytkownik pozostaje zalogowany
- [ ] eksport GPX do Dysku Google / Gmaila / Stravy: plik dociera cały (kasowanie po 60 s nie jest za wczesne)
- [ ] udostępnienie aktywności z obrazem i karty wyniku eventu do WhatsApp / Messengera: obraz dociera; nakładka na zdjęcie — „Zapisz” i „Udostępnij”
- [ ] wysłanie logów z Ustawień w buildzie staging: w panelu nie ma e-maili ani tokenów, współrzędne mają 2 miejsca po przecinku
- [ ] Android, build release: w „Informacje o aplikacji → Uprawnienia” brak „Wyświetlanie nad innymi aplikacjami”; build deweloperski (dev client) uruchamia się i pokazuje menu deweloperskie
- [ ] Android 12 lub starszy: wybór zdjęcia z galerii nadal działa (uprawnienia do pamięci zostały celowo)
- [ ] odtwarzacz YouTube w ćwiczeniu / poście działa (`react-native-webview` został celowo)
- [ ] pierwszy przebieg CI na GitHubie po wypchnięciu jest zielony (przypięte akcje, `permissions`)

### `feature/team-activity-board` — zakładka „Aktywności” drużyny (tablica aktywności członków) (zmergowane 2026-11-04, tag `pre-team-activity-board` = main sprzed merge)

Zmergowane bez weryfikacji na urządzeniu (decyzja z 2026-11-04).

API na prod (v1.3.54): `GET /teams/{slug}/activities?sport_type_id=&per_page=&page=` — ukończone aktywności
aktywnych członków, od najnowszych, każda wg własnej widoczności (członkostwo nic nie odblokowuje; klient
pokazuje to, co przyszło). Dostęp jak do statystyk: drużyna publiczna albo członek, 403 → stan „prywatna”.
SPA ma to w `components/teams/TeamActivityBoard.jsx`; opis w `docs/api/mobile/API_ENDPOINTS.md` („Team activity board”).
- **Zakładka „Aktywności”** w `TeamDetailScreen` (+ `initialTab: 'activities'`): pasek „W tym tygodniu” (dystans,
  aktywności, aktywni członkowie z `/stats?period=this_week`, „najaktywniej: imię · dystans” z
  `/stats/ranking?period=this_week&sort_by=distance`), chipy sportów (z pierwszej strony, gdy ≥ 2), lista
  (avatar, imię, sport · czas temu, tytuł, dystans / czas / tempo / przewyższenie, polubienia i komentarze,
  miniatura trasy) → ekran aktywności, doładowanie przy końcu listy, pull-to-refresh, pusty stan z notą o prywatności.
- [ ] drużyna publiczna jako gość: zakładka „Aktywności” pokazuje listę, pasek tygodnia i chipy (gdy ≥ 2 sporty); kliknięcie wiersza otwiera aktywność
- [ ] drużyna prywatna jako nie-członek: stan „prywatna drużyna” (jak w Statystykach), bez listy
- [ ] jako członek: aktywności „tylko obserwujący” innych członków widoczne tylko gdy ich obserwuję; prywatne nigdy (poza własnymi)
- [ ] chip sportu filtruje listę (ponowne pobranie), „Wszystkie” wraca do pełnej listy; przewinięcie do końca doładowuje kolejną stronę; pull-to-refresh odświeża tydzień i listę
- [ ] drużyna bez widocznych aktywności: „Brak aktywności do pokazania” + nota; „najaktywniej” znika, gdy nikt nie ma dystansu w tym tygodniu
- [ ] ciemny motyw, EN i PL bez brakujących kluczy; Android + iOS

### `feature/live-event-screens` — wydarzenie na żywo, po zakończeniu i udostępnianie wyniku (L6 planu „live event screens”; zmergowane 2026-11-04, tag `pre-live-event-screens` = main sprzed merge)

Zmergowane bez weryfikacji na urządzeniu (decyzja z 2026-11-04).

API na prod (v1.3.52): `/standings` daje `is_recording` i `live.activity_id`, `/results` daje `viewer_result`
(„Twój wynik”) i `did_not_finish`, `POST /events/{id}/result-share` rysuje kartę wyniku. Makiety: Claude Design
„Racefy — wydarzenie na żywo” (rundy 1–5, mobile 1a/1b, 2b–2e, 3a–3d, 4a–4d, 5e). Logika liczona jak w SPA
(`utils/standings.js` → `utils/eventStandings.ts`). Oba motywy, tokeny palety, PL/EN.
- **Na żywo** (`EventLiveScreen`): puls (zapisani · na trasie teraz · na mecie · prowadzi), pasek upływu czasu,
  „Twoje miejsce” (NR, pozycja, strata do osoby wyżej / przewaga, postęp do celu, „Startuj aktywność” /
  „Wróć do nagrywania”) albo karta kibica (Dołącz + Obserwuj gdy zapisy otwarte, inaczej Obserwuj),
  „Dopinguj na trasie” (wiersze z `live.activity_id` → ekran dopingu), wizualizacja wariantu (drużyna: pasek wkładu;
  wyzwanie z celem: razem vs cel; bieg: zawodnicy na linii 0…dystans), ranking z kropką „na trasie”, paskiem do
  celu i podziałem „Na mecie / Na trasie” w trybach na czas, nagrody.
- **Po zakończeniu** (`EventResultsScreen`): chip wstępne/oficjalne + nota, karta „Twój wynik” (miejsce z N,
  czas/tempo/przewyższenie, rekord, punkty lub „po zatwierdzeniu”, odznaki, „Udostępnij wynik”, „Zobacz
  aktywność”) albo karta zwycięzcy dla kibica, puls końcowy, podium, wyniki z DNF na końcu; przed finalizacją wiersze
  z `/standings`, po — z `/results`.
- **Udostępnij wynik** (arkusz jak 5e): podgląd karty z serwera, format Story/Post/Link, tło Trasa/Moje zdjęcie/
  Jasne, przełączniki Miejsce/Tempo/Odznaki/Nr startowy, Instagram Stories (plik), Udostępnij… (arkusz systemowy),
  Kopiuj link (gdy `share_url`). Bez „Zapisz obraz” (wymagałoby natywnego `expo-media-library`) i bez „Post w Racefy”.
- [ ] event 41 (trwa) jako zapisany bez aktywności: karta „Twoje miejsce” z NR i „Nie masz jeszcze aktywności”, przycisk „Startuj aktywność” → pre-start z przypiętym eventem; w trakcie nagrywania „Wróć do nagrywania”
- [ ] event 41 jako zapisany z aktywnością: pozycja i metryka, „Brakuje … do N. miejsca” / „Prowadzisz · … przewagi”, własny wiersz podświetlony, odświeżanie co 30 s
- [ ] event trwający jako niezapisany (drugie konto): karta „Kibicujesz” — „Dołącz” zapisuje (zapisy otwarte) albo tylko „Obserwuj”; wiersze z transmisją mają „Dopinguj” → ekran dopingu; gość widzi listę bez „Dopinguj”
- [ ] puls: liczby zgadzają się z rankingiem (na trasie = `is_recording`), pasek upływu czasu rośnie; tryb na czas → sekcje „Na mecie” / „Na trasie”; tryb z celem → paski do celu i panel „Cel wydarzenia”
- [ ] wydarzenie drużynowe: zakładka Drużyny, „na trasie: k”, panel wkładu własnej drużyny
- [ ] event zakończony niefinalizowany: chip „Wyniki wstępne” + nota, „Twój wynik · wstępny”, „Punkty po zatwierdzeniu”; po finalizacji: „Wyniki oficjalne”, punkty, odznaki, rekord życiowy (gdy jest)
- [ ] DNF: wiersze „DNF · poza limitem / poniżej dystansu” na końcu listy; własny DNF → „Nie ukończono” z powodem, bez „Udostępnij wynik”
- [ ] kibic po zakończeniu: karta zwycięzcy (ukończyło n z N, DNF), „Zobacz profil zwycięzcy”
- [ ] „Udostępnij wynik”: podgląd zmienia się po zmianie formatu/tła/przełączników, „Moje zdjęcie” pokazuje miniatury zdjęć aktywności, Instagram Stories dostaje plik, „Udostępnij…” otwiera arkusz systemowy, „Kopiuj link” tylko gdy link publiczny (inaczej nota)
- [ ] ciemny motyw na obu ekranach i w arkuszu; EN i PL bez brakujących kluczy; Android + iOS

### `fix/event-cards-1.33` — pusta okładka w „Trwają teraz” i rozjechana karta „Jesteś zapisany” (zmergowane 2026-11-04, tag `pre-event-cards-1.33` = main sprzed merge)

Zmergowane bez weryfikacji na urządzeniu (decyzja z 2026-11-04). Okładki z `/home` naprawia też API v1.3.47 (`*_variants` jako URL-e).

Dwa bugi z testu 1.33.0 na Androidzie (Xiaomi), ekran wydarzeń:

1. **EventsOverview → „Trwają teraz” (widok szczegółowy) → `LiveEventCard`: obszar okładki pusty i biały**, bez
   placeholdera. Przyczyna po stronie API: karta bierze eventy z `/home` (`live_events`), a tam
   `HomeFeedService` zwraca `$events->toArray()` — surowy model, więc `cover_variants` to **ścieżki storage**
   (`events/41/variants/…-medium.webp`), nie URL-e; `/events?status=ongoing` daje pełne URL-e. Po P4
   `pickEventCoverUrl` brał ten wariant, `fixStorageUrl` go nie rozpoznaje (brak `/` na początku), expo-image
   nic nie pokazuje. Poprawka mobilna: helpery wariantów (`pickVariant`, `pickVariantForWidth`,
   `pickEventCoverUrl`) ignorują wartości, które nie są URL-ami (ani `http(s)://`, ani `/…`) i spadają na
   oryginał — dotyczy też `avatar_variants` użytkowników i `route_map_variants` z `/home`. API do poprawy
   osobno (sesja API): `/home` ma mapować `*_variants` na URL-e jak `EventResource`.
2. **EventDetail → `EventActionSection`, karta „Jesteś zapisany / Status / NR”: szary pas, kafelek wystaje,
   numer ucięty.** Karta miała **półprzezroczyste** tło (`primaryLight + '14'`) na `Card` z `elevation` —
   Android rysuje cień elevation pod widokiem i przez przezroczyste tło widać go jako szary. Poprawka: `Card`
   zostaje kryjąca (`cardBackground`), zielony odcień idzie na wewnętrzny wrapper (nagłówek + „Anuluj zapis”),
   stopka „Startuj aktywność” bez zmian.
- [ ] Wydarzenia → „Wszystkie” → „Trwają teraz” → przełącznik widoku szczegółowego: karta eventu 41 ma okładkę (do czasu poprawki API — oryginał JPG; po niej wariant WebP), badge LIVE w prawym górnym rogu
- [ ] Home (`dynamic`): sekcja live / nadchodzące / w pobliżu / znajomych — okładki widoczne; Home `legacy`: karta live i aktywności z awatarami bez pustych kwadratów
- [ ] EventDetail eventu 41 jako zapisany: jedna karta, delikatnie zielony nagłówek z kafelkiem ✓ w środku, „Status · …” i „NR 1” w całości widoczne, biała stopka „Startuj aktywność”, bez szarego pasa (światło + ciemny motyw)
- [ ] EventDetail eventu nadchodzącego jako zapisany: ten sam nagłówek + „Anuluj zapis” na zielonym tle + stopka „Start o …”

### `feature/image-variants` — warianty obrazów zamiast oryginałów (P4 planu wariantów zdjęć) (zmergowane 2026-11-04, tag `pre-image-variants` = main sprzed merge)

Zmergowane bez weryfikacji na urządzeniu (decyzja z 2026-11-04). Tylko JS — działa na binarce 1.32.0.

Apka ładuje wszędzie **oryginały** zdjęć (często 1–6 MB) tam, gdzie API (prod v1.3.44) od P0–P3 daje
zmniejszone kopie WebP: `avatar_variants` (`thumb` 50 / `small` 100 / `medium` 200) na każdym obiekcie
użytkownika, `variants` zdjęć (`thumb` 150 / `small` 320 / `medium` 640 / `large` 1024 / `xlarge` 2048),
`cover_variants` eventu, `background_variants` tła profilu, `thumbnail_variants` wideo,
`route_map_variants` map, warianty awatara i okładki zespołu, `actor_avatar_variants` w powiadomieniach,
`team_avatar_variants` w rankingu zespołów. Mapa może być `null` lub bez klucza → zawsze fallback na
oryginał (jeden helper `pickVariant` / `pickVariantForWidth` w `utils/imageVariants.ts`). Przy okazji
pozostałe miejsca z `Image`/`ImageBackground` z React Native (bez cache na dysku) przechodzą na
`expo-image` z `cachePolicy="memory-disk"`, a pełnoekranowa galeria zdjęć aktywności renderuje
strony leniwie (FlatList) zamiast wszystkich oryginałów naraz. Zero zmian w wyglądzie — ta sama
grafika, mniejszy plik; sprawdzać przede wszystkim ostrość i brak regresji.
- [ ] feed (Android + iOS): awatary, zdjęcia postów (1 zdjęcie, 2–4 w siatce, slider), okładki eventów/wyzwań — wyglądają jak dotąd, ostre na ekranie 3x; w Debug Logs / proxy widać URL-e `.../variants/...webp`, nie oryginały
- [ ] tap na zdjęcie w feedzie → pełny ekran ładuje `xlarge`/`large` (zoom nadal ostry), galeria wielu zdjęć przewija się płynnie
- [ ] szczegóły aktywności: miniatury zdjęć (120 pt) ostre, pełny ekran otwiera się na klikniętym zdjęciu, przewijanie między zdjęciami działa, licznik „n / m” poprawny; mapa trasy z `route_map_variants`
- [ ] profil własny i cudzy: tło profilu i awatar XXL ostre; stare konto bez wygenerowanych wariantów (`*_variants: null`) → nadal pokazuje oryginał
- [ ] Home: sekcje eventów (nadchodzące, live, w pobliżu, znajomych), karta live, aktywności znajomych, wyniki eventu — okładki/awatary bez regresji
- [ ] czat: awatary w nagłówku, liście konwersacji i przy wiadomościach; powiadomienia: awatar aktora; rankingi, zespoły (awatar + okładka zespołu), uczestnicy eventu, wzmianki `@` w composerze
- [ ] użytkownik zanonimizowany / bez awatara (`avatar_variants: null`, `avatar: null`) → placeholder z inicjałem, nie pusty kwadrat
- [ ] zdjęcie wgrane przed chwilą (warianty jeszcze się generują → `variants: null`) → pokazuje oryginał, po odświeżeniu wariant
- [ ] tryb samolotowy po obejrzeniu feedu: obrazy wracają z cache (expo-image), nie znikają
- [ ] zużycie danych: feed 20 postów ze zdjęciami przed/po (ustawienia systemowe → dane apki albo proxy) — wyraźnie mniej

### Załączniki w czacie — faza B (wysyłanie) (zmergowane 2026-11-03, `feature/chat-attachments-send`, tag `pre-chat-attachments-send` = main sprzed merge)

Zmergowane bez weryfikacji na urządzeniu (decyzja z 2026-11-03). **Nowa zależność natywna `expo-image-manipulator`** — wymaga świeżego buildu natywnego (APK/dev client sprzed 1.32.0 jej nie mają; na starym binarce zmniejszanie zdjęcia rzuca wyjątek, łapany → leci oryginał, limit 10 MB nadal działa).

Odbiór (faza A) jest w 1.31.0. Faza B dodaje wysyłanie z telefonu: spinacz w composerze czatu (tylko gdy
`GET /config/app → features.chat_attachments` = true; na prod flaga jest włączona), wybór zdjęć z galerii / aparatu
(zmniejszane do ~2048 px) i dokumentów PDF/GPX, podglądy wybranych plików nad polem tekstu z usuwaniem, limity
5 plików / 10 MB sprawdzane w apce, wysyłka `multipart/form-data` z paskiem postępu jako wiadomość optymistyczna
(„wysyłanie…”, przy błędzie „Ponów” / „Odrzuć”), tekst jako podpis, komunikat z `errors.attachments*` przy 422.
- [ ] flaga wyłączona na API (stage) → spinacza nie ma; włączona → jest
- [ ] galeria: wybrać 3 zdjęcia → 3 miniatury nad polem, X usuwa jedno; wysłać z podpisem → dymek „wysyłanie…” z paskiem, potem normalny dymek z miniaturami i podpisem; web pokazuje to samo
- [ ] aparat: zdjęcie → miniatura → wysyłka OK (plik po zmniejszeniu < 10 MB, sprawdzić `size` w odpowiedzi/webie)
- [ ] dokument: PDF i GPX (Android: GPX z pamięci, często mime `application/octet-stream`) → kafelek z nazwą i rozmiarem, wysyłka OK; plik .txt → komunikat o niedozwolonym typie, nic nie dodane
- [ ] 6 plików → komunikat o limicie 5, dodane tylko 5; plik > 10 MB → komunikat, nie dodany
- [ ] wysyłka w trybie samolotowym → dymek z błędem, „Ponów” po włączeniu sieci wysyła, „Odrzuć” usuwa
- [ ] odpowiedź 422 (np. flaga wyłączona w trakcie) → komunikat z treścią błędu API, dymek do ponowienia/odrzucenia
- [ ] lista konwersacji po wysłaniu: podgląd „📷 Zdjęcie”/„📎 nazwa.pdf”

### Czat: oznaczanie jako przeczytane podczas pollingu (zmergowane 2026-11-03, `fix/chat-mark-read`, tag `pre-chat-mark-read` = main sprzed merge)

Zmergowane bez weryfikacji na urządzeniu (decyzja z 2026-11-03).

`useMessages.pollForNewMessages` aktualizował ref ostatniej wiadomości **przed** sprawdzeniem „nowe od innych”, więc
warunek był zawsze fałszywy: otwarty czat oznaczał rozmowę jako przeczytaną tylko przy wejściu, a wiadomości, które
przyszły w trakcie, zostawały „nieprzeczytane” (badge) do ponownego otwarcia. Teraz każdy poll, który przyniósł nową
wiadomość od kogoś innego, woła `POST /conversations/{id}/read` (raz na taką porcję) i odświeża badge — ale tylko gdy
apka jest na wierzchu i ekran czatu ma fokus; po powrocie na wierzch / do ekranu dzieje się to od razu.
- [ ] (dwa konta) otwarty czat A↔B na telefonie, B pisze z weba: wiadomość pojawia się po ≤5 s, a licznik nieprzeczytanych (lista konwersacji, badge na Home) po wyjściu z czatu = 0
- [ ] własna wiadomość wysłana z telefonu: brak dodatkowego requestu `read` (sprawdzić w logach API / Debug Logs)
- [ ] czat otwarty, apka w tle, B pisze: po powrocie na wierzch wiadomość widać i licznik = 0
- [ ] z czatu wejść w profil B (czat pod spodem), B pisze, wrócić do czatu: wiadomość widać, licznik = 0; w trakcie pobytu na profilu `read` nie poleciał
- [ ] stary scenariusz bez zmian: wejście do czatu z nieprzeczytanymi zeruje licznik

### Załączniki w czacie — faza A (odbiór) (zmergowane 2026-11-03, `feature/chat-attachments`, tag `pre-chat-attachments` = main sprzed merge)

API (racefy_api.io, branch `feature/chat-attachments`, doc `docs/features/messaging/chat-attachments.md`) dodaje wiadomości
typu `attachment`: `content` to opcjonalny podpis, `attachments[]` = zdjęcia (`thumb_url`/`large_url`) i pliki PDF/GPX
(`url`, tymczasowe podpisane linki, bez Bearera). Lista konwersacji dostaje `last_message.preview`. Wysyłanie jest za flagą
`features.chat_attachments` i wchodzi dopiero w fazie B — faza A musi być w sklepie **zanim** admin włączy flagę, bo stara
apka pokazuje taką wiadomość jako pusty dymek. Przy okazji: API `fix/chat-message-order` zmienia stronę 1 listy wiadomości na
50 **najnowszych** (nadal rosnąco) — `useMessages` nie wymaga zmian, tylko komentarz.
- [ ] (API z flagą, wiadomość ze zdjęciem wysłana z weba) czat pokazuje miniaturę w dymku, podpis pod nią, godzinę; tap → pełny ekran (zoom), zamknięcie wraca do czatu
- [ ] wiadomość z 2–5 zdjęciami: siatka miniatur, każda otwiera swój podgląd
- [ ] wiadomość z PDF/GPX: kafelek z ikoną, nazwą i rozmiarem; tap otwiera link w przeglądarce/systemie (pobranie pliku)
- [ ] lista konwersacji: podgląd „📷 Zdjęcie” / „📎 plik.pdf” zamiast pustego wiersza; dla tekstu bez zmian
- [ ] wiadomość nieznanego typu (bez treści i załączników) → szary dopisek „Ta wersja aplikacji nie obsługuje tej wiadomości”, nie pusty dymek ani crash
- [ ] stare API (bez `attachments`/`preview`): czat tekstowy i lista konwersacji bez zmian
- [ ] długi czat (>50 wiadomości) po wdrożeniu `fix/chat-message-order`: po otwarciu widać najnowsze wiadomości, przewinięte na dół
Zmergowane bez weryfikacji na urządzeniu (decyzja z 2026-11-03). API na prodzie (v1.3.39), flaga `chat_attachments` WŁĄCZONA — wydana apka 1.30.0 dostaje już wiadomości typu `attachment`, więc ta zmiana powinna trafić do najbliższego wydania.

### Lokalne daty kalendarzowe — faza 4 planu stref (zmergowane 2026-11-03, `feature/timezones-f4`, tag `pre-timezones-f4` = main sprzed merge)

Serwer (API faza 3) czyta każdy dzień kalendarzowy (tygodnie planu, okresy celów, `from`/`to`, `week`) jako
lokalny dzień użytkownika. Apka przestaje liczyć dzień z `toISOString()` (dzień UTC) i parsować `YYYY-MM-DD`
jako północ UTC: helpery `localDateString`/`parseLocalDate` w `utils/dateFormat.ts`, a formatery
`formatDate`/`formatIntlDate` traktują gołą datę jako lokalny dzień. Dotknięte: zakresy statystyk profilu,
cele (formularz, payload), kalibracja planu (`target_date`), harmonogram siłowy, arkusz wznowienia sesji,
historia ćwiczenia, zakres dni tygodnia planu.
- [ ] (telefon ze strefą ustawioną na Auckland, godzina 00:30–11:59) Profil → Statystyki → „tydzień”: zakres `to` to dzisiejsza data lokalna, nie wczorajsza
- [ ] (ta sama strefa) nowy cel ze startem „dzisiaj”: w szczegółach celu data startu = dzisiaj
- [ ] (strefa Los Angeles, wieczór) harmonogram siłowy: dzisiejszy dzień podświetlony jako „dzisiaj”, daty dni bez przesunięcia o jeden
- [ ] (strefa Los Angeles) lista tygodni planu: zakres „1–7 lis” zgadza się z webem
- [ ] (Polska, normalna strefa) nic się nie zmieniło w wyświetlanych datach celów, tygodni i harmonogramu
Zmergowane bez weryfikacji na urządzeniu (decyzja z 2026-11-03).

### Strefa czasowa wydarzenia — faza 2 planu stref (zmergowane 2026-11-02, `feature/timezones-f2`, tag `pre-timezones-f2` = main sprzed merge)

Wymaga API z `feature/timezones-f2` (racefy_api.io, zmergowane do main 2026-11-02, deploy na prod w toku): każde wydarzenie ma `timezone`, POST/PUT przyjmują
`timezone`. Formularz ma wybór „Strefa czasowa wydarzenia” (domyślnie strefa telefonu, przy edycji strefa
wydarzenia); pickery dat to czas ścienny w tej strefie, apka przelicza go na instant `Z` i wysyła razem ze strefą.
Szczegóły wydarzenia: główny czas dalej w strefie telefonu, a gdy czas ścienny w strefie wydarzenia jest inny,
dodatkowa linia „Czas lokalny wydarzenia: … (miasto)”.
- [ ] nowe wydarzenie bez zmiany strefy: zapis jak dotąd (w panelu admina/webie ten sam czas)
- [ ] nowe wydarzenie, strefa `America/New_York`, start 10:00: web/admin pokazuje 10:00 czasu Nowego Jorku (16:00 w Polsce zimą)
- [ ] edycja tego wydarzenia na telefonie w Polsce: picker pokazuje 10:00 (czas ścienny w strefie wydarzenia), nie 16:00; zapis bez zmian nie przesuwa czasu
- [ ] szczegóły tego wydarzenia na telefonie w Polsce: główna data 16:00, pod spodem „Czas lokalny wydarzenia: … 10:00 (New York)”
- [ ] wydarzenie w strefie telefonu: linii „Czas lokalny” nie ma
- [ ] seria (powtarzanie) tworzona ze strefą inną niż telefon: reguła w strefie wydarzenia (dzień tygodnia zgodny)
Zmergowane bez weryfikacji na urządzeniu (decyzja z 2026-11-02).

### Strefa czasowa użytkownika — faza 1 planu stref (zmergowane 2026-11-02, `feature/timezones-f1`, tag `pre-timezones-f1` = main sprzed merge)

Wymaga API z `feature/timezones-f1` (racefy_api.io, zmergowane do main 2026-11-02, deploy na prod w toku; plan `docs/plans/2026-11-02-timezones.md`).
Apka wysyła nagłówek `X-Timezone` ze strefą urządzenia w każdym requeście (serwer zapisuje ją w
`preferences.timezone`, gdy `timezone_auto`), `timezone` w body logowania, a w Ustawieniach → Preferencje
jest wiersz „Strefa czasowa”: przełącznik „Automatycznie” + lista stref do wyboru ręcznego.
- [ ] po zalogowaniu `preferences.timezone` na serwerze = strefa telefonu (panel admina / GET /profile/preferences)
- [ ] Ustawienia → Strefa czasowa: pokazuje „Automatycznie” i strefę urządzenia
- [ ] wyłączyć automat, wyszukać i wybrać np. `America/New_York`: zapis, wiersz pokazuje wybraną strefę, po restarcie apki nadal ręczna
- [ ] włączyć automat z powrotem: serwer wraca do strefy urządzenia
- [ ] zmiana strefy w ustawieniach telefonu i powrót do apki (automat): następny request niesie nową strefę
- [ ] stare API bez obsługi nagłówka: apka działa jak dotąd (nagłówek ignorowany)
Zmergowane bez weryfikacji na urządzeniu (decyzja z 2026-11-02).

### Dołączanie do trwającego wydarzenia (zmergowane 2026-11-02, `fix/event-join-ongoing`, tag `pre-event-join-ongoing` = main sprzed merge)

Zgłoszenie: prod `events/41` (status `ongoing`, rejestracja otwarta wg API) pokazywał „Rejestracja
zamknięta". `EventActionSection` wybierał gałąź po samym statusie; teraz ufa `registration_eligibility`
jak web. Dla trwającego wydarzenia dopisek „Wydarzenie trwa — możesz jeszcze dołączyć".
- [ ] trwające wydarzenie z otwartą rejestracją: przycisk „Zarejestruj się", po dołączeniu karta „Jesteś zarejestrowany" ze „Startuj aktywność"
- [ ] trwające wydarzenie z zamkniętą rejestracją (`registration_closes_at` w przeszłości lub limit): dalej „Rejestracja zamknięta" z powodem
- [ ] niezalogowany na trwającym wydarzeniu z otwartą rejestracją: „Zaloguj się, aby się zarejestrować"
- [ ] zakończone wydarzenie: bez zmian („Rejestracja zamknięta" + wyniki)
Zmergowane bez weryfikacji na urządzeniu (decyzja z 2026-11-02). Czysty JS, API bez zmian (prod już zwraca `registration_eligibility`).

### Generowanie planu i wskazówek bez „wiszącego" ekranu (zmergowane 2026-11-02, `feature/plan-generation-status`, tag `pre-plan-generation-status` = main sprzed merge)

Wymaga API z `feature/plan-generation-async` (racefy_api.io, zmergowane do main 2026-11-02, deploy na prod w toku): `ai_status` na programie,
`hint_status`/`hint_language` na tygodniu, `GET/POST /training/programs/{id}/generation[/retry]`.
Diagnoza w `.notes/ANALIZA_GENEROWANIE_PLANU.md`. Ekran „Tworzenie planu…" trwa teraz sekundy
(AI poszło do kolejki), lista tygodni polluje status co 5 s na wierzchu i pokazuje stan wskazówki.
- [ ] utworzenie planu (pl): ekran „Tworzenie…" znika po kilku sekundach, lista tygodni od razu; pod nagłówkiem tygodnia 1 „Trener przygotowuje wskazówkę…", po chwili żarówka i wskazówka
- [ ] wskazówka po angielsku z dopiskiem „tłumaczenie w przygotowaniu", po następnym odświeżeniu po polsku
- [ ] zabić worker kolejki na stage i utworzyć plan: po 15 min status „nie udało się" + „Spróbuj ponownie" działa (worker z powrotem)
- [ ] Pro: „Generuj wskazówki" → postęp (n/N) z serwera; zamknąć i otworzyć apkę w trakcie — postęp dalej widoczny; na końcu alert (również wariant „X z N nie powstało")
- [ ] apka w tle w trakcie generowania: brak requestów (logi), po powrocie natychmiastowe odświeżenie
- [ ] timeout 60 s przy tworzeniu planu (np. zasymulować wolną sieć): komunikat po polsku, a jeśli plan jednak powstał — przejście do listy
- [ ] szczegóły tygodnia: te same stany (w przygotowaniu / nie udało się / tłumaczenie w drodze)
Zmergowane bez weryfikacji na urządzeniu (decyzja z 2026-11-02). Czysty JS — wystarczy dev server, ale **API na prod musi już mieć `/generation`**.

### Tokeny palety pod motywy sezonowe — Faza 0 (zmergowane 2026-11-02, `feature/theme-tokens-hardening`, tag `pre-theme-tokens-hardening` = main sprzed merge)

Plan motywów z serwera w `.notes/ANALIZA_MOTYWY_ZDALNE.md`. Ta faza nie zmienia wyglądu: ~110
literałów akcentu w 86 plikach poszło przez tokeny (`colors.primary/error/warning/…`), biały na
przyciskach/chipach/FAB-ie → `colors.onPrimary`, nowe `routeAccent`, `rank.*`, `withAlpha()`.
ESLint odrzuca odtąd literały akcentu. Ryzyko: kolor zdjęty ze statycznego `StyleSheet` i nałożony
inline — jeśli gdzieś zapomniano, element będzie czarny/domyślny zamiast biały.
- [ ] Home: FAB (play / barbell / stop przy aktywnej aktywności — bursztyn), badge licznika na tabie, karta „NA ŻYWO” (czerwona, biały tekst), karta nadchodzącego eventu (CTA), baner aktywnej aktywności
- [ ] Nagrywanie: chipy sportu, przycisk Start (spinner + ikona + tekst), przyciski mapy (recenter/stats), pasek nawigacji po trasie (niebieski imminent → biały tekst), NavPreview
- [ ] Feed: karta eventu (badge „nowe”, „Zobacz szczegóły”), karta wyzwania (Dołącz), osiągnięcie (rzadkość), sponsorowana (CTA), blok taggowanego eventu (challenge/digest/milestone)
- [ ] Treningi siłowe: baner wznowienia sesji, arkusz wznowienia, konflikt sesji, wiersz serii (✓ na primary), przycisk Start w kalendarzu, stopka Zakończ
- [ ] Eventy: formularz (zakładki, Switche, checkbox), akcje eventu (Zapisz się / zapisany / Startuj / trofeum), wyniki live (badge LIVE), medale w sekcji wyników i rankingu drużyn (złoto/srebro/brąz)
- [ ] Komentarze: wysyłanie (spinner/ikona), edycja (zamień/kosz/zapisz), wzmianki (fiolet), licznik
- [ ] Dark theme: to samo na próbę — szczególnie `rank.*`, `routeAccent`, glow w `ScreenContainer`
- [ ] Ekran błędu (`ErrorBoundary`) i splash animowany wyglądają jak wcześniej
Zmergowane bez weryfikacji na urządzeniu (decyzja z 2026-11-02). Czysty JS — wystarczy dev server.

### Trener audio: tempo w komunikatach km i pauzy (zmergowane 2026-11-01, `fix/audio-coach-split-pace`, tag `pre-audio-coach-split-pace` = main sprzed merge)

Diagnoza w `.notes/ANALIZA_TEMPO_AUDIO_PAUZY.md`. Komunikat kilometrowy mówi teraz split ostatniego
odcinka w czasie ruchu (z logu punktów SQLite) — w obu torach (foreground i task w tle) to samo.
Stan trenera (ostatni ogłoszony km, kamienie milowe) nie jest już kasowany przy pauzie ani przy
zejściu apki do tła na iOS, więc po wznowieniu nic się nie powtarza.
- [ ] bieg z trenerem audio, Android: komunikaty na 1, 2, 3 km; tempo = tempo tego kilometra (porównać ze splitami po zapisie)
- [ ] pauza 2–3 min w środku 2. km, wznowienie: brak powtórki „Kilometr 1”, komunikat na 2 km z sensownym tempem (bez czasu pauzy)
- [ ] ekran zablokowany / apka w tle przez cały kilometr: komunikat przychodzi raz, tempo jak wyżej
- [ ] iOS: zablokować telefon i odblokować kilka razy w trakcie kilometra — komunikat raz, bez powtórek
- [ ] Pro: „szybciej/wolniej o X s” porównuje z poprzednim kilometrem
- [ ] kamień milowy (np. 5 km) ogłaszany także gdy po drodze była pauza
- [ ] tempo bieżące na ekranie po wznowieniu nie pokazuje przez chwilę absurdalnie wolnej wartości
- [ ] DEV symulator biegu dalej działa (tempo 5:30 stałe)

---
Zmergowane bez weryfikacji na urządzeniu (decyzja z 2026-11-01). Czysty JS — wystarczy dev server, bez builda natywnego.

### Wszystkie nagrody wydarzenia (zmergowane 2026-11-01, `feature/event-rewards-all`, tag `pre-event-rewards-all` = main sprzed merge)

Karta „O co gramy” pokazywała jedną nagrodę na miejsce (kolejne kupony się nadpisywały, `place: 0`
jako „0.”). Teraz wiersz: pierwsza nagroda + „+N więcej”, dotknięcie → arkusz z pełną listą
(opis, ważność, kod po zdobyciu, link do sklepu); `place: 0` w wierszu „Za ukończenie”. API bez zmian.
- [ ] wydarzenie 41 (Armodo): „Za ukończenie” z pierwszym kuponem, „+2 więcej” i „Zobacz wszystkie nagrody (3)”
- [ ] arkusz: trzy kupony z opisem i kłódką „Kod odblokujesz…”, przewijanie przy długiej liście
- [ ] po zdobyciu kuponu: kod widoczny, kopiowanie działa, „Przejdź do sklepu” otwiera link
- [ ] wydarzenie z jedną nagrodą na miejsce: bez „+N” i bez przycisku „Zobacz wszystkie”
Zmergowane bez weryfikacji na urządzeniu (decyzja z 2026-11-01).

### Chip filtra w ciemnym motywie (zmergowane 2026-11-01, `fix/training-profile-chips`, tag `pre-training-profile-chips` = main sprzed merge)

Aktywny `FilterChip` („Wszystkie” w profilu treningowym, filtry nagród i historii punktów) miał
białą etykietę na jasnym wypełnieniu — w ciemnym motywie znikał. Etykieta bierze teraz kolor tła.
- [ ] Profil treningowy → „Ostatnie tygodnie”: aktywny chip czytelny w ciemnym i jasnym motywie
- [ ] Nagrody i historia punktów: to samo
Zmergowane bez weryfikacji na urządzeniu (decyzja z 2026-11-01).

### Start aktywności z trasy + cofanie statusu sesji siłowej (zmergowane 2026-11-01, `feature/route-start-session-undo`, tag `pre-route-start-session-undo` = main sprzed merge)

Biblioteka tras: przytrzymanie karty → arkusz „Rozpocznij aktywność” (+ „Usuń” dla własnych);
ten sam przycisk na szczegółach trasy. Ekran nagrywania dostaje trasę jako shadow track, dobiera
jej sport (nie, gdy przypięty event) i przełącza na mapę. Kalendarz siłowy: dzień wykonany →
„Oznacz jako niewykonany” (usuwa sesję + aktywność, dzień wraca do zaplanowanych); dzień pominięty
→ w arkuszu „Przywróć do zaplanowanych”. API bez zmian wymaganych (osobno: branch
`fix/activity-delete-session` w API, żeby usunięcie aktywności siłowej cofało sesję).
- [ ] Moje trasy: przytrzymanie własnej trasy → „Rozpocznij aktywność” i „Usuń”; cudzej (publicznej) → tylko start
- [ ] start z trasy: ekran nagrywania na mapie, trasa jako shadow track, sport zmieniony na sport trasy
- [ ] start z trasy przy przypiętym evencie: sport eventu zostaje, trasa się ładuje
- [ ] start tej samej trasy drugi raz (po zapisaniu aktywności) działa
- [ ] w trakcie nagrywania „Rozpocznij aktywność” z trasy nic nie zmienia
- [ ] szczegóły trasy: przycisk „Rozpocznij aktywność” nad „Duplikuj/Usuń”
- [ ] kalendarz siłowy: dzień wykonany → „Oznacz jako niewykonany” (link i przytrzymanie) → ostrzeżenie → dzień
      z przyciskami Start/Pomiń, aktywność zniknęła z listy aktywności
- [ ] dzień pominięty → przytrzymanie → „Przywróć do zaplanowanych” → Start/Pomiń wracają
Zmergowane bez weryfikacji na urządzeniu (decyzja z 2026-11-01).

### Głosowy doping w transmisji (zmergowane 2026-11-01, `feature/voice-cheers`, tag `pre-voice-cheers` = main sprzed merge) — **wymaga builda natywnego**

Kibic na ekranie transmisji nagrywa krótką wiadomość głosową (m4a/AAC, limit z `live.voice.max_seconds`),
trenujący słyszy ją w kolejce trenera audio: jingiel + klip w jednym przyciszeniu muzyki. Tekst też dostał
jingiel przed TTS. Przy okazji skrzynka trenującego przeżywa blokadę ekranu i pauzę (hook w ekranie
nagrywania, nie w linii UI), a odtwarzacz ma limit czasu (brak `didJustFinish` nie wiesza kolejki).
Nowe uprawnienia (`RECORD_AUDIO`, opis mikrofonu iOS) → `expo prebuild` / EAS build, nie wystarczy JS.
API: głosowy doping zmergowany do main `racefy_api.io` 2026-11-01 i wdrażany na prod (wymaga migracji); na stage musi być (endpointy `/messages/voice`, `/played`,
`live.voice` w `/config/app`, `allow_voice_messages` w `/live/{id}`).
- [ ] Android, dwa telefony: kibic nagrywa (pierwsze użycie: wyjaśnienie → systemowe pytanie o mikrofon),
      odsłuch przed wysyłką, odrzucenie, wysyłka; licznik zatrzymuje się sam na limicie
- [ ] trenujący z zablokowanym ekranem i muzyką w słuchawkach: słyszy jingiel + klip, muzyka przycisza się
      raz i wraca; linia u trenującego po odblokowaniu pokazuje mikrofon, nadawcę, „12 s” i transkrypcję
- [ ] doping tekstowy: jingiel (krótszy) + TTS; na planie free zamiast TTS prompt o ulepszeniu, głos nadal gra
- [ ] komunikat trenera (kilometr) nadchodzący w trakcie dopingu czeka, nie nakłada się
- [ ] długie przytrzymanie linii u trenującego odtwarza ostatnią wiadomość ponownie (tekst i głos)
- [ ] Ustawienia → Transmisje na żywo: „Odtwarzaj doping głosowy” wyłączony → mikrofon znika u kibica
      (`allow_voice_messages: false`), tekst dalej działa
- [ ] odmowa mikrofonu: mikrofon znika, komunikat „Brak dostępu…”, tekst działa
- [ ] 422 `voice_rejected` (nagraj coś, co moderacja odrzuci) → „nie przeszło moderacji”, nic w liście
- [ ] archiwum na szczegółach aktywności i pin na mapie: odtwarzacz z czasem + transkrypcją;
      po wyczyszczeniu pliku (ustawić `voice_retention_days` nisko lub podmienić `audio_path` na null)
      „Nagranie wygasło” + transkrypcja
- [ ] iOS: to samo co Android + nagrywanie nie zostawia trasy audio „na słuchawkę” (muzyka po nagraniu
      brzmi normalnie), odtwarzanie przy wyciszonym przełączniku
- [ ] tryb `mix` w ustawieniach trenera audio: doping gra bez przyciszania, bez błędów
Zmergowane bez weryfikacji na urządzeniu (decyzja z 2026-11-01).

### Przełącznik „Nowe publiczne wydarzenia” (zmergowane 2026-11-01, `feature/public-event-notifications`, tag `pre-public-event-notifications` = main sprzed merge)

Ustawienia → Powiadomienia: nowy wiersz `public_event` (e-mail + push). API rozsyła powiadomienie
o każdym nowym publicznym wydarzeniu (poza obserwującymi twórcę — oni dostają `new_event`), e-mail
najwyżej raz dziennie. Wiersz pokazuje się tylko, gdy serwer zwraca `notifications.public_event`
(starsze API: brak wiersza zamiast awarii). Zmergowane bez weryfikacji na urządzeniu (decyzja z 2026-11-01).
- [ ] API z `public_event` na stage/prod
- [ ] wiersz widoczny, oba przełączniki zapisują się (odświeżenie ekranu pokazuje ten sam stan)
- [ ] wyłączony push → brak powiadomienia o nowym publicznym wydarzeniu; włączony → jest i otwiera wydarzenie

### Odznaka przestaje być „nowa” po otwarciu (zmergowane 2026-11-01, `feature/badge-seen`, tag `pre-badge-seen` = main sprzed merge)

Otwarcie odznaki (BadgeSheet: profil, Nagrody) woła `POST /user/badges/{id}/viewed` i od razu
gasi „nowa” na wszystkich ekranach. Endpoint w API na prod od v1.3.18. Zmergowane bez weryfikacji
na urządzeniu (decyzja z 2026-11-01). API dokłada też
`viewed_at` i `metadata` w `/user/rewards` (szczegóły odznaki pokażą „z wydarzenia”).
- [x] API: `feature/badge-viewed` zmergowany do `main` 2026-11-01 (29de88d8, pełne testy zielone, wypchnięty)
- [x] API: wdrożony na prod 2026-11-01 (v1.3.18), stage też; trasa odpowiada 401 bez tokenu
- [ ] profil: odznaka z „nowa” → otwarcie → znaczek znika w gablocie i licznik „X nowych” spada
- [ ] Nagrody i Home (karta „nowa odznaka”): po otwarciu na profilu też już nie „nowa”
- [ ] restart aplikacji / inne urządzenie: dalej nie „nowa” (stan z serwera)
- [ ] odznaka zdobyta na wydarzeniu: w szczegółach wiersz „Z wydarzenia”

### Kod 2FA przy podszywaniu się (zmergowane 2026-11-01, `fix/admin-api-2fa`)

API (gałąź `fix/security-critical-2026-11`, na stage od 2026-11-01) przy włączonym 2FA admina odpowiada na
`/admin/*` 403 `code: admin_2fa_required`, dopóki token nie przejdzie `POST /admin/2fa/verify`. Ekran
„Podszyj się” pokazuje okno na kod i powtarza wyszukiwanie/start. Bez włączonego 2FA nic się nie zmienia.
- [ ] stage, 2FA admina włączone: wyszukanie użytkownika → okno kodu → poprawny kod → wyniki
- [ ] zły kod: komunikat pod polem, okno zostaje
- [ ] admin bez skonfigurowanego 2FA: alert „skonfiguruj w panelu”
- [ ] po kodzie start podszywania się i powrót do konta admina działają jak dotąd

### Czas w ruchu: tempo bez stania w miejscu (zmergowane 2026-10-30, `feature/moving-time`, tag `pre-moving-time` = main sprzed merge)

API liczy `moving_time` z GPS (postoje ≥ 20 s, start w domu, światła); tempo w mobile i na webie czytane z niego, `duration` bez zmian.
API na prod od 2026-10-30 (v1.3.13, backfill zrobiony) — web już liczy tempo z `moving_time`, mobile od v1.28.0.
- [ ] bieg z ~2 min stania przed startem: tempo na ekranie aktywności bez tych minut, pod czasem „w ruchu …”
- [ ] bieg bez postojów: brak „w ruchu”, tempo jak dotąd
- [ ] karta w feedzie, post, slider na profilu: to samo tempo co na ekranie aktywności
- [ ] aktywność bez GPS (bieżnia/ręczna): bez zmian
- [ ] web: ekran aktywności, karta, tabela — to samo tempo co w aplikacji
- [x] prod: backfill 2026-10-30 (API v1.3.13): 348/352 aktywności, rozkład sprawdzony na próbce przed zapisem

### Licznik sesji siłowej = czas treningu (zmergowane 2026-10-30, `fix/session-active-time`, tag `pre-session-active-time` = main sprzed merge)

Zamiast pauzy: przerwy > 30 min między akcjami (start/koniec serii, odpoczynek) nie liczą się do licznika ani do zapisu.
- [ ] zwykła sesja: licznik tyka jak dotąd, zapisany czas = licznik
- [ ] sesja zostawiona na noc i dokończona rano: licznik po otwarciu nie zawiera nocy, zapis bez pola czasu
- [ ] ponad 30 min bez akcji → licznik cofa się do ostatniej akcji; następna seria liczy dalej
- [ ] długa seria na czas (> 30 min, rozpoczęta przyciskiem) liczy się w całości

### Sesja siłowa zostawiona na noc: 422 przy zapisie (zmergowane 2026-10-29, `fix/overnight-session-duration`, tag `pre-overnight-session-duration` = main sprzed merge)

Zakończenie wysyłało czas z licznika (ponad 12 h) → „The duration seconds field must not be greater than 43200.”
API (v1.3.11, na prod od 2026-10-29) zamiast 422 bierze rozpiętość serii; mobile pyta o czas, gdy licznik > 4 h.
- [x] zawieszona sesja z 2026-10-28 zapisuje się z **obecnej** wersji aplikacji, czas ≈ od pierwszej do ostatniej serii
- [ ] nowa wersja: sesja > 4 h → w „Zakończ trening” pole Godziny/Minuty z komunikatem, wypełnione czasem serii
- [ ] wpisanie > 12 h → błąd pod polem, przycisk nieaktywny; 0 h 0 min → przycisk nieaktywny
- [ ] zwykła sesja (< 4 h): arkusz bez pola czasu, zapis jak dotąd

### Ranking drużyn: komunikat błędu (zmergowane 2026-10-26, `teams-leaderboard-error`, tag `pre-teams-leaderboard-error` = main sprzed merge)

Błąd ładowania wyglądał jak „Brak zespołów w rankingu”, a po zmianie filtra zostawał ranking poprzedniego filtra.
- [ ] Ranking drużyn bez internetu: komunikat o błędzie z „Spróbuj ponownie”, nie „Brak zespołów”; po włączeniu sieci przycisk wczytuje ranking
- [ ] z rankingiem na ekranie: wyłączenie sieci → zmiana okresu/sortowania → błąd, nie stary ranking pod nowym filtrem
- [ ] szybkie przełączanie okresu/sortowania: lista odpowiada ostatnio wybranemu filtrowi

### Ustawienia komentarza AI eventu: ładowanie i zwijane sekcje (zmergowane 2026-10-26, `commentary-settings`, tag `pre-commentary-settings` = main sprzed merge)

Do czasu wczytania eventu ustawienia zakończonego/anulowanego eventu dało się zmieniać; zwijane sekcje były zaczęte i porzucone.
- [ ] zakończony event → Ustawienia komentarza: od pierwszej klatki baner „tylko do odczytu”, przełączniki nieaktywne
- [ ] „Języki” i „Zaawansowane” zwinięte, w nagłówku podsumowanie (języki / auto-publikacja · interwał); tap rozwija i zwija
- [ ] zmiana języka/interwału przy zwiniętej sekcji → podsumowanie się zgadza po rozwinięciu i zwinięciu
- [ ] bez internetu: błąd z „Spróbuj ponownie”, po włączeniu sieci ustawienia się wczytują
- [ ] ciemny motyw: kreska w „Zaawansowane” nie świeci na jasno

### Pull-to-refresh odświeża komentarze (zmergowane 2026-10-26, `comments-refresh`, tag `pre-comments-refresh` = main sprzed merge)

Pociągnięcie w dół na poście, aktywności i evencie odświeżało tylko treść — komentarze pobierały się raz, przy pierwszym rozwinięciu.
- [ ] komentarz dodany z innego konta/urządzenia → pull-to-refresh na poście pokazuje go (to samo na aktywności i evencie z rozwiniętymi komentarzami)
- [ ] przy odświeżaniu lista komentarzy nie mruga/nie znika
- [ ] event ze zwiniętymi komentarzami: pull-to-refresh nie pobiera komentarzy

### Usuwanie trasy z biblioteki (zmergowane 2026-10-26, `route-delete`, tag `pre-route-delete` = main sprzed merge)

Kod usuwania z listy był, ale nic go nie wywoływało; usunięcie ze szczegółów zostawiało trasę na liście.
- [ ] Biblioteka tras → przytrzymanie własnej trasy → „Usuń trasę” → potwierdzenie → trasa znika z listy
- [ ] przytrzymanie cudzej trasy (Popularne/W pobliżu) i w trybie wyboru trasy: nic się nie otwiera
- [ ] usunięcie ze szczegółów trasy → po powrocie lista już jej nie ma
- [ ] usunięcie bez internetu: komunikat o błędzie, trasa zostaje

### Edycja drużyny wczytuje dane (zmergowane 2026-10-26, `team-edit`, tag `pre-team-edit` = main sprzed merge)

Formularz edycji otwierał się pusty — zapis nadpisywał nazwę/opis/widoczność tym, co wpisano od zera.
- [ ] kapitan → ołówek na drużynie: formularz ma aktualną nazwę, opis i widoczność
- [ ] zapis zmiany → szczegóły drużyny po powrocie pokazują nową nazwę/opis
- [ ] bez internetu przy otwieraniu edycji: komunikat błędu z „Spróbuj ponownie”, nie pusty formularz

### Audyt: porządki (zmergowane 2026-10-26, `audyt-porzadki`, tag `pre-audyt-porzadki` = main sprzed merge)

Martwe zmienne i importy, query w `services/api` przez `withQuery()`, bez zmian produktowych.
- [ ] lista rozmów, wiadomości, powiadomienia, wyszukiwanie i @wzmianki działają jak wcześniej (query budowane inaczej)
- [ ] czat na żywo do aktywności dociąga nowe wiadomości (`after`)

### Audyt E: podział `EventsScreen` (zmergowane 2026-10-26, `audyt-events`, tag `pre-audyt-events` = main sprzed merge)

Refaktor bez zmian produktowych. Jedna różnica w zachowaniu: zakładka Nagrody jest montowana dopiero
po wejściu, więc przy każdym powrocie na nią lista ładuje się od zera (wcześniej przez chwilę była
widoczna poprzednia).

Do sprawdzenia na telefonie:
- [ ] „Wszystkie”: pasek statystyk, sekcje na żywo / nadchodzące / zakończone, „Zobacz wszystkie”
      przełącza filtr, tryb kompaktowy ↔ szczegółowy na żywo zapamiętany po restarcie
- [ ] Filtry Nadchodzące / Na żywo / Zakończone: statystyki filtra, wyróżniona karta na nadchodzących,
      doładowywanie, pull-to-refresh, pusty stan z „Utwórz wydarzenie”
- [ ] Wyszukiwarka: wysuwanie, podpowiedź < 2 znaki, wyniki, wejście w wynik zamyka wyszukiwanie
- [ ] Nagrody: sumy, filtry typu, lista, wejście w wydarzenie z nagrody, pull-to-refresh, błąd + ponów

### Audyt E — reszta: sesja siłowa, arkusz celu, księga pauz (zmergowane 2026-10-26, `audyt-e-reszta`, tag `pre-audyt-e-reszta` = main sprzed merge)

Trzy refaktory bez zmiany zachowania. `EventsScreen` świadomie pominięty (czeka na decyzję
o restrukturyzacji ekranu wydarzeń).

Do sprawdzenia na telefonie:
- [ ] Sesja siłowa: wpisywanie powtórzeń / kg, Start → Gotowe → ✓, cofnięcie, usuwanie serii (krzyżyk
      i długie przytrzymanie), przerwa; stoper tyka, a pola nie gubią wpisanych wartości
- [ ] Podsumowanie sesji: ukończona (serie, objętość, czas, „Otwórz aktywność”), pominięta (wznów),
      zakończona offline (notka)
- [ ] Arkusz celu: dystans / czas (stepper, wpisanie wartości, presety), ostatni szybki cel wraca
      przy kolejnym otwarciu; interwały: gotowe zestawy, budowanie (powtórzenia, czas ↔ dystans,
      rozgrzewka / schłodzenie dodaj / usuń), pasek podglądu i legenda; tryb „Zmień cel” w trakcie
- [ ] Pauza / wznowienie w trakcie nagrywania, także bez sieci i po powrocie sieci (pauzy dochodzą
      na serwer z właściwym czasem); start offline → po powrocie sieci aktywność powstaje i pauzy idą za nią
- [ ] Zapis, który serwer odrzuca → wpis w „Niewysłane” z tytułem, wydarzeniem i wyborem udostępnienia

### Audyt E: podział `ActivityDetailScreen` (zmergowane 2026-10-26, `audyt-activity-detail`, tag `pre-audyt-activity-detail` = main sprzed merge)

Refaktor bez zmiany zachowania — trzeba przeklikać ekran aktywności.

Do sprawdzenia na telefonie:
- [ ] Mapa: rozwijanie/zwijanie (animacja, przewinięcie do góry, przewijanie ekranu zablokowane przy
      rozwiniętej), znaczniki km, notka prywatności GPS (właściciel / obcy)
- [ ] Pinezki dopingu po transmisji: przełącznik, wybór pinezki, tapnięcie wiadomości w karcie
      „z transmisji” zaznacza pinezkę i przewija do mapy
- [ ] Statystyki: dystans · czas · tempo; aktywność siłowa → pasek siłowni, karty serii, bez opisu
      generowanego; szczegóły (Plus/Pro) i teaser (Free)
- [ ] Zdjęcia: miniatury, pełny ekran, przesuwanie, licznik „X / Y”, zamykanie
- [ ] Informacje techniczne: data, źródło, punkty GPS

### Audyt E: podział `SettingsScreen` (zmergowane 2026-10-26, `audyt-settings`, tag `pre-audyt-settings` = main sprzed merge)

Refaktor bez zmiany zachowania — trzeba przeklikać ustawienia.

Do sprawdzenia na telefonie:
- [ ] Preferencje: jednostki, język, motyw, haptyka, styl mapy — zmiana od razu, po powrocie na ekran
      zostaje; w trybie samolotowym przełącznik wraca i pokazuje się błąd
- [ ] Powiadomienia: 2 przełączniki „na żywo” i 9 wierszy e-mail/push w tej samej kolejności i z tymi
      samymi opisami
- [ ] Zmiana hasła: walidacja (puste, za krótkie, niezgodne, złe obecne hasło), sukces chowa formularz
- [ ] Ulubiony sport: modal, wybór, „brak”; prywatność i domyślne ustawienia aktywności
- [ ] Usuwanie konta (na koncie testowym): hasło, potwierdzenie, wylogowanie
- [ ] Dev Tools (build deweloperski): przyciski testowych powiadomień i synchronizacji w tle

### Audyt E: podział `ProfileScreen` (zmergowane 2026-10-26, `audyt-profile`, tag `pre-audyt-profile` = main sprzed merge)

Refaktor bez zmiany zachowania — największe ryzyko: pomiar nagłówka i sticky pasek zakładek.

Do sprawdzenia na telefonie:
- [ ] Nagłówek: okładka (zdjęcie / gradient), przycisk ustawień z kropką feedbacku, avatar → edycja,
      ranking → tablica, liczby, obserwujący (z licznikiem próśb) / obserwowani, odznaki, narzędzia
- [ ] Pasek zakładek przykleja się po przewinięciu; przełączenie zakładki przy głębokim przewinięciu
      ląduje na początku treści; liczniki „nowe aktywności” i szkiców
- [ ] Statystyki: okres, sport, metryka, karty, porównanie z obserwowanym (Plus/Pro) i wiersz paywalla
      (Free); filtr sportu działa też w zakładce Aktywności
- [ ] Pull-to-refresh na każdej zakładce, doładowywanie list, szkice (publikuj / usuń)

### Audyt E: podział `WeeksListScreen` (zmergowane 2026-10-26, `audyt-weeks-list`, tag `pre-audyt-weeks-list` = main sprzed merge)

Refaktor bez zmiany zachowania — trzeba przeklikać ekran planu treningowego.

Do sprawdzenia na telefonie:
- [ ] Karta programu: tydzień X z Y, procent, ukończone / zostało, adherence; plan zaplanowany na
      później pokazuje datę startu
- [ ] Pasek tygodni: domyślnie bieżący, wybór innego, kropki stanu; lista sesji (ikony, czasy,
      „zrobione” przekreślone), „Postęp tygodnia”
- [ ] Ustawienia (zębatka i wiersz w opcjach): auto-łączenie, sporty uzupełniające, częstotliwość
      wskazówek z licznikiem; Zapisz → odświeżenie i komunikat; ponowne otwarcie startuje od zapisanych
- [ ] „Generuj wskazówki”: postęp „X z Y”, komunikat po zakończeniu; wyjście z ekranu w trakcie nie
      zostawia odpytywania (logi)
- [ ] Pauza / wznowienie / porzucenie programu, przełączanie planów

### Audyt E: `useRecordingActions` + `MapControlsOverlay` (zmergowane 2026-10-26, `audyt-recording-actions`, tag `pre-audyt-recording-actions` = main sprzed merge)

Refaktor ekranu nagrywania bez zmiany zachowania — trzeba przeklikać cały cykl.

Do sprawdzenia na telefonie:
- [ ] Start (z wybranym sportem, bez sportu → komunikat), pierwsze uruchomienie na Androidzie →
      prompt o optymalizacji baterii, start bez sieci → toast „offline”
- [ ] Pauza / wznowienie z widoku statystyk i z mapy; Stop → ekran zakończenia (także bez sieci)
- [ ] Zapis: własny tytuł, „zapisz prywatnie”, przypięte wydarzenie; komunikat po zapisie (punkty,
      szkic, kolejka offline); błąd zapisu → „Ponów” zachowuje tytuł
- [ ] Odrzuć → potwierdzenie → stan bezczynny, wydarzenie i cel odpięte
- [ ] Mapa w trakcie: wycentruj, powrót do statystyk, zmiana stylu mapy; przyciski nie wchodzą na
      pasek transmisji; zablokowany ekran chowa przyciski

### Insights: zakres, tygodnie per sport, heatmapa (zmergowane 2026-10-25, `insights-redesign`, tag `pre-insights-redesign` = main sprzed merge)

API (`GET /insights?range=`, `GET /insights/weekly`, `streak_data.active_days`) jest na prod od v1.3.8.

Do sprawdzenia na telefonie:
- [ ] Przełącznik 7 dni / 30 dni / Sezon / Wszystko zmienia podsumowanie; stare liczby zostają do
      czasu nowych (bez pełnoekranowego spinnera); pusty okres → informacja zamiast zer
- [ ] „Ostatnie tygodnie” (Plus/Pro): 8 słupków, chipy sportów, linia tempa dla biegu/roweru/pływania,
      jednostki imperialne; Free widzi zablokowaną kartę z wejściem w paywall
- [ ] Heatmapa w karcie serii: ikony sportów, „+N”, dzisiejszy dzień obrysowany, tapnięcie dnia →
      lista aktywności → ekran aktywności
- [ ] Mały ekran (szerokość 320) i duża czcionka systemowa — heatmapa i słupki się mieszczą; ciemny motyw

### Plakietki „nowe od ostatniej wizyty” (zmergowane 2026-10-25, `nav-badges`, tag `pre-nav-badges-period` = main sprzed merge)

`GET /me/badges` + `POST /me/badges/seen` (API v1.3.8, na prod).

Do sprawdzenia na telefonie:
- [ ] Nowe publiczne wydarzenie innej osoby → licznik na zakładce Wydarzenia; wejście w nią go czyści
      (także na webie po odświeżeniu)
- [ ] Nowa aktywność (nagrana/zsynchronizowana) → licznik na zakładce Profil i przy zakładce Aktywności;
      otwarcie zakładki Aktywności czyści
- [ ] Gotowy raport AI / zakończony okres celu → liczniki przy Raportach AI / Celach, wejście czyści
- [ ] Odpowiedź admina na feedback → kropka na przycisku ustawień, „N nowe” przy „Feedback i błędy”
- [ ] Trwająca sesja siłowa → „LIVE” przy Planach siłowych
- [ ] Wylogowanie chowa wszystkie liczniki; ciemny motyw

### Wyzwania okresowe w formularzu i na ekranie wydarzenia (zmergowane 2026-10-25, `event-period-challenges` przez `nav-badges`, ten sam tag)

Do sprawdzenia na telefonie:
- [ ] Formularz: ranking „najwięcej km/przewyższenia” + wiele aktywności, bez dystansu → pula punktów
      liczona („Pula z długości wyzwania: N dni”), nagrody da się ustawić i zapisać
- [ ] Zwykły bieg z dystansem — pula jak dotąd
- [ ] Szczegóły takiego wydarzenia: notka „liczy się automatycznie” (zapisany / niezapisany), znika
      po finalizacji wyników

### Home: karta siłowa + „Znajomi dziś” (zmergowane 2026-10-25, `home-strength-friends`, ten sam tag)

API (`GET /workout-sessions/next`, `GET /home/friends-today`, `completed_at` w complete) wdrożone
na stage i prod 2026-10-25 jako v1.3.9 (racefy_api.io, merge `24960206`).

Do sprawdzenia na telefonie:
- [ ] Karta siłowa pod głównym CTA: dziś („Siłownia · dziś”), dzień wolny → najbliższy trening
      („następny: jutro / czwartek · zacznij wcześniej”), liczby ćwiczeń / serii / ~min zgodne z planem
- [ ] Tap → start sesji i ekran sesji; kolizje (sesja otwarta, dzień zaliczony) dają te same dialogi
      co w kalendarzu; po zakończeniu/pominięciu karta przeskakuje na kolejny dzień
- [ ] „Inna sesja lub plan” → lista planów; brak treningu w oknie → wariant „Dziś brak treningu” → plan
- [ ] Bez aktywnego planu karty nie ma; baner „Wznów” przy otwartej sesji stoi nad kartą
- [ ] „Znajomi dziś”: avatary, ikona sportu, tytuł · czas, dystans albo kg dla siłowni; tap → aktywność,
      „Zobacz feed” / „+N w feedzie” → zakładka Feed; nikt nie trenował → brak karty
- [ ] Ciemny motyw i duża czcionka systemowa (obie karty)

### Sesja siłowa bez internetu (zmergowane 2026-10-25, `strength-offline-sets`, tag `pre-home-strength-offline` = main sprzed merge)

Serie i „Zakończ” idą przez trwałą kolejkę na telefonie (`services/strength/sessionOutbox.ts`)
i są wysyłane po powrocie sieci. Godzinę zakończenia z telefonu (`completed_at`) API przyjmuje
od v1.3.9 (stage i prod 2026-10-25).

Do sprawdzenia na telefonie (tryb samolotowy w trakcie sesji):
- [ ] Zaliczanie kolejnych serii bez sieci: wiersz zostaje odhaczony, przechodzi do następnej serii,
      przerwa i jej powiadomienie działają, w nagłówku „Bez sieci · N zmian czeka”
- [ ] Cofnięcie serii i usunięcie serii offline; „+ seria” offline pokazuje komunikat o internecie
- [ ] Powrót sieci: licznik znika, po odświeżeniu na serwerze są wszystkie serie z właściwymi godzinami
- [ ] Wyjście z ekranu offline i powrót przez baner „Wznów”; kill aplikacji offline → po starcie
      sesja z telefonu (serie, przerwa) nadal jest
- [ ] „Zakończ” offline: podsumowanie z informacją o zapisie na telefonie, baner „Wznów” nie wraca;
      po powrocie sieci powstaje aktywność (feed / lista aktywności się odświeża)
- [ ] „Zakończ” online działa jak wcześniej (przycisk „Otwórz aktywność”)
- [ ] Pominięcie treningu z niewysłanymi seriami → komunikat, nic się nie gubi
- [ ] Odrzucenie przez serwer (np. seria usunięta na innym urządzeniu) → komunikat i przeładowanie

### Formularz eventu: lokalizacja, serie, okładki AI (zmergowane 2026-10-25, `event-location` → `event-series` → `event-ai-cover`, tag `pre-event-form-features` = main sprzed merge, release v1.26.0)

Okładki AI i ich biblioteka wymagają API z `feat/event-ai-cover-library` (racefy_api.io) —
bez wdrożenia sekcja „Twoje wcześniejsze okładki” się nie pokazuje.

Do sprawdzenia na telefonie:
- [ ] Lokalizacja: wyszukiwanie miejsca z podpowiedziami; podgląd mapy → pełny ekran, przesuwanie
      i zoom, „Użyj tej lokalizacji” ustawia nazwę i pinezkę; edycja pokazuje zapisaną pinezkę
- [ ] Podpięcie trasy: lokalizacja = start trasy (tylko do odczytu), dystans i przewyższenie z trasy;
      odpięcie przywraca ręczny wybór
- [ ] Serie (Plus/Pro): co tydzień z dniami, co miesiąc (dzień / n-ty dzień tygodnia), koniec po N /
      w dniu; błąd, gdy start nie pasuje do reguły; Free widzi zachętę do planu
- [ ] Edycja edycji serii: karta serii, pauza / wznowienie / zakończenie z potwierdzeniem
- [ ] Okładka AI (edycja i ekran wydarzenia ✨, tylko twórca): generowanie 2 podglądów z licznikiem
      czasu, „Użyj jako okładki”, znaczek AI; Free → zachęta do planu; limit miesięczny
- [ ] „Twoje wcześniejsze okładki” z innych wydarzeń: użycie nie zmienia licznika limitu
- [ ] Formularz: okładka i „Zdjęcia i wideo” w osobnych kartach

### Audyt, etap 6: typy, błędy, query, formularz eventu (zmergowane 2026-10-25, `audyt-etap6`, ten sam tag)

Etap 6 z `.notes/AUDYT_REFACTOR_2026-10.md`. tsc 0, ESLint 97 (zapadka bez zmian), knip 0, jest 497/497.

- `types/api.ts` (3961 linii) → `types/api/` (24 pliki wg domen + `index.ts`); importy bez zmian,
  usunięte 11 nieużywanych typów. Typ konfiguratora treningu `WorkoutPlan` → `GuidedWorkout`.
- 153× `catch (e: any)` → `unknown` + `utils/errors.ts` (`isApiError`, `getErrorMessage`, `getErrorStatus`,
  `getErrorCode`). Warunki na polach błędu API wymagają teraz liczbowego `status`.
- `withQuery()` w 29 miejscach mixinów; bez parametrów URL nie kończy się już pustym `?`.
- Formularz eventu: payload create/update w `eventFormPayload.ts` z testami (zachowany 1:1).
- Daty w języku aplikacji (`utils/dateFormat.ts`), nie telefonu — ~45 miejsc; formularz eventu bez „Anuluj”.

Do sprawdzenia na telefonie:
- [ ] Event: utworzenie (z i bez opłaty, nagród, drużyn), edycja z wyczyszczeniem pól (limit, dystans,
      rejestracja) — po zapisie pola puste; błąd walidacji z API przełącza na właściwą zakładkę
- [ ] Komunikaty błędów API nadal czytelne: logowanie złym hasłem, rejestracja zajętym e-mailem,
      limit celów (Free), błąd 422 w formularzach siłowni
- [ ] Listy z filtrami: aktywności, eventy, trasy (w tym wyszukiwanie), drużyny, feedback, statystyki
- [ ] Usunięcie aktywności podpiętej do planu treningowego — alert z planem jak wcześniej
- [ ] Przerwa techniczna (503) i wymagana aktualizacja nadal pokazują swoje ekrany
- [ ] Język aplikacji ≠ język telefonu (np. PL w aplikacji, EN w telefonie): daty po polsku i w 24 h
      w formularzu eventu, karcie eventu, feedzie („5 minut temu”), czacie, powiadomieniach, aktywności
- [ ] Angielski w aplikacji: daty po angielsku z AM/PM; hiszpański — po hiszpańsku
- [ ] Formularz eventu: na dole tylko „Utwórz”/„Zapisz”, wyjście strzałką w nagłówku

### Audyt, etap 5: listy, sieć, dane, start, i18n (zmergowane 2026-10-19, `audyt-etap5`, tag `pre-audyt-etap5` = main sprzed merge; zweryfikowane na telefonie 2026-10-25)

- Jedna paleta sportów (design v2): karty aktywności na Home w tych samych kolorach co profil i filtry.
- Feed: `FeedCard` faktycznie memoizowany (stabilne akcje); wiersze wracające w widok nie znikają na 0,6 s.
- Polling tylko na pierwszym planie (`useForegroundInterval`): liczniki nieprzeczytanych, konfiguracja Home,
  transmisje live, czat, tabela wyników eventu. Skrzynka kibiców w trakcie nagrywania bez zmian.
- `usePaginatedFetch`: zmiana filtra / odświeżenie w trakcie ładowania nie gubi się i nie miesza wyników
  (historia punktów, biblioteka tras, wyszukiwanie drużyn).
- Logger zapisuje logi także przy ciągłym logowaniu (wcześniej debounce nigdy nie dochodził do zapisu).
- 12 kart list na `expo-image` (cache na dysku). Splash znika, gdy auth gotowy (min 1,1 s, max 1,7 s).
- ~25 tekstów wpisanych na sztywno przetłumaczonych (wykresy, karta aktywności, udostępnianie, ekran błędu).
Smoke test na emulatorze: start, landing, logowanie — bez crasha i błędów JS (bez logowania).

Do sprawdzenia na telefonie:
- [x] Home: kolory kart aktywności (rower bursztynowy, siłownia czerwona…) zgodne z profilem
- [x] Feed: przewijanie w dół i z powrotem — karty nie migają, lajk/komentarz/udostępnij/menu działają
- [x] Historia punktów: szybkie przełączanie chipów — lista zgodna z wybranym filtrem
- [x] Biblioteka tras: przełączanie Moje/Popularne/W pobliżu; drużyny: wyszukiwanie przy pisaniu
- [x] Po powrocie z tła (np. po treningu): licznik powiadomień i wiadomości od razu aktualny
- [x] Zdjęcia w kartach (okładki eventów, mapy tras, odznaki, avatary w sekcjach Home) ładują się
- [x] Język polski / hiszpański: wykresy na ekranie aktywności, karta aktywności, alerty udostępniania
- [x] Zimny start: splash krótszy przy zalogowanym użytkowniku, bez mignięcia ekranu logowania

### Audyt, etap 4: wspólne komponenty (zmergowane 2026-10-19, `audyt-etap4`, tag `pre-audyt-etap4` = main sprzed merge; zweryfikowane na telefonie 2026-10-25)

- `DatePickerSheet` z trybem `datetime` (iOS: spinner w arkuszu z Anuluj/Gotowe; Android: dialog
  daty, potem godziny). Przeniesione: formularz eventu (na iOS spinner nie miał jak się zamknąć),
  okna czasowe komentarza AI (na iOS „Anuluj” nic nie cofało), przypomnienia treningowe.
- `SheetModal` — wspólna obudowa 7 dolnych arkuszy (BottomSheet, wybór aktywności, plany, uczestnicy,
  listy polubień/obserwujących, udostępnianie).
- `ErrorState` (3 ekrany szczegółów), `FilterChip` (Nagrody, historia punktów), wspólne mapy kolorów
  (feedback, raporty AI, kategorie wskazówek), `formatShortDate`, lokalne `formatDuration` → utils.
- `pickImages()` — uprawnienia i wybór zdjęć w jednym miejscu (komentarze, formularz aktywności,
  edycja profilu, ImagePickerButton).
- Tempo u widza transmisji live w jednostkach użytkownika (było zawsze /km, plus „5:60”).

Do sprawdzenia na telefonie:
- [x] Formularz eventu: data startu/końca/rejestracji — iOS: spinner data+godzina, Gotowe zapisuje,
      Anuluj nie zmienia; Android: dialog daty, potem godziny
- [x] Ustawienia komentarza AI w formularzu eventu: okno czasowe — Anuluj nie zmienia godziny (iOS)
- [x] Przypomnienia treningowe: zmiana godziny
- [x] Arkusze: wybór aktywności (tydzień planu), lista planów, uczestnicy eventu, lista polubień,
      obserwujący, udostępnianie, menu „…” posta — wyglądają jak wcześniej, tap w tło zamyka,
      tap w treść nie
- [x] Zdjęcia: komentarz (dodanie i edycja), formularz aktywności (galeria wiele + aparat), avatar i tło
      profilu, okładka eventu; odmowa uprawnień pokazuje komunikat
- [x] Widz live z jednostkami imperialnymi: tempo w /mi

### Audyt, etap 3: wydajność nagrywania (zmergowane 2026-10-19, `audyt-etap3`, tag `pre-audyt-etap2-3` = main sprzed merge; zweryfikowane na telefonie 2026-10-25)

- `LiveActivityStatusContext` / `useLiveActivityStatus()`: tab bar, Home i EventDetail czytają tylko
  status — wcześniej re-renderowały się co sekundę przez cały trening. Baner na Home sam czyta czas.
- Timer w `useLiveActivity` nie robi `setState` w tle; `useActivityTimer` 1 wybudzenie/s zamiast 10
  (dalej działa w tle — silnik treningu liczy z niego odcinki czasowe).
- `GpsTracker.currentPosition` zwraca ten sam obiekt do zmiany pozycji (wcześniej nowy co render →
  co sekundę odpalały się efekty kamery mapy i `useNearbyRoutes`); `MapboxLiveMap` w `memo`.
- Trasa na mapie w dwóch źródłach (część utrwalona co 300 pkt + ogon) zamiast całej trasy przez most
  przy każdym punkcie.
- Wyścigi: podwójny watcher GPS przy dwóch startach / watcher po stopie; podwójny timer syncu w tle.
- Toasty → `RecordingToast`; wspólne sprzątanie po Save/Discard; komunikat po zapisie jako czysta
  funkcja z testami; wypełnianie przycisku Stop na natywnym sterowniku.

Do sprawdzenia na telefonie:
- [x] Nagrywanie 20+ min: czas na ekranie nagrywania i na banerze Home idzie równo, mapa rysuje trasę
      bez przerwy na granicy co 300 punktów (ok. 5 min przy 1 Hz), kamera podąża
- [x] Ekran wyłączony 10 min, powrót: czas i dystans od razu aktualne (najpóźniej po 1 s), trasa
      uzupełniona o punkty z tła
- [x] Trening interwałowy z odcinkiem czasowym przy wyłączonym ekranie — granica odcinka słyszalna
      jak wcześniej
- [x] Pauza / wznowienie / szybkie wyjście i powrót do aplikacji kilka razy — dystans nie rośnie
      podwójnie (dwa watchery)
- [x] Przytrzymanie Stop: wypełnienie rośnie od dołu płynnie; puszczenie wcześniej cofa
- [x] Toasty (audio coach, blokada, styl mapy, pin eventu) wyglądają jak wcześniej
- [x] Zapis: komunikaty — opublikowany / szkic („Zobacz szkic”) / offline w kolejce

### Audyt, etap 2: rozmiar aplikacji (zmergowane 2026-10-19, `audyt-etap2`, ten sam tag; zweryfikowane na telefonie 2026-10-25)

Lokalny build release: APK 227,9 → 108,6 MB; bundle Hermes 11,9 → 10,7 MB.

- Filmy na ekranie powitalnym 25 → 4,5 MB (środkowy wycinek 720×1080; oryginały w `.notes/brand-video-masters/`).
- `date-fns` z podścieżek: 1080 → 52 KB JS; reguła ESLint blokuje import z barrela.
- R8 + shrinkResources; w buildach EAS (poza `development`) tylko arm64-v8a i armeabi-v7a.
- `plugins/withGradleHeap` (4 GB) — bez tego R8 pada z OutOfMemoryError, także w EAS.
- Reguła keep dla `RNHeadlessAppLoader` (R8 go wycinał — zadania w tle przy zamkniętej aplikacji).
  Smoke test na emulatorze: start + 1500 losowych zdarzeń bez crasha, ale **bez logowania**.

Do sprawdzenia na telefonie (build z EAS — R8 działa tylko w release):
- [x] Build `production-apk` przechodzi w EAS (heap Gradle, R8) — 1.25.1, versionCode 42, APK 108,6 MB (2026-10-19)
- [x] Build iOS przechodzi w EAS — 1.25.1, build 34, wysłany do TestFlight (2026-10-19)
- [x] Po zalogowaniu: mapy Mapbox, paywall i zakup (RevenueCat), logowanie Google, Health Connect
- [x] **Nagrywanie z zamkniętą aplikacją** (lokalizacja w tle + wysyłka offline przy zamkniętej
      aplikacji) — to ścieżka, którą psuł brakujący `RNHeadlessAppLoader`
- [x] Ekran powitalny: filmy wyglądają dobrze na telefonie (wylogowany)

### Audyt, etap 1: sprzątanie — martwy kod, zależności, lint, CI (zmergowane 2026-10-19, `audyt-etap1`, tag `pre-audyt` = main sprzed merge; zweryfikowane na telefonie 2026-10-25)

Etap 1 z `.notes/AUDYT_REFACTOR_2026-10.md`. Zmergowany razem z etapem 0 bez konfliktów; po połączeniu ESLint 101.
tsc 0, jest 416/416, knip 0, ESLint 263 → 104 (`lint` z zapadką `--max-warnings=101` po mergu z etapem 0),
`expo export` android+ios przechodzi (Hermes 11,9 MB).

- Usunięte paczki: `react-native-maps` (natywna), `react-native-gifted-charts`, `@react-navigation/stack`,
  `react-hook-form`, `expo-localization`, `@expo/cli`, `sharp`. `expo` 54.0.37 + 8 patchy z
  `expo install`. `expo-asset` dodany jawnie (bez tego `expo-font` go nie widział — ikony).
- Ok. 4,5 tys. linii martwego kodu: 22 komponenty, 5 hooków, martwe eksporty, cache profili GPS
  zapisywany i nigdy nieczytany.
- CI: `.github/workflows/ci.yml` (tsc, lint, knip, jest na Node z `.nvmrc`); testy SQLite przerywają
  się czytelnym błędem pod złą wersją Node.

Do sprawdzenia:
- [x] Pierwszy przebieg CI na GitHubie jest zielony (po pushu brancha / PR)
- [x] **Nowy build natywny** (dev client albo staging) — zmienił się zestaw modułów natywnych,
      stary dev client nie pasuje do JS z tego brancha
- [x] Start aplikacji, ikony (Ionicons) i fonty się renderują — `expo-asset`
- [x] Mapy Mapbox: podgląd aktywności, nagrywanie, planer trasy, strefy prywatności
- [x] Ekrany z ruszonym kodem: edycja profilu (zmiana avatara i tła), Insights, Home, wideo w feedzie,
      udostępnianie, wykresy aktywności, lajki (post/aktywność/komentarz), zakończenie aktywności
      offline (`updatePendingFinish`)

### Audyt, etap 0: poprawki błędów (zmergowane 2026-10-19, `audyt-etap0`, ten sam tag; zweryfikowane na telefonie 2026-10-25)

Etap 0 z audytu `.notes/AUDYT_REFACTOR_2026-10.md`. tsc 0, jest 424/424 (nowy `apiBase.test`),
ESLint 267 → 264 warningów.

- Klient API (`services/api/base.ts`): odpowiedź nie-JSON (HTML 503/403) nie wywala już
  `TypeError`, nieudany GET nie zostawia nieobsłużonego odrzucenia, domyślny timeout 60 s
  dla JSON (uploady FormData i wywołania z własnym `signal` bez zmian).
- Dystans w milach w 11 miejscach, gdzie był wpisany na sztywno w km.
- Nowy `DatePickerSheet`: na iOS spinner w arkuszu z Anuluj/Gotowe. Dotyczy
  WorkoutSchedule („Przenieś”), GoalForm, CalibrationForm.
- `useMemo` na wartościach `AuthProvider` i `AppConfigProvider`, `console.*` → logger.

Do sprawdzenia na urządzeniu:
- [x] iOS: „Przenieś” w harmonogramie treningów — kręcenie kółkiem niczego nie przenosi,
      dopiero „Gotowe”; „Anuluj” i tap w tło zamykają bez zmian
- [x] iOS: data w formularzu celu (start/koniec, min. data końca) i w kalibracji — da się zamknąć,
      spinner czytelny w trybie ciemnym
- [x] Android: te same trzy pickery — natywny dialog, OK zapisuje, Anuluj nic nie zmienia
- [x] Jednostki imperialne: feed (udostępniona aktywność), Events → statystyki, drużyny
      (statystyki + ranking), live (lista + widz), plan treningowy, niezsynchronizowane,
      wybór trasy, Insights — wszędzie mi/ft; w metrycznych wygląd bez zmian
- [x] Regresja: logowanie/wylogowanie, upload zdjęcia/wideo do posta (bez timeoutu),
      zapis aktywności

### Node 24 dla buildów EAS i lokalnie (na `main` 2026-10-19, release v1.25.1)

`eas.json` (wszystkie profile) i `RacefyApp/.nvmrc` przestawione z Node 22.22.0 / 20.19.5 na
**24.19.0**. Lokalnie na 24 przechodzą tsc, jest 416/416 i `expo export`. Po zmianie wersji Node
lokalnie trzeba raz zrobić `npm rebuild better-sqlite3` (moduł natywny testów), inaczej testy
SQLite padają z `NODE_MODULE_VERSION`. Natywny build w EAS na Node 24 nie był wcześniej sprawdzany.

- [x] Build `production` (Android) na Node 24 przechodzi w EAS (1.25.1, versionCode 40)
- [ ] Build `staging` i iOS na Node 24 przechodzą w EAS
- [x] Aplikacja z tego builda startuje na telefonie: logowanie, feed, nagranie aktywności z GPS (APK 1.25.1, versionCode 41, 2026-10-19)

### Trening siłowy w feedzie i na ekranie aktywności (zmergowane 2026-10-15, `feat/strength-activity-ui`)

Opis: `RacefyApp/docs/UI_PATTERNS.md` → „Strength activities". Aktywność zapisana z sesji
siłowej niesie `activity.strength_session`; zamiast mapy i dystansu/tempa feed pokazuje mozaikę
serii + panel objętości, a ekran aktywności metryki siłowe, rytm treningu i karty progresu,
objętości i ćwiczeń. Lustro SPA (`components/workouts/strength/`). **Wymaga backendu ze
`strength_session` w ActivityResource** (API v1.2.10+ na prod, `description_is_auto` od v1.2.12) — bez niego nic się nie
zmienia, aktywność wygląda jak dotąd.

- [ ] Feed: aktywność z sesji siłowej ma mozaikę (kafel na serię „55×8"), bursztynowe kafle przy cięższych seriach niż ostatnio, przerywane przy pominiętych; legenda się mieści
- [ ] Feed: panel objętości — suma kg, pasek podzielony na ćwiczenia, legenda z %, chipy rekordów „↑ … +5 kg" (długie nazwy ucinane, kg widoczne)
- [ ] Feed: pasek Czas · Serie X/Y · Ćwiczenia X/Y · RPE mieści się na wąskim telefonie (360 dp) i przy dużej czcionce systemowej
- [ ] Feed: wygenerowany opis (serie prozą, `description_is_auto`) nie pojawia się; post z własnym tekstem go pokazuje; tap w panel otwiera aktywność
- [ ] Po ręcznej edycji opisu aktywności siłowej (backend zwraca `description_is_auto: false`) opis wraca w feedzie i na ekranie aktywności
- [ ] Jednostki imperialne (Ustawienia → jednostki): lb wszędzie — kafle „121,3×8", objętość, chipy „+11 lb", „+11 lb vs plan", plan „· 110,2 lb"; metryczne: kg jak dotąd
- [ ] Objętość zgrupowana: „5 912" po polsku, „5,912" po angielsku, „1.234.567" po hiszpańsku (Hermes na Androidzie i iOS)
- [ ] Feed: aktywność siłowa ze zdjęciami — panel nad zdjęciami, galeria działa
- [ ] Ekran aktywności: metryki Objętość · Czas · Serie · Ćwiczenia · RPE zamiast dystansu/tempa; brak opisu-prozy
- [ ] Ekran aktywności: rytm na górze (serie jako bloki, przerwy proporcjonalne), przewija się w bok bez blokowania przewijania w pionie
- [ ] Ekran aktywności: karta progresu (pierwszy raz → komunikat „nie ma z czym porównać"), rozkład objętości z listą pominiętych, kafle ćwiczeń z siatką 4 kolumn i „+5 kg vs plan"
- [ ] Pominięte ćwiczenie: przerywane i wyciszone, nigdzie czerwone
- [ ] Notatka z sesji widoczna dla właściciela, niewidoczna dla innych
- [ ] Tryb ciemny i jasny: kontrast kafli, chipów i bloków rytmu czytelny
- [ ] iOS: czcionka mono (Menlo) i Android (monospace) — cyfry nie skaczą, nic się nie zawija
- [ ] Profil (PostCard): mozaika i metryki siłowe; repost aktywności siłowej pokazuje kg i serie zamiast „0.0 km"
- [ ] TalkBack/VoiceOver: wiersz mozaiki czytany jako „ćwiczenie: 55×8, …, pominięta seria"; panel w feedzie ma podsumowanie
- [ ] Bieg/rower z GPS wyglądają jak przed zmianą (feed i ekran aktywności)

### Wariant staging jako osobna aplikacja + URL-e API przypięte w `eas.json` (zmergowane 2026-09-22)

`APP_VARIANT=staging` (tylko profil `staging`) daje osobną aplikację `com.racefy.app.staging`
„Racefy Beta", scheme `racefy-staging://`, linki tylko `app.dev.racefy.io`, pliki Firebase
`*-staging`. Produkcja bez zmian: `com.racefy.app`, `racefy://`, linki tylko `racefy.io`
(wypadł prefiks `https://app.dev.racefy.io` z linkingu prod). URL-e API są jawne w `env`
każdego profilu (`API_PRODUCTION_URL` / `API_STAGING_URL`) — `env` profilu nadpisuje
sekrety EAS, więc build prod **na pewno** strzela w `racefy.io/api`.

**Blokery poza kodem dla profilu `staging`** (build prod ich nie potrzebuje):
- [ ] Firebase: nowa aplikacja Android `com.racefy.app.staging` (i iOS) w projekcie, plik
      `google-services-staging.json` jako `GOOGLE_SERVICES_JSON` w środowisku EAS `preview`
      (obecny sekret z 2026-04-07 to plik dla `com.racefy.app` → Gradle „No matching client
      found for package name")
- [ ] Google OAuth: klient Android dla `com.racefy.app.staging` + SHA-1 keystore'a EAS
      (osobny keystore per package)
- [ ] `eas build:version:set --platform android --profile staging` — licznik dla nowego
      package'a startuje od zera (prod jest na 35)

- [ ] Build `production-apk` loguje i zapisuje aktywność w `racefy.io` (sprawdzić w bazie prod)
- [ ] Google Sign-In w buildzie prod działa (backend prod ma `GOOGLE_CLIENT_ID_ANDROID` = web client ID z `eas.json`)
- [ ] Push (FCM) w buildzie prod
- [ ] `racefy://reset-password?...` i `https://racefy.io/reset-password?...` otwierają reset hasła
- [ ] Po odblokowaniu Firebase staging: obie aplikacje zainstalowane obok siebie, staging ma bursztynową ikonę (Android i iOS) i pisze do `app.dev.racefy.io`

### Ustawienia → Aplikacja pokazuje, w co strzela build (na `main` 2026-09-22)

Cztery wiersze pod wersją: **Serwer API** (produkcja / stage / lokalny — po hoście `API_BASE_URL`),
**Firebase** (produkcja / stage / nieskonfigurowane — po nazwie pliku `google-services*.json`
z configu), **Logowanie Google** (numer projektu Google Cloud z `GOOGLE_WEB_CLIENT_ID`, np.
`663721589252`, albo „nieskonfigurowane") i **Dostawca push** (FCM / EXPO). Źródło:
`src/config/buildInfo.ts`; nic nie jest pobierane z sieci.

- [ ] Build `production-apk`: API „produkcja", Firebase „produkcja", Google `663721589252`, push FCM
- [ ] Build `staging` (po odblokowaniu Firebase): API „stage", Firebase „stage"
- [ ] `npm start` na telefonie: API „lokalny"; z `USE_STAGING_IN_DEV=true` — „stage"
- [ ] Build bez `GOOGLE_WEB_CLIENT_ID` pokazuje „nieskonfigurowane" zamiast pustego wiersza

### Offline, faza 4: start aktywności bez internetu + odzyskiwanie nagrania po killu offline (zmergowane 2026-09-20, tag `pre-offline-start-faza-4` = main sprzed merge)

Plan: `.notes/OFFLINE_ZAKONCZENIE_AKTYWNOSCI_PLAN.md`, opis: `RacefyApp/docs/OFFLINE_ACTIVITY_SYNC.md`.
UUID nagrania powstaje **przed** zapytaniem serwera; gdy serwer nie odpowie w 5 s (brak sieci,
timeout, 5xx), nagranie rusza lokalnie pod „tymczasową" aktywnością (ujemne id). Serwerowa
aktywność powstaje później: w trakcie nagrywania, gdy wróci sieć (`createServerActivity`), albo
jako pierwszy krok wysyłki po zapisie (`finishSync`, krok 0). Start jest idempotentny po
`client_activity_id`, więc timeout po stronie klienta nie tworzy duplikatu. `trackingDb` v4
(sesja pamięta żądanie startu; outbox dopuszcza brak id serwera — migracja przebudowuje tabelę).
**Wymaga backendu z `offline-start-api`** (zmergowany do `main` API tego samego dnia; zawiera migrację) (`client_activity_id` w start, walidacja
`started_at`, spóźniony start bez powiadomienia obserwujących). Ze starym backendem start offline
działa, ale ponowiony start po zgubionej odpowiedzi może dać „already active".

- [ ] Tryb samolotowy → START: po ≤5 s nagrywanie rusza, toast „nagrywasz offline", stoper i dystans działają
- [ ] Online: start jak dotąd, bez toastu, bez odczuwalnego opóźnienia
- [ ] Start offline → powrót sieci w trakcie: w ciągu ~30 s aktywność pojawia się na serwerze z **prawdziwym** czasem startu, punkty zaczynają się wysyłać, pojawia się kontrolka transmisji
- [ ] Start offline → pauzy offline → powrót sieci: pauzy odtworzone na serwerze; po zapisie czas bez postojów
- [ ] Start offline → cała aktywność offline → zapis offline → powrót sieci: aktywność powstaje i kończy się jednym ciągiem; czas startu, końca, dystans i ślad zgodne z telefonem
- [ ] Obserwujący **nie** dostają powiadomienia „X zaczął aktywność" dla aktywności dowiezionej po fakcie
- [ ] Start offline aktywności eventowej (z pre-startu): po dowiezieniu podpięta pod event; gdy event się skończył — wpis „Nie wysłano" i „Wyślij bez eventu" działa (czyści event także z żądania startu)
- [ ] Start offline sportu bez GPS (siłownia/czasówka): zapis i wysyłka działają
- [ ] Kill aplikacji w trakcie nagrania offline → po otwarciu (nadal bez sieci) dialog „Wznów/Zakończ/Odrzuć" z dobrym dystansem; „Wznów" kontynuuje ślad
- [ ] Kill aplikacji w trakcie nagrania **online**, otwarcie bez sieci: aktywność też się odzyskuje (wcześniej znikała do powrotu sieci)
- [ ] Nagrywanie GPS w tle przy aktywności tymczasowej: punkty z tła trafiają do śladu (ekran zgaszony, tryb samolotowy)
- [ ] „Odrzuć" aktywność tymczasową: znika bez błędu i bez wołania serwera; „Odrzuć" zwykłą aktywność bez sieci: ekran się zwalnia (wcześniej zawisał z błędem)
- [ ] Dwie aktywności offline z rzędu: obie wysyłają się po kolei; druga czeka na pierwszą zamiast lądować w „Nie wysłano"
- [ ] Na serwerze wisi aktywna aktywność z innego urządzenia → wpis „Nie wysłano" z czytelnym powodem, a po jej zakończeniu/odrzuceniu „Ponów" działa
- [ ] Ekran kolejki: wpis nagrany offline ma tytuł (nie „Aktywność #0"), ponowienie/odrzucenie/eksport GPX działają
- [ ] Aktualizacja aplikacji z oczekującą aktywnością w kolejce (migracja bazy v3→v4): wpis przetrwał z całym śladem
- [ ] Web: start wymaga sieci jak dotąd (brak SQLite), błąd jest czytelny

### Offline, faza 3: wysyłka aktywności zapisanych offline przy zamkniętej aplikacji (zmergowane 2026-09-20, tag `pre-offline-finish-faza-3` = main sprzed merge)

Plan: `.notes/OFFLINE_ZAKONCZENIE_AKTYWNOSCI_PLAN.md`, opis całości: `RacefyApp/docs/OFFLINE_ACTIVITY_SYNC.md`.
`expo-background-task` (WorkManager / BGTaskScheduler) budzi `finishSync`, gdy aplikacja jest
zamknięta. Zadanie jest zarejestrowane **tylko, gdy outbox nie jest pusty**, i samo się
wyrejestrowuje. W uruchomieniu bez UI używa `backgroundApiClient` (token z SecureStore, bez
efektu „401 → wyloguj") i id użytkownika z `trackingDb.kv`. **Wymaga nowego builda natywnego**
(nowy moduł natywny + `processing` w `UIBackgroundModes` i `BGTaskSchedulerPermittedIdentifiers`
na iOS). Ograniczenia platform: nie częściej niż co 15 min, tylko z siecią i baterią; iOS po
wyrzuceniu aplikacji z listy ostatnich nie uruchomi zadania do ponownego otwarcia.

- [ ] Build natywny (Android + iOS) przechodzi z nową wtyczką `expo-background-task`
- [ ] Debug: Ustawienia → Dev Tools → „Run background finish sync" z aktywnością w kolejce → po zminimalizowaniu aplikacji aktywność się wysyła i przychodzi powiadomienie „Aktywność wysłana"
- [ ] Android, scenariusz prawdziwy: tryb samolotowy → nagraj → zapisz → zamknij aplikację → wyłącz tryb samolotowy → w ciągu ~15–30 min powiadomienie o wysłaniu, bez otwierania aplikacji
- [ ] iOS, to samo z aplikacją w tle (nie wyrzuconą z listy ostatnich); po wyrzuceniu — wysyłka dopiero po otwarciu (oczekiwane)
- [ ] Powiadomienie jest w języku aplikacji (nie po angielsku), także po zimnym starcie zadania
- [ ] Aplikacja żywa w tle + zadanie: **jedno** powiadomienie, nie dwa
- [ ] Pusta kolejka: zadanie się wyrejestrowuje (log „Background finish sync unregistered"), bateria nie jest ruszana co 15 min
- [ ] Wpis „Nie wysłano" (odmowa serwera) **nie** jest ponawiany przez zadanie w tle co 15 min
- [ ] Po wylogowaniu zadanie niczego nie wysyła; po zalogowaniu na inne konto — też nie
- [ ] Expo Go / symulator iOS: brak błędów, rejestracja po cichu pomijana
- [ ] Nagrywanie GPS w tle (osobne zadanie `backgroundLocation`) działa jak dotąd — dwa zadania sobie nie przeszkadzają

### Offline, faza 0: pauza, wznowienie i Stop bez internetu (zmergowane 2026-09-20, tag `pre-offline-finish` = main sprzed merge)

Plan całości: `.notes/OFFLINE_ZAKONCZENIE_AKTYWNOSCI_PLAN.md`. Bez sieci nie dało się
nawet dojść do ekranu zakończenia: `pauseTracking` zatrzymywał GPS, potem padał na
`api.pauseActivity`, a stan zostawał „nagrywanie" — stoper leciał bez GPS. Teraz pauza,
wznowienie i Stop są operacjami lokalnymi; serwer dowiaduje się w tle, a gdy się nie
da — później, z prawdziwym czasem (`at`). Nowy moduł `activityLifecycleLedger` (księga
pauz w `trackingDb.kv`, przeżywa kill aplikacji). Wymaga backendu z
`offline-finish-api` (zmergowany do `main` API tego samego dnia) (`at` w pause/resume, `total_paused_duration` i idempotentny
finish) — ze starym backendem działa, ale pauzy zrobione offline wliczą się w czas.

Zapis offline i limit 3000 punktów załatwia faza 1 (wpis niżej).

- [ ] Tryb samolotowy w trakcie nagrywania → Pauza: stoper staje natychmiast, bez alertu o błędzie
- [ ] Tryb samolotowy → Stop: ekran zakończenia otwiera się od razu
- [ ] Pauza i wznowienie offline, potem powrót sieci: w ciągu ~30 s (tick synchronizacji) serwer dostaje zaległe pause/resume; czas aktywności po zapisie **nie** zawiera postoju
- [ ] Pauza online → wznowienie offline → zapis online: czas bez postoju (idzie `total_paused_duration`)
- [ ] Wszystko online: zachowanie jak dotąd, czas zgodny z poprzednimi aktywnościami
- [ ] Sieć „jest, ale nie działa" (np. słaby zasięg): Stop nie wisi — ekran zakończenia pojawia się natychmiast
- [ ] Kill aplikacji w trakcie pauzy zrobionej offline → po powrocie aktywność jest w pauzie, nie „nagrywa"
- [ ] Zapis offline → alert → „Ponów" po powrocie sieci: tytuł i wybór „prywatnie/udostępnij" zachowane
- [ ] Zapis offline aktywności eventowej → ponowienie z „Niezsynchronizowane": aktywność ma tytuł, event i nie tworzy posta, jeśli wybrano „prywatnie"
- [ ] Zapis nieudany, potem udany z tego samego ekranu: baner „Niezsynchronizowane" znika (wpis nie zostaje jako duch)
- [ ] „Niezsynchronizowane" → ponów aktywność, która faktycznie już się zapisała (zgubiona odpowiedź): wpis znika bez błędu
- [ ] Transmisja live: widz widzi pauzę/wznowienie jak dotąd (online)

### Offline, faza 1: zapis aktywności bez internetu + automatyczna wysyłka (zmergowane 2026-09-20, ten sam tag)

Plan: `.notes/OFFLINE_ZAKONCZENIE_AKTYWNOSCI_PLAN.md`. Zapis jest operacją lokalną:
żądanie finish trafia do outboxa w SQLite (`trackingDb.pending_finishes`, jedna transakcja
ze zmianą statusu sesji na `pending_finish`), ekran nagrywania jest od razu wolny, a
`services/finishSync` dowozi aktywność — teraz, jeśli jest sieć (czekamy do 5 s, żeby online
wyglądało jak dotąd: punkty, post, alert), albo później. Wyzwalacze: powrót sieci, logowanie,
start i powrót aplikacji na pierwszy plan, każdy zapis. Backoff z jitterem per wpis; 401
zatrzymuje przebieg; 4xx = „wymaga uwagi" po sprawdzeniu, czy finish jednak nie dotarł.
Ślad idzie paczkami po 200 przed finish — znika limit 3000 punktów. `ended_at` to teraz
moment Stop (początek ostatniej pauzy), nie moment naciśnięcia „Zapisz".
Wysyłka przy zamkniętej aplikacji (faza 3, `expo-background-task`) i start bez sieci (faza 4) — jeszcze niezrobione.

- [ ] Tryb samolotowy → Stop → Zapisz: po ~5 s alert „Zapisano na telefonie", ekran nagrywania wraca do startu, można zacząć… (start wymaga sieci — faza 4)
- [ ] Wyłącz tryb samolotowy z aplikacją na wierzchu: aktywność wysyła się sama, przychodzi powiadomienie „Aktywność wysłana", feed/profil się odświeża
- [ ] Aktywność wysłana później ma czas końca = moment Stop, a nie moment wysyłki; czas bez postojów
- [ ] Online: zapis wygląda jak dotąd (alert z punktami / szkic posta), bez powiadomienia „wysłana"
- [ ] Online, ale wolno (>5 s): alert „Zapisano na telefonie", po chwili powiadomienie o wysłaniu — aktywność **nie** dubluje się
- [ ] Baner na Home liczy wpisy z outboxa; ekran „Niezsynchronizowane" pokazuje „Czeka na internet" (niebieski) vs „Nie wysłano" (pomarańczowy)
- [ ] „Ponów wysłanie" na wpisie czekającym działa od ręki po powrocie sieci
- [ ] Eksport GPX z wpisu outboxa zawiera cały ślad
- [ ] Event zamknięty przed wysyłką → wpis „Nie wysłano" z powodem z serwera; „Wyślij bez eventu" zapisuje aktywność bez powiązania
- [ ] „Odrzuć" wpis z outboxa: znika, a kolejny start nie jest blokowany przez „aktywność już trwa"
- [ ] Kill aplikacji tuż po „Zapisz" offline → po ponownym uruchomieniu **nie** pojawia się dialog „Wznów/Zakończ/Odrzuć", a wpis jest w kolejce i wysyła się po powrocie sieci
- [ ] Zapis offline, potem próba startu nowej aktywności online: poprzednia wysyła się najpierw, start przechodzi; gdy serwer ją odrzuca — czytelny komunikat zamiast „already in progress"
- [ ] Długa aktywność offline (>3000 punktów, np. 3 h): wysyła się w całości, dystans zgodny z telefonem
- [ ] Wylogowanie z oczekującą aktywnością: ostrzeżenie w dialogu; po zalogowaniu na **inne** konto nic się nie wysyła, po powrocie na właściwe — wysyła
- [ ] Stara kolejka (AsyncStorage) sprzed aktualizacji: wpisy z zachowaną sesją przenoszą się do outboxa, reszta zostaje z ręcznym ponowieniem
- [ ] Aktywność bez GPS (siłownia/czasówka) zapisana offline wysyła się poprawnie
- [ ] Web / brak SQLite: zapis działa po staremu (online, z alertem „Ponów" przy błędzie)

### Podpięcie eventu przed startem + „Startuj aktywność" z ekranu eventu (zmergowane 2026-09-20, tag `pre-event-prestart` = main sprzed merge)

Design: `racefy-event-pin.jsx`, `Prestart Event - warianty.html` (wariant b), zmiany
w `racefy-prestart.jsx`. Przywraca dwa wejścia wycofane w `2d697db` (wiersz eventu na
pre-starcie) i `d88fc39` (przycisk startu na ekranie eventu). Reguła twarda: podpięty
event narzuca dyscyplinę; w trakcie nagrywania eventu ani sportu się nie zmienia.
Nowe komponenty: `EventBar`, `EventPinDialog`; przebudowany `EventSelectionSheet`;
tokeny `colors.event*`.

- [ ] Pre-start: pasek eventu nad railem sportów — stan „brak eventów" (wyciszony + „Przeglądaj"), „dostępne" (przerywana ramka + licznik), „podpięty" (tytuł ucięty do 1 linii + „×")
- [ ] Pre-start: pasek nie wypycha START poza ekran przy dużym foncie systemowym i z włączoną kartą wskazówek zakręt-po-zakręcie
- [ ] Pre-start: niezalogowany nie widzi paska wcale
- [ ] Podpięcie eventu przestawia sport, blokuje rail (kafle wyszarzone, „Wszystkie sporty" nieklikalne) i pokazuje „Dyscyplinę narzuca event …" w miejscu „Edytuj"
- [ ] Dyscyplina eventu spoza skrótów pojawia się na railu jako pierwsza, aktywna
- [ ] Event z trasą: ślad-cień wczytany, chip trasy z etykietą „Trasa eventu" w kolorze eventu; po podmianie trasy pojawia się „Przywróć trasę eventu"
- [ ] „×" odpina event, odblokowuje rail i pokazuje toast; toast po podpięciu też się pojawia
- [ ] Arkusz: „Bez eventu" na górze, szkielety przy ładowaniu, stan pusty z „Przeglądaj eventy" → zakładka Wydarzenia
- [ ] Ekran live: znacznik eventu obok pigułki sportu; tknięcie otwiera dialog odmowy, „Zakończ i zapisz" prowadzi na ekran zakończenia
- [ ] Ekran live: event kończący się w trakcie — kropka na znaczniku + linijka „Event zakończony — aktywność dokańcza się pod nim"
- [ ] Ekran zakończenia: wiersz eventu wypełniony wyborem sprzed startu; w arkuszu eventy innej dyscypliny są nieaktywne z wyjaśnieniem
- [ ] Ekran zakończenia: auto-podpowiedź trwającego eventu tej samej dyscypliny działa dopiero tu (nie przy samej pauzie)
- [ ] Po zapisie/odrzuceniu kolejna aktywność startuje bez podpiętego eventu
- [ ] Ekran eventu (trwa + zapisany): „Startuj aktywność" w stopce karty rejestracji, kafel wyników na żywo zdegradowany do cichego wiersza
- [ ] Ekran eventu → pre-start: event podpięty, sport narzucony, trasa wczytana; ponowne wejście z tego samego eventu po zapisie też działa
- [ ] Ekran eventu (zapisany, przed startem): wiersz „Start: …" zamiast przycisku; event zakończony / niezapisany: brak CTA
- [ ] Ekran eventu w trakcie nagrywania: „Wróć do aktywności" + link otwierający dialog „Nagrywasz już coś innego"
- [ ] Organizator, który jest też zapisany: osobna karta z CTA pod akcjami organizatora
- [ ] Import GPX: arkusz eventu w nowym wyglądzie nadal podpina event
- [ ] Tryb ciemny: pasek eventu, arkusz, dialogi, znacznik na ekranie live

### Warstwa rywalizacji wg designu „Racefy v2" (zmergowane 2026-09-13, tag `pre-rywalizacja-i-silownia` = main sprzed merge)

Design: `racefy-compete.jsx`, `racefy-rewards.jsx`, `racefy-teams.jsx` oraz zmiany
w `racefy-profile.jsx`, `racefy-events.jsx`, `racefy-screens.jsx`. Ranking, punkty,
odznaki i drużyny leżały 3–4 poziomy głęboko albo nie miały widoku wcale; to jest
wyciągnięcie ich na wierzch. Nowe ekrany: `Rewards`. Przebudowane: `Leaderboard`,
`PointHistory`. Nowe komponenty: `StandingBlock`, `RankDelta`, `BadgeCabinet`,
`BadgeTile`, `BadgeSheet`, `LeaderboardRow`, `EventStakes`, `EventRewardsCard`,
`CompetitionStandingSection`. Poświata `ScreenContainer` ma teraz prop `glow`.

- [ ] Profil: blok pozycji w karcie tożsamości pokazuje rangę tygodniową i punkty; strzałka zmiany pojawia się dopiero przy drugim wejściu (delta liczy się lokalnie z `@racefy_seen_ranks`)
- [ ] Profil: konto bez punktów pokazuje wariant „jeszcze bez pozycji", nie zero
- [ ] Profil: gablota odznak renderuje się nad zakładkami i znika, gdy nie ma żadnej odznaki
- [ ] Profil: odznaka legendarna odróżnia się od epickiej z odległości (gradient + grubszy pierścień)
- [ ] Profil: grupa „Rywalizacja" — wszystkie trzy wiersze mają liczby, także Drużyny
- [ ] Ranking: domyślnie Obserwowani + Tydzień; przełączniki zakresu i okresu działają
- [ ] Ranking: własny wiersz przyklejony na dole i znikający, gdy prawdziwy wiersz wjedzie na ekran (nie może być widoczny dwa razy)
- [ ] Ranking: sekcja „W twojej okolicy" pojawia się na globalnym, gdy pozycja jest poza czołówką
- [ ] Ranking: pusty stan Obserwowanych, gdy nikogo nie obserwujesz
- [ ] Punkty: karta sumy z podziałem na aktywności i wydarzenia; filtry działają (uwaga: filtrują to, co wczytane, nie zapytanie)
- [ ] Nagrody: ekran otwiera się z profilu i z gabloty; sumy u góry zgadzają się z listą
- [ ] Nagrody: kupon pokazuje kod i datę ważności
- [ ] Drużyny: karta pozycji nad listą i `#pozycja · aktywni` na kartach drużyn
- [ ] Wydarzenia: pasek stawek na karcie listy i na karcie wyróżnionej — punkty, nagroda, kupon, tryb rankingu
- [ ] Wydarzenia: blok „O co gramy" nad przyciskiem zapisu w detalu (wcześniej nagrody nie renderowały się nigdzie)
- [ ] Home: sekcja rywalizacji pojawia się po zdobyciu odznaki albo zmianie pozycji i milczy, gdy nic się nie zmieniło
- [ ] Profil bez poświaty: sticky pasek zakładek nie odcina się jaśniejszym prostokątem
- [ ] Tryb ciemny: blok pozycji i przyklejony wiersz rankingu (ciemne tło „hero") czytelne na ciemnym motywie

### Trening siłowy: usuwanie serii i wychodzenie z sesji (zmergowane 2026-09-13, ten sam tag)

Zgłoszone z urządzenia. Serię dało się dodać, ale nie usunąć — kasowanie wisiało
na przytrzymaniu „ptaszka" **już ukończonej** serii, więc świeżo dodanej nie dało
się cofnąć wcale. Wyjście z sesji pytało dialogiem, a poza ekranami siłowni nic
nie przypominało o otwartej sesji — inaczej niż przy aktywności biegowej.

- [ ] Każdy wiersz serii ma widoczny × podczas trwania sesji; potwierdzenie usuwa serię (także nieukończoną)
- [ ] Usunięcie serii aktualizuje licznik serii w podsumowaniu sesji
- [ ] Przytrzymanie ptaszka na ukończonej serii nadal usuwa (stara ścieżka)
- [ ] Cofnięcie z sesji wychodzi od razu, bez dialogu, i nie kończy sesji
- [ ] Na Home pojawia się pasek „Sesja w toku — Wznów" i wraca do właściwej sesji
- [ ] Wznowienie z Home odtwarza stan serii (nic nie ginie)
- [ ] Przycisk Record na dolnym pasku w czasie sesji siłowej: bursztyn + sztanga, tknięcie wraca do sesji (z każdej zakładki)
- [ ] Aktywność biegowa ma pierwszeństwo: gdy biegną obie, przycisk pokazuje kwadrat/play i prowadzi na ekran nagrywania
- [ ] Po zakończeniu lub pominięciu sesji przycisk wraca do emeraldu z play bez restartu aplikacji
- [ ] Etykieta „Dodaj serię" bez podwójnego plusa (ikona + tekst, nie „+ + seria")
- [ ] Sesję można zakończyć z każdego ćwiczenia (przycisk z flagą w stopce), nie tylko z ostatniego
- [ ] Zakończenie w połowie zapisuje aktywność z tym, co już zrobione — nie kasuje sesji jak „Saltar”/„Pomiń”
- [ ] Na ostatnim ćwiczeniu stopka ma jeden przycisk „Zakończ”, bez zdublowanej flagi

### Media aktywności po migracji backendu (zmergowane 2026-09-13, ten sam tag)

Backend przeniósł zdjęcia postu aktywnościowego na aktywność: `post.photos` jest
puste, komplet siedzi w `activity.photos` z ciągłą kolejnością. Mobile czytał
wyłącznie stronę postu, więc karta aktywności w feedzie **nie pokazałaby żadnego
zdjęcia**. Scalanie obu stron zostaje na stałe — fallback `Post::mediaOwner()`
nadal potrafi zapisać zdjęcie na poście.

- [ ] Feed: post aktywnościowy z czterema zdjęciami pokazuje cztery, w kolejności 0–3
- [ ] Strona aktywności pokazuje ten sam komplet co karta w feedzie
- [ ] Post udostępniony (reshare) aktywności też pokazuje zdjęcia
- [ ] Post ogólny ze zdjęciami na poście działa jak dotąd (ścieżka fallbacku)

### Kalendarz siłowni i pomijanie ćwiczenia (zmergowane 2026-09-13, ten sam tag)

Z logów z urządzenia: lista dni w harmonogramie była kluczowana samą datą, a API
zwraca po kilka wpisów na ten sam dzień (2026-09-08 trzy razy) — React gubił
wtedy wszystkie poza jednym.

- [ ] Harmonogram: dzień z kilkoma treningami pokazuje wszystkie, bez ostrzeżeń o kluczach w konsoli
- [ ] Przeniesienie treningu na inny dzień nadal działa po zmianie klucza
- [ ] Sesja: przycisk stopki mówi „Pomiń · X", gdy w bieżącym ćwiczeniu nic nie zapisano, i „Następne · X", gdy coś jest

### Auto-rotacja mediów na karcie feedu (zmergowane 2026-09-13, ten sam tag)

Karta z kilkoma zdjęciami przewija się sama co 4,5 s, ręczne przesuwanie działa
jak dotąd. Zatrzymuje się na slajdzie z wideo, poza aktywnym ekranem i przy
włączonym ograniczeniu ruchu w systemie.

- [ ] Karta z 2+ mediami przewija się sama i zawija z ostatniego na pierwszy
- [ ] Karta z jednym medium nie rusza się wcale
- [ ] Przesunięcie palcem zatrzymuje rotację na czas gestu i daje wybranemu slajdowi pełne 4,5 s
- [ ] Slajd z wideo nie jest automatycznie zmieniany
- [ ] Wejście na inny ekran zatrzymuje rotację kart w feedzie
- [ ] Włączone „ogranicz ruch" w systemie wyłącza rotację całkowicie
- [ ] Kropki paginacji śledzą automatyczną zmianę, nie tylko ręczną

### Powiadomienia o treningu i transmisji (zmergowane 2026-09-13, ten sam tag)

Wg `docs/mobile/prompts/activity-notifications-implementation.md` z repo API.
Dwa nowe typy push, dwa przełączniki w ustawieniach, wyciszanie pojedynczej osoby.
Do przetestowania bez czekania na prawdziwą transmisję: poproś backend o
`live:simulate --user=<ty> --visibility=followers --minutes=3`.

- [ ] Tknięcie powiadomienia o transmisji przy **zabitej** aplikacji otwiera ekran widza
- [ ] Powiadomienie o transmisji, która już się skończyła, otwiera ekran aktywności — nie błąd, nie pusty stan
- [ ] Transmisja zakończona **w trakcie oglądania** nadal pokazuje stan „zakończono", nie przerzuca na aktywność
- [ ] Powiadomienie „rozpoczął trening" otwiera ekran aktywności
- [ ] Odebranie przy aplikacji na wierzchu pokazuje baner, który da się tknąć
- [ ] Ustawienia: dwa przełączniki na górze sekcji powiadomień, po jednym przełączniku każdy
- [ ] Przełącznik zapisuje push i websocket razem (sprawdź w logach sieci dwa klucze w jednym żądaniu)
- [ ] Stan przełączników przetrwa restart aplikacji
- [ ] Profil obcej osoby: „Wycisz powiadomienia" nad „Zablokuj", z opisem różnicy
- [ ] Etykieta zmienia się na „Włącz powiadomienia" po wyciszeniu i przetrwa ponowne wejście na profil
- [ ] Na własnym profilu pozycji wyciszenia nie ma wcale
- [ ] Wiadomość prywatna od wyciszonej osoby **nadal** przychodzi
- [ ] Lista powiadomień w aplikacji: tknięcie wpisu o transmisji otwiera ekran widza, a nie alert „Unknown notification URL format"
- [ ] Lista powiadomień: wpis o rozpoczętym treningu otwiera aktywność
- [ ] Po scaleniu routerów: stare typy powiadomień (polubienia, komentarze, wiadomości, eventy, cele, raporty AI) nadal prowadzą tam gdzie wcześniej — i z pusha, i z listy
- [ ] Powiadomienie o feedbacku tygodnia bez `week_id` nadal rozwiązuje tydzień i otwiera właściwy ekran

### Eventy wg designu „Racefy v2" (zmergowane 2026-09-13, ten sam tag)

Design: `racefy-events.jsx`, `racefy-event-detail.jsx`. Większość sekcji już była;
domknięte różnice układu i jedna rzecz, która była zbudowana, ale niepodłączona:
`StageCtaCard` miał propsy na liczbę ścigających się i procent ukończonych, a ekran
nigdy ich nie przekazywał — podtytuł karty „Na żywo" był pusty.

- [ ] Trwający event: ciemna karta „Na żywo" ma podtytuł z liczbą ścigających się i procentem ukończonych
- [ ] Zakończony event: karta „Wyniki końcowe" bez zmian
- [ ] Nadchodzący event: żadne standings nie są pobierane (sprawdź w logach sieci)
- [ ] Uczestnicy są nad trasą i opisem, nie pod galerią
- [ ] Lista: aktywny filtr to jeden ciemny chip, reszta obrysy; emerald został akcjom
- [ ] Lista: pigułka „Utwórz" w nagłówku, tylko na zakładce wydarzeń i po zalogowaniu
- [ ] Karty wydarzeń i karta wyróżniona: pasek stawek nie rozjedzie układu, gdy event nie ma żadnych nagród

Braki po stronie API spisane w `.notes/prompt-backend-eventy-brakujace-dane.md`
(liczba znajomych zapisanych, agregaty live na zasobie eventu, etykieta dyscypliny).

### Hiszpański uzupełniony (zmergowane 2026-09-13, ten sam tag)

`es.json` nie miał 537 kluczy z 2816 — w tym **całego** treningu siłowego (272)
i prawie całego nagrywania (132) — więc spadały na angielski. Uzupełnione;
parzystość kluczów i placeholderów z `en.json` sprawdzona maszynowo.

- [ ] Przełączenie języka na hiszpański: ekran nagrywania i sesja siłowa bez wtrętów angielskich
- [ ] Liczba mnoga po hiszpańsku (`_one`/`_other`) działa tam, gdzie polski ma `_few`/`_many`

### Paski zakładek i zakładka Statystyki wg designu „Racefy v2" (zmergowane 2026-09-08, tag `pre-strength-move-resume` = main sprzed merge)

Design: `TabBar` w `racefy-app.jsx`. Jeden zestaw ikon outline w obu stanach
(stan niosą kolor i waga etykiety), lity pasek z włosową kreską zamiast blura,
podniesiony przycisk środkowy 58 px z 4-pikselowym pierścieniem w kolorze paska,
bursztyn gdy aktywność jest otwarta (kwadrat = zatrzymaj, play = wznów).
Przy okazji: etykiety zakładek i etykiety dla czytnika ekranu przeszły na i18n —
były zaszyte po angielsku i po polsku niezależnie od języka aplikacji.

- [ ] Wszystkie pięć zakładek: ikona nie zmienia kształtu przy przełączeniu, zmienia się kolor i grubość podpisu
- [ ] Pasek jest lity (bez blura) i ma cienką kreskę u góry — w trybie jasnym i ciemnym
- [ ] Przycisk środkowy: emerald z play gdy nic nie biegnie; bursztyn z białym kwadratem podczas nagrywania; bursztyn z play przy wstrzymanej aktywności
- [ ] Pierścień wokół przycisku ma kolor paska (przycisk „wystaje" z paska, a nie unosi się nad tłem ekranu)
- [ ] Przytrzymanie przycisku nadal otwiera arkusz startu; tknięcie wchodzi na ekran nagrywania
- [ ] Ekran nagrywania nadal chowa pasek i przywraca go po wyjściu
- [ ] Zmiana języka aplikacji zmienia podpisy zakładek (dotąd były zaszyte)
- [ ] Czytnik ekranu czyta etykiety w języku aplikacji
- [ ] Treść ekranów nie chowa się pod paskiem (padding z `useTabBarPadding` liczy się jak wcześniej)
- [ ] Pasek zakładek w profilu: zakładki upakowane od lewej i przewijalne w poziomie, nie pięć równych kolumn
- [ ] Aktywna zakładka: kreska 2 px **tylko pod nią**, ikona i podpis w ciemniejszej zieleni, podpis grubszy
- [ ] Badge szkiców siedzi w prawym górnym rogu zakładki (nie nachodzi na sąsiednią) i znika, gdy szkiców nie ma
- [ ] Zakładka Szkice otwiera się bursztynową notką z liczbą nieopublikowanych aktywności
- [ ] Przy dużej systemowej czcionce zakładki dają się przewinąć i nie ucinają podpisów

### Przekładanie dni siłowni i wznawianie pominiętych sesji (zmergowane 2026-09-08, ten sam tag)

Odpowiednik
tego, co robi już web (`PlannedSessionsList`, `ResumeSessionModal`,
`SessionConflictModal`): status sesji `planned` + `moved_from`,
`POST /workout-sessions/{id}/resume`, `POST /workout-sessions/move`, kalendarz
w zakresie dziś−7 → dziś+13, arkusz akcji dnia, arkusz wyboru dnia przy
wznowieniu, wspólny dialog kolizji 409, chip „przeniesiony z…".

**Przeciąganie wierszy NIE jest zrobione** — jest tylko ścieżka z menu (długie
przytrzymanie wiersza). Szczegóły: `.notes/SILOWNIA_PRZEKLADANIE.md`.

- [ ] Kalendarz sięga tydzień wstecz — zaległy poniedziałek jest widoczny i da się go wznowić
- [ ] Długie przytrzymanie wiersza otwiera arkusz z akcjami właściwymi dla stanu dnia (przenieś / wznów / zacznij / pomiń)
- [ ] Dzień w toku i dzień zapisany **nie** oferują przeniesienia
- [ ] Przeniesienie na wolny dzień: wiersz znika ze źródła i pojawia się w celu z chipem „przeniesiony z…"
- [ ] Przeniesienie z powrotem na dzień tygodnia z planu: serwer zwraca `data: null`, aplikacja traktuje to jako sukces
- [ ] Wybór dnia, który już ma ten trening: komunikat lokalny, **żadne żądanie nie leci**
- [ ] Pominięty dzień: „Wznów" otwiera arkusz z domyślnym „Przenieś na dziś"; potwierdzenie wchodzi na ekran sesji, zegar rusza od zera
- [ ] „Zostaw {data}" nie pokazuje się, gdy pominięcie było dzisiaj
- [ ] 409 `already_logged` przy wznawianiu **nie zamyka arkusza**
- [ ] 409 `in_progress_exists` pokazuje dialog z „Otwórz"; tamta sesja nie zostaje porzucona
- [ ] 409 `already_logged` na sesji pominiętej daje w dialogu dodatkowo „Wznów"
- [ ] 409 bez `reason` i 429 pokazują komunikat z serwera i nie wyrzucają z ekranu
- [ ] Ekran pominiętej sesji ma przycisk „Wznów" (ta sama ścieżka co z kalendarza)
- [ ] Ekran treningu: „Start" na dniu pominiętym (409 `already_logged` + sesja `skipped`) pyta „Wznowić?" i po potwierdzeniu otwiera wznowioną sesję — wcześniej był tylko komunikat bez wyjścia (poprawka 2026-09-20)
- [ ] Przeniesiony dzień **nie** pojawia się w historii treningów
- [ ] Baner „Sesja w toku" na liście planów i w planie ma znowu poprawny tekst i przycisk „Wznów" (był nadpisany kluczami arkusza)
- [ ] Nagłówek kolumny w sesji to „Seria", a nie „SERIA {{n}}"

### Ekran profilu wg designów „Racefy v2" — narzędzia, zakładki, statystyki (zmergowane 2026-09-08, tag `pre-profile-design-v2` = main sprzed merge)

Design: `racefy-profile.jsx` + `racefy-stats.jsx`. Lista narzędzi (7 kafli →
2 grupy wierszy ze statusami), kolejność zakładek (Statystyki pierwsze
i domyślne) oraz przebudowana zakładka Statystyki: karta nagłówkowa z jedną
liczbą, deltą względem poprzedniego okresu i przełącznikiem metryki, opisane
paski wg sportu (zamiast nieopisanego wykresu), rekordy z `bests`, a upsell
„Statystyki zaawansowane" zszedł na koniec jako jeden wiersz.

- [ ] Profil otwiera się na zakładce Statystyki; kolejność zakładek to Statystyki, Aktywności, Posty, Szkice, Wydarzenia; badge szkiców nadal działa
- [ ] Wiersze narzędzi pokazują żywe statusy: liczba aktywnych celów i %, aktywny plan siłowy z liczbą sesji, liczba zapisanych tras, transmisje na żywo
- [ ] Brak sieci / błąd API: wiersz zostaje przy zwykłym opisie, nic nie wygląda na zepsute
- [ ] Konto free: wiersz „Raporty AI" ma plakietkę PLUS i prowadzi do paywalla
- [ ] Statystyki: przełącznik Dystans / Aktywności / Czas zmienia dużą liczbę, paski wg sportu i podpisy
- [ ] Statystyki: delta „vs poprzedni okres" pojawia się dla tygodnia/miesiąca/roku i **znika dla „cały czas"** (nie ma z czym porównać)
- [ ] Statystyki: **paski „Wg sportu" mają nazwy sportów, nie „Inne"** (API zwraca listę wpisów z `name`, nie mapę po id)
- [ ] Statystyki: wybór okresu to jeden segmentowany pasek (nie luźne pigułki), a przełącznik metryki na karcie wygląda tak samo, tylko mniejszy
- [ ] Chipy sportów: ikona w kolorze sportu, zaznaczony chip na ciemnym tle; ten sam sport ma ten sam kolor na pasku i na słupku poniżej
- [ ] Ikony zakładek profilu: słupki / serce / linie / ołówek / kalendarz (jak na zrzucie z designu)
- [ ] Podsumowanie pod dużą liczbą kończy się „vs poprzedni okres" — poza „cały czas", gdzie nie ma z czym porównywać
- [ ] Statystyki: wykres trendu (`/stats/trends`) rysuje kolumny, najwyższą wypełnia i podpisuje wartością; puste okresy zostają jako kikuty, nie znikają
- [ ] Trend reaguje na przełącznik metryki i na filtr sportu; przy „rok"/„cały czas" podpisy to miesiące, przy „tydzień"/„miesiąc" numery tygodni
- [ ] Odstępy między sekcjami zakładki Statystyki są równe (także nad kartą nagłówkową, gdzie wcześniej odstęp dawał margines filtra sportów)
- [ ] Zakładka Aktywności: filtr sportów nadal ma odstęp do pierwszej karty
- [ ] Statystyki: filtr sportu przygasza pozostałe paski, nie usuwa ich
- [ ] Rekordy: kafle otwierają aktywność, która ustanowiła rekord; brak rekordów = karta się nie pokazuje
- [ ] Konto z `advanced_stats`: wybór atlety rysuje drugi, szary pasek pod każdym sportem i podpis „vs <imię>"
- [ ] Konto bez `advanced_stats`: na końcu zakładki jest jeden wiersz „Statystyki zaawansowane" prowadzący do paywalla (a nie duża zablokowana karta na górze)

### Trening siłowy wg designów „Racefy v2" — plany, kalendarz, sesja (zmergowane 2026-09-08, tag `pre-strength-design-v2` = main sprzed merge)

Design: `racefy-strength.jsx` + `racefy-strength-session.jsx` w projekcie
2a667d94-af0d-4282-b356-1427830dc56c. Ekrany siłowe istniały (M1 + sesje);
to jest dociągnięcie ich do designu, nie budowa od zera.

Lista planów (podtytuł, pasek dni, dashed „Nowy plan"), detal planu (jeden duży
CTA „Kalendarz i start", „Dzień N · nazwa", szacowany czas), kalendarz (cofnięcie
pominięcia, przekreślony tytuł, Start/Skip w rzędzie), ekran treningu
(„Rozpocznij trening" + `useStartWorkoutSession`), sesja live (ciemny nagłówek
z czasem, objętością i paskami per ćwiczenie, jedno ćwiczenie naraz, stopka
Dalej/Zakończ) i podsumowanie na ciemnym nagłówku z trzema kaflami.

- [ ] Lista planów: podtytuł „N planów · M aktywnych", dashed „Nowy plan" na dole; pasek dni pokazuje się tylko, gdy API zwróci treningi w indeksie
- [ ] Detal planu: „Kalendarz i start" otwiera kalendarz niezależnie od statusu planu; sesje mają „Dzień N · nazwa" i „~M min" nawet bez `estimated_duration_minutes`
- [ ] Kalendarz: Skip przekreśla tytuł i daje „Cofnij"; cofnięcie przywraca dzień z przyciskiem Start
- [ ] Kalendarz: Start i Skip stoją obok siebie pod opisem, nie w kolumnie z boku
- [ ] Ekran treningu: „Rozpocznij trening" startuje sesję; przy otwartej innej sesji proponuje jej wznowienie (409), przy zalogowanym dniu pokazuje komunikat
- [ ] Ekran treningu: przycisk wyszarzony, gdy trening nie ma ćwiczeń; pusta lista pokazuje kartę z podpowiedzią
- [ ] Sesja: ciemny nagłówek pokazuje czas, objętość i „Ćwiczenie i z N"; tknięcie paska przełącza na to ćwiczenie
- [ ] Sesja: widać jedno ćwiczenie naraz, po ukończeniu ostatniej serii kolejne wchodzi samo
- [ ] Sesja: stopka — wstecz, „Dalej · <ćwiczenie>", a na ostatnim ćwiczeniu „Zakończ"; nie znika przy otwartej klawiaturze
- [ ] Sesja: kolejność kolumn to seria · powtórzenia/sekundy · kg (zamieniona względem poprzedniej wersji) — sprawdzić, czy Start/Gotowe nadal zapisuje właściwe wartości
- [ ] Sesja: karta przerwy z odliczaniem, +30 s i pominięciem działa jak wcześniej
- [ ] Podsumowanie: ciemny nagłówek + trzy kafle (serie, objętość, czas), link do aktywności

### Ekran aktywności wg designów „Racefy v2" — pre-start, live, zakończenie, nawigacja (zmergowane 2026-09-08, tag `pre-activity-redesign-v2` = main sprzed merge)

Design: https://claude.ai/design/p/2a667d94-af0d-4282-b356-1427830dc56c (pliki
`racefy-prestart.jsx`, `racefy-record.jsx`, `racefy-nav.jsx`, `racefy-theme.jsx`).
Plan, odstępstwa i prompty do backendu: `.notes/AKTYWNOSC_REDESIGN_V2.md`.

Trzy ekrany przebudowane: **pre-start** (mapa na pełno, pasek skrótów sportów zamiast
siatki wszystkich, chipy Cel/Trasa, START z podsumowaniem, przełącznik warstwy Mapa/Trasa,
prawy rail narzędzi), **live** (ciemny panel `heroColors`, hero-stoper, GoalHUD, 2×2 staty,
mapa jako pasek; nagrywanie i pauza to jeden ekran — `PausedView` usunięty) oraz nowy
**ekran zakończenia** (tytuł, mapa, staty, event, „Zapisz prywatnie" / „Zapisz i udostępnij")
zamiast natychmiastowego zapisu i `Alert`a. Nowe: `useSportShortcuts` (AsyncStorage) +
`SportShortcutsModal`. Idle nie ma już trybu „mapa" — jest mapą.

Nawigacja zakręt-po-zakręcie z aktualizacji designu: `NavBanner` na ekranie live
(dotąd nawigacja pokazywała się wyłącznie w trybie pełnej mapy), `NavPreview` na
pre-start i wspólny `NavCueListSheet`. `useNavigationAnnouncer` dostał flagę
`enabled` + `useNavVoicePref` — wcześniej zapowiedzi nawigacji nie dało się
wyciszyć.

- [ ] Pre-start: mapa widoczna od razu (preview location bez włączania trybu mapy), pasek skrótów przewija się, „Wszystkie sporty" otwiera pełną listę
- [ ] Skróty: dodanie / usunięcie / kolejność zapisują się i przeżywają restart aplikacji; limit 6 działa
- [ ] Chip „Cel" otwiera konfigurator, „x" czyści; chip „Trasa" otwiera wybór trasy, wybrana trasa rysuje się na mapie
- [ ] Przełącznik Mapa/Trasa: w trybie Trasa widać trasy w pobliżu, w trybie Mapa znikają; **wybrana trasa porównawcza rysuje się w obu trybach**
- [ ] Kafle sportów: sporty z grafiką marki pokazują ilustrację, reszta ikonę Ionicons (pasek skrótów i manager)
- [ ] Pauza: widoczny przycisk „Zakończ" obok wznowienia (bez przytrzymywania)
- [ ] Tknięcie w trasę narysowaną na mapie ustawia ją jako trasę porównawczą (wcześniej `onRouteSelect` nie było w ogóle podpięte)
- [ ] Re-centrowanie: po przesunięciu mapy ikona lokalizacji podświetla się, a tknięcie wraca kamerą na pozycję (działa też za drugim i trzecim razem)
- [ ] „Library →" zamyka arkusz wyboru trasy i otwiera bibliotekę; po powrocie nowa trasa jest na liście „Moje trasy" i da się ją wybrać
- [ ] Biblioteka tras: kafel pokazuje grafikę sportu (fallback: ikona), także gdy `/routes` nie zwraca `sport_type`
- [ ] START: uruchamia nagrywanie wybranego sportu; sport indoor (bez GPS) nie pokazuje mapy ani chipu trasy
- [ ] Live: stoper, dystans, tempo i kalorie liczą się jak wcześniej; kafelek tętna pojawia się tylko z czujnikiem, inaczej przewyższenie
- [ ] Live: pauza i wznowienie **nie zmieniają układu ekranu** (zmienia się badge i środkowy przycisk)
- [ ] Live: przytrzymanie stopu (1,2 s) otwiera ekran zakończenia; krótkie tknięcie nic nie robi
- [ ] Live: blokada ekranu i odblokowanie przytrzymaniem działa; pasek transmisji na żywo nie rozjeżdża ciemnego tła
- [ ] Live: tknięcie w pasek mapy przełącza na pełną mapę, powrót „Stats" wraca do ciemnego panelu
- [ ] Live z wybraną trasą: baner nawigacji nad kartą celu pokazuje najbliższy manewr i dystans do niego; pasek dojazdu rośnie
- [ ] Baner ≤ 120 m od zakrętu robi się niebieski (stan „teraz"), po zakręcie wraca do ciemnego
- [ ] „Potem …" pokazuje kolejny manewr, „do końca …" maleje; po ostatniej wskazówce baner mówi „Trasa ukończona"
- [ ] Wyjście poza trasę: czerwony pas nad banerem z odległością od trasy
- [ ] Przycisk głośnika wycisza zapowiedzi (i ucina trwającą), stan przeżywa restart aplikacji
- [ ] Konto bez Pro z wybraną trasą: przerywana ramka „Nawigacja … — Pro" prowadzi do paywalla
- [ ] Pre-start z trasą ze wskazówkami: karta „Nawigacja gotowa" z licznikiem, przełącznikiem zapowiedzi i trzema pierwszymi manewrami; podsumowanie pod START mówi o zapowiedziach
- [ ] „Wszystkie (N)" i przycisk listy w banerze otwierają ten sam arkusz wskazówek
- [ ] Arkusz w trakcie biegu: przebyte wskazówki wyszarzone, następna z plakietką; po pauzie lista nie „cofa się" na początek
- [ ] Trasa bez wskazówek (surowy ślad GPS bez wykrytych zakrętów): karta i przycisk listy w ogóle się nie pokazują
- [ ] Ekran live scrolluje, gdy baner + cel + staty + mapa nie mieszczą się; pauza i stop zostają przyklejone na dole
- [ ] Zakończenie: „wstecz" wraca do wstrzymanej aktywności (nic nie ginie), „Odrzuć" pyta o potwierdzenie
- [ ] Zakończenie: tytuł trafia do zapisanej aktywności; „Zapisz prywatnie" na koncie free pokazuje upsell (`ai_post_on_finish`), na płatnym zapisuje bez posta
- [ ] Zakończenie: podpięcie eventu działa tak jak wcześniej na ekranie pauzy
- [ ] Zakończenie: mapa pokazuje **cały zapisany ślad** ze znacznikami startu i mety (a nie pustą mapę); przy braku śladu zamiast ramki jest komunikat
- [ ] Tryb ciemny i jasny: pre-start i zakończenie czytelne w obu; live jest ciemny w obu (celowo)

### Sesje treningu siłowego — kalendarz, ekran sesji, przerwy, zakończenie (zmergowane 2026-09-05, tag `pre-strength-sessions` = main sprzed merge)

Backend faza 4 (`/workout-sessions`, `/workout-session-sets`, `/workout-plans/{id}/sessions`,
`/exercises/{id}/history`). Ekrany: kalendarz planu (dni z treningiem lub notatką, dziś
podświetlone, Start / Wznów / Pomiń, badge completed/skipped ze statystykami), ekran sesji
(stoper od `started_at`, lista ćwiczeń z rozwiniętym bieżącym, wiersze serii z ciężarem i
powtórzeniami/sekundami, Start → Gotowe → cofnij, timer przerwy z sygnałem i wibracją,
automatyczne przejście do kolejnej serii i ćwiczenia, „+ seria", historia ćwiczenia),
zakończenie (RPE 1–10, notatka, widoczność → aktywność) z podsumowaniem i linkiem do
aktywności, pominięcie. Żądania serii idą przez kolejkę (jedno na raz), UI optymistyczne
z cofnięciem przy błędzie. Wznawianie: baner „Sesja w toku" na liście planów, w planie
i w kalendarzu (GET /workout-sessions/current). Ekran nie gaśnie (expo-keep-awake, moduł
z paczki `expo`, bez przebudowy klienta).

- [ ] Kalendarz: dziś podświetlone, dni z notatką bez treningu widoczne, „Start" tworzy sesję i otwiera ekran sesji
- [ ] 409 `in_progress_exists` proponuje wznowienie tej sesji; `already_logged` pokazuje komunikat
- [ ] Sesja: „Start" stempluje serię, „Gotowe" zapisuje ciężar i powtórzenia, pasek postępu i objętość rosną
- [ ] Przerwa: odliczanie od `rest_started_at`, sygnał + wibracja na końcu (także przy wyłączonym ekranie — powiadomienie), następna seria zaznacza się sama
- [ ] Ostatnia seria ćwiczenia → rozwija się następne ćwiczenie; „+ seria" dodaje wiersz z ostatnim ciężarem
- [ ] Szybkie klikanie kilku „Gotowe" pod rząd: żadne żądanie nie ginie, kolejność serii zachowana
- [ ] Błąd sieci przy „Gotowe": wiersz wraca do stanu sprzed, komunikat widoczny
- [ ] Restart aplikacji w trakcie: baner „Sesja w toku", wejście odtwarza stoper i przerwę z serwera
- [ ] Zakończenie z RPE i notatką: podsumowanie (czas, serie, objętość), link otwiera aktywność `strength-training` w feedzie
- [ ] Pominięcie sesji w toku i pominięcie zaplanowanego treningu bez startu: kalendarz pokazuje „pominięte"
- [ ] Historia ćwiczenia z ekranu sesji: ostatnie sesje i najlepszy ciężar, sugerowany ciężar w wierszu serii = ostatni zalogowany
- [ ] Ekran nie gaśnie podczas sesji; po wyjściu z sesji gaśnie normalnie

### Plany siłowe — mobile M1: przeglądanie, edycja, biblioteka, import XLSX (zmergowane 2026-09-05, tag `pre-strength-workouts` = main sprzed merge)

Mobilna strona backendowej funkcji „Strength Workout Plans" (`/workout-plans`,
`/workouts`, `/workout-exercises`, `/exercises`; API gotowe lokalnie). Wejście:
Profil → „Plany siłowe". Ekrany: lista planów (aktywny pierwszy; aktywuj / duplikuj /
usuń), szczegóły planu (tydzień Pn–Nd z treningami i notatkami dni, lista treningów,
kolejność góra/dół), formularz planu, formularz treningu (nazwa, etykieta dnia, dzień
tygodnia, focus, notatki), szczegóły treningu (lista ćwiczeń „4 × 6–10 · 120 s", link
YouTube, kolejność, usuwanie), formularz ćwiczenia w treningu (wybór z biblioteki albo
nowe po nazwie, serie, typ celu, zakres, przerwa, tempo, superset, obciążenie, notatki,
własny link), biblioteka ćwiczeń (szukaj, grupa mięśniowa, moje/globalne, dodaj/edytuj/
usuń z blokadą 409), import XLSX (podgląd: podsumowanie, ostrzeżenia, nowe/istniejące
ćwiczenia, zapis). Sesje treningowe (logowanie serii) czekają na backend.

- [ ] Profil → „Plany siłowe" otwiera listę; pusta lista pokazuje CTA „Nowy plan" i „Import XLSX"
- [ ] Import arkusza z Google Sheets (PLAN TRENINGOWY — …, DZIEŃ N, UKŁAD TYGODNIA): podgląd zgadza się z arkuszem, ostrzeżenia czytelne, zapis tworzy plan i otwiera jego szczegóły
- [ ] Aktywacja planu archiwizuje poprzedni aktywny (lista odświeża się, badge „Aktywny" przeskakuje)
- [ ] Dwa treningi na ten sam dzień tygodnia: 422 pokazane przy polu, nie jako crash
- [ ] Ćwiczenie z listy: tap → edycja, long-press → góra / dół / usuń; kolejność zapisuje się (reorder)
- [ ] Link YouTube z ćwiczenia otwiera się w przeglądarce/aplikacji YT
- [ ] Biblioteka: usunięcie ćwiczenia użytego w planie daje komunikat 409 z liczbą użyć, nie generyczny błąd
- [ ] Ćwiczenie globalne: bez przycisku edycji dla zwykłego użytkownika, widoczne w wyborze
- [ ] Duplikacja planu tworzy szkic z kopią treningów
- [ ] Dark mode: karty, badge statusu, pasek tygodnia czytelne

### Interwały (Faza 2) + panel pod kaflami sportów (zmergowane 2026-09-05, tag `pre-workout-intervals` = main sprzed merge)

Faza 2 z `.notes/KONFIGURATOR_TRENINGU_PLAN.md`: w arkuszu celu kafel „Interwały" jest
aktywny — presety (8 × 400 m / 200 m, 10 × 1 min / 1 min, 4 × 5 min / 90 s) i builder
(powtórzenia, praca, odpoczynek, rozgrzewka, schłodzenie; każdy krok czasem albo dystansem;
pasek planu i szacowany czas). Karta HUD w trakcie pokazuje odcinek, pozostały
czas/dystans, „Następnie", pasek odcinka i pasek planu z pozycją; „Pomiń" kończy odcinek.
Sygnały: odliczanie 3-2-1 (beepy, tylko foreground), „za 100 m: odpoczynek", ton + głos
na każdej granicy, fanfara + „Trening ukończony" na końcu. Zmiana planu interwałów w
trakcie startuje od teraz (cel prosty dalej liczy od startu). Tło: granice odcinków w
tasku GPS; granica czasowa zabezpieczona lokalnym powiadomieniem jak cel czasowy.

Osobno: siatka kafli sportów na Idle (stats i map) dostała półprzezroczysty panel pod
spodem — kafle nie leżą już luzem na mapie.

- [ ] Arkusz: preset zaznacza się z ptaszkiem, builder rozpina preset (presetId znika po edycji), „≈ 45 min" liczy się z presetu i z buildera
- [ ] Zapis: stopka „Zapisz cel · 8 × 400 m / 200 m", wiersz GOAL na Idle pokazuje ten sam opis
- [ ] Start (symulator DEV): rozgrzewka → beepy 3-2-1 → ton + „Praca 1 z 8: 400 metrów" → „za 100 metrów: odpoczynek" → ton niski + „Odpoczynek: 200 metrów" → … → fanfara + „Trening ukończony", aktywność liczy dalej
- [ ] Karta: kolor odcinka (praca = primary, odpoczynek = bursztyn, rozgrzewka/schłodzenie = niebieski), pozostały czas pulsuje w ostatnich 3 s, pasek planu przesuwa się
- [ ] „Pomiń" kończy bieżący odcinek natychmiast, bez odliczania; na odcinku „open" to jedyna droga dalej
- [ ] Ekran zablokowany: wiersz „PRACA 3/8 · 0:47"
- [ ] Tryb mapy: linia „PRACA 3/8 · 0:47 → 200 m odpoczynek"
- [ ] Android, ekran wyłączony, odcinek czasowy 30 s: granica słyszalna (task GPS w ruchu / powiadomienie w bezruchu); iOS: zapisać opóźnienie
- [ ] Pauza w środku odcinka → wznowienie liczy od miejsca pauzy; powiadomienie nie strzela w pauzie
- [ ] Zmiana planu w trakcie: nowy plan startuje od teraz, stare odcinki nie wracają
- [ ] Split km tuż przy granicy odcinka: słychać tylko granicę
- [ ] Tło pod kaflami sportów czytelne w light i dark, na mapie satelitarnej i outdoors

### Konfigurator treningu: cel czasu/dystansu + sygnały + kafle sportów (zmergowane 2026-09-05, tag `pre-workout-configurator` = main sprzed merge)

Faza 0 + 1 z `.notes/KONFIGURATOR_TRENINGU_PLAN.md`: model `WorkoutPlan`, czysty silnik
odcinków (`services/workout/engine.ts`, testy Jest), krótkie dźwięki (earcony) przez
`expo-av`, arkusz „Szybki cel" (czas albo dystans) na ekranie aktywności, karta postępu
w trakcie nagrywania, komunikat głosowy + sygnał + wibracja na połowie i na mecie celu.
Bez autostopu po celu (decyzja). Wszystko free. Interwały to osobna faza.

Tło: cel dystansowy oceniany w zadaniu GPS w tle (ten sam mechanizm co komunikaty
co kilometr); cel czasowy w tle zabezpieczony lokalnym powiadomieniem z dźwiękiem
zaplanowanym na moment mety (przeplanowanie przy pauzie/wznowieniu).

- [ ] Idle: ikona flagi w toolbarze (stats i map) otwiera arkusz; chip z celem pod siatką sportów; „×" czyści
- [ ] Arkusz: chipy presetów, stepper, wartość własna; mile dla użytkownika imperial
- [ ] Start z celem dystansowym (symulator DEV): karta postępu liczy, „połowa" i „cel osiągnięty" — głos + sygnał + wibracja, aktywność liczy dalej
- [ ] Start z celem czasowym: to samo z ekranem włączonym
- [ ] Cel czasowy, ekran wyłączony, Android: sygnał na mecie słyszalny (task GPS lub powiadomienie); iOS: to samo — zapisać faktyczne opóźnienie
- [ ] Muzyka ze Spotify: komunikat ścisza, muzyka wraca
- [ ] Split „kilometr N" tuż przy mecie celu: nie nakładają się (split pominięty w oknie 3 s)
- [ ] Pauza przed metą → wznowienie → cel liczy od miejsca pauzy; powiadomienie nie odpala w trakcie pauzy
- [ ] Restart apki w trakcie: karta wraca, komunikat „cel osiągnięty" nie powtarza się
- [ ] Ekran zablokowany: wiersz celu widoczny nad timerem
- [ ] PausedView: wiersz „Cel: 5 km — 3,2 km (64 %)"; po zapisie/odrzuceniu cel znika z Idle
- [ ] Głos AI (Plus/Pro) włączony: komunikaty celu grają natychmiast (głos systemowy), splity dalej głosem AI

Dołożone w trakcie (mockupy „Racefy v2" + arkusz kafli sportów):

- [ ] Idle: sekcja GOAL — segment „Bez celu | Dystans | Czas" bez celu, wiersz „5,0 km · Dotknij, aby zmienić" z celem; to samo w trybie mapy
- [ ] Arkusz „Ustaw cel": kafle typu (Interwały wyszarzone „Wkrótce"), stepper + presety (Półmaraton/Maraton), sygnały z podpisami, stopka „Zapisz cel · 5,0 km"; w trakcie: „Zmień cel" + „Usuń cel / Zastosuj"
- [ ] Karta HUD w trakcie: duża wartość „zostało", pasek, „Edytuj"; bez celu — przerywany wiersz „Ustaw cel w trakcie"
- [ ] Ilustrowane kafle sportów (3 w rzędzie) na Idle i w trybie mapy, miniatury w modalu wyboru sportu; dark i light; sport bez ilustracji dostaje kafel „R"
- [ ] Kafle na małym ekranie: siatka przewija się, przycisk START nie zasłania sekcji GOAL

### Doping z transmisji: odstęp karty, czytelność zaznaczenia, kolizja na mapie (2026-08-31)

Trzy rzeczy zgłoszone ze zrzutów ekranu.

1. Karta „Doping z transmisji" miała `marginHorizontal` bez `marginTop`, podczas
   gdy wszystkie pozostałe karty na ekranie aktywności używają `styles.section`
   z obydwoma — stąd inny odstęp od karty powyżej.
2. Zaznaczona wiadomość dostawała pełne tło w `colors.primaryLight`, a teksty
   drugoplanowe (godzina, „na 2.57 km · 19:21", „Widoczne tylko dla Ciebie")
   zostawały w `textMuted` — na zielonym bloku praktycznie nieczytelne. Teraz
   zaznaczenie to tint `primary` z alfą, zaokrąglony róg i akcentowa krawędź po
   lewej; kolory tekstu nie zmieniają się, więc kontrast zostaje.
3. Na mapie dymek wybranego dopingu (`left/right/bottom: 12` w `MapboxRouteMap`)
   lądował dokładnie na wskaźniku prywatności („Start/meta ukryte przed innymi",
   `bottom/left: spacing.md` w ekranie). Wskaźnik i kontrolki mapy siedziały
   zresztą w dwóch niezależnych absolutach na tej samej wysokości i przy dłuższej
   etykiecie potrafiły najechać na siebie. Teraz oba są w jednym pasie
   (`space-between`, etykieta kurczy się i skraca do jednej linii), pas jest
   mierzony, a jego wysokość idzie do mapy jako `calloutBottomInset` — dymek
   ustawia się nad nim. Pusty „pill" prywatności (ikona bez tekstu, dla
   oglądającego z dostępem do startu/mety) przestał się renderować.

- [ ] Tap w wiadomość na karcie: dymek na mapie **nad** paskiem, nic nie zasłania „Start/meta ukryte przed innymi" ani przycisków
- [ ] To samo po rozwinięciu mapy (500 px) i po zmianie orientacji
- [ ] Zaznaczona wiadomość na karcie: godzina, dystans i „Widoczne tylko dla Ciebie" czytelne w light i dark
- [ ] Odstęp karty „Doping z transmisji" taki sam jak między pozostałymi kartami
- [ ] Długa etykieta prywatności nie nachodzi na „Rozwiń mapę" (skraca się wielokropkiem)
- [ ] Cudza aktywność z widocznym startem/metą: pilla prywatności nie ma wcale, kontrolki mają całą szerokość

### Usunięty martwy profil + widget „trenują teraz" prowadzi do transmisji (2026-08-31)

`DynamicProfileScreen` (1846 linii) nie był importowany znikąd — redesign, który
nigdy nie został podpięty, ten sam wzorzec co usunięty wcześniej
`USE_DYNAMIC_HOME`. Poszedł, a z nim `ProfileScreenWrapper` (istniał tylko po to,
żeby przepchnąć propsy przez `as any` — teraz `AppNavigator` renderuje
`ProfileScreen` wprost, a rzutowanie na złożony typ nawigacji siedzi w samym
ekranie) i `DraftsTab`, który po zwinięciu profilu do jednej listy stracił
ostatniego użytkownika. Razem 2079 linii mniej.

Osobno: widget „X osób trenuje teraz" na Home prowadził do zakładki Feed, czyli
do listy **zakończonych** aktywności. Teraz otwiera ekran transmisji na żywo.

- [ ] Zakładka Profil otwiera się i działa jak przed usunięciem wrappera (zwłaszcza nawigacja do ekranów root stacka: Ustawienia, Edytuj profil, Powiadomienia)
- [ ] Zakładka Szkice nadal działa (publikacja, edycja, usuwanie) po usunięciu `DraftsTab`
- [ ] Tap w widget „trenują teraz" na Home otwiera listę transmisji
- [ ] Sprawdzić, czy licznik w widgecie zgadza się z tym, co widać na ekranie transmisji — patrz uwaga niżej

**Uwaga:** `active_users_count` w sekcji `live_activity` liczy osoby **trenujące**,
a ekran transmisji pokazuje tylko tych, którzy faktycznie **nadają**. Jeśli te
liczby rozjeżdżają się w praktyce (widget mówi 12, lista pokazuje 2), to temat na
rozmowę z backendem, a nie do naprawy po stronie mobile.

### Profil: edycja z karty i rozdzielone statystyki (2026-08-31)

Punkty E i F z analizy. Edycja profilu była dostępna wyłącznie przez koło zębate
→ Settings → Edytuj profil, a awatar i cover nie reagowały na dotyk — trzy kroki
do zmiany zdjęcia na ekranie, który jest o tym zdjęciu. Teraz w karcie profilu
jest przycisk „Edytuj profil" obok awatara, a sam awatar też prowadzi do
`EditProfile`. Cover celowo został nieklikalny: siedzi na nim absolutnie
pozycjonowane koło zębate i zagnieżdżony touchable potrafiłby przechwycić ten tap
na Androidzie.

Wiersz statystyk mieszał dwa światy w czterech kolumnach (aktywności, „Łącznie",
obserwujący, obserwowani), przy czym „Łącznie" nie mówiło łącznie czego. Teraz
trzy nazwane metryki treningowe (Aktywności / Dystans / Czas — wszystkie już były
w `UserStats`, żadnego nowego zapytania), pod nimi linia o bieżącej formie
(`this_month`, ukrywana przy zerze), a para społecznościowa w osobnym wierszu,
nadal klikalna, z badge'em oczekujących próśb.

Przy okazji: `es.json` nie miało w `profile.stats` nawet klucza `activities`,
więc pierwsze podejście do tłumaczeń w ogóle tam nie weszło. Sprawdzone
w runtime i18next dla wszystkich trzech języków, łącznie z polskimi liczebnikami.

- [ ] Przycisk „Edytuj profil" widoczny i wyrównany do dołu awatara (light i dark, długie nazwy użytkownika)
- [ ] Tap w awatar otwiera edycję; koło zębate na coverze **nadal** otwiera ustawienia
- [ ] Trzy metryki treningowe mieszczą się w jednym wierszu na wąskim ekranie (dłuższe wartości: „1234 km", „567h 12m")
- [ ] Linia „N aktywności w tym miesiącu" pokazuje się tylko przy N > 0 i ma poprawną odmianę po polsku
- [ ] Obserwujący/Obserwowani nadal otwierają modal, badge oczekujących próśb na miejscu
- [ ] Hiszpański UI: Distancia / Tiempo / „N actividades este mes"

### Profil: przyklejone zakładki, siatka skrótów, cache zakładek (2026-08-30)

Kolejne punkty z analizy profilu. Nagłówek listy miał ~900 px (cover, karta
profilu, siedem kart nawigacyjnych, pasek zakładek), więc zakładki startowały
poniżej pierwszego ekranu, a przełączenie którejkolwiek wymagało powrotu na górę.
`FlatList` zamieniony na `SectionList`: nagłówek to profil plus skróty, a pasek
zakładek jest przyklejonym nagłówkiem sekcji (`stickySectionHeadersEnabled`).
Treść zależna od zakładki (filtr sportów, cały blok statystyk) jedzie jako
pierwszy wiersz danych, żeby przewijała się pod paskiem zamiast być z nim
przypięta — w konsekwencji pusty stan przeniósł się z `ListEmptyComponent` do
stopki, bo zakładka z wierszem extras nigdy nie jest dla listy „pusta".
Sześć skrótów (poza treningiem, który niesie postęp) to teraz siatka 2 kolumny —
nowy wariant `layout="tile"` w `ProfileSectionCard`. Zakładki mają cache: dane
starsze niż 2 minuty ładują się od nowa, świeższe są reużywane, a pull-to-refresh
i zdarzenia mutacji omijają cache. Przy zmianie zakładki, gdy scroll był poniżej
nagłówka, lista przypina się do jego końca.

Do tego zgłoszony problem ze szkicami: nowy szkic (post AI po aktywności) powstaje
po stronie serwera i klient nie ma o tym żadnego sygnału, więc trzeba było ręcznie
pociągnąć palcem. Teraz otwarta zakładka Szkice przeładowuje się przy powrocie na
ekran, a licznik w badge'u służy za wykrywacz nieaktualności: gdy total różni się
od liczby wczytanych szkiców, cache tej zakładki jest kasowany.

- [ ] Pasek zakładek faktycznie przykleja się do góry przy przewijaniu (Android **i** iOS — `stickySectionHeadersEnabled` ma różne domyślne)
- [ ] Wiersze nie prześwitują przez pasek ani przez odstęp pod nim
- [ ] Siatka skrótów: dwie kolumny, teksty się nie ucinają, kafelek „Live" nadal pokazuje licznik
- [ ] Zakładka Statystyki i Aktywności: filtry i wykresy na miejscu, przewijają się pod paskiem
- [ ] Puste stany (brak postów / szkiców / aktywności / wydarzeń) nadal się pokazują — przeniosły się do stopki listy
- [ ] Przełączanie zakładek w obie strony w ciągu 2 minut nie pokazuje spinnera i nie gubi pozycji
- [ ] Zmiana zakładki przy przewinięciu w dół ląduje na początku treści, nie w pustce (`getScrollResponder().scrollTo` — w jest niedostępne, więc to działa tylko na urządzeniu)
- [ ] Nowy szkic AI po aktywności: wejście na profil pokazuje go bez ręcznego pull-to-refresh
- [ ] Pull-to-refresh nadal działa na każdej zakładce

### Profil: jedna lista i jednostki wg preferencji (2026-08-30)

Dwie rzeczy z analizy ekranu profilu. (1) Dystans w wierszu statystyk był liczony
`total_distance / 1000` z dosłownym „km" w JSX — ekran w ogóle nie importował
`useUnits`, więc konto imperialne widziało kilometry. (2) `ProfileScreen` trzymał
**dwie** listy naraz (`DraftsTab` zamontowany i schowany „żeby nie mrugało"), obie
z tym samym `ListHeaderComponent` — nagłówek renderował się dwa razy, a wraz z nim
`ProfileNavigationSections`, więc `getCurrentPrograms()` leciało 2× przy każdym
focusie, `/live/broadcasts` 2× przy wejściu, a szkice pobierały się przy każdej
wizycie na profilu, nawet gdy nikt nie otwierał tej zakładki. Teraz jest jedna
lista obsługująca też szkice (`useDrafts` ma `autoLoad: false`, więc ładują się
dopiero po wejściu w zakładkę), a nagłówek jest przekazywany jako element —
podwójny ref-hack wokół `stableProfileHeader` zniknął. Zmierzone: stary układ
renderował nagłówek 2×, forma elementowa nie remountuje go przy re-renderze
(mounts=1 przy 3 renderach), więc awatar nie ma prawa mrugać.

- [ ] Konto imperialne: w wierszu statystyk profilu są mile, nie kilometry
- [ ] Zakładka Szkice: lista się ładuje po wejściu, publikacja przenosi do Postów, usuwanie zdejmuje badge
- [ ] Przełączanie zakładek tam i z powrotem — awatar i cover nie mrugają
- [ ] Pull-to-refresh działa na każdej zakładce, w tym na Szkicach
- [ ] Pusty stan Szkiców wygląda jak pozostałe zakładki (nie jest już centrowany w pionie — to zmiana)
- [ ] Doładowywanie kolejnych stron szkiców przy scrollu

### Rozkład wysiłku na ekranie aktywności (2026-08-28)

Nowa karta `EffortBreakdownCard` (SVG, bez biblioteki wykresów) pod statystykami,
nad wykresami wydajności: krzywa znormalizowanego wysiłku, pasma faz, linia
odniesienia 1.0, metryki pacingu. Do tego badge werdyktu na `ActivityCard`
z `analysis_summary`. Endpoint `/activities/{id}/analysis` rozgałęzia się po
statusie HTTP, więc `ApiBase` dostał `requestWithStatus()` — `request()` robił
`response.json()` bezwarunkowo i wykrzaczał się na pustym body 204.
tsc 0 · eslint 0 błędów · jest 266/266 (34 nowe testy, w tym render karty).

- [ ] Aktywność z programem/GPS ≥ 8 min i ≥ 1 km: karta się pokazuje, krzywa i pasma faz czytelne w light i dark
- [ ] Aktywność < 8 min / < 1 km / bieżnia: karty **nie ma** (204) — i nie leci pętla requestów
- [ ] Świeżo zakończona aktywność: widać stan „przeliczanie", po wyjściu i powrocie na ekran karta sama się dolicza (202 → 200)
- [ ] Cudza publiczna aktywność: identyczna karta co u właściciela; cudza prywatna: brak karty (404)
- [ ] Aktywność z pauzą: krzywa ma przerwę, nie prostą przez wykres
- [ ] Konto z jednostkami imperialnymi: oś dystansu w milach
- [ ] Po dogrywce tętna z Health Connect / Apple Health pojawia się metryka dryfu tętna (cache analizy jest invalidowany)
- [ ] Badge werdyktu na kartach w feedzie i liście aktywności — i **brak** badge'a przy `quality: low`

### Brakujące sekcje ekranu Home (2026-08-28)

`/home/config` zwracał dla konta z aktywnym programem 5 sekcji, a ekran rysował
1 — reszta ginęła bez śladu. Trzy przyczyny: (1) `SectionRenderer` nie miał
`case` dla `weekly_training_progress`, `training_goal_progress`
i `program_phase_intro` (leciały w `default:` → `logger.warn` + `null`),
(2) `friend_activity` przychodzi z API jako sama treść AI, bez tablicy
`friend_activities`, a komponent bez listy zwracał `null`, (3) `weather_insight`
trzyma dane w `meta`, a komponent czytał nieistniejące `section.weather` —
stąd brak temperatury, zawsze domyślna ikona i neutralny kolor tła.
Dorobione trzy komponenty sekcji, fallback tekstowy dla `friend_activity`,
`getSectionWeather()` czytający `meta` z fallbackiem na stare `weather`,
deterministyczna mapa `condition` → ikona (OpenWeather `main` — `Drizzle` nie
zawiera „rain") i podpięcie `section.action` do `executeCtaActionFromTab`, więc
CTA sekcji trafia w `TrainingWeekDetail`/`GoalDetail` z właściwym id.
Przy okazji usunięty martwy flag `USE_DYNAMIC_HOME` (+ `src/config/features.ts`,
którego komentarz opisywał nieistniejący `HomeScreenWrapper`).
tsc 0 · eslint 0 błędów · jest 227/227 (8 nowych, na prawdziwym payloadzie ze stage).

- [ ] Konto z aktywnym programem treningowym: na Home widać kartę „Ten tydzień" z paskiem postępu i streakiem oraz kartę celu z paskiem i statusem tempa
- [ ] Karta pogody pokazuje temperaturę i „odczuwalną", ikona zgadza się z pogodą, tło zielone/pomarańczowe tylko gdy API poda `is_good_for_outdoor`
- [ ] Tap w „Przejrzyj plan" otwiera właściwy tydzień treningowy, tap w cel — właściwy cel
- [ ] Sekcja o znajomym („X trenuje teraz") jest widoczna mimo braku listy aktywności i klika się w całości
- [ ] Program w pauzie: sprawdzić, co przychodzi jako `resume_training` — sekcji o tym typie **nadal nie ma** (jest tylko akcja CTA), więc jeśli backend ją wysyła, wciąż zniknie
- [ ] Liczby w `training_goal_progress` przy jednostkach imperialnych (konto z `units: imperial`)

### Komendy głosowe skrętów na ekranie aktywności (zmergowana 2026-08-27, `6ecddb9`)

Announcer TTS (`useNavigationAnnouncer`) i overlay z następnym skrętem istniały od
route-planningu, ale wybrana trasa-cień zawsze trafiała do nawigacji z pustą listą
skrętów (`baseTurnInstructions: []`, `useMyPlannedRoutes` gubił `turn_instructions`,
ślady GPS z `/activities/nearby` w ogóle ich nie mają). Nowy `useRouteTurnInstructions`:
skręty routera dla tras z plannera/eventu (dociąga `/routes/{id}`, gdy lista je
pominęła), a dla surowych śladów GPS wylicza je z geometrii (`utils/turnDetection`:
Douglas-Peucker + zmiany azymutu ≥45°, klastrowanie łuków w oknie 30 m — bez nazw
ulic, tylko „skręć w lewo/prawo/ostro/zawróć"). Do tego brakujące klucze i18n
(`navigation.in`, `backOnRoute`) i odmiana jednostek w mowie („za 200 metrów",
„za 1,5 kilometra"). Przy okazji (`bce0f8b`): tożsamość trasy-cienia to teraz
`routeKey` = `source:id` (`utils/routeKey.ts`) — id aktywności z `/activities/nearby`
i id tras z `/routes` pochodzą z różnych tabel, więc dedup, klucze list,
podświetlenie i cache dojścia mogły pomylić trasę z aktywnością o tym samym
numerze. 20 plików. tsc 0 · eslint 0 błędów · jest 219/219 (19 nowych testów).

- [ ] Trasa z plannera (moje trasy): wybrać na ekranie start/stop, ruszyć — 200 m przed skrętem słychać „Za 200 metrów, skręć w lewo w …" (treść z Mapbox) + wibracja; overlay pokazuje strzałkę i dystans
- [ ] Trasa „w pobliżu" (ślad GPS): to samo, ale komunikat bez nazwy ulicy; sprawdzić, czy na prostej z szumem GPS **nie** ma fałszywych skrętów i czy na zakrętach ulicznych są (progi w `utils/turnDetection.ts` DEFAULTS — jeśli za dużo/za mało, kręcić `minAngleDeg` / `simplifyToleranceM`)
- [ ] Trasa eventu (preselekcja z detalu eventu): skręty routera z `event.route.turn_instructions`
- [ ] Język: przy polskim UI TTS mówi po polsku; jeśli treść z Mapbox („Turn left onto …") jest po angielsku → to strona API (patrz `.notes/prompt-backend-turn-instructions.md`)
- [ ] Ekran zgaszony / apka w tle (Android z foreground service, iOS): komunikaty nadal się odzywają — announcer żyje w React effect, więc wymaga działającego JS w tle
- [ ] Muzyka z innej apki ścisza się na komunikat i wraca (`speakDucked`)
- [ ] Odcinek dojścia (start >30 m od trasy): skręty z `/routes/preview` + skręty trasy w poprawnej kolejności i z poprawnym dystansem (offset)
- [ ] „Poza trasą" / „Powrót na trasę" — raz na wejście/wyjście, nie przy każdym odczycie
- [ ] Panel tras: moja trasa z plannera i aktywność z okolicy o tym samym `id` pokazują się obie; wybór jednej nie podświetla drugiej (ani na mapie, ani w liście/modalu)

### Avatar zawodnika na mapie widza (zmergowana 2026-08-27, `a6f76f5`)

Widz widzi na mapie avatar zawodnika zamiast zielonej kropki: `MapboxLiveMap`
dostał opcjonalny prop `athlete` → `MarkerView` z `<Avatar>` w pierścieniu koloru
sygnału GPS. Ekran nagrywania nic nie przekazuje — tam kropka zostaje.
2 pliki. tsc 0 · eslint 0 błędów. **Pierwsze użycie `MarkerView` w repo** —
to warstwa natywna, jest/tsc nic o niej nie mówią.

- [ ] Android + iOS: avatar pojawia się na pozycji zawodnika i **porusza się** z nią (MarkerView aktualizuje `coordinate` bez remountu)
- [ ] Zawodnik bez avatara → inicjał, nie pusty krążek
- [ ] Pierścień sygnału (CircleLayer) nadal widoczny pod avatarem
- [ ] Wydajność przy 3 s ticku pollingu — MarkerView na Androidzie bywa cięższy od warstwy; obserwować klatki na słabszym telefonie
- [ ] Ekran nagrywania: bez zmian (kropka)

### Trasa dla widza dołączającego w trakcie (zmergowana 2026-08-27, `6c84476`)

Widz dołączający do trwającej transmisji dostaje przebytą trasę zamiast pustej
mapy: `useLiveBroadcastFeed` zasiewa `trail` z `snapshot.track`
(`GET /live/{id}?include=track`), dalej dokłada punkty na żywo jak dotąd.
8 plików, 5 nowych testów. tsc 0 · eslint 0 błędów · jest 193/193.

- [x] **API gotowe lokalnie** (2026-08-26) — `?include=track` + `LiveActivityService::visibleTrack()` w `racefy_api.io`, **jeszcze niezacommitowane**. Kontrakt zgodny z mobilką co do znaku: `MultiLineString`, `point_count`, `simplified`, `null` bez fixa, `[]` gdy wszystko ukryte
- [x] Testy API `LiveTrackBackfillTest` — 10/10, w tym rozspojenie na strefie, cap segmentu, brak `track` bez `include`
- [x] Smoke e2e na lokalnym API (port **8080**): 12 punktów → `include=track` zwraca trasę, tick bez `include` jej nie niesie; strefa prywatności na środku trasy → **2 segmenty**. Dane testowe posprzątane (strefa usunięta, aktywność porzucona)
- [x] API zacommitowane i wypchnięte na `main` (`a5636e58`, 2026-08-27); docs zsynchronizowane (`racefy-api-docs` `e57f4fd`)
- [ ] **Deploy API na dev** — do tego czasu obie funkcje na dev są bezczynne (pola opcjonalne, brak = stare zachowanie). Zmergowane na `main` **przed** weryfikacją na urządzeniu, świadomie (2026-08-27) — checklisty zostają otwarte
- [ ] Po deployu: wejść w podgląd transmisji zawodnika, który ma już przebiegnięte kilka km — trasa ma być widoczna od razu
- [ ] Zawodnik z aktywną strefą prywatności na trasie — sprawdzić, że linia jest **rozspojona**, a nie poprowadzona skrótem przez strefę
- [ ] Sprawdzić w logach/sieci, że `include=track` leci **raz**, a nie co tick pollingu
- [ ] Transport `reverb` (jeśli włączony serwerowo) — ten sam scenariusz co wyżej

### Pinezki dopingów na trasie (zmergowana 2026-08-27, `3aafad8`)

Pinezki dopingów na trasie zakończonej aktywności: karta „Doping z transmisji"
pokazuje „na 1,73 km · 8:47", wiersz z pozycją fokusuje pinezkę na mapie
(`MapboxRouteMap.cheerPins`), przełącznik „Doping" obok „km". Wymaga pól
`live_distance` / `live_duration` / `live_position` z API (`main` `a5636e58`) —
starsze wiadomości mają `null` i zostają bez pinezki, to zamierzone.
11 plików, 1 nowy test. Po obu merge'ach na `main`: tsc 0 · eslint 0 błędów · jest 200/200. `docs/api` → `e57f4fd`.

- [ ] Własna zakończona aktywność z transmisją na **lokalnym API** (`live:simulate` + `live:cheer` po migracji `add_live_position_to_comments`) → pinezki na mapie, dotknięcie wiersza przewija do mapy i podświetla pinezkę, dymek z treścią, ✕ zamyka
- [ ] Przełącznik „Doping" chowa pinezki i czyści zaznaczenie; nie pokazuje się, gdy żadna wiadomość nie ma pozycji
- [ ] Wiadomości sprzed migracji (bez `live_distance`) — wiersz bez etykiety dystansu i niedotykalny, brak błędu
- [ ] Zawodnik ze strefą prywatności: jako właściciel widzi pinezkę w strefie (API nie filtruje dla właściciela)
- [ ] Mapa w trybie fallback (obraz/SVG bez tokenu Mapbox) — pinezek brak, karta dalej działa
- [ ] Rozmiary dymka na 375pt @ fontScale 1.3 — `numberOfLines={3}` ma wystarczyć

### Responsywność (zmergowana 2026-08-26, `6ddc070`)

Clamp `ms()`, cap `fontScale` na tokenach, `minHeight`, tab bar z kontekstu,
klawiatura, `aspectRatio`/`flexBasis`, 4 usunięte martwe komponenty, `knip.json`.
Plan i uzasadnienia: `.notes/RESPONSYWNOSC_PLAN.md`. Weszła na `main` **przed**
weryfikacją na urządzeniu — checklista zostaje otwarta.

- [ ] iPhone SE2 375×667, locale **pl**, fontScale **1.3** — worst case: krótki ekran + długie stringi
- [ ] Pixel 7 412×915, fontScale **2.0** (a11y max) — obcinanie w kontenerach o stałej wysokości
- [ ] Pixel 7, fontScale 1.0 — padding pod tab barem (`useTabBarPadding`)
- [ ] **Kryterium akceptacji:** przejście Home / Feed / Events / Profile / Recording na 375pt @ fontScale 1.0 **nie pokazuje żadnej różnicy wizualnej** względem stanu sprzed `6ddc070` (czyli `b548374`). Jeśli pokazuje → clamp albo cap źle skalibrowany.
- [ ] `MediaGallery` — media w komentarzach niższe o 39–71px, wymaga akceptacji wzrokowej
- [ ] `minWidth` w siatkach na 320pt
- [ ] Hitbox FAB-a w tab barze na 320pt (`marginTop: -22`, glow 72×72 przy `width/height: 56`)
- [ ] Pixel Fold: złożony → rozłożony **bez restartu** (clamp + zamrożone `Dimensions`) — opcjonalne, wystarczy raz przed release
- [ ] Android split-screen 50/50 — opcjonalne

Priorytet: wiersze 1 i 2 (mały ekran + duża czcionka) — to realny profil użytkownika
Racefy, nie przypadek brzegowy. Zacząć od `ActivityRecordingScreen`, bo tam
użytkownik patrzy w ekran w biegu.

### Wiadomości z transmisji po biegu (zmergowane 2026-08-26, `cb15f08`)

Karta „Doping z transmisji" na szczegółach aktywności. Zmiana wyłącznie mobilna —
API obsługiwało to od początku (`GET /live/{id}/messages` autoryzuje właściciela
niezależnie od `is_live`).

- [x] Potwierdzone na lokalnym API: właściciel dostaje 200 z wiadomościami (także prywatnymi) **po** `finish`, postronny 404
- [ ] Odpalić na urządzeniu: własna zakończona aktywność z transmisją → karta z wiadomościami, prywatne z kłódką
- [ ] Zwykła aktywność bez transmisji → **żadnego** zapytania do `/live/*` (bramka na `live_started_at`) i brak karty
- [ ] Cudza aktywność → brak karty
- [ ] Transmisja z >50 wiadomościami → licznik i lista pokazują wszystkie (paginacja po `after`)

### Redesign eventów (zmergowany)
- [ ] Przejście wizualne: EventDetail single-scroll, EventLive, EventResults, Commentary, lista z FeaturedEventCard
- [ ] „You" highlight w komentarzu — **zablokowane po stronie backendu** (commentary nie niesie `user_id`)
- [ ] Opcjonalnie: martwe style `overview*` w `EventsScreen`

### Niezawodność trackingu GPS (5 faz, zmergowane)
Wymaga **nowego dev/release buildu** — doszły moduły natywne (expo-sqlite,
expo-crypto, expo-battery, expo-intent-launcher).
- [ ] Bench Doze/kill przez adb (Samsung, Xiaomi)
- [ ] Test polowy vs zegarek GPS (dystans + końcówka trasy)
- [ ] Audio coach w tle na realnym buildzie iOS
- [ ] Deklaracja `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` w Play Console
- [ ] Aktualizacja `API_SPEC.md` o `seq` / `client_activity_id` / `segment_break` (uwaga: `docs/api` to **submoduł**, trzeba go zainicjalizować)

### Route planning (fazy 1–5, zmergowane)
- [ ] Potwierdzić, że migracje `2026_04_04_100001_create_planned_routes_table` i `..._100002_add_route_id_to_events_table` zostały odpalone na docelowej bazie
- [ ] Faza 6 (web planner, Mapbox GL JS) — niezaczęta

---

## Blokery release'u spoza kodu

Pełna lista: `RacefyApp/docs/RELEASE_CHECKLIST.md`. Tu tylko to, co realnie stoi:

- [ ] FAZA 3 RevenueCat — nietknięta (potwierdzone: brak `REVENUECAT_APPLE_API_KEY` w EAS production)
- [ ] `eas.json` — we wszystkich profilach (też production) siedzi `GOOGLE_WEB_CLIENT_ID=663721589252-…`, a checklista jako prod podaje `681971140441-voaupb4n3mgj9dhchunviklvsb2m8gha`. Wygląda na klucz ze starego/stage projektu w produkcji — **sprawdzić przed buildem**
- [ ] Hardcoded `REVENUECAT_TEST_KEY` w `src/services/revenuecat.ts:39`
- [ ] Debug keystore do release builds Androida

---

## Branche do decyzji (martwe, nie w `main`)

Wszystkie z lutego 2026, nigdy nie zmergowane. Dokończyć albo skasować —
im dłużej wiszą, tym droższy rebase.

| Branch | Ostatni commit | |
|---|---|---|
| `extra-start-screan` | 2026-02-04 | `permission fix` |
| `new-home` | 2026-02-04 | `profiel update` |
| `refactor-feed-card` | 2026-02-03 | `changes for feed screan` |
| `fix-video-player` | 2026-02-02 | `some refactor` |

Zmergowane i bezpieczne do skasowania lokalnie: `feature/voice-turn-instructions`, `audyt`, `feature/route-planning`,
`feat/tracking-db`, `refactor`, `refactor-trenings`, `release/1.13`.

---

## Historia mergów do `main`

| Data | Branch | Co weszło |
|---|---|---|
| 2026-12-28 | `feat/new-logo` | Nowy znak Racefy: ikony iOS i Android, splash, ikona powiadomień, zapasowe logo |
| 2026-12-23 | `fix/android-link-paths` | App Links na Androidzie tylko dla obsługiwanych ścieżek |
| 2026-12-23 | `feat/race-screen` | Ekran zawodów po tapnięciu w powiadomienie |
| 2026-12-23 | `feat/event-invitation-screen` | Ekran zaproszenia na wydarzenie niepubliczne |
| 2026-12-23 | `fix/notification-tap-routes` | Tapnięcie w powiadomienie prowadzi na ekran |
| 2026-12-23 | `feat/route-map-placeholder` | Placeholder „Mapa się generuje…” zanim API narysuje trasę (feed, karta posta, profil, tablica drużyny, szczegóły); sprawdzone na telefonie przed mergem |
| 2026-11-01 | `feature/public-event-notifications` | Ustawienia → Powiadomienia: przełącznik „Nowe publiczne wydarzenia” (`public_event`, e-mail + push), widoczny tylko gdy API go zwraca |
| 2026-11-01 | `chore/appstore-scripts-deps` | `package.json` + lockfile w katalogu głównym dla `scripts/*.mjs` (node-app-store-connect-api 5.0.6, jose 4.15.9), skróty `npm run appstore:*` |
| 2026-11-01 | `chore/remove-stale-files` | Usunięte nieaktualne pliki: `REACT_NATIVE_API_SPEC.md`, `MOBILE_APP_DEVELOPMENT.md`, `RacefyApp/maps/img.png`, `debug-push-notifications.sh`, pusty `package-lock.json` w katalogu głównym |
| 2026-11-01 | `chore/unused-cleanup` | Porządki (tag `pre-unused-cleanup`): 64 nieużywane style, 13 kluczy i18n, 3 ikony, `getBaseUrl()`; knip sprawdza typy (118 typów bez `export`, 7 usuniętych) |
| 2026-11-01 | `feature/badge-seen` | Odznaka przestaje być „nowa” po otwarciu (BadgeSheet → `POST /user/badges/{id}/viewed`, API v1.3.18), flaga gaśnie od razu na wszystkich ekranach |
| 2026-10-25 | `event-ai-cover` | Okładki AI eventu (formularz + ekran wydarzenia), biblioteka własnych okładek z innych eventów, okładka i galeria jako osobne karty |
| 2026-10-25 | `event-series` | Wydarzenia cykliczne: sekcja „Powtarzanie” przy tworzeniu, karta serii z pauzą / wznowieniem / zakończeniem w edycji |
| 2026-10-25 | `event-location` | Lokalizacja eventu: wyszukiwarka Mapbox, mapa pełnoekranowa, start trasy; dystans i przewyższenie z trasy |
| 2026-10-25 | `audyt-etap6` | `types/api/` wg domen, `GuidedWorkout`, `catch (e: unknown)` + `utils/errors.ts`, `withQuery()`, payload formularza eventu z testami, daty w języku aplikacji, formularz bez „Anuluj” |
| 2026-10-19 | `audyt-etap5` | Paleta sportów v2, memo feedu, polling tylko na pierwszym planie, 2 wyścigi w `usePaginatedFetch` (+trasy, drużyny), logger, `expo-image` w kartach, splash wg gotowości, i18n ~25 tekstów |
| 2026-10-19 | `audyt-etap4` | Wspólne komponenty: `DatePickerSheet` datetime (+3 migracje, 2 błędy iOS), `SheetModal` (7 arkuszy), `ErrorState`, `FilterChip`, `pickImages()`, mapy kolorów, formatery; tempo widza live w jednostkach |
| 2026-10-19 | `audyt-etap3` | Wydajność nagrywania: status context (koniec re-renderu tab bara/Home co sekundę), timery, stabilna pozycja GPS + memo mapy, trasa w dwóch źródłach, wyścigi watchera GPS i syncu w tle, `RecordingToast`, `describeSaveOutcome` |
| 2026-10-19 | `audyt-etap2` | Rozmiar: filmy 25 → 4,5 MB, `date-fns` −1 MB JS, R8 + shrinkResources + ABI (APK 228 → 109 MB), heap Gradle 4 GB, keep `RNHeadlessAppLoader` |
| 2026-10-19 | `audyt-etap1` | Sprzątanie: -7 paczek (m.in. `react-native-maps`, `@expo/cli`), expo 54.0.37, `expo-asset` jawnie, ~4,5 tys. linii martwego kodu, ESLint 263 → 104 z zapadką, CI w GitHub Actions, fail-fast testów SQLite |
| 2026-10-19 | `audyt-etap0` | Klient API (nie-JSON, unhandled rejection, timeout 60 s), mile w 11 miejscach, `DatePickerSheet` (iOS), `useMemo` w Auth/AppConfig, `console` → logger |
| 2026-09-22 | `feat/staging-app-variant` | Osobna aplikacja stage `com.racefy.app.staging` („Racefy Beta", `racefy-staging://`, linki `app.dev.racefy.io`, pliki Firebase `*-staging`) obok produkcyjnej; prefiksy deep linków z configu wariantu; `API_PRODUCTION_URL` / `API_STAGING_URL` przypięte w profilach `eas.json` |
| 2026-09-20 | `offline-start-faza-4` | Start aktywności bez internetu: UUID nagrania przed zapytaniem serwera, „tymczasowa" aktywność (ujemne id), tworzenie na serwerze w trakcie nagrywania albo jako krok 0 wysyłki, `trackingDb` v4, odzyskiwanie nagrania po killu bez sieci, „Odrzuć" i nagrywanie w tle bez id serwera. Backend: idempotentny start po `client_activity_id` |
| 2026-09-20 | `offline-finish-faza-3` | Wysyłka aktywności zapisanych offline przy zamkniętej aplikacji: `expo-background-task`, `finishSyncBackgroundTask` (rejestracja tylko przy niepustym outboxie), headless `backgroundApiClient`, przycisk w Dev Tools, `docs/OFFLINE_ACTIVITY_SYNC.md`. **Wymaga builda natywnego** |
| 2026-09-20 | `offline-finish-faza-0` + `offline-finish-faza-1` | Pauza/wznowienie/Stop i zapis aktywności bez internetu: księga pauz (`activityLifecycleLedger`), outbox w SQLite (`pending_finishes`), `finishSync` z automatyczną wysyłką (powrót sieci, logowanie, foreground), UI kolejki; `ended_at` = moment Stop. Backend: `at` w pause/resume, `total_paused_duration`, idempotentny finish |
| 2026-09-20 | `event-prestart` | Pasek eventu na pre-starcie (event narzuca dyscyplinę, blokada raila), znacznik eventu na ekranie live + dialog odmowy, wiersz eventu na zakończeniu, „Startuj aktywność" na ekranie eventu; `EventBar`, `EventPinDialog`, tokeny `colors.event*` |
| 2026-08-27 | `feature/voice-turn-instructions` | Głosowe „za 200 metrów, skręć w lewo” dla trasy-cienia (skręty routera z plannera/eventu, heurystyka z geometrii dla śladów GPS), odmiana jednostek w mowie, `routeKey` zamiast gołego `id` |
| 2026-08-27 | `feature/live-athlete-avatar` | Avatar zawodnika (MarkerView) zamiast kropki na mapie widza |
| 2026-08-27 | `feature/live-cheer-pins` | Pinezki dopingów na trasie zakończonej aktywności + „na X km · m:ss” w karcie; `docs/api` → `e57f4fd` |
| 2026-08-27 | `feature/live-trail-backfill` | Widz dołączający w trakcie dostaje przebytą trasę (`GET /live/{id}?include=track`, MultiLineString, luki po strefach) |
| 2026-08-26 | `feature/live-messages-archive` | Podgląd wiadomości od widzów po zakończeniu aktywności (karta na szczegółach) |
| 2026-08-26 | `responsywnosc` | Clamp skali, cap fontScale, minHeight, tab bar, klawiatura, aspectRatio/flexBasis, sprzątanie martwego kodu |
| 2026-07-09 | `feat/tracking-db` → `develop` → `main` | SQLite point log, idempotentny uploader, gap-bridging, battery UX, audio coach w tle |
| 2026-06 | `audyt` | ESLint/Prettier, testy (jest+RNTL), `useFetch`/`usePaginatedFetch`, dekompozycja `useLiveActivity` |
| 2026-04 | `feature/route-planning` | Fazy 1–5: API routes, biblioteka, planner, trasy eventów, nawigacja live (Pro) |
