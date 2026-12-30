---
name: store-release
description: Use when releasing a new Racefy version to the App Store or Google Play, answering an App Review rejection, redesigning the app before an update, or changing anything to do with subscriptions or the Apple Developer account
---

# Wydanie Racefy do sklepów

Wersjonowanie, profile EAS i sekrety są w `CLAUDE.md`. Tu jest to, o czym łatwo zapomnieć.
Konfiguracja jednorazowa: `RacefyApp/docs/RELEASE_CHECKLIST.md`.

## Nowa wersja (iOS)

1. `cd RacefyApp && npm run release:patch|minor|major`, potem `git push --follow-tags`.
2. Jeśli zmienia się API: wdróż je najpierw. Musi obsługiwać też starsze wersje aplikacji.
3. `eas build --platform ios --profile production`, `eas submit --platform ios --latest`.
4. Sprawdź build z TestFlight na telefonie (`BRANCHES.md` pokazuje, co niesprawdzone).
5. App Store Connect: nowa wersja, „What's New”, build, wyślij do przeglądu.
6. Wybierz wydanie: automatyczne, ręczne albo stopniowe (7 dni).

Nie podmieniaj buildu, który czeka na przegląd: trzeba wycofać zgłoszenie i kolejka zaczyna się od nowa.
Zmiany tylko po stronie serwera nie wymagają przeglądu.

## Przed wysłaniem do przeglądu

- Konto demo z App Review Information: zaloguj się na nie naprawdę.
- Są: usuwanie konta, zgłaszanie i blokowanie, „Przywróć zakupy”, Sign in with Apple.
- Notatki dla recenzenta zgodne z aplikacją (ścieżki w menu, lista usług zewnętrznych i AI).
- Nowy SDK, uprawnienie lub dane: `RacefyApp/docs/APP_STORE_PRIVACY.md`.
- Po zmianie wyglądu: nowe zrzuty ekranu. Bundle ID zostaje `com.racefy.app`.

## Gdy Apple żąda nagrania (Guideline 2.1)

Na prawdziwym iPhonie pokaż: uruchomienie, rejestrację, **udane logowanie**, usunięcie konta,
zgłoszenie i blokadę, płatne funkcje. Przed wysłaniem zakryj e-maile z podpowiedzi klawiatury,
pasek autouzupełniania haseł i powiadomienia z ekranu blokady. Odpowiedz w App Store Connect
i wpisz te same informacje do notatek, potem „Resubmit”.

## Płatności

- `REVENUECAT_ALLOW_SANDBOX` na serwerze zostaje włączone: recenzent Apple płaci w trybie testowym.
- Webhook: `https://racefy.io/api/webhooks/revenuecat`. Historię i wynik (`outcome`) widać w panelu
  RevenueCat, Integrations > Webhooks. Sam status „Sent” nie znaczy, że plan się zmienił.
- Po pierwszym wydaniu nowego produktu kup go raz prawdziwą kartą.

## Konto Apple

- Członkostwo odnawia się 19 stycznia (w 2027: 429 zł). Sprawdź wcześniej, czy karta jest ważna:
  developer.apple.com/account > Membership details. Bez członkostwa aplikacja znika ze sklepu.
- Certyfikat dystrybucyjny też wygasa: przed buildem sprawdź `eas credentials -p ios`.
