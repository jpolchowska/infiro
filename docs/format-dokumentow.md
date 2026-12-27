# Regulamin i polityka prywatności: jak dodać nową wersję

Dokumenty leżą na serwerze, w folderze `backend/app/documents/`. Aplikacja mobilna pobiera je stamtąd, więc zmiana treści nie wymaga wydania nowej wersji aplikacji. Z tej samej treści powstaje plik PDF do pobrania.

Każda wersja to osobny plik, a **numer wersji to nazwa pliku**:

```
backend/app/documents/
├── terms/          regulamin
│   └── 0.1.json
└── privacy/        polityka prywatności
    └── 0.1.json
```

Regulamin i polityka prywatności mają osobne numery i mogą zmieniać się niezależnie.

> Obecne pliki `0.1.json` to przykładowe treści do testów. Nie są dokumentami prawnymi.

---

## Struktura pliku

```json
{
  "title": "Regulamin",
  "effective_from": "2027-03-01",
  "draft": false,
  "requires_acceptance": true,
  "sections": [
    {
      "title": "1. Postanowienia ogólne",
      "paragraphs": [
        "Pierwszy akapit.",
        "Drugi akapit."
      ]
    }
  ]
}
```

Wszystkie pola są obowiązkowe.

| Pole | Co to |
|---|---|
| `title` | tytuł widoczny w aplikacji i w PDF |
| `effective_from` | data w formacie RRRR-MM-DD, od której wersja obowiązuje; wcześniej nikt jej nie zobaczy |
| `draft` | `true` dodaje dopisek „Wersja robocza”; w zatwierdzonym dokumencie ma być `false` |
| `requires_acceptance` | `true`, jeśli uczniowie muszą zaakceptować dokumenty ponownie |
| `sections` | kolejne punkty dokumentu: tytuł i lista akapitów; numery punktów wpisuje się w tytule |

Data jest liczona według czasu UTC, więc w Polsce nowa wersja pojawia się o 1:00 w nocy, a w czasie letnim o 2:00.

---

## Numery wersji

| Numer | Kiedy |
|---|---|
| `0.1`, `0.2` | wersja robocza, jeszcze niezatwierdzona |
| `1.0` | pierwsza zatwierdzona wersja |
| `1.1`, `1.2` | drobna poprawka, np. literówka |
| `2.0` | duża zmiana |

Numer to same liczby oddzielone kropkami. O ponownej akceptacji nie decyduje numer, tylko pole `requires_acceptance`. Czy dana zmiana jej wymaga, powinni ocenić prawnicy.

---

## Dodanie nowej wersji

1. Skopiuj plik ostatniej wersji i nadaj mu nowy numer, np. `terms/1.0.json`.
2. Zmień treść, datę `effective_from` oraz pola `draft` i `requires_acceptance`.
3. Uruchom backend ponownie: `docker compose up --build backend`.
4. Sprawdź pliki testem: `docker compose exec backend python -m pytest tests/test_documents.py -q`.
5. Jeśli wersja już obowiązuje, otwórz ją w przeglądarce: `http://localhost/api/documents/terms/pdf`.

**Nie zmieniaj ani nie usuwaj pliku wersji, którą ktoś już zaakceptował.** Oświadczenie ucznia zapisuje tylko jej numer, więc po zmianie nie dałoby się sprawdzić, na co się zgodził. Nawet literówkę poprawia się w nowej wersji.

---

## Co widzi uczeń

- **`requires_acceptance: false`**: uczeń uczy się dalej, a w profilu widzi nową treść.
- **`requires_acceptance: true`**: aplikacja pokazuje ekran z nową wersją i do czasu akceptacji blokuje naukę. Za ucznia poniżej 16 lat potwierdza rodzic lub opiekun.

Uczeń potwierdza wtedy wszystkie oświadczenia, także gdy zmienił się tylko jeden dokument. Wcześniejsze oświadczenia zostają w historii. Administrator widzi je w panelu na stronie ucznia, w karcie „Formalności”.
