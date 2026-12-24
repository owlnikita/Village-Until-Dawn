# Деревня до рассвета

3D-стратегия для телефонов и планшетов: днём растите деревню, ночью держите оборону. Один файл `index.html`, работает без интернета и ставится на домашний экран.

## Как устроено

- `src/sim` — логика и баланс (30 шагов в секунду, без привязки к графике)
- `src/view` — рендер на чистом WebGL 2: инстансинг, тени, свет ночью, снег, туман неизведанного
- `src/ui`, `src/index.html`, `src/style.css` — интерфейс и управление пальцем
- `tools/build-assets.mjs` — собирает модели в `assets/models.bin`; `tools/procedural.mjs` — модели, сделанные кодом; `tools/biomes.mjs` — постройки для пустыни, болота и тайги, псарня, призраки
- `tools/sound/lunnaya.py` + `lunnaya.json`: «Лунная соната», пять частей для `audio/`
- `tools/sound/music.py` — ноты и сведение музыки, `tools/sound/sfx.py` — эффекты и фон природы (Python, numpy, scipy, ffmpeg)
- `assets/sfx/` — эффекты, встраиваются в `index.html`; `audio/` — музыка и фон, лежат рядом с `index.html` и подгружаются по ходу игры
- `index.html` в корне — готовая сборка, руками её не правят

```
npm install
npm run build     # собрать index.html
npm test          # проверка в браузере (нужен Playwright с Chromium)
npm run assets -- <папка с паками KayKit>   # только если меняются модели
```

## Где что искать

- Интерфейс «Крепость»: `src/fort.css` и `src/ui/fort.js` (мини-карта, круг дня и ночи), рамы рисует `tools/ui-art.py` (numpy, Pillow). Прежний вид: Настройки → Интерфейс → Прежний
- Командир врага: `src/sim/ai.js` (16 тактик, память о прошлых ночах, выбор стороны)
- Летопись: `src/sim/saga.js` (капитаны отрядов, знамения `OMENS`, боссы `BOSSES`, дары `BOONS`, поручения `TASKS`, финал 30-го дня), окна в `src/ui/saga.js`
- Коды деревень: `src/sim/code.js` (вся деревня в строке, чужие данные проверяются при чтении); игра за тьму: `src/sim/dark.js` (сила `DKT`, существа `DKC`, заклинания `DKS`), деревни похода `src/sim/darkmaps.js`, окна `src/ui/dark.js`
- Местные враги земель и четыре их исполина, огонь на постройках: `src/sim/foes.js`, `src/view/foes.js`; уровни воздушного корабля: `SHIPS` в `src/sim/air.js`
- Цитадель (рост, скверна, звёзды, налёты): `src/sim/citadel.js`, `src/view/citadel.js`, скверна в шейдере земли через `uCt`
- Постройки из особых ресурсов (тотем, кузня, фонарь, обелиск): `src/sim/relics.js`; скверна жителей и вакцина: `src/sim/fate.js`, `UPG.vacc`
- Исполины (колосс, паучиха, червь): `src/sim/colossus.js`, червь рисуется в `src/view/colossus.js`
- Миры и земли: `src/sim/world.js` (карты `rv=4` — 40×52, `rv=5` — 60×78, размер задаёт `mapDim`: место деревни, набор земель, `BIOMES`), воздух и свет земель `src/view/world.js`
- Кристаллы-исполины и древние внутри: `genGiants`, `ANCIENT` в `src/sim/world.js`, полупрозрачный проход `PR.gem` в `src/view/render.js`; дома грибного леса и хрустальной долины: `tools/biomes.mjs`
- Воздушный караван, экспедиции к руинам, возрождение деревни: `src/sim/air.js`, `src/view/air.js`, `src/ui/air.js`
- Автопилот: `src/sim/autopilot.js` (характеры `APP`, решения `apThink`, касания `apHands`, стены `apFence`)
- Чудеса: `src/sim/wonder.js` (12 редких событий `WONDERS`, когда и где они случаются), рисунок в `src/view/wonder.js`, дневник в летописи; вызвать для проверки можно из админ-панели
- Колокол: `src/sim/bell.js` (5 уровней, цены `BELL_COST`, способности `BELLP`); повороты судьбы, в том числе чума: `src/sim/fate.js` (`FATES`), землетрясение: `src/sim/quake.js`
- Знамя: `src/sim/banner.js` (рисунки `FIELDS`, гербы `EMBL`), полотнище в 3D `src/view/flag.js`; слоты сохранений в `src/ui/menu.js`, список и редактор в `src/ui/saves.js`
- Волки и псарня: `src/sim/wolves.js`
- Длина ночи: `NIGHT_H` в `src/sim/core.js`; запрет стройки в тумане: `fogCells` в `src/sim/map.js`
- Скорость: у моделей есть лёгкая версия для дали и силуэт для теней (`tools/build-assets.mjs`), качество подстраивается под телефон в `watchQuality` (`src/view/render.js`)

## Модели и шрифты

Здания, персонажи и часть реквизита: [KayKit](https://kaylousberg.com) (Kay Lousberg), лицензия CC0. Музыка написана для игры и исполнена записями [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) (Versilian Studios, CC0). «Лунная соната» Бетховена (1-я часть) сыграна кодом `tools/sound/lunnaya.py`: ноты в общественном достоянии, сверены по набору [Mutopia](https://www.mutopiaproject.org) (2007/02/11-276, Stewart Holmes, CC BY-SA 2.5), рояль [Salamander Grand Piano V3](https://archive.org/details/SalamanderGrandPianoV3) (Alexander Holm, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)), звук изменён; эффекты собраны из VSCO 2 CE и SFX Kit by Wyzowl (npm `@fastmotion/sfx`, CC0). Звери, часть монстров, растения и мелочи созданы кодом. Шрифты Philosopher и Manrope: SIL Open Font License.
