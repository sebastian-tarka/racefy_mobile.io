# App Store — „App Privacy” (deklaracja zbieranych danych)

Stan deklaracji w App Store Connect (App Privacy), wypełnionej 2026-12-13 dla wersji 1.36.0 (14 typów danych; dopisane tego samego dnia po sprawdzeniu telemetrii Mapbox).
Privacy Policy URL: `https://racefy.io/legal?doc=privacy`.

**Przy każdej zmianie w aplikacji lub w SDK sprawdź tę tabelę.** Jeśli zmiana dodaje nowy rodzaj danych,
nowy cel ich użycia, nowe SDK (analityka, reklamy, crash reporting) albo śledzenie — zaktualizuj
deklarację w App Store Connect (App Privacy → Edit), ponownie ją **Publish**, a ten plik w tym samym commicie.
Nieprawdziwa deklaracja to powód odrzucenia lub usunięcia aplikacji (guideline 5.1.1 / 5.1.2).

## Zadeklarowane: bez trackingu; dane własne „App Functionality”, powiązane z tożsamością (wyjątki niżej)

| Kategoria Apple | Typ danych | Skąd w aplikacji |
|---|---|---|
| Contact Info | Name | rejestracja, profil, Sign in with Apple (imię tylko przy pierwszym logowaniu) |
| Contact Info | Email Address | rejestracja, logowanie Google/Apple (także adres relay Apple) |
| Health & Fitness | Health | tętno z Apple Health / Health Connect (`react-native-health`, `react-native-health-connect`, tylko odczyt) |
| Health & Fitness | Fitness | aktywności, dystans, tempo, przewyższenia, plany treningowe |
| Location | Precise Location | GPS nagrywanych aktywności (`expo-location`, także w tle); cele: App Functionality + Analytics (telemetria Mapbox) |
| User Content | Emails or Text Messages | wiadomości w czacie (konwersacje) |
| User Content | Photos or Videos | zdjęcia/filmy do aktywności i postów (`expo-image-picker`) |
| User Content | Audio Data | głosowe doping dla zawodników na żywo, dźwięk filmów (mikrofon) |
| User Content | Other User Content | posty, komentarze, zawartość profilu |
| Identifiers | User ID | ID konta |
| Identifiers | Device ID | token push (`expo-notifications`), ID urządzenia (IDFV w telemetrii Mapbox); cele: App Functionality + Analytics |
| Purchases | Purchase History | subskrypcje Plus/Pro przez RevenueCat (`react-native-purchases`) |
| Usage Data | Product Interaction | telemetria Mapbox Maps SDK (włączona domyślnie); cele: App Functionality + Analytics; **niepowiązane z tożsamością**, bez trackingu |
| Diagnostics | Other Diagnostic Data | telemetria Mapbox Maps SDK; cel: Analytics; **niepowiązane z tożsamością**, bez trackingu |

**Mapbox:** `@rnmapbox/maps` nie wywołuje `setTelemetryEnabled`, więc telemetria SDK działa. Mapbox ([FAQ do etykiet prywatności, 2023](https://assets.website-files.com/6050a76fa6a633d5d54ae714/65fbdcb6651fb9d4a83bd78b_Mapbox%20FAQ_iOS%20&%20Android%20App%20Store%20Privacy%20(Sept,%202023).pdf)) podaje: lokalizacja (gdy aplikacja ma zgodę), App Interactions, Diagnostics, Device/other IDs; nie udostępnia ich dalej. Nie wyłączamy telemetrii (warunki Mapbox wymagają opt-outu przez kontrolkę atrybucji na mapie).

**Nie zbieramy / nie deklarujemy:** crash reportingu własnego (brak SDK Sentry/Crashlytics), Advertising Data,
Contacts, Browsing/Search History, Financial Info, Coarse Location (tylko dokładna), Sensitive Info.
**Tracking: brak** (brak SDK reklamowych, IDFA, cross-app trackingu) — dlatego nie ma ATT prompta
i nie wolno dodać `NSUserTrackingUsageDescription` bez zmiany deklaracji.

## Kiedy zaktualizować deklarację (checklista dla zmian w kodzie)

- Dodajesz SDK analityczne / crash reporting (Sentry, Firebase, Amplitude…) → dodaj Diagnostics i/lub Analytics,
  sprawdź, czy dane są powiązane z użytkownikiem.
- Dodajesz reklamy, attribution (AppsFlyer, Adjust, Facebook SDK) lub IDFA → Tracking = Yes, ATT prompt,
  Advertising Data, Device ID w celu Third-Party Advertising.
- Zaczynamy używać Kontaktów, kalendarza, Apple Health w trybie zapisu, lokalizacji przybliżonej albo
  danych finansowych → nowy typ danych.
- Nowy cel użycia istniejących danych (np. personalizacja, analityka produktowa, marketing) → dodaj cel.
- Zmiana dostawcy płatności lub logowania (np. Stripe, Facebook login) → sprawdź Purchases / Identifiers.
- Zmiana treści Privacy Policy na racefy.io → zachowaj spójność z tą deklaracją.
- Nowe uprawnienia w `app.config.ts` (`NS…UsageDescription`) → każde wymaga odpowiedzi tutaj.

Powiązane: `docs/features/legal/*` w repo API (polityka prywatności), `app.config.ts` (uprawnienia iOS).

## Age Rating (App Store Connect → App Information → Age Ratings), 2026-12-13

Wynik: **13+** (Brazylia 16+, Korea 19+). Odpowiedzi: Parental Controls No, Age Assurance No, Unrestricted Web Access No,
**User-Generated Content Yes**, **Social Media Yes** (nie wyłączone dla <13: regulamin wymaga 16 lat, ale kod tego nie wymusza),
**Messaging and Chat Yes**, **Shared Location Yes** (live tracking/kibicowanie), Advertising No; Mature Themes, Medical or Wellness,
Sexuality, Violence, Chance-Based = None/No; bez nadpisania wieku.
Zmień odpowiedzi, gdy: dodamy reklamy, treści dla dorosłych, loot boxy/zakłady, wymuszenie wieku (Declared Age Range API) albo
zaczniemy dawać porady medyczne/dietetyczne (Medical or Wellness).
