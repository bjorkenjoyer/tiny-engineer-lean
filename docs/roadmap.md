# Roadmap

Mapa kierunków rozwoju forka. To lista pomysłów, nie zobowiązań. Kolejność w [Etapach](#etapy) to propozycja.

## Co robot umie dziś

| Warstwa | Możliwości |
| --- | --- |
| Ruch | 5 × SG90: głowa (pitch), szyja (yaw), lewa i prawa ręka, tułów. 14 animacji (`typing`, `reading`, `thinking`, `talking`, `waiting`, `ring`, `welcome`, `attention`, `error`, `abort`, `dead`, `wakeup`, `sleep`, `none`) i opcjonalna poza `face_pose` |
| Twarz | OLED SSD1306 128×32 i 6 stylów oczu: `classic`, `kaomoji`, `cover`, `dots`, `kawaii`, `evil` |
| Dźwięk | MAX98357A po I2S, klipy WAV na LittleFS. `POST /play` streamuje dowolny WAV, a `audio_motion` liczy głośność mowy dla ruchu |
| Łączność | Wi-Fi: REST, WebSocket `:81/events`, mDNS. USB serial (COBS). Token, setup AP |
| Reakcje | Na robocie: Actions (zdarzenie → dźwięk / animacja, max 16). Na komputerze: daemon `rules` (zdarzenie → komenda) |
| Rozszerzenia | Przycisk (`button.*`), LCD1602, rejestr pinów `pin_claims` |
| Agent | Hooki Claude Code (13 zdarzeń), skill `tiny-engineer-play`, licznik zużycia AI na LCD |
| Diagnostyka | `/health`: heap, temperatura chipu, RSSI, auto-recovery I2C |

## Wolne zasoby obecnej elektroniki

| Zasób | Wolne | Uwagi |
| --- | --- | --- |
| GPIO ESP32-C3 | **6, 7, 8, 20, 21** | 8 to strapping (nie ściągać w dół przy resecie). 20/21 to UART0, wolne, bo konsola idzie po USB CDC. `push_button_pin` dopuszcza dziś 6/7/20/21 ([validate.cpp](../src/settings/validate.cpp)). Na wolnych pinach **nie ma ADC** (ADC C3 to tylko GPIO0–5, a te są zajęte) |
| Kanały PCA9685 | **5–15** (11 sztuk) | 12-bit PWM, ale **wspólna częstotliwość** dla wszystkich kanałów: 50 Hz pod serwa. Diody na tych kanałach będą lekko migotać |
| Magistrala I2C | wszystko poza 0x3C (OLED), 0x40 (PCA9685), 0x70 (PCA9685 all-call) i 0x3E/0x60/0x6B (LCD1602) | Recovery magistrali jest już w `i2c_health` |
| I2S | **kierunek RX** | Jeden kontroler I2S może nadawać i odbierać jednocześnie na wspólnych BCLK (GPIO2) i LRC (GPIO3). Mikrofon kosztuje wtedy jeden pin danych |
| Radio | **BLE 5** | Dziś nieużywane. Współdzieli antenę z Wi-Fi (koegzystencja kosztuje RAM) |
| RMT | wolne kanały | Sprzętowe sterowanie WS2812 na dodatkowym pinie |
| LittleFS | ~1.8 MB | Na dźwięki, własne animacje, konfigurację |
| Zasilanie | 5 V / 2 A | Wystarcza na 5 SG90. Więcej serw ruszających naraz wymaga mocniejszego zasilacza |

## Kierunki

### A. Agenci
- **A1. Codex CLI**: nowa integracja według [integration.md → Adding an agent](integration.md#adding-an-agent-codex-mistral-vibe-).
- **A2. Mistral Vibe**: ten sam schemat, jeśli Vibe ma hooki.
- **A3. Kilka sesji naraz**: daemon ustala priorytet (np. `attention` wygrywa z `typing`) i oznacza sesje kolorem LED.
- **A4. Bogatsze mapowanie**: osobne gesty dla testów, `git push`, długich zadań i subagentów.

### B. Głos
- **B1. Auto-mowa**: hook `Stop` mówi jednym zdaniem, co zostało zrobione (TTS → `/play`).
- **B2. Lepszy TTS**: Piper lokalnie na Linux i Windows.
- **B3. Głos proceduralny**: piski w stylu „robot-mowy” syntezowane na ESP32, bez plików WAV.

### C. Osobowość
- **C1. Nowe animacje**: `celebrate`, `confused`, `facepalm`, `dance`.
- **C2. Własny styl oczu**: [firmware.md → OLED eye styles](firmware.md#oled-eye-styles).
- **C3. Nastrój z kontekstu**: seria błędów daje coraz bardziej zirytowaną twarz, nocna sesja zmęczoną.
- **C4. Własna animacja bez flashowania**: klatki kluczowe w JSON na LittleFS, uruchamiane przez API.

### D. Mechanika i mody
- **D1. Nowa głowa, emblemat, biurko** w FreeCAD z plików STEP, jako pierwszy własny mod.
- **D2. Dodatkowe serwa** na kanałach 5–15 (szczegóły w [G2](#g2-dodatkowe-serwa-na-kanałach-515)).

### E. Integracje poza agentem
- **E1. Status CI z GitHuba** (`gh run`): czerwony build daje `error`, zielony `ring`.
- **E2. Pomodoro**: przycisk startuje timer, robot dzwoni na przerwę.
- **E3. Home Assistant / MQTT**.

### F. Jakość
- **F1. Akcje GitHuba na Node 24**: usuwa ostrzeżenie w CI.
- **F2. Test skryptów screen-lock na Windows**.
- **F3. Symulator robota w przeglądarce**: rozwój animacji bez sprzętu.

### G. Nowa elektronika (ambitne)

Każdy projekt mieści się w wolnych zasobach z tabeli wyżej. Razem tworzą [pełny przydział](#pełny-przydział-zasobów).

#### G1. Uszy: mikrofon na wspólnym I2S
- **Moduł:** INMP441 (I2S MEMS).
- **Podłączenie:** BCLK → GPIO2, WS → GPIO3 (wspólne z MAX98357A), SD → **GPIO6**. Jeden nowy pin.
- **Co daje:** wykrywanie klaśnięć (`sound.clap`) i głośności otoczenia. Push-to-talk: audio idzie przez WebSocket lub serial do daemona, który przepuszcza je przez whisper.cpp i wysyła tekst do agenta (np. `claude -p`). Docelowo słowo-klucz („hej robot”).
- **Ryzyko:** TX i RX dzielą format slotu. INMP441 daje 24 bity w 32-bitowym slocie, więc nadawanie też musi przejść na sloty 32-bit (konwersja w `audio.cpp`). Robot słyszy własny głośnik, więc w trakcie `/play` trzeba wyciszać wejście.

#### G2. Dodatkowe serwa na kanałach 5–15
| Kanał | Pomysł | Sterowanie |
| --- | --- | --- |
| 5 | Szczęka / usta | Energia mowy z `audio_motion` (`level`) już istnieje: usta ruszają się w rytm `/play` |
| 6 | Antenka / uszy | Emocje: opadają przy `error`, sterczą przy `attention` |
| 7–8 | Łokcie | Pełniejsze gesty: machanie, kciuk w górę, facepalm |
| 9 | Pokrywa laptopa | Otwiera się przy `SessionStart`, zamyka przy `sleep` |
| 10 | Flaga CI na biurku | Podnosi się, gdy build jest czerwony |
- **Zmiany:** `include/servos.h`, zakresy w NVS (nowe klucze, bez łamania starych), panel kalibracji w `ui/`, rozszerzenie `face_pose`.
- **Zasilanie:** SG90 w ruchu bierze ~250 mA, a zablokowany ~650 mA. Przy 8+ serwach: zasilacz 5 V / 4 A i kondensator ~1000 µF na V+. Albo firmware rozkłada ruchy w czasie (limit serw ruszających naraz).

#### G3. Obecność: radar mmWave na UART
- **Moduł:** HLK-LD2410 (UART 256000 bd).
- **Podłączenie:** TX/RX → **GPIO20/21** (sprzętowy UART0, wolny, bo konsola jest na USB CDC).
- **Co daje:** robot budzi się, gdy siadasz, i zasypia, gdy wychodzisz, niezależnie od blokady ekranu. Radar wykrywa też nieruchomą osobę (oddech), więc nie zaśnie, kiedy po prostu czytasz. Bonus: „siedzisz od 90 minut, przerwa”.
- **Zdarzenia:** `presence.arrive` / `presence.leave` do istniejącego huba, czyli od razu działają w Actions i daemon `rules`.

#### G4. Śledzenie człowieka bez kamery
- **Moduł:** AMG8833 (termowizja 8×8, I2C 0x69) albo VL53L5CX (ToF 8×8, 0x29).
- **Co daje:** robot znajduje Twoją pozycję (najcieplejszy / najbliższy obszar) i szyja z głową podążają za Tobą. `face_pose` staje się dynamiczne: `talking` i `attention` patrzą tam, gdzie siedzisz.
- **Trudność:** filtrowanie szumu, płynne podążanie bez drgań, kalibracja kąta czujnika względem głowy.

#### G5. Dotyk: głaskanie i szturchanie
- **Moduł:** MPR121 (12 pól pojemnościowych, I2C 0x5A). ESP32-C3 nie ma własnego touch.
- **Podłączenie:** pola z taśmy miedzianej wklejonej od środka w wydruki: głowa, brzuch, biurko, ramiona.
- **Co daje:** `touch.head` (pogłaskanie, czyli zadowolona mina), `touch.belly` (chichot), przytrzymanie = „cisza na 30 min”. Pola z tyłu biurka działają jako panel przycisków.

#### G6. Gesty dłonią
- **Moduł:** APDS-9960 (I2C 0x39): gesty góra/dół/lewo/prawo, zbliżenie, kolor światła.
- **Co daje:** machnięcie w lewo wycisza robota, w górę oznacza „pokaż status” na OLED. Czujnik światła ściemnia OLED wieczorem.

#### G7. Fizyczne „Approve”: robot jako klawiatura BLE
- **Sprzęt:** nic nowego (BLE w ESP32-C3) + przycisk, dotyk lub gest z G5/G6.
- **Co daje:** robot paruje się z laptopem jako klawiatura BLE HID. Przytrzymanie przycisku przy `attention` wysyła klawisz akceptacji do okna Claude Code.
- **Uwaga:** wysyłanie klawiszy do komputera to mocne uprawnienie. Tylko jawnie włączone w ustawieniach, wyłączone domyślnie, z potwierdzeniem przytrzymaniem (nie pojedynczym kliknięciem). Do sprawdzenia, czy Wi-Fi i BLE zmieszczą się razem w RAM.

#### G8. Zmysł równowagi: IMU
- **Moduł:** MPU-6050 (I2C 0x68).
- **Co daje:** wykrycie podniesienia („postaw mnie!”), przewrócenia (`dead`) i stuknięcia w biurko (`desk.tap` jako jeszcze jeden przycisk).

#### G9. Czucie siły: pomiar prądu serw
- **Moduł:** INA219 na szynie V+ (**adres 0x41**: domyślne 0x40 koliduje z PCA9685, trzeba zlutować A0).
- **Co daje:** wykrycie, że ktoś trzyma rękę robota (skok prądu, czyli „hej, puść!”), ochrona przed zablokowanym serwem i wykres poboru mocy w panelu `/health`.

#### G10. Nagrywanie ruchu ręką (teach-by-demo)
- **Moduł:** 2 × ADS1115 (I2C 0x48, 0x49) + przewód z suwaka potencjometru każdego SG90 (prosty mod serwa).
- **Co daje:** wyłączasz PWM, układasz robota ręką, robot zapisuje pozycje jako klatki kluczowe. Animacja trafia do LittleFS (format z C4) i odtwarzasz ją przez API. Własne gesty bez pisania kodu.
- **Trudność:** największa z listy: modyfikacja serw, kalibracja potencjometrów, format animacji, edytor w panelu.

#### G11. Światło: pasek WS2812
- **Podłączenie:** DIN → **GPIO8** przez RMT (jak onboard LED na GPIO10). GPIO8 trzeba dodać do listy dozwolonych pinów rozszerzeń.
- **Co daje:** podświetlenie biurka, „ekran” laptopa świecący kolorem stanu agenta, pasek postępu zadania, kolor na sesję (A3). Lepsze niż diody na PCA9685, bo PCA pracuje na 50 Hz.
- **Zasilanie:** ~60 mA na diodę przy pełnej bieli. Limit jasności w firmware.

#### G12. Drugi ekran
- **Moduł:** SSD1306 z adresem **0x3D** (zworka na module).
- **Co daje:** ekran w laptopie robota (są już [wkładki ekranów](../3d_models/README.md#laptop-screen-inserts)) z nazwą narzędzia, licznikiem testów i diff stat. Albo osobny ekran na każde oko.

#### G13. Pokrętło
- **Moduł:** enkoder I2C (np. Adafruit seesaw, 0x36). Nie zjada GPIO.
- **Co daje:** fizyczna głośność, wybór stylu oczu, menu na LCD1602.

#### G14. Powietrze
- **Moduł:** SCD40 (CO₂, I2C 0x62).
- **Co daje:** przy CO₂ > 1200 ppm robot zaczyna ziewać i prosi o otwarcie okna. Długie sesje kodowania w zamkniętym pokoju to realny problem.

#### G15. Drużyna: ESP-NOW między robotami
- **Sprzęt:** drugi Tiny Engineer.
- **Co daje:** każdy robot obsługuje innego agenta (Claude, Codex). Roboty „rozmawiają” bez routera: jeden oddaje zadanie drugiemu gestem, a gdy obaj czekają na Ciebie, patrzą na siebie. Realizuje punkt „Multi-agent desk” z roadmapy upstreamu.

## Pełny przydział zasobów

Wersja „wszystko naraz”. Każdy projekt można dodać osobno.

| Zasób | Przydział |
| --- | --- |
| GPIO6 | INMP441 SD (G1) |
| GPIO7 | Przycisk (przeniesiony z GPIO20) |
| GPIO8 | Pasek WS2812 (G11) |
| GPIO20 / 21 | LD2410 UART (G3) |
| I2S | TX: MAX98357A, RX: INMP441 (wspólne BCLK/LRC) |
| PCA9685 0–4 | Stock: głowa, szyja, ręce, tułów |
| PCA9685 5–10 | Szczęka, antenka, łokcie ×2, pokrywa laptopa, flaga CI (G2) |
| PCA9685 11–15 | Rezerwa |
| BLE | Klawiatura HID (G7) |

### Mapa adresów I2C

| Adres | Układ | Status |
| --- | --- | --- |
| 0x29 | VL53L5CX (G4, wariant) | nowy |
| 0x36 | Enkoder seesaw (G13) | nowy |
| 0x39 | APDS-9960 (G6) | nowy |
| 0x3C | OLED | stock |
| 0x3D | Drugi OLED (G12) | nowy |
| 0x3E, 0x60 / 0x6B | LCD1602 + podświetlenie | rozszerzenie |
| 0x40 | PCA9685 | stock |
| 0x41 | INA219 (G9), **nie 0x40** | nowy |
| 0x48, 0x49 | ADS1115 × 2 (G10) | nowy |
| 0x5A | MPR121 (G5) | nowy |
| 0x62 | SCD40 (G14) | nowy |
| 0x68 | MPU-6050 (G8) | nowy |
| 0x69 | AMG8833 (G4) | nowy |
| 0x70 | PCA9685 all-call (zajęty, **nie stawiać tu TCA9548A**) | stock |

Przy wielu modułach: krótkie przewody, sprawdzić rezystory pull-up (każdy breakout dokłada swoje, a równoległe pull-upy za bardzo obniżają rezystancję) i zostać przy 100 kHz.

## Etapy

| Etap | Co | Dlaczego |
| --- | --- | --- |
| 0. Bez robota | F1, A1, F3 | Do zrobienia i przetestowania bez sprzętu |
| 1. Po zbudowaniu | Kalibracja, B1, C1 | Szybkie efekty na prawdziwym robocie |
| 2. Własna postać | D1 + C2 + C4 jako jeden mod | FreeCAD, firmware i dźwięk w jednym modzie |
| 3. Zmysły | G3 (radar), G5 (dotyk), G11 (LED), G2 (szczęka) | Tanie moduły, duży efekt, mało pinów |
| 4. Interakcja | G1 (mikrofon), G4 (śledzenie), G7 (Approve), A3 | Robot słyszy, patrzy i działa |
| 5. Ambitne | G10 (teach-by-demo), G15 (drużyna), pozostałe G | Najwięcej nowej elektroniki i kodu |
