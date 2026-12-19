# 🍌 BananMCBot

Bot do **Minecraft Java Edition** (Mineflayer) sterowany **polskimi komendami z czatu**, z bananowym programem dla Windows. Wchodzi do gry jako osobny gracz: zbiera surowce, craftuje, buduje, chodzi za Tobą i pilnuje Cię.

## Pobierz (Windows)

Pobierz `BananMCBot.exe` z zakładki **Releases** i uruchom. Nie trzeba instalować Node.js. Windows może pokazać „System Windows ochronił ten komputer" — kliknij **Więcej informacji → Uruchom mimo to**.

## Szybki start — swój świat (LAN)

1. W Minecrafcie otwórz świat: **Esc → Open to LAN → Start LAN World**. Na czacie pojawi się port.
2. W BananMCBot zostaw zakładkę **LAN**, wpisz port, swój nick w grze i kliknij **Połącz bota**.
3. Bot wejdzie do gry. Pisz komendy na czacie gry albo w programie, np. `pomoc`, `chodz za mna`, `zdobadz drewno 16`, `buduj dom`.

## Serwer

Zakładka **Serwer**: wpisz adres (np. `bananearthsmp.minekeep.gg`), port 25565 i swój nick. Komendy wysyłaj prywatnie: `/msg BananMCBot pomoc`. Tylko Twój nick może wydawać komendy.

- Serwer offline / LAN: logowanie „Bez konta".
- Serwer premium (`online-mode=true`): logowanie **Microsoft** kontem, które ma kupionego Minecrafta — bot pokaże link do zalogowania.

## Komendy

| Komenda | Działanie |
|---|---|
| `pomoc` | lista komend |
| `status`, `gdzie`, `eq` | zdrowie/głód/pozycja, współrzędne, ekwipunek |
| `tu` | bot przychodzi do Ciebie |
| `chodz za mna` / `ochraniaj` | chodzi za Tobą / pilnuje i bije moby obok |
| `stop` | zatrzymuje zadanie |
| `zdobadz <surowiec> [ile]` | np. `zdobadz drewno 16`, `zdobadz kamien 32`, `zdobadz zelazo 5`, `zdobadz diament 3` |
| `scraftuj <rzecz> [ile]` | np. `scraftuj stol`, `scraftuj pochodnie 16`, `scraftuj kamienny kilof` — brakujące składniki zdobywa sam |
| `buduj dom/wieza/mur/platforma/farma/zagroda` | buduje przed sobą, materiały zbiera sam |
| `baza`, `idz do bazy`, `zapisz <nazwa>`, `punkty` | baza i zapisane punkty |
| `idz do <x> <y> <z>` | idzie do współrzędnych |
| `daj <rzecz>`, `wyrzuc <rzecz>`, `trzymaj <rzecz>` | ekwipunek |
| `jedz`, `zaloz`, `podnies` | je, zakłada zbroję, zbiera drop |
| `zabij <mob>` | np. `zabij zombie`, `zabij krowa` |
| `elo`, `dzieki`, `chat <tekst>` | rozmowa |

Polskie znaki są opcjonalne (`zdobądź` = `zdobadz`). Bot robi jedno zadanie naraz, `stop` je przerywa. Sam je, gdy jest głodny, i ucieka z lawy.

## Wersja konsolowa

Wymaga Node.js 22+: `npm install`, potem `npm test` i `npm start` (okno programu).

## Uwagi

- Bot widzi rudy przez ściany (jak x-ray) — na cudzych serwerach używaj go tylko za zgodą admina, najlepiej we własnym świecie.
- Duże budowle i kopanie rud głęboko pod ziemią bywają zawodne — to wersja 1.0.
- © ToNieBanan. Własny kod napisany od zera na bibliotece Mineflayer.
