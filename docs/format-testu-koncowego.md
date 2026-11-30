# Format pliku z testem końcowym działu (JSON)

Oprócz zwykłych zadań ćwiczeniowych (`docs/format-zadan.md`) każdy dział może mieć **test końcowy** — osobną pulę pytań sprawdzających, czy uczeń faktycznie opanował materiał, a nie tylko zapamiętał odpowiedzi z ćwiczeń. Dlatego pytania testu końcowego są **całkowicie osobne od zwykłych zadań** — nigdy nie pojawiają się podczas normalnej nauki.

Plik wypełnia się ręcznie, a potem wgrywa przez panel admina (zakładka „Import treści", sekcja „Test końcowy działu"). **Dział, do którego test należy, musi już istnieć** (import go nie tworzy — inaczej niż przy zwykłych zadaniach).

---

## Struktura

Plik to **lista sekcji**. Każda sekcja ma **listę pytań** — bez podsekcji, bez `difficulty`. Test końcowy dotyczy całego działu naraz, nie pojedynczej podsekcji, więc te dwa pola tu nie występują.

```json
[
  {
    "section": "Nazwa działu (musi już istnieć)",
    "questions": [
      {
        "content_key": "nazwa-dzialu-test-01",
        "type": "single_choice",
        "themes": {
          "default": {
            "prompt": "Treść pytania?",
            "options": [
              { "text": "odpowiedź błędna" },
              { "text": "odpowiedź poprawna", "correct": true },
              { "text": "odpowiedź błędna" }
            ]
          },
          "sport": {
            "prompt": "To samo pytanie w wersji sportowej?"
          }
        }
      },
      {
        "content_key": "nazwa-dzialu-test-02",
        "type": "short_answer",
        "themes": {
          "default": {
            "prompt": "Treść pytania? Wpisz wynik.",
            "answers": ["poprawny zapis", "inny akceptowany zapis"]
          },
          "gry": {
            "prompt": "To samo pytanie w wersji dla gier? Wpisz wynik."
          }
        }
      }
    ]
  }
]
```

### Pola

| Pole | Co to |
|---|---|
| `section` | nazwa działu, do którego test należy — musi dokładnie pasować do istniejącego działu |
| `questions` | lista pytań testu końcowego, w kolejności |
| `content_key` | stały, unikalny identyfikator pytania (np. `ulamki-test-01`); obowiązkowy — po nim ponowny import rozpoznaje to samo pytanie |
| `type` | rodzaj pytania: `single_choice` albo `short_answer` (bez `memory` — test końcowy nie ma pytań na łączenie w pary) |
| `themes` | warianty treści per motyw; `default` musi być zawsze; wariant motywu podaje zwykle tylko `prompt`, resztę dziedziczy z `default` — tak samo jak przy zwykłych zadaniach |
| `prompt` | treść pytania |
| `options` | **zawsze dokładnie 3** opcje odpowiedzi w `single_choice` |
| `text` / `correct` | treść opcji; `"correct": true` przy dokładnie jednej |
| `answers` | lista akceptowanych odpowiedzi w `short_answer` |

### Ułamki zwykłe i liczby mieszane w `answers`

Obowiązują te same zasady co w zwykłych zadaniach:

- ułamek zapisuje się bez spacji wokół ukośnika (`"3/4"`), a w liczbie mieszanej daje się jedną spację po części całkowitej (`"1 1/2"`),
- pole na ułamki pojawia się, gdy co najmniej jedna akceptowana odpowiedź w motywie ucznia jest ułamkiem zwykłym albo liczbą mieszaną,
- trzeba podać **każdy akceptowany zapis**, bo system porównuje zapis, a nie wartość: przy `["1/2"]` odpowiedź `2/4` będzie błędna.

Pozostałe zasady, w tym limit cyfr, są w [formacie zadań](format-zadan.md#ułamki-zwykłe-i-liczby-mieszane-w-answers).

---

## Czego tu nie ma (i dlaczego)

- **Brak `difficulty`.** Trudność zadań decyduje o odblokowywaniu kolejnych poziomów w podsekcji — test końcowy nie ma nic wspólnego z tym mechanizmem, więc pole jest zbędne.
- **Brak `memory`.** Test końcowy sprawdza wiedzę pytaniami, nie łączeniem w pary.
- **Brak `subsections`.** Pytania są przypisane bezpośrednio do działu, nie do konkretnej podsekcji.

---

## Ponowny import

Po imporcie test końcowy działu wygląda **dokładnie jak plik**:

- pytania z tym samym `content_key` są aktualizowane (treść, odpowiedzi, kolejność),
- nowe pytania są dodawane,
- pytania, których nie ma już w pliku, są **usuwane** razem z odpowiedziami uczniów na nie. Zanim to nastąpi, panel pokazuje listę pytań do usunięcia i prosi o potwierdzenie.

Wyniki wcześniejszych podejść uczniów zostają w historii.

---

## Podsumowanie

- Test końcowy jest **niezablokowujący** — uczeń może go podchodzić dowolną liczbę razy, wynik ostatniego podejścia widać przy dziale na liście sekcji.
- Odpowiedzi z testu końcowego **nie liczą się** do zwykłego postępu ucznia (nie odblokowują poziomów trudności) — to świadoma izolacja, test ma być czystym sprawdzianem, nie kolejną formą ćwiczenia.
